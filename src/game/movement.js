const { CELL_TYPES } = require('./board');

const DIRECTIONS = {
  UP: { row: -1, col: 0 },
  DOWN: { row: 1, col: 0 },
  LEFT: { row: 0, col: -1 },
  RIGHT: { row: 0, col: 1 },
};

const isValidPosition = (row, col, size) => {
  return row >= 0 && row < size && col >= 0 && col < size;
};

const findEntityPosition = (board, entityType) => {
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      if (board[row][col] === entityType) {
        return { row, col };
      }
    }
  }
  return null;
};

const findAllEntityPositions = (board, entityType) => {
  const positions = [];
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board[row].length; col++) {
      if (board[row][col] === entityType) {
        positions.push({ row, col });
      }
    }
  }
  return positions;
};

const moveEntity = (board, entityType, direction) => {
  const size = board.length;
  const dir = DIRECTIONS[direction.toUpperCase()];

  if (!dir) {
    return board;
  }

  if (entityType === CELL_TYPES.RABBIT) {
    return moveRabbit(board, dir, size);
  }

  if (entityType === CELL_TYPES.WOLF) {
    return moveWolfs(board, dir, size);
  }

  return board;
};

const wrapPosition = (coord, size) => {
  if (coord < 0) return size - 1;
  if (coord >= size) return 0;
  return coord;
};

const moveRabbit = (board, dir, size) => {
  const pos = findEntityPosition(board, CELL_TYPES.RABBIT);
  if (!pos) return board;

  let newRow = pos.row + dir.row;
  let newCol = pos.col + dir.col;

  // Wrap around edges
  newRow = wrapPosition(newRow, size);
  newCol = wrapPosition(newCol, size);

  const targetCell = board[newRow][newCol];
  
  // Rabbit cannot move into a wolf
  if (targetCell === CELL_TYPES.WOLF) {
    return board;
  }

  const newBoard = board.map((r, rIdx) =>
    r.map((cell, cIdx) => {
      if (rIdx === pos.row && cIdx === pos.col) {
        return CELL_TYPES.EMPTY;
      }
      return cell;
    })
  );

  return newBoard.map((r, rIdx) =>
    r.map((cell, cIdx) => {
      if (rIdx === newRow && cIdx === newCol) {
        return CELL_TYPES.RABBIT;
      }
      return cell;
    })
  );
};

const moveWolfs = (board, dir, size) => {
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);
  if (wolfPositions.length === 0) return board;

  let newBoard = board.map((r, rIdx) =>
    r.map((cell, cIdx) => {
      if (cell === CELL_TYPES.WOLF) {
        return CELL_TYPES.EMPTY;
      }
      return cell;
    })
  );

  wolfPositions.forEach(({ row, col }) => {
    const newRow = row + dir.row;
    const newCol = col + dir.col;

    if (isValidPosition(newRow, newCol, size)) {
      const targetCell = newBoard[newRow][newCol];
      // Wolves can only move to empty cells or rabbit (catch)
      if (targetCell === CELL_TYPES.EMPTY || targetCell === CELL_TYPES.RABBIT) {
        newBoard = newBoard.map((r, rIdx) =>
          r.map((cell, cIdx) => {
            if (rIdx === newRow && cIdx === newCol) {
              return CELL_TYPES.WOLF;
            }
            return cell;
          })
        );
      }
    }
  });

  return newBoard;
};

const moveWolfsIndividually = (board, wolfMoves, size) => {
  if (!wolfMoves || wolfMoves.length === 0) return board;

  let newBoard = board.map((r, rIdx) =>
    r.map((cell, cIdx) => {
      if (cell === CELL_TYPES.WOLF) {
        return CELL_TYPES.EMPTY;
      }
      return cell;
    })
  );

  wolfMoves.forEach(({ wolfPos, direction }) => {
    const dir = DIRECTIONS[direction.toUpperCase()];
    if (!dir) return;

    const newRow = wolfPos.row + dir.row;
    const newCol = wolfPos.col + dir.col;

    if (isValidPosition(newRow, newCol, size)) {
      const targetCell = newBoard[newRow][newCol];
      // Wolves can only move to empty cells or rabbit (catch)
      if (targetCell === CELL_TYPES.EMPTY || targetCell === CELL_TYPES.RABBIT) {
        newBoard = newBoard.map((r, rIdx) =>
          r.map((cell, cIdx) => {
            if (rIdx === newRow && cIdx === newCol) {
              return CELL_TYPES.WOLF;
            }
            return cell;
          })
        );
      }
    }
  });

  return newBoard;
};

const checkCollisions = (board, movedEntityType, previousBoard = null) => {
  const rabbitPos = findEntityPosition(board, CELL_TYPES.RABBIT);
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);

  // Check if wolf caught rabbit (same coordinates)
  // When a wolf moves onto rabbit, rabbit is overwritten, so check if rabbit is missing
  // and there's a wolf where rabbit should be
  if (movedEntityType === 'wolf' && previousBoard) {
    const previousRabbitPos = findEntityPosition(previousBoard, CELL_TYPES.RABBIT);
    if (previousRabbitPos) {
      const wolfOnRabbitCell = wolfPositions.some(
        ({ row, col }) => row === previousRabbitPos.row && col === previousRabbitPos.col
      );
      if (wolfOnRabbitCell && !rabbitPos) {
        return { board, message: 'Wolf caught rabbit', rabbitCaught: true };
      }
    }
  }

  // Also check if wolf and rabbit are on same cell (if rabbit still exists)
  if (movedEntityType === 'wolf' && rabbitPos) {
    const wolfCaughtRabbit = wolfPositions.some(
      ({ row, col }) => row === rabbitPos.row && col === rabbitPos.col
    );
    if (wolfCaughtRabbit) {
      return { board, message: 'Wolf caught rabbit', rabbitCaught: true };
    }
  }

  if (!rabbitPos) {
    return { board, message: 'Rabbit died' };
  }

  // Check if rabbit is on prohibition (teleport)
  if (board[rabbitPos.row][rabbitPos.col] === CELL_TYPES.PROHIBITION) {
    const newBoard = board.map((r, rIdx) =>
      r.map((cell, cIdx) => {
        // Remove rabbit from prohibition
        if (rIdx === rabbitPos.row && cIdx === rabbitPos.col) {
          return CELL_TYPES.PROHIBITION;
        }
        // Place rabbit at first cell (0,0) if empty or house
        if (rIdx === 0 && cIdx === 0) {
          return cell === CELL_TYPES.HOUSE ? CELL_TYPES.HOUSE : CELL_TYPES.RABBIT;
        }
        return cell;
      })
    );
    return { board: newBoard, message: 'Rabbit teleported' };
  }

  // Check if wolf hit prohibition (die)
  const deadWolfs = wolfPositions.filter(
    ({ row, col }) => board[row][col] === CELL_TYPES.PROHIBITION
  );

  if (deadWolfs.length > 0) {
    const newBoard = board.map((r, rIdx) =>
      r.map((cell, cIdx) => {
        const isDeadWolf = deadWolfs.some(
          ({ row, col }) => row === rIdx && col === cIdx
        );
        if (isDeadWolf) {
          return CELL_TYPES.PROHIBITION;
        }
        return cell;
      })
    );
    return { board: newBoard, message: `${deadWolfs.length} wolf(s) died` };
  }

  return { board, message: null };
};

module.exports = {
  moveEntity,
  moveWolfsIndividually,
  checkCollisions,
  DIRECTIONS,
  findEntityPosition,
  findAllEntityPositions,
};

