const gameManager = require('../game/game-manager');

const handleRabbitMove = (io, direction) => {
  const result = gameManager.makeMove('rabbit', direction);
  if (!result) return;

  io.emit('gameState', result.gameState);
  if (result.moveResult.message) {
    io.emit('gameMessage', result.moveResult.message);
  }

  if (result.moveResult.gameOver) {
    return;
  }

  setTimeout(() => {
    const currentState = gameManager.getGameState();
    if (!currentState || currentState.status !== 'playing') {
      return;
    }

    const wolfResult = gameManager.moveWolfsTowardsRabbit();
    
    if (wolfResult) {
      io.emit('gameState', wolfResult.gameState);
      if (wolfResult.moveResult.message) {
        io.emit('gameMessage', wolfResult.moveResult.message);
      }
    }
  }, 300);
};

const handlePlayerEvents = (io, socket) => {
  socket.on('joinGame', ({ playerName }) => {
    const gameState = gameManager.joinPlayer(socket.id, playerName);
    io.emit('gameState', gameState);
  });

  socket.on('playerMove', ({ direction }) => {
    handleRabbitMove(io, direction);
  });

  socket.on('disconnect', () => {
    const gameState = gameManager.leavePlayer(socket.id);
    if (gameState) {
      io.emit('gameState', gameState);
    }
  });
};

module.exports = { handlePlayerEvents };

