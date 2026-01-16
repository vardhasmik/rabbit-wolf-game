# Rabbit & Wolf Game

A multiplayer browser-based game built with Express.js and Socket.IO. Control the rabbit and try to reach the house while avoiding the wolves!

## Features

- 🐰 **Rabbit** - Controlled by player using arrow keys
- 🐺 **Wolves** - AI-controlled enemies that chase the rabbit
- 🏠 **Rabbit House** - The goal! Reach it to win
- ⚠️ **Prohibitions** - Dangerous obstacles that kill entities
- 📊 **Score System** - Track wins for each player
- 🎮 **Multiplayer** - Multiple players can join and play
- 📐 **Resizable Board** - Customize board size from 5x5 to 15x15

## Game Rules

1. Use arrow keys to move the rabbit
2. Reach the house (🏠) at the top-left corner to win
3. Avoid prohibitions (⚠️) - they kill you!
4. If rabbit hits a prohibition, it teleports to the first cell (0,0)
5. If a wolf hits a prohibition, it dies
6. Wolves will chase and try to catch the rabbit
7. If a wolf catches the rabbit (adjacent), wolves win

## Installation

```bash
npm install
```

## Running the Game

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The game will be available at `http://localhost:3000`

## How to Play

1. Open `http://localhost:3000` in your browser
2. Enter your name and click "Join Game"
3. Set your preferred board size (5-15)
4. Click "Start Game"
5. Use arrow keys (↑ ↓ ← →) to move the rabbit
6. Try to reach the house while avoiding wolves and prohibitions!

## Project Structure

```
src/
├── server.js              # Express server setup
├── routes/
│   └── index.js          # Route handlers
├── sockets/
│   ├── index.js          # Socket.IO initialization
│   ├── connections.js    # Connection handlers
│   ├── game-events.js    # Game control events
│   └── player-events.js  # Player action events
├── game/
│   ├── game-manager.js   # Game state management
│   ├── state.js          # State creation/updates
│   ├── board.js          # Board generation
│   ├── movement.js       # Movement logic
│   ├── win-conditions.js # Win/lose detection
│   └── ai.js             # Wolf AI
├── ml/
│   ├── neural-network.js  # Neural network model
│   ├── self-play.js      # Self-play game simulation
│   ├── training.js       # Training logic
│   └── index.js          # ML module exports
├── scripts/
│   └── train.js          # Training script
└── utils/
    └── math.js           # Utility functions

public/
├── index.html            # Game UI
├── styles.css            # Styling
└── game.js               # Client-side game logic
```

## Machine Learning & Training

The game includes a neural network training system that allows the AI to learn from self-play and achieve >50% win rate.

### Training the Neural Network

To train the neural network:

```bash
npm run train
```

This will:
1. Play multiple games automatically (self-play)
2. Collect training data from game outcomes
3. Train a neural network using TensorFlow.js
4. Iteratively improve until win rate exceeds 50%
5. Save the trained model to `models/rabbit-model.json`

The training process:
- Plays games with the current model
- Plays random games for exploration
- Collects game history with rewards (winning moves get positive rewards)
- Trains the model on collected data
- Repeats until target win rate is achieved

### Using the Trained Model

The trained model can be used to make AI moves in the game. The model analyzes the board state and predicts the best move direction.

### ML Architecture

- **Neural Network**: Multi-layer perceptron with ReLU activations
- **Input**: Board state features (25 features for 5x5 board)
- **Output**: Probability distribution over 4 directions (UP, DOWN, LEFT, RIGHT)
- **Training**: Supervised learning with reward-weighted examples

## Technologies

- **Express.js** - Web server
- **Socket.IO** - Real-time communication
- **TensorFlow.js** - Neural network training and inference
- **Vanilla JavaScript** - Client-side logic
- **HTML/CSS** - UI and styling

## License

ISC
