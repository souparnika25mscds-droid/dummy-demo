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
    this.difficulty = 1;
    this.level = 1;
    this.maxHealth = 3;
    this.health = this.maxHealth;
    this.invulnerableTimer = 0;
    this.isRunning = true;
    this.isVictory = false;
    this.pendingNextLevel = false;
    this.input.reversed = false;
    this.transitionFlash = 0;

    this.loadLevel(1);
    this.syncUI();
  }

  loadLevel(level) {
    this.level = level;
    const h = this.height;
    const w = this.width;

    if (level === 1) {
      this.inversionInterval = 6;
      this.inversionTimer = this.inversionInterval;
      this.platforms = [
        { x: 0, y: h - this.groundHeight, width: w, height: this.groundHeight, isGround: true },
        { x: 140, y: h - 150, width: 170, height: 18 },
        { x: 390, y: h - 220, width: 180, height: 18 },
        { x: 650, y: h - 160, width: 170, height: 18 },
        { x: 240, y: h - 320, width: 150, height: 18 },
        { x: 540, y: h - 340, width: 160, height: 18 },
      ];
      this.hazards = [
        { x: 260, y: h - this.groundHeight - 14, width: 72, height: 14 },
        { x: 610, y: h - this.groundHeight - 14, width: 84, height: 14 },
        { x: 465, y: h - 220 - 14, width: 36, height: 14 },
        { x: 605, y: h - 340 - 14, width: 36, height: 14 },
      ];
      this.movingHazards = [
        { x: 340, y: h - this.groundHeight - 28, width: 24, height: 24, vx: 140, vy: 0, minX: 340, maxX: 570, pattern: 'horizontal' },
        { x: 495, y: h - 320, width: 22, height: 22, vx: 0, vy: 110, minY: h - 390, maxY: h - 250, pattern: 'vertical' },
      ];
    } else {
      // Level 2: Narrower platforms, competing hazards, faster inversions
      this.inversionInterval = 4.5;
      this.inversionTimer = this.inversionInterval;
      this.platforms = [
        { x: 0, y: h - this.groundHeight, width: w, height: this.groundHeight, isGround: true },
        { x: 110, y: h - 145, width: 130, height: 18 },
        { x: 320, y: h - 215, width: 120, height: 18 },
        { x: 530, y: h - 165, width: 130, height: 18 },
        { x: 730, y: h - 245, width: 125, height: 18 },
        { x: 210, y: h - 325, width: 120, height: 18 },
        { x: 470, y: h - 345, width: 130, height: 18 },
      ];
      this.hazards = [
        { x: 210, y: h - this.groundHeight - 14, width: 84, height: 14 },
        { x: 450, y: h - this.groundHeight - 14, width: 96, height: 14 },
        { x: 700, y: h - this.groundHeight - 14, width: 84, height: 14 },
        { x: 365, y: h - 215 - 14, width: 36, height: 14 },
        { x: 520, y: h - 345 - 14, width: 36, height: 14 },
      ];
      this.movingHazards = [
        { x: 290, y: h - this.groundHeight - 28, width: 24, height: 24, vx: 170, vy: 0, minX: 290, maxX: 660, pattern: 'horizontal' },
        { x: 640, y: h - 260, width: 24, height: 24, vx: -155, vy: 0, minX: 430, maxX: 720, pattern: 'horizontal' },
        { x: 270, y: h - 290, width: 22, height: 22, vx: 0, vy: 130, minY: h - 380, maxY: h - 220, pattern: 'vertical' },
        { x: 685, y: h - 330, width: 22, height: 22, vx: 0, vy: -130, minY: h - 395, maxY: h - 210, pattern: 'vertical' },
      ];
    }

    this.player = {
      x: 60,
      y: h - this.groundHeight - 40,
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

    // Update moving hazards (speed scales with difficulty)
    for (const mh of this.movingHazards) {
      if (mh.pattern === 'horizontal') {
        mh.x += mh.vx * this.difficulty * deltaTime;
        if (mh.x <= mh.minX) {
          mh.x = mh.minX;
          mh.vx = Math.abs(mh.vx);
        } else if (mh.x + mh.width >= mh.maxX) {
          mh.x = mh.maxX - mh.width;
          mh.vx = -Math.abs(mh.vx);
        }
      } else if (mh.pattern === 'vertical') {
        mh.y += mh.vy * this.difficulty * deltaTime;
        if (mh.y <= mh.minY) {
          mh.y = mh.minY;
          mh.vy = Math.abs(mh.vy);
        } else if (mh.y + mh.height >= mh.maxY) {
          mh.y = mh.maxY - mh.height;
          mh.vy = -Math.abs(mh.vy);
        }
      }
    }

    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - deltaTime);
    }

    // Check hazard collisions
    if (this.invulnerableTimer <= 0 && this.checkHazardCollisions()) {
      this.health = Math.max(0, this.health - 1);
      this.invulnerableTimer = 1.2;
      this.transitionFlash = 0.35;

      if (this.health <= 0) {
        this.isRunning = false;
      }
    }

    // Level completion conditions
    if (this.level === 1 && this.score >= 300) {
      this.pendingNextLevel = true;
    } else if (this.level === 2 && this.score >= 800) {
      this.isVictory = true;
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
    for (const mh of this.movingHazards) {
      const hitbox = {
        x: mh.x + 3,
        y: mh.y + 3,
        width: mh.width - 6,
        height: mh.height - 6,
      };
      if (this.intersects(this.player, hitbox)) {
        return true;
      }
    }
    return false;
  }

  update(deltaTime) {
    if (this.pendingNextLevel) {
      if (this.input.keys.has('Space') || this.input.keys.has('Enter')) {
        this.pendingNextLevel = false;
        this.loadLevel(2);
      }
      return;
    }

    if (!this.isRunning) return;

    this.elapsedTime += deltaTime;
    this.difficulty = 1 + Math.min(1.5, this.elapsedTime / 45);

    // Periodic control inversion timer (frequency increases with difficulty)
    this.inversionTimer -= deltaTime;
    if (this.inversionTimer <= 0) {
      const wasReversed = this.input.reversed;
      this.input.reversed = !this.input.reversed;
      const currentInterval = Math.max(2.5, this.inversionInterval - (this.difficulty - 1) * 2.0);
      this.inversionTimer += currentInterval;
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

    // Update moving hazards (speed scales with difficulty)
    for (const mh of this.movingHazards) {
      if (mh.pattern === 'horizontal') {
        mh.x += mh.vx * this.difficulty * deltaTime;
        if (mh.x <= mh.minX) {
          mh.x = mh.minX;
          mh.vx = Math.abs(mh.vx);
        } else if (mh.x + mh.width >= mh.maxX) {
          mh.x = mh.maxX - mh.width;
          mh.vx = -Math.abs(mh.vx);
        }
      } else if (mh.pattern === 'vertical') {
        mh.y += mh.vy * this.difficulty * deltaTime;
        if (mh.y <= mh.minY) {
          mh.y = mh.minY;
          mh.vy = Math.abs(mh.vy);
        } else if (mh.y + mh.height >= mh.maxY) {
          mh.y = mh.maxY - mh.height;
          mh.vy = -Math.abs(mh.vy);
        }
      }
    }

    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - deltaTime);
    }

    // Check hazard collisions
    if (this.invulnerableTimer <= 0 && this.checkHazardCollisions()) {
      this.health = Math.max(0, this.health - 1);
      this.invulnerableTimer = 1.2;
      this.transitionFlash = 0.35;

      if (this.health <= 0) {
        this.isRunning = false;
      }
    }

    // Level completion conditions
    if (this.level === 1 && this.score >= 300) {
      this.pendingNextLevel = true;
    } else if (this.level === 2 && this.score >= 800) {
      this.isVictory = true;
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
    for (const mh of this.movingHazards) {
      const hitbox = {
        x: mh.x + 3,
        y: mh.y + 3,
        width: mh.width - 6,
        height: mh.height - 6,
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
    if (this.ui.level) {
      this.ui.level.textContent = String(this.level);
    }
    if (this.ui.health) {
      this.ui.health.textContent = String(this.health);
      this.ui.health.style.color = this.health <= 1 ? '#f43f5e' : '#4ade80';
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
    this.drawMovingHazards(ctx);
    this.drawPlayer(ctx);
    this.drawInversionBanner(ctx);
    this.drawTutorialHint(ctx);

    if (this.transitionFlash > 0) {
      ctx.fillStyle = `rgba(244, 63, 94, ${this.transitionFlash * 0.25})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.pendingNextLevel) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LEVEL 1 COMPLETE!', this.width / 2, this.height / 2 - 12);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('Press Space or Enter to continue to Level 2', this.width / 2, this.height / 2 + 24);
    } else if (!this.isRunning) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = this.isVictory ? '#4ade80' : '#f8fafc';
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        this.isVictory ? 'LEVEL 2 COMPLETE! YOU WIN!' : 'GAME OVER',
        this.width / 2,
        this.height / 2 - 12
      );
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

  drawMovingHazards(ctx) {
    for (const mh of this.movingHazards) {
      const cx = mh.x + mh.width / 2;
      const cy = mh.y + mh.height / 2;
      const r = mh.width / 2;

      // Outer glow
      ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.fill();

      // Core orb
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Inner highlight
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTutorialHint(ctx) {
    if (!this.isRunning || this.elapsedTime > 18) return;

    let message = '';
    if (this.elapsedTime < 5) {
      message = 'Level 1 (Tutorial): Move with A/D or ←/→ • Jump with W/↑/Space';
    } else if (this.elapsedTime < 11) {
      message = 'Controls flip periodically! Watch the top banner to adapt.';
    } else {
      message = 'Avoid red spikes & moving orbs — survive to boost your score!';
    }

    ctx.save();
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.fillText(message, this.width / 2, this.height - 24);
    ctx.restore();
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
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 12) % 2 === 0) {
      return;
    }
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
