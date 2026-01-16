const gameManager = require('../game/game-manager');

const handleGameEvents = (io, socket) => {
  socket.on('startGame', () => {
    const gameState = gameManager.startGame();
    io.emit('gameState', gameState);
  });

  socket.on('resetGame', ({ boardSize, wolfCount, prohibitionCount }) => {
    const gameState = gameManager.resetGame(
      boardSize || 5,
      wolfCount || 3,
      prohibitionCount || 2
    );
    io.emit('gameState', gameState);
  });

  socket.on('getGameState', () => {
    const gameState = gameManager.getGameState();
    if (gameState) {
      socket.emit('gameState', gameState);
    }
  });

  socket.on('aiMove', async () => {
    const result = await gameManager.makeAIMove();
    if (result) {
      io.emit('gameState', result.gameState);
      if (result.moveResult.message) {
        io.emit('gameMessage', result.moveResult.message);
      }

      if (!result.moveResult.gameOver) {
        setTimeout(async () => {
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
      }
    }
  });
};

module.exports = { handleGameEvents };

