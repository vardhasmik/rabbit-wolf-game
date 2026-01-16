const { findEntityPosition, findAllEntityPositions } = require('./movement');
const { CELL_TYPES } = require('./board');
const { randomInt } = require('../utils/math');

const DIRECTIONS = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

const calculateDistance = (pos1, pos2) => {
  return Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
};

const getBestDirection = (wolfPos, rabbitPos) => {
  const distances = DIRECTIONS.map(dir => {
    const newPos = getNewPosition(wolfPos, dir);
    const distance = calculateDistance(newPos, rabbitPos);
    return { dir, distance };
  });

  distances.sort((a, b) => a.distance - b.distance);
  const bestDistance = distances[0].distance;
  const bestDirections = distances.filter(d => d.distance === bestDistance);

  return bestDirections[randomInt(0, bestDirections.length - 1)].dir;
};

const getNewPosition = (pos, direction) => {
  const dirMap = {
    UP: { row: -1, col: 0 },
    DOWN: { row: 1, col: 0 },
    LEFT: { row: 0, col: -1 },
    RIGHT: { row: 0, col: 1 },
  };

  const dir = dirMap[direction];
  return {
    row: pos.row + dir.row,
    col: pos.col + dir.col,
  };
};

const getWolfMove = board => {
  const rabbitPos = findEntityPosition(board, CELL_TYPES.RABBIT);
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);

  if (!rabbitPos || wolfPositions.length === 0) {
    return DIRECTIONS[randomInt(0, DIRECTIONS.length - 1)];
  }

  // Use the closest wolf to determine direction
  const closestWolf = wolfPositions.reduce((closest, wolf) => {
    const closestDist = calculateDistance(closest, rabbitPos);
    const wolfDist = calculateDistance(wolf, rabbitPos);
    return wolfDist < closestDist ? wolf : closest;
  });

  return getBestDirection(closestWolf, rabbitPos);
};

const getIndividualWolfMoves = board => {
  const rabbitPos = findEntityPosition(board, CELL_TYPES.RABBIT);
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);

  if (!rabbitPos || wolfPositions.length === 0) {
    return [];
  }

  return wolfPositions.map(wolfPos => ({
    wolfPos,
    direction: getBestDirection(wolfPos, rabbitPos),
  }));
};

module.exports = { getWolfMove, getIndividualWolfMoves };

