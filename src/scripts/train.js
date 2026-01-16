const { train } = require('../ml/training');

const runTraining = async () => {
  const args = process.argv.slice(2);
  const getArg = (flag, defaultVal) => {
    const index = args.indexOf(flag);
    return index !== -1 && args[index + 1] ? parseInt(args[index + 1], 10) : defaultVal;
  };

  const totalGames = getArg('--games', 10000);
  const batchSize = getArg('--batch', 10000);
  const saveInterval = getArg('--save', 50000);

  console.log('Starting neural network training...');
  console.log(`Configuration:
  - Total Games: ${totalGames.toLocaleString()}
  - Batch Size: ${batchSize.toLocaleString()}
  - Save Interval: ${saveInterval.toLocaleString()}
`);

  try {
    const result = await train(totalGames, batchSize, saveInterval);
    console.log('\nTraining completed!');
    console.log(`Final win rate: ${(result.winRate * 100).toFixed(2)}%`);
    console.log(`Total games played: ${result.totalGames.toLocaleString()}`);
    console.log(`Total wins: ${result.totalWins.toLocaleString()}`);
    process.exit(0);
  } catch (error) {
    console.error('Training error:', error);
    process.exit(1);
  }
};

runTraining();

