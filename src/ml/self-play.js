const gameManager = require('../game/game-manager');
const { predictMove } = require('./neural-network');
const { randomInt } = require('../utils/math');

const DIRECTIONS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

const getRandomMove = () => {
  return DIRECTIONS[randomInt(0, DIRECTIONS.length - 1)];
};

const getRandomConfig = () => {
  const { randomInt } = require('../utils/math');
  const boardSize = randomInt(5, 15);
  const wolfCount = randomInt(1, 10);
  const prohibitionCount = randomInt(0, 5);
  return { boardSize, wolfCount, prohibitionCount };
};

const playGame = (model, epsilon = 0, maxMoves = 500, config = null) => {
  const { boardSize, wolfCount, prohibitionCount } = config || getRandomConfig();

  gameManager.resetGame(boardSize, wolfCount, prohibitionCount);
  gameManager.startGame();

  const gameHistory = [];
  let moves = 0;

  while (moves < maxMoves) {
    const gameState = gameManager.getGameState();
    if (!gameState || gameState.status !== 'playing') {
      break;
    }

    const board = gameState.board;

    // Epsilon-greedy strategy
    // If no model, always random (epsilon effectively 1 for decision, though handled by !model)
    // If model, random if Math.random() < epsilon
    const shouldMoveRandomly = !model || (Math.random() < epsilon);

    const direction = shouldMoveRandomly
      ? getRandomMove()
      : predictMove(model, board, boardSize);

    const moveResult = gameManager.makeMove('rabbit', direction);
    if (!moveResult) break;

    gameHistory.push({
      board: board.map(row => [...row]),
      direction,
      reward: 0,
    });

    if (moveResult.moveResult.gameOver) {
      const winner = moveResult.moveResult.winner;
      const finalReward = winner === 'rabbit' ? 1 : -1;

      // Update rewards for all moves in this game
      gameHistory.forEach(entry => {
        entry.reward = finalReward;
      });

      return {
        history: gameHistory,
        winner,
        moves,
      };
    }

    // Move wolves
    const wolfResult = gameManager.moveWolfsTowardsRabbit();
    if (wolfResult && wolfResult.moveResult.gameOver) {
      const winner = wolfResult.moveResult.winner;
      const finalReward = winner === 'rabbit' ? 1 : -1;

      gameHistory.forEach(entry => {
        entry.reward = finalReward;
      });

      return {
        history: gameHistory,
        winner,
        moves,
      };
    }

    moves++;
  }

  // Game ended without winner (timeout)
  gameHistory.forEach(entry => {
    entry.reward = -0.5;
  });

  return {
    history: gameHistory,
    winner: 'timeout',
    moves,
  };
};

const playMultipleGames = (model, numGames, epsilon = 0, configs = null) => {
  const results = [];
  const configList = configs || Array(numGames).fill(null).map(() => getRandomConfig());

  for (let i = 0; i < numGames; i++) {
    const config = configList[i];
    const result = playGame(model, epsilon, 500, config);
    result.config = config; // Store config with result
    results.push(result);

    if ((i + 1) % 100 === 0) {
      console.log(`Played ${i + 1}/${numGames} games`);
    }
  }

  return results;
};

module.exports = {
  playGame,
  playMultipleGames,
};

