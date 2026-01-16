const socket = io();

const CELL_TYPES = {
  EMPTY: 'empty',
  RABBIT: 'rabbit',
  WOLF: 'wolf',
  HOUSE: 'house',
  PROHIBITION: 'prohibition',
};

const CELL_EMOJIS = {
  empty: '',
  rabbit: '🐰',
  wolf: '🐺',
  house: '🏠',
  prohibition: '⚠️',
};

let currentGameState = null;
let playerId = null;
let selfPlayInterval = null;
let isSelfPlaying = false;

const getElement = id => document.getElementById(id);
const getElements = className => document.getElementsByClassName(className);

const renderBoard = board => {
  const boardElement = getElement('gameBoard');
  const size = board.length;

  boardElement.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
  boardElement.innerHTML = '';

  board.forEach((row, rowIdx) => {
    row.forEach((cell, colIdx) => {
      const cellElement = document.createElement('div');
      cellElement.className = `cell ${cell}`;
      cellElement.textContent = CELL_EMOJIS[cell] || '';
      cellElement.setAttribute('data-row', rowIdx);
      cellElement.setAttribute('data-col', colIdx);
      boardElement.appendChild(cellElement);
    });
  });
};

const updateScores = scores => {
  const scoresElement = getElement('scores');
  if (!scores || Object.keys(scores).length === 0) {
    scoresElement.textContent = '';
    return;
  }

  const scoresList = Object.entries(scores)
    .map(([id, score]) => {
      const player = currentGameState?.players[id];
      const name = player?.name || `Player ${id.slice(0, 6)}`;
      return `${name}: ${score}`;
    })
    .join(' | ');

  scoresElement.textContent = `Scores: ${scoresList}`;
};

const updateStatus = status => {
  const statusElement = getElement('status');
  const statusMessages = {
    waiting: 'Waiting for players...',
    playing: 'Game in progress - Use arrow keys to move!',
    finished: 'Game Over!',
  };
  statusElement.textContent = statusMessages[status] || status;
};

const updateMessage = message => {
  const messageElement = getElement('message');
  messageElement.textContent = message || '';
};

const handleGameState = gameState => {
  currentGameState = gameState;
  renderBoard(gameState.board);
  updateScores(gameState.scores);
  updateStatus(gameState.status);
  
  if (gameState.wolfCount !== undefined) {
    getElement('wolfCount').value = gameState.wolfCount;
  }
  if (gameState.prohibitionCount !== undefined) {
    getElement('prohibitionCount').value = gameState.prohibitionCount;
  }
};

const handleKeyPress = event => {
  if (!currentGameState || currentGameState.status !== 'playing') {
    return;
  }

  const keyMap = {
    ArrowUp: 'UP',
    ArrowDown: 'DOWN',
    ArrowLeft: 'LEFT',
    ArrowRight: 'RIGHT',
  };

  const direction = keyMap[event.key];
  if (direction) {
    event.preventDefault();
    socket.emit('playerMove', { direction });
  }
};

const handleJoinGame = () => {
  const playerName = getElement('playerName').value.trim();
  if (!playerName) {
    alert('Please enter your name');
    return;
  }
  socket.emit('joinGame', { playerName });
  getElement('joinBtn').disabled = true;
  getElement('playerName').disabled = true;
};

const playAIGame = async () => {
  if (!window.mlModule || !window.mlModule.getModel()) {
    updateMessage('Loading AI model...');
    await window.mlModule.loadModel();
  }

  const model = window.mlModule.getModel();
  if (!model) {
    updateMessage('Failed to load AI model');
    return null;
  }

  socket.emit('startGame');
  
  return new Promise((resolve) => {
    let moveCount = 0;
    const maxMoves = 500;
    
    const checkGameState = () => {
      if (moveCount >= maxMoves) {
        resolve('timeout');
        return;
      }

      if (!currentGameState) {
        setTimeout(checkGameState, 100);
        return;
      }

      if (currentGameState.status === 'finished') {
        const winner = currentGameState.winner || 'wolfs';
        window.mlModule.updateTrainingStats(winner);
        resolve(winner);
        return;
      }

      if (currentGameState.status === 'playing') {
        const board = currentGameState.board;
        const direction = window.mlModule.predictMove(model, board, board.length);
        
        if (direction) {
          socket.emit('playerMove', { direction });
          moveCount++;
          setTimeout(checkGameState, 500);
        } else {
          setTimeout(checkGameState, 100);
        }
      } else {
        setTimeout(checkGameState, 100);
      }
    };

    setTimeout(checkGameState, 500);
  });
};

