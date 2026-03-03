const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const userRoutes = require('./routes/users');
const previewRoutes = require('./routes/preview');
const roomRoutes = require('./routes/rooms');
const { apiLimiter } = require('./middleware/rateLimiter');
const User = require('./models/User');

const app = express();
app.use(apiLimiter);
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://10.10.10.95:3000', 'http://10.10.10.95:3001'],
    methods: ["GET", "POST"]
  },
  maxHttpBufferSize: 10 * 1024 * 1024, // 10MB for file transfers
});
const PORT = process.env.PORT || 5000;

// Store connected users: username -> socket.id
const connectedUsers = {};
const roomParticipants = {}; // roomId -> Set of usernames
const onlineUsers = new Set(); // Track all online usernames

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://10.10.10.95:3000', 'http://10.10.10.95:3001'],
  credentials: true
}));
app.use(express.json({ limit: '15mb' }));

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crypto-chat', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('Ensure MongoDB is running (e.g., "mongod" or a cloud URI in .env)');
  });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);
app.use('/api/preview', previewRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/admin', require('./middleware/auth'), require('./routes/admin'));

const { logActivity } = require('./utils/logger');

// ── Socket.io Connection Logic ────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // ── Register / Online Status ──────────────────────────────────────────
  socket.on('register', async (username) => {
    connectedUsers[username] = socket.id;
    onlineUsers.add(username);
    console.log(`User ${username} registered with socket ${socket.id}`);
    logActivity(null, username, 'USER_ONLINE', `User ${username} is now online.`);

    // Update DB
    try {
      await User.findOneAndUpdate({ username }, { isOnline: true, lastSeen: new Date() });
    } catch (e) { /* ignore */ }

    // Broadcast online status to all
    io.emit('userOnline', { username });
    io.emit('onlineUsers', Array.from(onlineUsers));
  });

  // ── Join a specific room ──────────────────────────────────────────────
  socket.on('joinRoom', async (roomId) => {
    const username = Object.keys(connectedUsers).find(key => connectedUsers[key] === socket.id);
    if (username) {
      const Room = require('./models/Room');
      const room = await Room.findOne({ roomId: roomId.toUpperCase() });
      if (room && room.bannedUsers.includes(username)) {
        socket.emit('error', { message: 'You are banned from this room.' });
        return;
      }
    }

    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room ${roomId}`);

    if (username) {
      if (!roomParticipants[roomId]) roomParticipants[roomId] = new Set();
      roomParticipants[roomId].add(username);
      io.to(roomId).emit('roomParticipants', Array.from(roomParticipants[roomId]));
    }

    logActivity(null, username || 'Unknown', 'ROOM_JOINED', `User joined room: ${roomId}`);
  });

  // ── Typing Indicators ─────────────────────────────────────────────────
  socket.on('typing', ({ roomId, recipientUsername }) => {
    const username = Object.keys(connectedUsers).find(key => connectedUsers[key] === socket.id);
    if (!username) return;
    if (roomId) {
      socket.to(roomId).emit('userTyping', { username });
    } else if (recipientUsername && connectedUsers[recipientUsername]) {
      io.to(connectedUsers[recipientUsername]).emit('userTyping', { username });
    }
  });

  socket.on('stopTyping', ({ roomId, recipientUsername }) => {
    const username = Object.keys(connectedUsers).find(key => connectedUsers[key] === socket.id);
    if (!username) return;
    if (roomId) {
      socket.to(roomId).emit('userStoppedTyping', { username });
    } else if (recipientUsername && connectedUsers[recipientUsername]) {
      io.to(connectedUsers[recipientUsername]).emit('userStoppedTyping', { username });
    }
  });

  // ── Message Read Receipts ─────────────────────────────────────────────
  socket.on('messageRead', ({ messageId, senderUsername }) => {
    if (senderUsername && connectedUsers[senderUsername]) {
      const username = Object.keys(connectedUsers).find(key => connectedUsers[key] === socket.id);
      io.to(connectedUsers[senderUsername]).emit('messageRead', { messageId, readBy: [username] });
    }
  });

  // ── WebRTC Call Signaling ─────────────────────────────────────────────
  socket.on('callUser', ({ targetUsername, offer, callerUsername, callType }) => {
    const targetSocket = connectedUsers[targetUsername];
    if (targetSocket) {
      io.to(targetSocket).emit('incomingCall', { offer, callerUsername, callType });
    } else {
      socket.emit('callFailed', { reason: 'User is offline' });
    }
  });

  socket.on('answerCall', ({ targetUsername, answer }) => {
    const targetSocket = connectedUsers[targetUsername];
    if (targetSocket) {
      io.to(targetSocket).emit('callAnswered', { answer });
    }
  });

  socket.on('iceCandidate', ({ targetUsername, candidate }) => {
    const targetSocket = connectedUsers[targetUsername];
    if (targetSocket) {
      io.to(targetSocket).emit('iceCandidate', { candidate });
    }
  });

  socket.on('endCall', ({ targetUsername }) => {
    const targetSocket = connectedUsers[targetUsername];
    if (targetSocket) {
      io.to(targetSocket).emit('callEnded');
    }
  });

  socket.on('rejectCall', ({ targetUsername }) => {
    const targetSocket = connectedUsers[targetUsername];
    if (targetSocket) {
      io.to(targetSocket).emit('callRejected');
    }
  });

  // ── Disconnect ────────────────────────────────────────────────────────
  socket.on('disconnect', async () => {
    for (let user in connectedUsers) {
      if (connectedUsers[user] === socket.id) {
        logActivity(null, user, 'USER_OFFLINE', `User ${user} went offline.`);
        onlineUsers.delete(user);

        // Update DB
        try {
          await User.findOneAndUpdate({ username: user }, { isOnline: false, lastSeen: new Date() });
        } catch (e) { /* ignore */ }

        // Remove from rooms
        for (let roomId in roomParticipants) {
          if (roomParticipants[roomId].has(user)) {
            roomParticipants[roomId].delete(user);
            io.to(roomId).emit('roomParticipants', Array.from(roomParticipants[roomId]));
          }
        }

        delete connectedUsers[user];
        console.log(`User ${user} disconnected`);

        // Broadcast offline status
        io.emit('userOffline', { username: user, lastSeen: new Date() });
        io.emit('onlineUsers', Array.from(onlineUsers));
        break;
      }
    }
  });
});

// Make io and state accessible in routes
app.set('io', io);
app.set('connectedUsers', connectedUsers);
app.set('onlineUsers', onlineUsers);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
