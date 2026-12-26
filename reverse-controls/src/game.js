/**
 * Core game state, update, and rendering logic.
 */
export class Game {
  constructor(width, height, input, ui = {}) {
    this.width = width;
    this.height = height;
    this.input = input;
    this.ui = ui;

    this.groundHeight = 64;
    this.platforms = [
      { x: 0, y: height - this.groundHeight, width: width, height: this.groundHeight, isGround: true },
      { x: 140, y: height - 150, width: 170, height: 18 },
      { x: 390, y: height - 220, width: 180, height: 18 },
      { x: 650, y: height - 160, width: 170, height: 18 },
      { x: 240, y: height - 320, width: 150, height: 18 },
      { x: 540, y: height - 340, width: 160, height: 18 },
    ];

    this.hazards = [
      // Ground danger zones
      { x: 260, y: height - this.groundHeight - 14, width: 72, height: 14 },
      { x: 610, y: height - this.groundHeight - 14, width: 84, height: 14 },
      // Platform spikes
      { x: 465, y: height - 220 - 14, width: 36, height: 14 },
      { x: 605, y: height - 340 - 14, width: 36, height: 14 },
    ];

    this.stars = Array.from({ length: 45 }, (_, i) => ({
      x: (i * 197) % width,
      y: (i * 89) % (height - 180),
      radius: (i % 3) * 0.6 + 0.8,
      alpha: (i % 4) * 0.15 + 0.35,
    }));

    this.reset();
  }

  reset() {
    this.score = 0;
    this.scoreFloat = 0;
    this.elapsedTime = 0;
    this.isRunning = true;
    this.input.reversed = false;
    this.inversionInterval = 6;
    this.inversionTimer = this.inversionInterval;
    this.transitionFlash = 0;

    this.player = {
      x: 80,
      y: this.height - this.groundHeight - 40,
      width: 32,
      height: 40,
      vx: 0,
      vy: 0,
      speed: 260,
      jumpForce: 540,
      gravity: 1100,
      maxFallSpeed: 750,
      onGround: true,
      facing: 1,
      color: '#4ade80',
    };

    // Keep player within vertical canvas bounds
    if (this.player.y < 0) {
      this.player.y = 0;
      if (this.player.vy < 0) this.player.vy = 0;
    } else if (this.player.y + this.player.height > this.height) {
      this.player.y = this.height - this.player.height;
      this.player.vy = 0;
      this.player.onGround = true;
    }

    // Score based on survival (2x during reversed controls) and active movement
    const survivalRate = this.input.reversed ? 20 : 10;
    const movementBonus = Math.abs(this.player.vx) * deltaTime * 0.05;
    this.scoreFloat += survivalRate * deltaTime + movementBonus;
    this.score = Math.floor(this.scoreFloat);

    // Check hazard collisions
    if (this.checkHazardCollisions()) {
      this.isRunning = false;
    }

    this.syncUI();
  }

  checkHazardCollisions() {
    const padX = 4;
    const padY = 3;
    for (const hazard of this.hazards) {
      const hitbox = {
        x: hazard.x + padX,
        y: hazard.y + padY,
        width: hazard.width - padX * 2,
        height: hazard.height - padY,
      };
      if (this.intersects(this.player, hitbox)) {
        return true;
      }
    }
    return false;
  }

  update(deltaTime) {
    if (!this.isRunning) return;

    this.elapsedTime += deltaTime;

    // Periodic control inversion timer
    this.inversionTimer -= deltaTime;
    if (this.inversionTimer <= 0) {
      const wasReversed = this.input.reversed;
      this.input.reversed = !this.input.reversed;
      this.inversionTimer += this.inversionInterval;
      this.transitionFlash = 0.35;

      // Bonus for surviving a full reversed-controls challenge
      if (wasReversed) {
        this.scoreFloat += 50;
      }
    }

    if (this.transitionFlash > 0) {
      this.transitionFlash = Math.max(0, this.transitionFlash - deltaTime);
    }

    const { x } = this.input.getMovementVector();
    if (x !== 0) {
      this.player.facing = x > 0 ? 1 : -1;
    }

    // Smooth horizontal acceleration and deceleration
    const targetVx = x * this.player.speed;
    const accel = x !== 0 ? 14 : 10;
    this.player.vx += (targetVx - this.player.vx) * Math.min(1, accel * deltaTime);
    if (Math.abs(this.player.vx) < 1 && x === 0) {
      this.player.vx = 0;
    }

    this.player.x += this.player.vx * deltaTime;

    // Horizontal collision with solid platforms
    for (const platform of this.platforms) {
      if (this.intersects(this.player, platform)) {
        if (this.player.vx > 0) {
          this.player.x = platform.x - this.player.width;
          this.player.vx = 0;
        } else if (this.player.vx < 0) {
          this.player.x = platform.x + platform.width;
          this.player.vx = 0;
        }
      }
    }

    // Keep player within horizontal canvas bounds
    if (this.player.x < 0) {
      this.player.x = 0;
      this.player.vx = 0;
    } else if (this.player.x + this.player.width > this.width) {
      this.player.x = this.width - this.player.width;
      this.player.vx = 0;
    }

    // Jump when on ground
    const wantsJump =
      this.input.keys.has('Space') ||
      this.input.keys.has('KeyW') ||
      this.input.keys.has('ArrowUp');
    if (wantsJump && this.player.onGround) {
      this.player.vy = -this.player.jumpForce;
      this.player.onGround = false;
    } else if (!wantsJump && this.player.vy < -120) {
      // Variable jump height when releasing jump key early
      this.player.vy *= 0.6;
    }

    // Apply gravity and vertical movement (clamped to terminal velocity)
    this.player.vy = Math.min(
      this.player.maxFallSpeed,
      this.player.vy + this.player.gravity * deltaTime
    );
    this.player.y += this.player.vy * deltaTime;
    this.player.onGround = false;

    // Vertical collision with solid platforms (landing & ceiling)
    for (const platform of this.platforms) {
      if (this.intersects(this.player, platform)) {
        if (this.player.vy >= 0) {
          this.player.y = platform.y - this.player.height;
          this.player.vy = 0;
          this.player.onGround = true;
        } else if (this.player.vy < 0) {
          this.player.y = platform.y + platform.height;
          this.player.vy = 0;
        }
      }
    }

    // Keep player within vertical canvas bounds
    if (this.player.y < 0) {
      this.player.y = 0;
      if (this.player.vy < 0) this.player.vy = 0;
    } else if (this.player.y + this.player.height > this.height) {
      this.player.y = this.height - this.player.height;
      this.player.vy = 0;
      this.player.onGround = true;
    }

    // Score based on survival (2x during reversed controls) and active movement
    const survivalRate = this.input.reversed ? 20 : 10;
    const movementBonus = Math.abs(this.player.vx) * deltaTime * 0.05;
    this.scoreFloat += survivalRate * deltaTime + movementBonus;
    this.score = Math.floor(this.scoreFloat);

    // Check hazard collisions
    if (this.checkHazardCollisions()) {
      this.isRunning = false;
    }

    this.syncUI();
  }

