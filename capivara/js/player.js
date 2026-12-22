(function (CV) {
  'use strict';

  const TILE = CV.TILE;

  CV.PHYS = {
    GRAVITY: 1480,
    MAX_FALL: 760,
    RUN_SPEED: 278,
    GROUND_ACCEL: 2450,
    AIR_ACCEL: 1750,
    JUMP_VY: -560,
    WALL_JUMP_VX: 355,
    WALL_JUMP_VY: -565,
    WALL_SLIDE_MAX: 42,
    WALL_HOLD_MAX: 16,
    DODGE_SPEED: 585,
    DODGE_DUR: 0.21,
    DODGE_CD: 0.54,
    COYOTE: 0.11,
    WALL_COYOTE: 0.12,
    JUMP_BUF: 0.12
  };

  CV.rectsOverlap = function (a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  };

  CV.isSolidTile = function (room, c, r, includeOneWay) {
    if (r < 0 || r >= room.rows || c < 0 || c >= room.cols) return false;
    const ch = room.grid[r][c];
    if (ch === '#') return true;
    if (ch === 'B' && room.bossLocked) return true;
    if (includeOneWay && ch === '=') return true;
    return false;
  };

  CV.getTileAt = function (room, c, r) {
    if (r < 0 || r >= room.rows || c < 0 || c >= room.cols) return '.';
    return room.grid[r][c];
  };

  CV.spawnBurst = function (game, x, y, count, opts) {
    opts = opts || {};
    const color = opts.color || '#ffffff';
    const speedMin = opts.speedMin || 50;
    const speedMax = opts.speedMax || 220;
    const sizeMin = opts.sizeMin || 2;
    const sizeMax = opts.sizeMax || 5;
    const lifeMin = opts.lifeMin || 0.22;
    const lifeMax = opts.lifeMax || 0.55;
    const gravity = opts.gravity !== undefined ? opts.gravity : 400;
    const spread = opts.spread !== undefined ? opts.spread : Math.PI * 2;
    const baseAngle = opts.angle !== undefined ? opts.angle : 0;

    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * spread;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      game.particles.push({
        x: x + (Math.random() - 0.5) * (opts.jitter || 6),
        y: y + (Math.random() - 0.5) * (opts.jitter || 6),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp + (opts.vyBias || 0),
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: Array.isArray(color) ? color[i % color.length] : color,
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        maxLife: lifeMax,
        gravity: gravity,
        feather: !!opts.feather
      });
    }
  };

  CV.addText = function (game, x, y, text, color, size, life) {
    game.texts.push({
      x: x,
      y: y,
      vy: -48,
      text: text,
      color: color || '#ffffff',
      size: size || 16,
      life: life || 0.85,
      maxLife: life || 0.85
    });
  };

  class CapivaraPlayer {
    constructor(x, y, easyMode) {
      this.x = x;
      this.y = y;
      this.w = 34;
      this.h = 32;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.grounded = false;

      this.maxHp = easyMode ? 12 : 7;
      this.hp = this.maxHp;
      this.abilities = {
        wallCling: false,
        sharpClaws: false
      };

      this.coyoteTimer = 0;
      this.jumpBufTimer = 0;
      this.dropThroughTimer = 0;

      // Wall-Cling & Wall-Jump state!
      this.wallDir = 0; // -1 = wall on left, +1 = wall on right, 0 = none
      this.isWallClinging = false;
      this.wallCoyoteTimer = 0;
      this.lastWallDir = 0;
      this.wallJumpLock = 0;
      this.wallDustCd = 0;

      // Precise Dodge (Esquiva Precisa!)
      this.dodgeTimer = 0;
      this.dodgeCd = 0;
      this.dodgeDir = 1;
      this.dodgeGhosts = [];
      this.perfectDodgeGrace = 0;
      this.perfectDodgeFlash = 0;

      // Attack (Patada / Mordida)
      this.attackTimer = 0;
      this.attackCd = 0;
      this.attackDir = 'side';
      this.attackHitIds = new Set();

      this.invulnTimer = 0;
      this.hurtFlash = 0;
      this.webbedTimer = 0;
      this.webShakeAnim = 0;
      this.inStickyWeb = false;

      this.animTime = 0;
      this.squashX = 1;
      this.squashY = 1;
      this.lastSafeX = x;
      this.lastSafeY = y;
    }

    get damage() {
      return this.abilities.sharpClaws ? 24 : 16;
    }

    get centerX() { return this.x + this.w * 0.5; }
    get centerY() { return this.y + this.h * 0.5; }

    getAttackBox() {
      if (this.attackTimer <= 0) return null;
      if (this.attackDir === 'up') {
        return { x: this.centerX - 30, y: this.y - 46, w: 60, h: 52 };
      }
      if (this.attackDir === 'down') {
        return { x: this.centerX - 28, y: this.y + this.h - 4, w: 56, h: 48 };
      }
      if (this.facing > 0) {
        return { x: this.x + this.w - 4, y: this.y - 6, w: 62, h: 42 };
      }
      return { x: this.x - 58, y: this.y - 6, w: 62, h: 42 };
    }

    applyWebTrap(game, duration) {
      if (this.dodgeTimer > 0) {
        this._triggerPerfectDodge(game);
        return;
      }
      this.webbedTimer = Math.max(this.webbedTimer, duration || 0.9);
      this.vx *= 0.2;
      CV.Audio.sfx('webTrap');
      CV.addText(game, this.centerX, this.y - 14, 'PRESO NA TEIA! (Pule/Esquive!)', '#eef8ff', 14, 1.0);
      CV.spawnBurst(game, this.centerX, this.centerY, 12, { color: ['#ffffff', '#d4ecff'], speedMin: 40, speedMax: 150 });
    }

    _triggerPerfectDodge(game) {
      if (this.perfectDodgeGrace > 0) return;
      this.perfectDodgeGrace = 0.22;
      this.perfectDodgeFlash = 0.35;
      this.dodgeCd = 0; // Instant cooldown reset so you can chain precise dodges vs Phase 2 cloth!
      this.invulnTimer = Math.max(this.invulnTimer, 0.26);
      game.perfectDodges++;
      game.hitstop = Math.max(game.hitstop, 0.036);
      CV.Audio.sfx('perfectDodge');
      CV.addText(game, this.centerX, this.y - 16, 'ESQUIVA PERFEITA!', '#78f7ff', 16, 0.85);
      CV.spawnBurst(game, this.centerX, this.centerY, 16, {
        color: ['#78f7ff', '#ffffff', '#ffe552'],
        speedMin: 80,
        speedMax: 240,
        gravity: 40
      });
    }

    takeDamage(game, amount, knockDirX, fromHazard) {
      // If dodging through an attack -> PERFECT DODGE!!
      if (this.dodgeTimer > 0 && !fromHazard) {
        this._triggerPerfectDodge(game);
        return false;
      }
      if (this.invulnTimer > 0) return false;

      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 1.0;
      this.hurtFlash = 0.24;
      game.hitsTaken++;
      game.shake = Math.max(game.shake, 11);
      game.hitstop = Math.max(game.hitstop, 0.05);
      CV.Audio.sfx('hurt');
      CV.addText(game, this.centerX, this.y - 12, `-${amount}`, '#ff5268', 18, 0.85);
      CV.spawnBurst(game, this.centerX, this.centerY, 14, {
        color: ['#ff5c72', '#ffffff', '#ffbe76'],
        speedMin: 80,
        speedMax: 240
      });

      if (!fromHazard) {
        this.vx = (knockDirX || -this.facing) * 255;
        this.vy = -265;
        this.grounded = false;
        this.isWallClinging = false;
      }

      if (this.hp <= 0) {
        game.onPlayerDeath();
      }
      return true;
    }

    update(dt, game, room, input) {
      const P = CV.PHYS;
      this.animTime += dt;

      if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
      if (this.wallCoyoteTimer > 0) this.wallCoyoteTimer -= dt;
      if (this.wallJumpLock > 0) this.wallJumpLock -= dt;
      if (this.wallDustCd > 0) this.wallDustCd -= dt;
      if (this.jumpBufTimer > 0) this.jumpBufTimer -= dt;
      if (this.dropThroughTimer > 0) this.dropThroughTimer -= dt;
      if (this.dodgeCd > 0) this.dodgeCd -= dt;
      if (this.perfectDodgeGrace > 0) this.perfectDodgeGrace -= dt;
      if (this.perfectDodgeFlash > 0) this.perfectDodgeFlash -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;
      if (this.attackCd > 0) this.attackCd -= dt;
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.webShakeAnim > 0) this.webShakeAnim -= dt;

      this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

      for (let i = this.dodgeGhosts.length - 1; i >= 0; i--) {
        this.dodgeGhosts[i].life -= dt;
        if (this.dodgeGhosts[i].life <= 0) this.dodgeGhosts.splice(i, 1);
      }

      this.inStickyWeb = false;
      for (let i = 0; i < game.webPatches.length; i++) {
        if (CV.rectsOverlap(this, game.webPatches[i])) {
          this.inStickyWeb = true;
          break;
        }
      }

      // Break free from spider webs by mashing Jump / Attack / Dodge
      if (this.webbedTimer > 0) {
        this.webbedTimer -= dt;
        if (input.jumpPressed || input.attackPressed || input.dodgePressed) {
          this.webbedTimer -= 0.36;
          this.webShakeAnim = 0.14;
          CV.spawnBurst(game, this.centerX, this.centerY, 6, { color: '#ffffff', speedMin: 50, speedMax: 150 });
          if (this.webbedTimer <= 0) {
            CV.Audio.sfx('webBreak');
            CV.addText(game, this.centerX, this.y - 12, 'SOLTO!', '#9cf5ff', 15, 0.65);
          }
        }
      }

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0 && this.dodgeTimer <= 0 && this.wallJumpLock <= 0) {
        this.facing = moveDir;
      }

      if (input.jumpPressed) {
        this.jumpBufTimer = P.JUMP_BUF;
      }

      // Start Precise Dodge (Esquiva Precisa!)
      if (input.dodgePressed && this.dodgeCd <= 0 && this.dodgeTimer <= 0) {
        this.webbedTimer = 0;
        this.isWallClinging = false;
        this.dodgeTimer = P.DODGE_DUR;
        this.dodgeCd = P.DODGE_CD;
        this.dodgeDir = moveDir !== 0 ? moveDir : (this.wallDir !== 0 ? -this.wallDir : this.facing);
        this.facing = this.dodgeDir;
        this.vx = this.dodgeDir * P.DODGE_SPEED;
        this.vy = 0;
        this.squashX = 1.38;
        this.squashY = 0.72;
        CV.Audio.sfx('dodge');
        CV.spawnBurst(game, this.centerX, this.centerY, 10, {
          color: ['#a8f5ff', '#ffffff', '#ffd880'],
          angle: this.dodgeDir > 0 ? Math.PI : 0,
          spread: 0.9,
          speedMin: 80,
          speedMax: 230,
          gravity: 0
        });
      }

      // Start Capivara Attack
      if (input.attackPressed && this.attackCd <= 0 && this.webbedTimer <= 0) {
        this.attackTimer = 0.14;
        this.attackCd = 0.24;
        this.attackHitIds.clear();
        if (input.up) this.attackDir = 'up';
        else if (input.down && !this.grounded) this.attackDir = 'down';
        else this.attackDir = 'side';
        CV.Audio.sfx('slash');
      }

      // Movement / Dodge / Wall-Cling physics
      if (this.dodgeTimer > 0) {
        this.dodgeTimer -= dt;
        this.vx = this.dodgeDir * P.DODGE_SPEED;
        this.vy = 0;
        this.dodgeGhosts.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          life: 0.16,
          maxLife: 0.16,
          perfect: this.perfectDodgeFlash > 0
        });
      } else {
        let speedMult = 1.0;
        if (this.webbedTimer > 0) speedMult = 0.22;
        else if (this.inStickyWeb) speedMult = 0.56;

        if (this.wallJumpLock <= 0) {
          const targetVx = moveDir * P.RUN_SPEED * speedMult;
          const accel = this.grounded ? P.GROUND_ACCEL : P.AIR_ACCEL;
          if (this.vx < targetVx) this.vx = Math.min(targetVx, this.vx + accel * dt);
          else if (this.vx > targetVx) this.vx = Math.max(targetVx, this.vx - accel * dt);
        }

        // Drop through one-way platforms (Down + Jump)
        if (this.grounded && input.down && input.jumpPressed) {
          const feetR = Math.floor((this.y + this.h + 2) / TILE);
          const lC = Math.floor((this.x + 2) / TILE);
          const rC = Math.floor((this.x + this.w - 2) / TILE);
          if (CV.getTileAt(room, lC, feetR) === '=' || CV.getTileAt(room, rC, feetR) === '=') {
            this.dropThroughTimer = 0.22;
            this.y += 4;
            this.grounded = false;
            this.jumpBufTimer = 0;
            this.coyoteTimer = 0;
          }
        }

        // Jump OR Wall-Jump!
        if (this.jumpBufTimer > 0 && this.webbedTimer <= 0) {
          if (this.coyoteTimer > 0) {
            this.vy = P.JUMP_VY * (this.inStickyWeb ? 0.78 : 1.0);
            this.grounded = false;
            this.coyoteTimer = 0;
            this.jumpBufTimer = 0;
            this.squashX = 0.78;
            this.squashY = 1.25;
            CV.Audio.sfx('jump');
            CV.spawnBurst(game, this.centerX, this.y + this.h, 6, {
              color: '#e8dcc8',
              angle: -Math.PI / 2,
              spread: 1.6,
              speedMin: 40,
              speedMax: 110
            });
          } else if (this.abilities.wallCling && (this.isWallClinging || this.wallCoyoteTimer > 0)) {
            // WALL JUMP!!
            const wDir = this.isWallClinging ? this.wallDir : this.lastWallDir;
            this.vx = -wDir * P.WALL_JUMP_VX;
            this.vy = P.WALL_JUMP_VY;
            this.facing = -wDir;
            this.isWallClinging = false;
            this.wallCoyoteTimer = 0;
            this.jumpBufTimer = 0;
            this.wallJumpLock = 0.11;
            this.squashX = 0.76;
            this.squashY = 1.28;
            CV.Audio.sfx('wallJump');
            CV.spawnBurst(game, wDir > 0 ? this.x + this.w : this.x, this.centerY, 10, {
              color: ['#ffe89e', '#ffffff', '#d4b88c'],
              angle: wDir > 0 ? Math.PI : 0,
              spread: 1.4,
              speedMin: 60,
              speedMax: 170
            });
          }
        }

        if (!input.jumpHeld && this.vy < -180) {
          this.vy *= Math.pow(0.28, dt * 10);
        }

        // Gravity (reduced sharply while Wall-Clinging!)
        this.vy = Math.min(P.MAX_FALL, this.vy + P.GRAVITY * dt);
        if (this.isWallClinging && this.vy > 0) {
          const pressingIntoWall = (moveDir !== 0 && moveDir === this.wallDir);
          const cap = pressingIntoWall ? P.WALL_HOLD_MAX : P.WALL_SLIDE_MAX;
          if (this.vy > cap) this.vy = cap;
        }
      }

      // Move X & resolve
      this.x += this.vx * dt;
      this._resolveX(room);

      // Move Y & resolve
      const wasGrounded = this.grounded;
      const prevBot = this.y + this.h;
      this.y += this.vy * dt;
      this.grounded = false;
      this._resolveY(room, prevBot);

      if (this.grounded) {
        if (!wasGrounded) {
          this.squashX = 1.22;
          this.squashY = 0.80;
        }
        this.coyoteTimer = P.COYOTE;
        this.isWallClinging = false;
        this.wallDir = 0;

        const feetR = Math.floor((this.y + this.h + 2) / TILE);
        const midC = Math.floor(this.centerX / TILE);
        if (CV.getTileAt(room, midC, feetR) === '#' &&
            CV.getTileAt(room, midC - 1, feetR) !== '^' &&
            CV.getTileAt(room, midC + 1, feetR) !== '^') {
          this.lastSafeX = this.x;
          this.lastSafeY = this.y;
        }
      } else {
        // Detect adjacent wall for Wall-Cling!
        this._checkWallCling(game, room, moveDir);
      }

      this._checkHazards(game, room);
    }

    _checkWallCling(game, room, moveDir) {
      const wasClinging = this.isWallClinging;
      this.isWallClinging = false;
      this.wallDir = 0;
      if (!this.abilities.wallCling || this.dodgeTimer > 0) return;

      const rTop = Math.floor((this.y + 5) / TILE);
      const rBot = Math.floor((this.y + this.h - 5) / TILE);
      const leftC = Math.floor((this.x - 3) / TILE);
      const rightC = Math.floor((this.x + this.w + 3) / TILE);

      let touchLeft = false;
      let touchRight = false;
      for (let r = rTop; r <= rBot; r++) {
        if (CV.isSolidTile(room, leftC, r, false)) touchLeft = true;
        if (CV.isSolidTile(room, rightC, r, false)) touchRight = true;
      }

      if (touchLeft && (moveDir <= 0 || this.vy > -60)) {
        this.wallDir = -1;
        this.isWallClinging = true;
      } else if (touchRight && (moveDir >= 0 || this.vy > -60)) {
        this.wallDir = 1;
        this.isWallClinging = true;
      }

      if (this.isWallClinging) {
        this.lastWallDir = this.wallDir;
        this.wallCoyoteTimer = CV.PHYS.WALL_COYOTE;
        this.facing = this.wallDir;
        const cap = (moveDir !== 0 && moveDir === this.wallDir) ? CV.PHYS.WALL_HOLD_MAX : CV.PHYS.WALL_SLIDE_MAX;
        if (this.vy > cap) this.vy = cap;
        if (!wasClinging) {
          CV.Audio.sfx('wallGrab');
        }
        if (this.wallDustCd <= 0) {
          this.wallDustCd = 0.14;
          CV.spawnBurst(game, this.wallDir > 0 ? this.x + this.w : this.x, this.centerY, 2, {
            color: ['#e8dcc8', '#ffffff'],
            speedMin: 15,
            speedMax: 45,
            sizeMin: 1.5,
            sizeMax: 3,
            lifeMin: 0.18,
            lifeMax: 0.35
          });
        }
      }
    }

    _resolveX(room) {
      const rMin = Math.floor((this.y + 3) / TILE);
      const rMax = Math.floor((this.y + this.h - 3) / TILE);

      if (this.vx > 0) {
        const c = Math.floor((this.x + this.w) / TILE);
        for (let r = rMin; r <= rMax; r++) {
          if (CV.isSolidTile(room, c, r, false)) {
            this.x = c * TILE - this.w - 0.01;
            this.vx = 0;
            break;
          }
        }
      } else if (this.vx < 0) {
        const c = Math.floor(this.x / TILE);
        for (let r = rMin; r <= rMax; r++) {
          if (CV.isSolidTile(room, c, r, false)) {
            this.x = (c + 1) * TILE + 0.01;
            this.vx = 0;
            break;
          }
        }
      }
    }

    _resolveY(room, prevBot) {
      const cMin = Math.floor((this.x + 3) / TILE);
      const cMax = Math.floor((this.x + this.w - 3) / TILE);

      if (this.vy >= 0) {
        const r = Math.floor((this.y + this.h) / TILE);
        for (let c = cMin; c <= cMax; c++) {
          const ch = CV.getTileAt(room, c, r);
          if (CV.isSolidTile(room, c, r, false)) {
            this.y = r * TILE - this.h - 0.01;
            this.vy = 0;
            this.grounded = true;
            break;
          }
          if (ch === '=' && this.dropThroughTimer <= 0 && prevBot <= r * TILE + 8) {
            this.y = r * TILE - this.h - 0.01;
            this.vy = 0;
            this.grounded = true;
            break;
          }
        }
      } else if (this.vy < 0) {
        const r = Math.floor(this.y / TILE);
        for (let c = cMin; c <= cMax; c++) {
          if (CV.isSolidTile(room, c, r, false)) {
            this.y = (r + 1) * TILE + 0.01;
            this.vy = 0;
            break;
          }
        }
      }
    }

    _checkHazards(game, room) {
      const cMin = Math.floor((this.x + 4) / TILE);
      const cMax = Math.floor((this.x + this.w - 4) / TILE);
      const rMin = Math.floor((this.y + 6) / TILE);
      const rMax = Math.floor((this.y + this.h + 1) / TILE);

      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          if (CV.getTileAt(room, c, r) === '^') {
            if (this.takeDamage(game, 1, 0, true) && this.hp > 0) {
              this.x = this.lastSafeX;
              this.y = this.lastSafeY - 4;
              this.vx = 0;
              this.vy = -120;
            }
            return;
          }
        }
      }
    }
  }

  CV.Player = CapivaraPlayer;
})(window.CV = window.CV || {});
