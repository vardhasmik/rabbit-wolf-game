const { createGameState, updateGameState, addPlayer, removePlayer, processMove } = require('./state');
const { getIndividualWolfMoves } = require('./ai');
const { moveWolfsIndividually, checkCollisions, DIRECTIONS } = require('./movement');
const { checkWinConditions } = require('./win-conditions');

let gameState = null;

const getGameState = () => gameState;

const initializeGame = (boardSize = 5, wolfCount = 3, prohibitionCount = 2) => {
  gameState = createGameState(boardSize, wolfCount, prohibitionCount);
  return gameState;
};

const startGame = () => {
  // If game is finished, reset it with current settings
  if (gameState && gameState.status === 'finished') {
    const boardSize = gameState.boardSize || 5;
    const wolfCount = gameState.wolfCount || 3;
    const prohibitionCount = gameState.prohibitionCount || 2;
    
    // Preserve players and scores
    const players = gameState.players;
    const scores = gameState.scores;
    
    // Create new game board
    gameState = initializeGame(boardSize, wolfCount, prohibitionCount);
    gameState = updateGameState(gameState, {
      players,
      scores,
      status: 'playing',
      winner: null,
    });
    return gameState;
  }
  
  if (!gameState) {
    gameState = initializeGame();
  }
  gameState = updateGameState(gameState, { status: 'playing' });
  return gameState;
};

const resetGame = (boardSize, wolfCount, prohibitionCount) => {
  const safeBoardSize = boardSize && !isNaN(boardSize) ? boardSize : 5;
  const safeWolfCount = wolfCount && !isNaN(wolfCount) ? wolfCount : 3;
  const safeProhibitionCount = prohibitionCount && !isNaN(prohibitionCount) ? prohibitionCount : 2;
  
  gameState = initializeGame(safeBoardSize, safeWolfCount, safeProhibitionCount);
  gameState = updateGameState(gameState, { status: 'waiting' });
  return gameState;
};

const joinPlayer = (playerId, playerName) => {
  if (!gameState) {
    gameState = initializeGame();
  }
  gameState = addPlayer(gameState, playerId, playerName || `Player ${playerId.slice(0, 6)}`);
  return gameState;
};

const leavePlayer = playerId => {
  if (!gameState) return null;
  gameState = removePlayer(gameState, playerId);
  return gameState;
};

const updateScores = (winner) => {
  if (!gameState) return gameState;
  
  const newScores = { ...gameState.scores };
  Object.keys(gameState.players).forEach(playerId => {
    const player = gameState.players[playerId];
    if (
      (winner === 'rabbit' && player.role === 'rabbit') ||
      (winner === 'wolfs' && player.role === 'wolf')
    ) {
      newScores[playerId] = (newScores[playerId] || 0) + 1;
    }
  });
  
  gameState = updateGameState(gameState, { scores: newScores });
  return gameState;
};

const makeMove = (entityType, direction) => {
  if (!gameState || gameState.status !== 'playing') {
    return null;
  }

  const moveResult = processMove(gameState, entityType, direction);
  gameState = updateGameState(gameState, {
    board: moveResult.board,
  });

  if (moveResult.gameOver) {
    gameState = updateGameState(gameState, {
      status: 'finished',
      winner: moveResult.winner,
    });
    gameState = updateScores(moveResult.winner);
  }

  return {
    gameState,
    moveResult,
  };
};

const moveWolfsTowardsRabbit = () => {
  if (!gameState || gameState.status !== 'playing') {
    return null;
  }

  const previousBoard = gameState.board;
  const wolfMoves = getIndividualWolfMoves(gameState.board);
  const size = gameState.board.length;
  const newBoard = moveWolfsIndividually(gameState.board, wolfMoves, size);
  
  const collisionResult = checkCollisions(newBoard, 'wolf', previousBoard);
  const winResult = checkWinConditions(collisionResult.board || newBoard, collisionResult);

  gameState = updateGameState(gameState, {
    board: winResult.board || collisionResult.board || newBoard,
  });

  if (winResult.gameOver) {
    gameState = updateGameState(gameState, {
      status: 'finished',
      winner: winResult.winner,
    });
    gameState = updateScores(winResult.winner);
  }

  return {
    gameState,
    moveResult: {
      gameOver: winResult.gameOver || false,
      winner: winResult.winner || null,
      message: winResult.message || collisionResult.message || null,
    },
  };
};

const makeAIMove = async () => {
  if (!gameState || gameState.status !== 'playing') {
    return null;
  }

  const { getAIMove } = require('../ml');
  const direction = await getAIMove(gameState.board, gameState.boardSize);
  
  if (!direction) {
    return null;
  }

  return makeMove('rabbit', direction);
};

module.exports = {
  getGameState,
  initializeGame,
  startGame,
  resetGame,
  joinPlayer,
  leavePlayer,
  makeMove,
  makeAIMove,
  moveWolfsTowardsRabbit,
};

