const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./env');

let io = null;

function initSocket(httpServer) {
  const allowedOrigins = env.clientUrl.split(',').map((u) => u.trim());

  io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin) || env.nodeEnv === 'development') {
          cb(null, true);
        } else {
          cb(new Error('Not allowed by CORS'));
        }
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers.authorization || '').replace(/^Bearer\s+/i, '');

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    if (user.role === 'admin') {
      socket.join('admins');
    } else {
      socket.disconnect(true);
      return;
    }

    socket.on('disconnect', () => {
      // Room cleanup is handled automatically by Socket.IO
    });
  });

  return io;
}

function getIO() {
  return io;
}

function emitToAdmins(eventName, payload) {
  if (!io) return;
  io.to('admins').emit(eventName, payload);
}

function emitToUser(userId, eventName, payload) {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(eventName, payload);
}

module.exports = {
  initSocket,
  getIO,
  emitToAdmins,
  emitToUser,
};
