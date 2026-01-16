const { randomInt } = require('../utils/math');

const CELL_TYPES = {
  EMPTY: 'empty',
  RABBIT: 'rabbit',
  WOLF: 'wolf',
  HOUSE: 'house',
  PROHIBITION: 'prohibition',
};

const DEFAULT_WOLF_COUNT = 3;
const DEFAULT_PROHIBITION_COUNT = 2;

const getRandomEmptyCell = (board, size) => {
  const emptyCells = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (board[row][col] === CELL_TYPES.EMPTY) {
        emptyCells.push({ row, col });
      }
    }
  }
  return emptyCells[randomInt(0, emptyCells.length - 1)];
};

const placeEntity = (board, row, col, entityType) => {
  const newBoard = board.map((r, rIdx) =>
    r.map((cell, cIdx) => {
      if (rIdx === row && cIdx === col) {
        return entityType;
      }
      return cell;
    })
  );
  return newBoard;
};

const createEmptyBoard = size => {
  return Array(size)
    .fill(null)
    .map(() => Array(size).fill(CELL_TYPES.EMPTY));
};

const createInitialBoard = (size, wolfCount = DEFAULT_WOLF_COUNT, prohibitionCount = DEFAULT_PROHIBITION_COUNT) => {
  let board = createEmptyBoard(size);

  // Place rabbit house (top-left corner)
  board = placeEntity(board, 0, 0, CELL_TYPES.HOUSE);

  // Place rabbit (bottom-right corner)
  board = placeEntity(board, size - 1, size - 1, CELL_TYPES.RABBIT);

  // Validate and set safe counts
  const validWolfCount = (wolfCount && !isNaN(wolfCount) && wolfCount > 0) ? wolfCount : DEFAULT_WOLF_COUNT;
  const validProhibitionCount = (prohibitionCount && !isNaN(prohibitionCount) && prohibitionCount >= 0) ? prohibitionCount : DEFAULT_PROHIBITION_COUNT;

  // Place wolfs
  const safeWolfCount = Math.max(0, Math.min(validWolfCount, size * size - 3));
  for (let i = 0; i < safeWolfCount; i++) {
    const cell = getRandomEmptyCell(board, size);
    if (cell) {
      board = placeEntity(board, cell.row, cell.col, CELL_TYPES.WOLF);
    }
  }

  // Place prohibitions
  const safeProhibitionCount = Math.max(0, Math.min(validProhibitionCount, size * size - 3 - safeWolfCount));
  for (let i = 0; i < safeProhibitionCount; i++) {
    const cell = getRandomEmptyCell(board, size);
    if (cell) {
      board = placeEntity(board, cell.row, cell.col, CELL_TYPES.PROHIBITION);
    }
  }

  return board;
};

module.exports = {
  createEmptyBoard,
  createInitialBoard,
  placeEntity,
  getRandomEmptyCell,
  CELL_TYPES,
  DEFAULT_WOLF_COUNT,
  DEFAULT_PROHIBITION_COUNT,
};

