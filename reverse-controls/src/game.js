/**
 * Core game state, update, and rendering logic.
 */
export class Game {
  constructor(width, height, input, controlModeEl) {
    this.width = width;
    this.height = height;
    this.input = input;
    this.controlModeEl = controlModeEl;

    this.groundHeight = 60;
    this.platforms = [
      { x: 0, y: height - this.groundHeight, width: width, height: this.groundHeight, color: '#2d3748' },
      { x: 200, y: height - 160, width: 160, height: 18, color: '#4a5568' },
      { x: 520, y: height - 240, width: 180, height: 18, color: '#4a5568' },
    ];

    this.player = {
      x: 80,
      y: height - this.groundHeight - 40,
      width: 32,
      height: 40,
      speed: 240,
      color: '#4ade80',
    };
  }

  update(deltaTime) {
    const { x } = this.input.getMovementVector();
    this.player.x += x * this.player.speed * deltaTime;

    // Keep player within horizontal canvas bounds
    this.player.x = Math.max(0, Math.min(this.width - this.player.width, this.player.x));

    if (this.controlModeEl) {
      this.controlModeEl.textContent = this.input.reversed ? 'REVERSED' : 'NORMAL';
    }
  }

  render(ctx) {
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw platforms
    for (const platform of this.platforms) {
      ctx.fillStyle = platform.color;
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    }

    // Draw player
    ctx.fillStyle = this.player.color;
    ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
  }
}
