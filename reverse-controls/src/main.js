import { InputHandler } from './input.js';
import { Game } from './game.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const ui = {
  statusPill: document.getElementById('status'),
  controlMode: document.getElementById('control-mode'),
  level: document.getElementById('level'),
  health: document.getElementById('health'),
  score: document.getElementById('score'),
  timer: document.getElementById('timer'),
  restartBtn: document.getElementById('restart-btn'),
};

const input = new InputHandler();
const game = new Game(canvas.width, canvas.height, input, ui);

if (ui.restartBtn) {
  ui.restartBtn.addEventListener('click', () => game.reset());
}

let lastTime = 0;

function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;

  game.update(deltaTime);
  game.render(ctx);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
