const tf = require('@tensorflow/tfjs');
const { createModel, boardToFeatures, directionToOutput } = require('./neural-network');
const { playMultipleGames } = require('./self-play');
const fs = require('fs');
const path = require('path');

const MODEL_PATH = path.join(__dirname, '../../models/rabbit-model');
const MODELS_DIR = path.join(__dirname, '../../models');

const ensureModelsDir = () => {
  if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }
};

const prepareTrainingData = gameResults => {
  const features = [];
  const labels = [];

  // Only learn from winning games!
  const winningGames = gameResults.filter(g => g.reward > 0 || g.winner === 'rabbit');

  winningGames.forEach(game => {
    const boardSize = (game.config && game.config.boardSize) || 5;
    game.history.forEach((entry, index) => {
      const feature = boardToFeatures(entry.board, boardSize);
      const label = directionToOutput(entry.direction);

      // Add to training set
      features.push(feature);
      labels.push(label);

      // Minimal data augmentation (optional, maybe flip board later)
    });
  });

  if (features.length === 0) {
    return null;
  }

  return {
    features: tf.tensor2d(features),
    labels: tf.tensor2d(labels),
  };
};

const trainModel = async (model, trainingData, epochs = 10) => {
  const { features, labels } = trainingData;

  await model.fit(features, labels, {
    epochs,
    batchSize: 32,
    validationSplit: 0.2,
    shuffle: true,
  });

  features.dispose();
  labels.dispose();
};

const saveModel = async model => {
  ensureModelsDir();
  try {
    const modelDir = MODEL_PATH.replace('.json', '');
    if (!fs.existsSync(modelDir)) {
      fs.mkdirSync(modelDir, { recursive: true });
    }

    // Custom save handler for Node.js without tfjs-node
    const saveHandler = tf.io.withSaveHandler(async (artifacts) => {
      // Save model topology (JSON)
      if (artifacts.modelTopology) {
        const modelTopologyPath = path.join(modelDir, 'model.json');
        const weightDataPath = path.join(modelDir, 'weights.bin');

        // Update weights manifest to point to local weights file
        const weightsManifest = [{
          paths: ['./weights.bin'],
          weights: artifacts.weightSpecs
        }];

        const modelJSON = {
          modelTopology: artifacts.modelTopology,
          format: artifacts.format,
          generatedBy: artifacts.generatedBy,
          convertedBy: artifacts.convertedBy,
          weightsManifest: weightsManifest
        };

        fs.writeFileSync(modelTopologyPath, JSON.stringify(modelJSON, null, 2));
      }

      // Save weights (Binary)
      if (artifacts.weightData) {
        const weightDataPath = path.join(modelDir, 'weights.bin');
        // weightData is an ArrayBuffer, need to convert to Buffer for fs.writeFileSync
        const weightBuffer = Buffer.from(artifacts.weightData);
        fs.writeFileSync(weightDataPath, weightBuffer);
      }

      return {
        modelArtifactsInfo: {
          dateSaved: new Date(),
          modelTopologyType: 'JSON',
          weightDataBytes: artifacts.weightData ? artifacts.weightData.byteLength : 0
        }
      };
    });

    await model.save(saveHandler);
    // Also save as file:// for future if we switch to tfjs-node, but right now this is custom
    // console.log(`Model saved to ${modelDir}`);
  } catch (error) {
    console.error('Error saving model:', error.message);
  }
};

const loadModel = async () => {
  ensureModelsDir();
  try {
    const modelDir = MODEL_PATH.replace('.json', '');
    if (fs.existsSync(modelDir) && fs.existsSync(`${modelDir}/model.json`)) {
      return await tf.loadLayersModel(`file://${modelDir}/model.json`);
    }
  } catch (error) {
    console.error('Error loading model:', error.message);
  }
  return null;
};

const train = async (totalGames = 10000, batchSize = 10000, saveInterval = 50000) => {
  let model = await loadModel();
  if (!model) {
    console.log('Creating new model...');
    model = createModel();
  } else {
    console.log('Loaded existing model...');
  }

  let totalPlayed = 0;
  let totalWins = 0;
  let allGameResults = [];

  console.log(`\n=== Starting Training: ${totalGames.toLocaleString()} games ===`);
  console.log(`Batch size: ${batchSize.toLocaleString()}, Save interval: ${saveInterval.toLocaleString()}\n`);

  while (totalPlayed < totalGames) {
    const gamesToPlay = Math.min(batchSize, totalGames - totalPlayed);
    const iteration = Math.floor(totalPlayed / batchSize) + 1;

    // Calculate epsilon for exploration (linear decay from 1.0 to 0.1)
    const decayDuration = totalGames * 0.5; // Decay over first 50% of games
    let epsilon = 1.0 - (0.9 * (Math.min(totalPlayed, decayDuration) / decayDuration));
    epsilon = Math.max(0.1, epsilon); // Minimum epsilon 0.1

    console.log(`\n=== Batch ${iteration} (Epsilon: ${epsilon.toFixed(3)}) ===`);
    console.log(`Playing ${gamesToPlay.toLocaleString()} games (${totalPlayed.toLocaleString()}/${totalGames.toLocaleString()} total)...`);

    // Play games with current model (varying configurations) with epsilon-greedy exploration
    const gameResults = playMultipleGames(model, gamesToPlay, epsilon);
    allGameResults.push(...gameResults);

    // Calculate win rate for this batch
    const batchWins = gameResults.filter(r => r.winner === 'rabbit').length;
    const batchWinRate = batchWins / gameResults.length;
    totalWins += batchWins;
    totalPlayed += gamesToPlay;
    const overallWinRate = totalWins / totalPlayed;

    console.log(`Batch win rate: ${(batchWinRate * 100).toFixed(2)}% (${batchWins}/${gameResults.length})`);
    console.log(`Overall win rate: ${(overallWinRate * 100).toFixed(2)}% (${totalWins}/${totalPlayed})`);

    // Prepare training data from recent games (keep last N games for memory efficiency)
    const recentResults = allGameResults.slice(-batchSize * 2);
    console.log('Preparing training data...');
    const trainingData = prepareTrainingData(recentResults);

    if (trainingData) {
      // Train model
      console.log('Training model...');
      await trainModel(model, trainingData, 1);
    }

    // Save model periodically
    if (totalPlayed % saveInterval === 0 || totalPlayed >= totalGames) {
      console.log('Saving model...');
      await saveModel(model);
      console.log('Model saved.');
    }

    // Clear old results to save memory (keep last 2 batches)
    if (allGameResults.length > batchSize * 2) {
      allGameResults = allGameResults.slice(-batchSize * 2);
    }
  }

  const finalWinRate = totalWins / totalPlayed;
  console.log(`\n=== Training Complete ===`);
  console.log(`Total games: ${totalPlayed.toLocaleString()}`);
  console.log(`Total wins: ${totalWins.toLocaleString()}`);
  console.log(`Final win rate: ${(finalWinRate * 100).toFixed(2)}%`);

  await saveModel(model);
  return { model, winRate: finalWinRate, totalGames: totalPlayed, totalWins };
};

module.exports = {
  train,
  loadModel,
  saveModel,
  createModel,
};

