/**
 * Core game state, update, and rendering logic.
 */
export class Game {
  constructor(width, height, input, controlModeEl) {
    this.width = width;
    this.height = height;
    this.input = input;
    this.controlModeEl = controlModeEl;

    this.groundHeight = 64;
    this.platforms = [
      { x: 0, y: height - this.groundHeight, width: width, height: this.groundHeight, isGround: true },
      { x: 140, y: height - 150, width: 170, height: 18 },
      { x: 390, y: height - 220, width: 180, height: 18 },
      { x: 650, y: height - 160, width: 170, height: 18 },
      { x: 240, y: height - 320, width: 150, height: 18 },
      { x: 540, y: height - 340, width: 160, height: 18 },
    ];

    this.stars = Array.from({ length: 45 }, (_, i) => ({
      x: (i * 197) % width,
      y: (i * 89) % (height - 180),
      radius: (i % 3) * 0.6 + 0.8,
      alpha: (i % 4) * 0.15 + 0.35,
    }));

    this.player = {
      x: 80,
      y: height - this.groundHeight - 40,
      width: 32,
      height: 40,
      vx: 0,
      vy: 0,
      speed: 260,
      jumpForce: 460,
      gravity: 1100,
      onGround: true,
      color: '#4ade80',
    };
  }

  update(deltaTime) {
    const { x } = this.input.getMovementVector();
    this.player.vx = x * this.player.speed;
    this.player.x += this.player.vx * deltaTime;

    // Keep player within horizontal canvas bounds
    this.player.x = Math.max(0, Math.min(this.width - this.player.width, this.player.x));

    if (this.controlModeEl) {
      this.controlModeEl.textContent = this.input.reversed ? 'REVERSED' : 'NORMAL';
    }
  }

  render(ctx) {
    this.drawBackground(ctx);
    this.drawPlatforms(ctx);
    this.drawPlayer(ctx);
  }

  drawBackground(ctx) {
    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, this.height);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.6, '#1e1b4b');
    sky.addColorStop(1, '#312e81');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    // Stars
    for (const star of this.stars) {
      ctx.fillStyle = `rgba(248, 250, 252, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant moon
    ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.beginPath();
    ctx.arc(this.width - 130, 95, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
    ctx.beginPath();
    ctx.arc(this.width - 130, 95, 28, 0, Math.PI * 2);
    ctx.fill();

    // Distant mountain silhouettes
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(0, this.height - this.groundHeight);
    ctx.lineTo(140, this.height - 210);
    ctx.lineTo(310, this.height - this.groundHeight);
    ctx.lineTo(480, this.height - 250);
    ctx.lineTo(680, this.height - this.groundHeight);
    ctx.lineTo(830, this.height - 190);
    ctx.lineTo(this.width, this.height - this.groundHeight);
    ctx.closePath();
    ctx.fill();
  }

  drawPlatforms(ctx) {
    for (const platform of this.platforms) {
      if (platform.isGround) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Ground top trim
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(platform.x, platform.y, platform.width, 6);
      } else {
        // Floating platform body
        ctx.fillStyle = '#334155';
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

        // Top highlight
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(platform.x, platform.y, platform.width, 4);
      }
    }
  }

  drawPlayer(ctx) {
    const { x, y, width, height, color } = this.player;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);

    // Visor detail
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 6, y + 8, width - 12, 8);
  }
}
