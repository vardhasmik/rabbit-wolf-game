const MAX_BOARD_SIZE = 15;
const INPUT_SIZE = MAX_BOARD_SIZE * MAX_BOARD_SIZE + 1 + 4; // +4 for safety features
const OUTPUT_SIZE = 4;
const HIDDEN_LAYERS = [128, 64, 32];

let model = null;
let isTraining = false;
let trainingStats = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
};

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
        units: HIDDEN_LAYERS[2],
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
  const CELL_TYPES = {
    EMPTY: 'empty',
    RABBIT: 'rabbit',
    WOLF: 'wolf',
    HOUSE: 'house',
    PROHIBITION: 'prohibition',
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

  const rabbitPos = findEntityPosition(board, CELL_TYPES.RABBIT);
  const wolfPositions = findAllEntityPositions(board, CELL_TYPES.WOLF);
  const housePos = { row: 0, col: 0 };

  // Helper for safety checks
  const isSafe = (r, c) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return 0; // Wall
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

  // Add metadata: normalized board size
  const normalizedSize = size / MAX_BOARD_SIZE;
  features.push(normalizedSize);

  // Pad to exact INPUT_SIZE if needed
  while (features.length < INPUT_SIZE) {
    features.push(0);
  }
  return features.slice(0, INPUT_SIZE);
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
    const features = boardToFeatures(board, size);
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

const loadModel = async () => {
  try {
    const modelPath = '/models/rabbit-model/model.json';
    model = await tf.loadLayersModel(modelPath);
    console.log('Model loaded successfully');
    return model;
  } catch (error) {
    console.log('Model not found, creating new model:', error.message);
    model = createModel();
    return model;
  }
};

const updateTrainingStats = (winner) => {
  trainingStats.gamesPlayed++;
  if (winner === 'rabbit') {
    trainingStats.wins++;
  } else {
    trainingStats.losses++;
  }

  const winRate = trainingStats.gamesPlayed > 0
    ? (trainingStats.wins / trainingStats.gamesPlayed * 100).toFixed(2)
    : 0;

  const statsElement = document.getElementById('trainingStats');
  if (statsElement) {
    statsElement.style.display = 'block';
    document.getElementById('gamesPlayed').textContent = trainingStats.gamesPlayed;
    document.getElementById('wins').textContent = trainingStats.wins;
    document.getElementById('winRate').textContent = winRate + '%';
  }

  return trainingStats;
};

const resetTrainingStats = () => {
  trainingStats = {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
  };
  const statsElement = document.getElementById('trainingStats');
  if (statsElement) {
    statsElement.style.display = 'none';
  }
};

window.mlModule = {
  loadModel,
  predictMove,
  updateTrainingStats,
  resetTrainingStats,
  getModel: () => model,
  isTraining: () => isTraining,
  setTraining: (value) => { isTraining = value; },
};

