const { createInitialBoard } = require('./board');
const { moveEntity, checkCollisions } = require('./movement');
const { checkWinConditions } = require('./win-conditions');

const { DEFAULT_WOLF_COUNT, DEFAULT_PROHIBITION_COUNT } = require('./board');

const DEFAULT_BOARD_SIZE = 5;
const MIN_BOARD_SIZE = 5;
const MAX_BOARD_SIZE = 15;

const createGameState = (boardSize = DEFAULT_BOARD_SIZE, wolfCount = DEFAULT_WOLF_COUNT, prohibitionCount = DEFAULT_PROHIBITION_COUNT) => {
  const size = Math.max(MIN_BOARD_SIZE, Math.min(MAX_BOARD_SIZE, boardSize));
  const board = createInitialBoard(size, wolfCount, prohibitionCount);

  return {
    boardSize: size,
    wolfCount,
    prohibitionCount,
    board,
    players: {},
    scores: {},
    status: 'waiting',
    currentPlayer: null,
  };
};

const updateGameState = (gameState, updates) => ({
  ...gameState,
  ...updates,
});

const addPlayer = (gameState, playerId, playerName) => {
  const newPlayers = {
    ...gameState.players,
    [playerId]: {
      id: playerId,
      name: playerName,
      role: Object.keys(gameState.players).length === 0 ? 'rabbit' : 'wolf',
    },
  };

  const newScores = {
    ...gameState.scores,
    [playerId]: 0,
  };

  return updateGameState(gameState, {
    players: newPlayers,
    scores: newScores,
  });
};

const removePlayer = (gameState, playerId) => {
  const newPlayers = { ...gameState.players };
  delete newPlayers[playerId];

  const newScores = { ...gameState.scores };
  delete newScores[playerId];

  return updateGameState(gameState, {
    players: newPlayers,
    scores: newScores,
  });
};

const processMove = (gameState, entityType, direction) => {
  const newBoard = moveEntity(gameState.board, entityType, direction);
  const collisionResult = checkCollisions(newBoard, entityType);
  const winResult = checkWinConditions(newBoard, collisionResult);

  return {
    board: winResult.board || collisionResult.board || newBoard,
    gameOver: winResult.gameOver || false,
    winner: winResult.winner || null,
    message: winResult.message || collisionResult.message || null,
  };
};

module.exports = {
  createGameState,
  updateGameState,
  addPlayer,
  removePlayer,
  processMove,
  DEFAULT_BOARD_SIZE,
  MIN_BOARD_SIZE,
  MAX_BOARD_SIZE,
};