const startSelfPlay = async () => {
  if (isSelfPlaying) {
    return;
  }

  isSelfPlaying = true;
  getElement('startBtn').disabled = true;
  getElement('startBtn').textContent = 'Training...';
  window.mlModule.resetTrainingStats();
  updateMessage('Starting self-play training...');

  const targetWinRate = 0.5;
  const minGames = 10;
  let currentWinRate = 0;
  let gamesPlayed = 0;
  let wins = 0;

  while ((currentWinRate < targetWinRate || gamesPlayed < minGames) && isSelfPlaying) {
    const winner = await playAIGame();
    
    if (winner) {
      gamesPlayed++;
      if (winner === 'rabbit') {
        wins++;
      }
      currentWinRate = gamesPlayed > 0 ? wins / gamesPlayed : 0;

      updateMessage(
        `Training... Games: ${gamesPlayed}, Wins: ${wins}, Win Rate: ${(currentWinRate * 100).toFixed(2)}%`
      );

      if (currentWinRate >= targetWinRate && gamesPlayed >= minGames) {
        updateMessage(`🎉 Target achieved! Win rate: ${(currentWinRate * 100).toFixed(2)}% after ${gamesPlayed} games`);
        break;
      }
    }

    await new Promise(resolve => setTimeout(resolve, 300));
  }

  isSelfPlaying = false;
  getElement('startBtn').disabled = false;
  getElement('startBtn').textContent = 'Start Game';
};

const handleStartGame = async () => {
  updateMessage('');
  
  if (window.mlModule && window.mlModule.getModel()) {
    await startSelfPlay();
  } else {
    socket.emit('startGame');
  }
};

const handleResetGame = () => {
  // Stop self-play if running
  if (isSelfPlaying) {
    isSelfPlaying = false;
    getElement('startBtn').disabled = false;
    getElement('startBtn').textContent = 'Start Game';
  }

  const boardSize = parseInt(getElement('boardSize').value, 10) || 5;
  const wolfCount = parseInt(getElement('wolfCount').value, 10) || 3;
  const prohibitionCount = parseInt(getElement('prohibitionCount').value, 10) || 2;
  
  if (isNaN(boardSize) || isNaN(wolfCount) || isNaN(prohibitionCount)) {
    alert('Please enter valid numbers for all fields');
    return;
  }
  
  socket.emit('resetGame', { boardSize, wolfCount, prohibitionCount });
  getElement('joinBtn').disabled = false;
  getElement('playerName').disabled = false;
};

const initializeEventListeners = () => {
  getElement('joinBtn').addEventListener('click', handleJoinGame);
  getElement('startBtn').addEventListener('click', handleStartGame);
  getElement('resetBtn').addEventListener('click', handleResetGame);

  getElement('playerName').addEventListener('keypress', event => {
    if (event.key === 'Enter') {
      handleJoinGame();
    }
  });

  window.addEventListener('keydown', handleKeyPress);
};

const initializeSocketListeners = () => {
  socket.on('connect', () => {
    playerId = socket.id;
    console.log('Connected to server');
  });

  socket.on('gameState', handleGameState);

  socket.on('gameMessage', updateMessage);

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
  });
};

const init = async () => {
  initializeEventListeners();
  initializeSocketListeners();
  socket.emit('getGameState');
  
  if (window.mlModule) {
    updateMessage('Loading AI model...');
    await window.mlModule.loadModel();
    updateMessage('');
  }
};

init();

