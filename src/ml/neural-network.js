const tf = require('@tensorflow/tfjs');

const MAX_BOARD_SIZE = 15;
const INPUT_SIZE = MAX_BOARD_SIZE * MAX_BOARD_SIZE + 1 + 4; // +4 for safety features (UP, DOWN, LEFT, RIGHT)
const OUTPUT_SIZE = 4; // 4 directions: UP, DOWN, LEFT, RIGHT
const HIDDEN_LAYERS = [128, 64, 32];

const createModel = () => {
  const model = tf.sequential({
    layers: [
      tf.layers.dense({
        inputShape: [INPUT_SIZE],
        units: HIDDEN_LAYERS[0],
        activation: 'relu',
      }),
      tf.layers.dense({
        units: HIDDEN_LAYERS[1],
        activation: 'relu',
      }),
      tf.layers.dense({
        units: OUTPUT_SIZE,
        activation: 'softmax',
      }),
    ],
  });

  model.compile({
    optimizer: 'adam',
    loss: 'categoricalCrossentropy',
    metrics: ['accuracy'],
  });

  return model;
};

const boardToFeatures = (board, size) => {
  const features = [];
  const { CELL_TYPES } = require('../game/board');
  const { findEntityPosition, findAllEntityPositions } = require('../game/movement');

  const rabbitPos = findEntityPosition(board, CELL_TYPES.RABBIT);
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);
  const housePos = { row: 0, col: 0 };

  // Helper for safety checks
  const isSafe = (r, c) => {
    // Out of bounds is safe-ish (no move) or bad? 
    // Actually out of bounds move does nothing (waste of turn), but staying still might be death if wolf is coming.
    // But let's check for Wolf or Prohibition.
    if (r < 0 || r >= size || c < 0 || c >= size) return 0; // Wall (neutral/bad)
    const cell = board[r][c];
    if (cell === CELL_TYPES.WOLF || cell === CELL_TYPES.PROHIBITION) return -1; // DEADLY
    if (cell === CELL_TYPES.HOUSE) return 1; // WIN
    return 0; // Empty
  };

  // Add safety features for 4 directions: UP, DOWN, LEFT, RIGHT
  if (rabbitPos) {
    features.push(isSafe(rabbitPos.row - 1, rabbitPos.col)); // UP
    features.push(isSafe(rabbitPos.row + 1, rabbitPos.col)); // DOWN
    features.push(isSafe(rabbitPos.row, rabbitPos.col - 1)); // LEFT
    features.push(isSafe(rabbitPos.row, rabbitPos.col + 1)); // RIGHT
  } else {
    features.push(0, 0, 0, 0);
  }

  // Normalize board to MAX_BOARD_SIZE x MAX_BOARD_SIZE
  for (let row = 0; row < MAX_BOARD_SIZE; row++) {
    for (let col = 0; col < MAX_BOARD_SIZE; col++) {
      let feature = 0;

      // If within actual board bounds, get cell value
      if (row < size && col < size) {
        const cell = board[row][col];

        if (cell === CELL_TYPES.RABBIT) {
          feature = 1;
        } else if (cell === CELL_TYPES.WOLF) {
          feature = -1;
        } else if (cell === CELL_TYPES.HOUSE) {
          feature = 2;
        } else if (cell === CELL_TYPES.PROHIBITION) {
          feature = -2;
        }

        // Add distance features (normalized)
        if (rabbitPos) {
          const distToHouse = Math.abs(row - housePos.row) + Math.abs(col - housePos.col);
          const minDistToWolf = wolfPositions.length > 0
            ? Math.min(...wolfPositions.map(w => Math.abs(row - w.row) + Math.abs(col - w.col)))
            : MAX_BOARD_SIZE * 2;

          feature += (MAX_BOARD_SIZE - distToHouse) / MAX_BOARD_SIZE * 0.1;
          feature -= (MAX_BOARD_SIZE - minDistToWolf) / MAX_BOARD_SIZE * 0.1;
        }
      }
      // Outside board bounds: feature remains 0

      features.push(feature);
    }
  }

  // Add metadata features: board size, wolf count, prohibition count (normalized)
  const normalizedSize = size / MAX_BOARD_SIZE;
  features.push(normalizedSize);

  // Pad to exact INPUT_SIZE if needed
  while (features.length < INPUT_SIZE) {
    features.push(0);
  }
  return features.slice(0, INPUT_SIZE);
};

const directionToOutput = direction => {
  const dirMap = { UP: 0, DOWN: 1, LEFT: 2, RIGHT: 3 };
  const output = [0, 0, 0, 0];
  output[dirMap[direction.toUpperCase()] || 0] = 1;
  return output;
};

const outputToDirection = output => {
  const directions = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
  const maxIndex = output.indexOf(Math.max(...output));
  return directions[maxIndex];
};

const predictMove = (model, board, size) => {
  if (!model) {
    return null;
  }

  try {
    const features = boardToFeatures(board, size || board.length);
    const input = tf.tensor2d([features]);
    const prediction = model.predict(input);
    const output = Array.from(prediction.dataSync());
    input.dispose();
    prediction.dispose();
    return outputToDirection(output);
  } catch (error) {
    console.error('Prediction error:', error);
    return null;
  }
};


module.exports = {
  createModel,
  boardToFeatures,
  directionToOutput,
  outputToDirection,
  predictMove,
  INPUT_SIZE,
  OUTPUT_SIZE,
};

