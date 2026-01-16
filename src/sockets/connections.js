const { handleGameEvents } = require('./game-events');
const { handlePlayerEvents } = require('./player-events');

const handleConnection = io => socket => {
  console.log(`Player connected: ${socket.id}`);

  handleGameEvents(io, socket);
  handlePlayerEvents(io, socket);

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
  });
};

module.exports = { handleConnection };

