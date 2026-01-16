const { Server } = require('socket.io');
const { handleConnection } = require('./connections');

const initSockets = server => {
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', handleConnection(io));

  return io;
};

module.exports = { initSockets };