  checkHazardCollisions() {
    const padX = 4;
    const padY = 3;
    for (const hazard of this.hazards) {
      const hitbox = {
        x: hazard.x + padX,
        y: hazard.y + padY,
        width: hazard.width - padX * 2,
        height: hazard.height - padY,
      };
      if (this.intersects(this.player, hitbox)) {
        return true;
      }
    }
    return false;
  }

  intersects(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  syncUI() {
    if (this.ui.controlMode) {
      this.ui.controlMode.textContent = this.input.reversed ? 'REVERSED' : 'NORMAL';
      this.ui.controlMode.style.color = this.input.reversed ? '#f43f5e' : '#38bdf8';
    }
    if (this.ui.statusPill) {
      this.ui.statusPill.classList.toggle('reversed', this.input.reversed);
    }
    if (this.ui.score) {
      this.ui.score.textContent = String(this.score);
    }
    if (this.ui.timer) {
      const totalSeconds = Math.floor(this.elapsedTime);
      const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
      const secs = String(totalSeconds % 60).padStart(2, '0');
      this.ui.timer.textContent = `${mins}:${secs}`;
    }
  }

  render(ctx) {
    this.drawBackground(ctx);
    this.drawPlatforms(ctx);
    this.drawHazards(ctx);
    this.drawPlayer(ctx);
    this.drawInversionBanner(ctx);

    if (this.transitionFlash > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${this.transitionFlash * 0.25})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (!this.isRunning) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', this.width / 2, this.height / 2 - 10);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`Final Score: ${this.score} — Click Restart to play again`, this.width / 2, this.height / 2 + 24);
    }
  }

  drawHazards(ctx) {
    for (const hazard of this.hazards) {
      const spikeWidth = 12;
      const count = Math.floor(hazard.width / spikeWidth);

      ctx.fillStyle = '#f43f5e';
      for (let i = 0; i < count; i++) {
        const sx = hazard.x + i * spikeWidth;
        ctx.beginPath();
        ctx.moveTo(sx, hazard.y + hazard.height);
        ctx.lineTo(sx + spikeWidth / 2, hazard.y);
        ctx.lineTo(sx + spikeWidth, hazard.y + hazard.height);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  drawInversionBanner(ctx) {
    const isWarning = this.inversionTimer <= 2.0;
    const nextMode = this.input.reversed ? 'NORMAL' : 'REVERSED';

    ctx.save();
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';

    if (isWarning) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.95)';
      ctx.fillText(
        `⚠ Controls flipping to ${nextMode} in ${this.inversionTimer.toFixed(1)}s!`,
        this.width / 2,
        28
      );
    } else if (this.input.reversed) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.95)';
      ctx.fillText(
        `CONTROLS REVERSED (LEFT ↔ RIGHT) • Normal in ${this.inversionTimer.toFixed(1)}s`,
        this.width / 2,
        28
      );
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
      ctx.fillText(
        `Next inversion in ${this.inversionTimer.toFixed(1)}s`,
        this.width / 2,
        28
      );
    }

    ctx.restore();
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
    const { x, y, width, height, color, facing } = this.player;

    // Body
    ctx.fillStyle = color;
    ctx.fillRect(x, y + 4, width, height - 8);

    // Top antenna/crest
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + width / 2 - 3, y, 6, 4);

    // Visor shifted toward facing direction
    const visorWidth = width - 12;
    const visorX = facing > 0 ? x + 9 : x + 3;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(visorX, y + 10, visorWidth, 9);

    // Glowing eye inside visor
    const eyeX = facing > 0 ? visorX + visorWidth - 6 : visorX + 2;
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(eyeX, y + 13, 4, 4);

    // Feet
    ctx.fillStyle = '#166534';
    ctx.fillRect(x + 3, y + height - 4, 10, 4);
    ctx.fillRect(x + width - 13, y + height - 4, 10, 4);
  }
}
