const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Room = require('../models/Room');
const User = require('../models/User');

// Create a new room
router.post('/', auth, async (req, res) => {
    try {
        const { roomId, name, description, isPrivate } = req.body;
        if (!roomId) return res.status(400).json({ message: 'Room ID is required' });

        const user = await User.findById(req.user);
        if (!user) return res.status(404).json({ message: 'User not found' });

        let room = await Room.findOne({ roomId });
        if (room) {
            return res.status(400).json({ message: 'Room already exists' });
        }

        const roles = new Map();
        roles.set(user.username, 'owner');

        room = new Room({
            roomId: roomId.toUpperCase(),
            name: name || roomId.toUpperCase(),
            description: description || '',
            isPrivate: isPrivate || false,
            owner: user._id,
            ownerUsername: user.username,
            participants: [user.username],
            roles,
        });

        await room.save();
        res.json(room);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get room details
router.get('/:roomId', auth, async (req, res) => {
    try {
        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });
        if (!room) return res.status(404).json({ message: 'Room not found' });
        res.json(room);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Update room settings
router.put('/:roomId', auth, async (req, res) => {
    try {
        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const user = await User.findById(req.user);
        const userRole = room.roles?.get(user.username);
        if (room.owner.toString() !== req.user && userRole !== 'admin') {
            return res.status(403).json({ message: 'Only owner or admin can update room settings' });
        }

        const { name, description, avatar, isPrivate, maxParticipants, defaultDisappearTimer } = req.body;
        if (name) room.name = name;
        if (description !== undefined) room.description = description;
        if (avatar !== undefined) room.avatar = avatar;
        if (isPrivate !== undefined) room.isPrivate = isPrivate;
        if (maxParticipants) room.maxParticipants = maxParticipants;
        if (defaultDisappearTimer !== undefined) room.defaultDisappearTimer = defaultDisappearTimer;

        await room.save();
        res.json(room);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Get room members with roles
router.get('/:roomId/members', auth, async (req, res) => {
    try {
        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const members = await Promise.all(
            room.participants.map(async (username) => {
                const user = await User.findOne({ username })
                    .select('username profilePic statusMessage isOnline lastSeen');
                return {
                    username,
                    role: room.roles?.get(username) || 'member',
                    profilePic: user?.profilePic || '',
                    statusMessage: user?.statusMessage || '',
                    isOnline: user?.isOnline || false,
                    lastSeen: user?.lastSeen,
                    isBanned: room.bannedUsers.includes(username),
                };
            })
        );

        res.json(members);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Update user role in room
router.put('/:roomId/roles', auth, async (req, res) => {
    try {
        const { username, role } = req.body;
        if (!['admin', 'moderator', 'member'].includes(role)) {
            return res.status(400).json({ message: 'Invalid role. Must be admin, moderator, or member.' });
        }

        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        const requester = await User.findById(req.user);
        const requesterRole = room.roles?.get(requester.username);

        // Only owner can set admins, owner/admin can set moderators
        if (role === 'admin' && room.owner.toString() !== req.user) {
            return res.status(403).json({ message: 'Only the room owner can assign admin role' });
        }
        if (role === 'moderator' && room.owner.toString() !== req.user && requesterRole !== 'admin') {
            return res.status(403).json({ message: 'Only owner or admin can assign moderator role' });
        }

        if (!room.roles) room.roles = new Map();
        room.roles.set(username, role);
        room.markModified('roles');
        await room.save();

        res.json({ success: true, message: `${username} is now ${role}` });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Kick a user from a room
router.post('/:roomId/kick', auth, async (req, res) => {
    try {
        const { username } = req.body;
        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });

        if (!room) return res.status(404).json({ message: 'Room not found' });

        const requester = await User.findById(req.user);
        const requesterRole = room.roles?.get(requester.username);

        // Owner, admin, or moderator can kick
        if (room.owner.toString() !== req.user && requesterRole !== 'admin' && requesterRole !== 'moderator') {
            return res.status(403).json({ message: 'Insufficient permissions to kick users' });
        }

        // Can't kick owner
        if (username === room.ownerUsername) {
            return res.status(403).json({ message: 'Cannot kick the room owner' });
        }

        // Remove from participants
        room.participants = room.participants.filter(p => p !== username);
        if (room.roles) room.roles.delete(username);
        room.markModified('roles');
        await room.save();

        const io = req.app.get('io');
        const connectedUsers = req.app.get('connectedUsers');
        const targetSocketId = connectedUsers[username];

        if (targetSocketId) {
            io.to(targetSocketId).emit('kicked', { roomId: room.roomId });
            const targetSocket = io.sockets.sockets.get(targetSocketId);
            if (targetSocket) targetSocket.leave(room.roomId);
        }

        // Notify room about participant change
        io.to(room.roomId).emit('roomUpdated', { roomId: room.roomId });

        res.json({ success: true, message: `User ${username} kicked` });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Ban a user from a room
router.post('/:roomId/ban', auth, async (req, res) => {
    try {
        const { username } = req.body;
        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });

        if (!room) return res.status(404).json({ message: 'Room not found' });

        const requester = await User.findById(req.user);
        const requesterRole = room.roles?.get(requester.username);

        if (room.owner.toString() !== req.user && requesterRole !== 'admin') {
            return res.status(403).json({ message: 'Only owner or admin can ban users' });
        }

        if (username === room.ownerUsername) {
            return res.status(403).json({ message: 'Cannot ban the room owner' });
        }

        if (!room.bannedUsers.includes(username)) {
            room.bannedUsers.push(username);
        }
        room.participants = room.participants.filter(p => p !== username);
        if (room.roles) room.roles.delete(username);
        room.markModified('roles');
        await room.save();

        const io = req.app.get('io');
        const connectedUsers = req.app.get('connectedUsers');
        const targetSocketId = connectedUsers[username];
        if (targetSocketId) {
            io.to(targetSocketId).emit('banned', { roomId: room.roomId });
            const targetSocket = io.sockets.sockets.get(targetSocketId);
            if (targetSocket) targetSocket.leave(room.roomId);
        }

        io.to(room.roomId).emit('roomUpdated', { roomId: room.roomId });

        res.json({ success: true, message: `User ${username} banned from room` });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Unban a user
router.post('/:roomId/unban', auth, async (req, res) => {
    try {
        const { username } = req.body;
        const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });
        if (!room) return res.status(404).json({ message: 'Room not found' });

        if (room.owner.toString() !== req.user) {
            return res.status(403).json({ message: 'Only the room owner can unban users' });
        }

        room.bannedUsers = room.bannedUsers.filter(u => u !== username);
        await room.save();

        res.json({ success: true, message: `User ${username} unbanned` });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
