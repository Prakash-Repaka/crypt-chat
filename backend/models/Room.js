const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema({
    roomId: { type: String, required: true, unique: true },
    name: { type: String, default: null },
    description: { type: String, default: '' },
    avatar: { type: String, default: '' }, // base64 data URL
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ownerUsername: { type: String, required: true },
    participants: [{ type: String }],
    bannedUsers: [{ type: String }],
    // Role-based access: username -> role
    roles: { type: Map, of: String, default: {} }, // 'owner', 'admin', 'moderator', 'member'
    isPrivate: { type: Boolean, default: false },
    maxParticipants: { type: Number, default: 100 },
    // Disappearing messages default for the room
    defaultDisappearTimer: { type: Number, default: null }, // seconds
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Room', RoomSchema);
