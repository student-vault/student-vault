const { Server } = require('socket.io');
const cookie = require('cookie');
const { verifyAccessToken } = require('../utils/jwt');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Require a valid access token cookie to establish a socket connection, so
  // real-time updates never reach an unauthenticated client.
  io.use((socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie || '';
      const cookies = cookie.parse(rawCookie);
      const token = cookies.accessToken;
      if (!token) return next(new Error('unauthenticated'));

      const payload = verifyAccessToken(token);
      socket.userId = payload.sub;
      next();
    } catch (err) {
      next(new Error('unauthenticated'));
    }
  });

  io.on('connection', (socket) => {
    socket.join('app'); // single shared room — every authenticated client gets updates
  });

  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.io has not been initialized yet.');
  return io;
}

module.exports = { initSocket, getIO };
