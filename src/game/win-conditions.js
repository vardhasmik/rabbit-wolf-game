const { CELL_TYPES } = require('./board');
const { findEntityPosition, findAllEntityPositions } = require('./movement');

const checkWinConditions = (board, collisionResult) => {
  const rabbitPos = findEntityPosition(board, CELL_TYPES.RABBIT);
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);

  // Rabbit reached house (house is always at 0,0)
  if (rabbitPos && rabbitPos.row === 0 && rabbitPos.col === 0) {
    return {
      board,
      gameOver: true,
      winner: 'rabbit',
      message: 'Rabbit wins! Reached the house!',
    };
  }

  // Check if wolf caught rabbit from collision result
  if (collisionResult && collisionResult.rabbitCaught) {
    return {
      board,
      gameOver: true,
      winner: 'wolfs',
      message: 'Wolfs win! Caught the rabbit!',
    };
  }

  // Rabbit caught by wolf (same coordinates) - check if both exist on same cell
  if (rabbitPos) {
    const caught = wolfPositions.some(
      ({ row, col }) =>
        row === rabbitPos.row && col === rabbitPos.col
    );

    if (caught) {
      return {
        board,
        gameOver: true,
        winner: 'wolfs',
        message: 'Wolfs win! Caught the rabbit!',
      };
    }
  }

  // Rabbit died (no rabbit on board) - but only if not caught by wolf
  if (!rabbitPos && (!collisionResult || !collisionResult.rabbitCaught)) {
    return {
      board: (collisionResult && collisionResult.board) || board,
      gameOver: true,
      winner: 'wolfs',
      message: 'Wolfs win! Rabbit died!',
    };
  }

  return {
    board: collisionResult.board || board,
    gameOver: false,
    winner: null,
    message: collisionResult.message || null,
  };
};

module.exports = { checkWinConditions };

