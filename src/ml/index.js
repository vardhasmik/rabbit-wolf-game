const { train, loadModel } = require('./training');
const { predictMove } = require('./neural-network');

const getAIMove = async (board, size) => {
  const model = await loadModel();
  if (!model) {
    return null;
  }
  return predictMove(model, board, size);
};

module.exports = {
  train,
  loadModel,
  getAIMove,
};

