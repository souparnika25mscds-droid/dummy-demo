import { InputHandler } from './input.js';
import { Game } from './game.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const controlModeEl = document.getElementById('control-mode');

const input = new InputHandler();
const game = new Game(canvas.width, canvas.height, input, controlModeEl);

let lastTime = 0;

function gameLoop(timestamp) {
  const deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  game.update(deltaTime);
  game.render(ctx);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
