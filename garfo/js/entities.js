(function (GV) {
  'use strict';

  const TILE = GV.TILE;

  GV.PHYS = {
    GRAVITY: 1480,
    MAX_FALL: 760,
    RUN_SPEED: 275,
    GROUND_ACCEL: 2400,
    AIR_ACCEL: 1750,
    JUMP_VY: -555,
    DOUBLE_JUMP_VY: -525,
    DASH_SPEED: 670,
    DASH_DUR: 0.19,
    DASH_CD: 0.40,
    COYOTE: 0.11,
    JUMP_BUF: 0.12
  };

  GV.rectsOverlap = function (a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  };

  GV.isSolidTile = function (room, c, r, includeOneWay) {
    if (r < 0 || r >= room.rows || c < 0 || c >= room.cols) return false;
    const ch = room.grid[r][c];
    if (ch === '#' || ch === 'W') return true;
    if (ch === 'B' && room.bossLocked) return true;
    if (includeOneWay && ch === '=') return true;
    return false;
  };

  GV.getTileAt = function (room, c, r) {
    if (r < 0 || r >= room.rows || c < 0 || c >= room.cols) return '.';
    return room.grid[r][c];
  };

  GV.spawnBurst = function (game, x, y, count, opts) {
    opts = opts || {};
    const color = opts.color || '#ffffff';
    const speedMin = opts.speedMin || 50;
    const speedMax = opts.speedMax || 220;
    const sizeMin = opts.sizeMin || 2;
    const sizeMax = opts.sizeMax || 5;
    const lifeMin = opts.lifeMin || 0.22;
    const lifeMax = opts.lifeMax || 0.55;
    const gravity = opts.gravity !== undefined ? opts.gravity : 420;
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
        shape: opts.shape || 'circle'
      });
    }
  };

  GV.addText = function (game, x, y, text, color, size, life) {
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

  class Player {
    constructor(x, y, easyMode) {
      this.x = x;
      this.y = y;
      this.w = 22;
      this.h = 44;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.grounded = false;

      this.maxHp = easyMode ? 10 : 6;
      this.hp = this.maxHp;
      this.abilities = {
        doubleJump: false,
        dash: false,
        sharpProngs: false
      };

      this.coyoteTimer = 0;
      this.jumpBufTimer = 0;
      this.airJumpsLeft = 0;
      this.dropThroughTimer = 0;

      this.dashTimer = 0;
      this.dashCd = 0;
      this.dashDir = 1;
      this.dashGhosts = [];

      this.attackTimer = 0;
      this.attackCd = 0;
      this.attackDir = 'side'; // 'side', 'up', 'down'
      this.attackHitIds = new Set();

      this.invulnTimer = 0;
      this.hurtFlash = 0;
      this.webbedTimer = 0;
      this.webShakeAnim = 0;
      this.inStickyWeb = false;

      this.animTime = 0;
      this.spinTimer = 0;
      this.squashX = 1;
      this.squashY = 1;

      this.lastSafeX = x;
      this.lastSafeY = y;
    }

    get damage() {
      return this.abilities.sharpProngs ? 21 : 14;
    }

    get centerX() {
      return this.x + this.w * 0.5;
    }

    get centerY() {
      return this.y + this.h * 0.5;
    }

    getAttackBox() {
      if (this.attackTimer <= 0) return null;
      if (this.attackDir === 'up') {
        return { x: this.centerX - 28, y: this.y - 54, w: 56, h: 60 };
      }
      if (this.attackDir === 'down') {
        return { x: this.centerX - 28, y: this.y + this.h - 4, w: 56, h: 52 };
      }
      if (this.facing > 0) {
        return { x: this.x + this.w - 4, y: this.y - 2, w: 66, h: 46 };
      }
      return { x: this.x - 62, y: this.y - 2, w: 66, h: 46 };
    }

    applyWebTrap(game, duration) {
      if (this.dashTimer > 0) return;
      this.webbedTimer = Math.max(this.webbedTimer, duration || 0.95);
      this.vx *= 0.2;
      GV.Audio.sfx('webTrap');
      GV.addText(game, this.centerX, this.y - 12, 'PRESO NA TEIA! (Pule/Ataque!)', '#f0f7ff', 14, 1.0);
      GV.spawnBurst(game, this.centerX, this.centerY, 12, {
        color: ['#ffffff', '#dceeff'],
        speedMin: 40,
        speedMax: 160,
        gravity: 160
      });
    }

    takeDamage(game, amount, knockDirX, fromHazard) {
      if (this.invulnTimer > 0 || this.dashTimer > 0) return false;
      this.hp = Math.max(0, this.hp - amount);
      this.invulnTimer = 1.05;
      this.hurtFlash = 0.24;
      game.hitsTaken++;
      game.shake = Math.max(game.shake, 11);
      game.hitstop = Math.max(game.hitstop, 0.055);
      GV.Audio.sfx('hurt');
      GV.addText(game, this.centerX, this.y - 10, `-${amount}`, '#ff5268', 18, 0.85);
      GV.spawnBurst(game, this.centerX, this.centerY, 14, {
        color: ['#ff5c72', '#ffffff', '#ffd27d'],
        speedMin: 80,
        speedMax: 250
      });

      if (!fromHazard) {
        this.vx = (knockDirX || -this.facing) * 260;
        this.vy = -280;
        this.grounded = false;
      }

      if (this.hp <= 0) {
        game.onPlayerDeath();
      }
      return true;
    }

    update(dt, game, room, input) {
      const P = GV.PHYS;
      this.animTime += dt;

      // Decay timers
      if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
      if (this.jumpBufTimer > 0) this.jumpBufTimer -= dt;
      if (this.dropThroughTimer > 0) this.dropThroughTimer -= dt;
      if (this.dashCd > 0) this.dashCd -= dt;
      if (this.attackTimer > 0) this.attackTimer -= dt;
      if (this.attackCd > 0) this.attackCd -= dt;
      if (this.invulnTimer > 0) this.invulnTimer -= dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.spinTimer > 0) this.spinTimer -= dt;
      if (this.webShakeAnim > 0) this.webShakeAnim -= dt;

      // Smooth squash & stretch recovery
      this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

      // Update dash ghosts
      for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
        this.dashGhosts[i].life -= dt;
        if (this.dashGhosts[i].life <= 0) this.dashGhosts.splice(i, 1);
      }

      // Check sticky web patches on floor
      this.inStickyWeb = false;
      for (let i = 0; i < game.webPatches.length; i++) {
        const wp = game.webPatches[i];
        if (GV.rectsOverlap(this, wp)) {
          this.inStickyWeb = true;
          break;
        }
      }

      // If tangled in Spider-Man web, mashing Jump/Attack/Dash breaks out rapidly!
      if (this.webbedTimer > 0) {
        this.webbedTimer -= dt;
        if (input.jumpPressed || input.attackPressed || input.dashPressed) {
          this.webbedTimer -= 0.34;
          this.webShakeAnim = 0.14;
          GV.spawnBurst(game, this.centerX, this.centerY, 6, {
            color: '#ffffff',
            speedMin: 60,
            speedMax: 160
          });
          if (this.webbedTimer <= 0) {
            GV.Audio.sfx('webBreak');
            GV.addText(game, this.centerX, this.y - 12, 'SOLTO!', '#a9f5ff', 15, 0.65);
          }
        }
      }

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0 && this.dashTimer <= 0) {
        this.facing = moveDir;
      }

      // Buffer jump input
      if (input.jumpPressed) {
        this.jumpBufTimer = P.JUMP_BUF;
      }

      // Start Dash Espetado
      if (input.dashPressed && this.abilities.dash && this.dashCd <= 0 && this.dashTimer <= 0) {
        this.webbedTimer = 0; // Dash bursts straight out of webs!
        this.dashTimer = P.DASH_DUR;
        this.dashCd = P.DASH_CD;
        this.dashDir = moveDir !== 0 ? moveDir : this.facing;
        this.facing = this.dashDir;
        this.vx = this.dashDir * P.DASH_SPEED;
        this.vy = 0;
        this.squashX = 1.38;
        this.squashY = 0.72;
        GV.Audio.sfx('dash');
        GV.spawnBurst(game, this.centerX, this.centerY, 12, {
          color: ['#e6f8ff', '#8be0ff', '#ffffff'],
          angle: this.dashDir > 0 ? Math.PI : 0,
          spread: 0.9,
          speedMin: 90,
          speedMax: 260,
          gravity: 0
        });
      }

      // Start Garfada Attack
      if (input.attackPressed && this.attackCd <= 0 && this.webbedTimer <= 0) {
        this.attackTimer = 0.14;
        this.attackCd = 0.25;
        this.attackHitIds.clear();
        if (input.up) {
          this.attackDir = 'up';
        } else if (input.down && !this.grounded) {
          this.attackDir = 'down';
        } else {
          this.attackDir = 'side';
        }
        GV.Audio.sfx('slash');
      }

      // Movement / Dash physics
      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        this.vx = this.dashDir * P.DASH_SPEED;
        this.vy = 0;
        this.dashGhosts.push({
          x: this.x,
          y: this.y,
          facing: this.facing,
          life: 0.16,
          maxLife: 0.16
        });
        this._shatterNearbyWebWalls(game, room);
      } else {
        let speedMult = 1.0;
        if (this.webbedTimer > 0) speedMult = 0.22;
        else if (this.inStickyWeb) speedMult = 0.56;

        const targetVx = moveDir * P.RUN_SPEED * speedMult;
        const accel = this.grounded ? P.GROUND_ACCEL : P.AIR_ACCEL;
        if (this.vx < targetVx) {
          this.vx = Math.min(targetVx, this.vx + accel * dt);
        } else if (this.vx > targetVx) {
          this.vx = Math.max(targetVx, this.vx - accel * dt);
        }

        // Drop through one-way platforms (Down + Jump)
        if (this.grounded && input.down && input.jumpPressed) {
          const feetRow = Math.floor((this.y + this.h + 2) / TILE);
          const leftC = Math.floor((this.x + 2) / TILE);
          const rightC = Math.floor((this.x + this.w - 2) / TILE);
          if (GV.getTileAt(room, leftC, feetRow) === '=' || GV.getTileAt(room, rightC, feetRow) === '=') {
            this.dropThroughTimer = 0.22;
            this.y += 4;
            this.grounded = false;
            this.jumpBufTimer = 0;
            this.coyoteTimer = 0;
          }
        }

        // Execute Jump or Double Jump
        if (this.jumpBufTimer > 0 && this.webbedTimer <= 0) {
          if (this.coyoteTimer > 0) {
            this.vy = P.JUMP_VY * (this.inStickyWeb ? 0.78 : 1.0);
            this.grounded = false;
            this.coyoteTimer = 0;
            this.jumpBufTimer = 0;
            this.squashX = 0.76;
            this.squashY = 1.28;
            GV.Audio.sfx('jump');
            GV.spawnBurst(game, this.centerX, this.y + this.h, 6, {
              color: '#e8e4f0',
              angle: -Math.PI / 2,
              spread: 1.6,
              speedMin: 40,
              speedMax: 110,
              gravity: 160
            });
          } else if (this.abilities.doubleJump && this.airJumpsLeft > 0) {
            this.vy = P.DOUBLE_JUMP_VY;
            this.airJumpsLeft--;
            this.jumpBufTimer = 0;
            this.spinTimer = 0.26;
            this.squashX = 0.78;
            this.squashY = 1.24;
            GV.Audio.sfx('doubleJump');
            GV.spawnBurst(game, this.centerX, this.y + this.h, 12, {
              color: ['#9cf4ff', '#ffffff', '#ffe57f'],
              angle: Math.PI / 2,
              spread: 2.2,
              speedMin: 60,
              speedMax: 170,
              gravity: 90
            });
          }
        }

        // Variable jump height when button released
        if (!input.jumpHeld && this.vy < -180) {
          this.vy *= Math.pow(0.28, dt * 10);
        }

        // Gravity
        this.vy = Math.min(P.MAX_FALL, this.vy + P.GRAVITY * dt);
      }

      // Move X & resolve solid tiles
      this.x += this.vx * dt;
      this._resolveX(game, room);

      // Move Y & resolve solid + one-way tiles
      const wasGrounded = this.grounded;
      const prevBottom = this.y + this.h;
      this.y += this.vy * dt;
      this.grounded = false;
      this._resolveY(room, prevBottom);

      if (this.grounded) {
        if (!wasGrounded) {
          this.squashX = 1.24;
          this.squashY = 0.78;
        }
        this.coyoteTimer = P.COYOTE;
        this.airJumpsLeft = this.abilities.doubleJump ? 1 : 0;

        // Record safe ground position (only when standing on '#' solid ground, not near spikes)
        const feetR = Math.floor((this.y + this.h + 2) / TILE);
        const midC = Math.floor(this.centerX / TILE);
        if (GV.getTileAt(room, midC, feetR) === '#' &&
            GV.getTileAt(room, midC - 1, feetR) !== '^' &&
            GV.getTileAt(room, midC + 1, feetR) !== '^') {
          this.lastSafeX = this.x;
          this.lastSafeY = this.y;
        }
      }

      // Check hazard spikes ('^')
      this._checkHazards(game, room);
    }

    _shatterNearbyWebWalls(game, room) {
      const probeX = this.dashDir > 0 ? this.x + this.w + 10 : this.x - 10;
      const cMin = Math.floor(Math.min(this.x - 4, probeX) / TILE);
      const cMax = Math.floor(Math.max(this.x + this.w + 4, probeX) / TILE);
      const rMin = Math.floor((this.y - 2) / TILE);
      const rMax = Math.floor((this.y + this.h + 2) / TILE);

      let brokeAny = false;
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          if (GV.getTileAt(room, c, r) === 'W') {
            // Flood-break contiguous vertical web barrier column so whole doorway opens cleanly!
            this._breakWebCluster(game, room, c, r);
            brokeAny = true;
          }
        }
      }
      if (brokeAny) {
        game.shake = Math.max(game.shake, 10);
        game.hitstop = Math.max(game.hitstop, 0.05);
        GV.Audio.sfx('webBreak');
        GV.addText(game, this.centerX, this.y - 16, 'TEIA RASGADA!', '#b8f4ff', 16, 0.95);
      }
    }

    _breakWebCluster(game, room, startC, startR) {
      const stack = [[startC, startR]];
      const visited = new Set();
      while (stack.length > 0) {
        const [c, r] = stack.pop();
        const key = `${c},${r}`;
        if (visited.has(key)) continue;
        visited.add(key);
        if (GV.getTileAt(room, c, r) !== 'W') continue;
        room.grid[r][c] = '.';
        GV.spawnBurst(game, (c + 0.5) * TILE, (r + 0.5) * TILE, 8, {
          color: ['#ffffff', '#dbeeff', '#a7c8e8'],
          speedMin: 70,
          speedMax: 240,
          gravity: 260
        });
        stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
      }
    }

    _resolveX(game, room) {
      const rMin = Math.floor((this.y + 3) / TILE);
      const rMax = Math.floor((this.y + this.h - 3) / TILE);

      if (this.vx > 0) {
        const c = Math.floor((this.x + this.w) / TILE);
        for (let r = rMin; r <= rMax; r++) {
          const ch = GV.getTileAt(room, c, r);
          if (ch === 'W' && !this.abilities.dash && game.webHintCd <= 0) {
            game.webHintCd = 1.6;
            GV.addText(game, this.centerX, this.y - 14, 'Teia grossa! Precisa do DASH!', '#ffe082', 14, 1.4);
          }
          if (GV.isSolidTile(room, c, r, false)) {
            this.x = c * TILE - this.w - 0.01;
            this.vx = 0;
            break;
          }
        }
      } else if (this.vx < 0) {
        const c = Math.floor(this.x / TILE);
        for (let r = rMin; r <= rMax; r++) {
          const ch = GV.getTileAt(room, c, r);
          if (ch === 'W' && !this.abilities.dash && game.webHintCd <= 0) {
            game.webHintCd = 1.6;
            GV.addText(game, this.centerX, this.y - 14, 'Teia grossa! Precisa do DASH!', '#ffe082', 14, 1.4);
          }
          if (GV.isSolidTile(room, c, r, false)) {
            this.x = (c + 1) * TILE + 0.01;
            this.vx = 0;
            break;
          }
        }
      }
    }

    _resolveY(room, prevBottom) {
      const cMin = Math.floor((this.x + 3) / TILE);
      const cMax = Math.floor((this.x + this.w - 3) / TILE);

      if (this.vy >= 0) {
        const r = Math.floor((this.y + this.h) / TILE);
        for (let c = cMin; c <= cMax; c++) {
          const ch = GV.getTileAt(room, c, r);
          if (GV.isSolidTile(room, c, r, false)) {
            this.y = r * TILE - this.h - 0.01;
            this.vy = 0;
            this.grounded = true;
            break;
          }
          if (ch === '=' && this.dropThroughTimer <= 0 && prevBottom <= r * TILE + 8) {
            this.y = r * TILE - this.h - 0.01;
            this.vy = 0;
            this.grounded = true;
            break;
          }
        }
      } else if (this.vy < 0) {
        const r = Math.floor(this.y / TILE);
        for (let c = cMin; c <= cMax; c++) {
          if (GV.isSolidTile(room, c, r, false)) {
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
      const rMin = Math.floor((this.y + 8) / TILE);
      const rMax = Math.floor((this.y + this.h + 1) / TILE);

      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          if (GV.getTileAt(room, c, r) === '^') {
            // Allow down-pogo off spikes!
            const atk = this.getAttackBox();
            if (atk && this.attackDir === 'down') {
              this.vy = -440;
              this.airJumpsLeft = this.abilities.doubleJump ? 1 : 0;
              GV.Audio.sfx('deflect');
              GV.spawnBurst(game, this.centerX, r * TILE, 8, { color: '#fff4a3', speedMin: 60, speedMax: 180 });
              return;
            }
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

  let nextEnemyUid = 1;

  class Enemy {
    constructor(def) {
      this.uid = 'e_' + (nextEnemyUid++);
      this.type = def.type;
      this.minX = (def.minCol || (def.col - 3)) * TILE;
      this.maxX = (def.maxCol || (def.col + 3)) * TILE;
      this.baseY = def.row * TILE;
      this.facing = 1;
      this.timer = Math.random() * 2;
      this.hurtFlash = 0;
      this.dead = false;
      this.shootCd = 1.4 + Math.random() * 0.9;

      if (this.type === 'toast') {
        this.w = 28; this.h = 30;
        this.hp = 28; this.maxHp = 28;
        this.speed = 78;
      } else if (this.type === 'grape') {
        this.w = 26; this.h = 26;
        this.hp = 24; this.maxHp = 24;
        this.speed = 92;
      } else if (this.type === 'ice') {
        this.w = 30; this.h = 30;
        this.hp = 36; this.maxHp = 36;
        this.speed = 115;
      } else if (this.type === 'pepper') {
        this.w = 26; this.h = 32;
        this.hp = 28; this.maxHp = 28;
        this.speed = 98;
      } else if (this.type === 'spider') {
        this.w = 32; this.h = 26;
        this.hp = 38; this.maxHp = 38;
        this.speed = 86;
      }

      this.x = def.col * TILE;
      this.y = (def.row + 1) * TILE - this.h;
      this.vx = this.speed;
      this.vy = 0;
    }

    get centerX() { return this.x + this.w * 0.5; }
    get centerY() { return this.y + this.h * 0.5; }

    hit(game, dmg, knockDir) {
      if (this.dead) return;
      this.hp -= dmg;
      this.hurtFlash = 0.16;
      this.vx = (knockDir || 1) * 190;
      if (this.type !== 'pepper') this.vy = -170;
      game.hitstop = Math.max(game.hitstop, 0.04);
      game.shake = Math.max(game.shake, 4.5);
      GV.Audio.sfx('hit');
      GV.addText(game, this.centerX, this.y - 8, `${dmg}`, '#ffe97d', 15, 0.65);
      GV.spawnBurst(game, this.centerX, this.centerY, 10, {
        color: ['#fff2a8', '#ffffff', '#ff9e64'],
        speedMin: 60,
        speedMax: 210
      });

      if (this.hp <= 0) {
        this.dead = true;
        GV.spawnBurst(game, this.centerX, this.centerY, 18, {
          color: ['#ffd56b', '#ff7070', '#ffffff'],
          speedMin: 80,
          speedMax: 270
        });
        // Drop healing honey if player hurt
        if (game.player.hp < game.player.maxHp && Math.random() < 0.65) {
          game.drops.push({
            x: this.centerX - 9,
            y: this.centerY - 9,
            w: 18,
            h: 18,
            vy: -220,
            life: 12
          });
        }
      }
    }

    update(dt, game, room, player) {
      if (this.dead) return;
      this.timer += dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;

      if (this.type === 'pepper') {
        // Hovering chili pepper
        const targetVx = this.facing * this.speed;
        this.vx += (targetVx - this.vx) * Math.min(1, dt * 6);
        this.x += this.vx * dt;
        if (this.x < this.minX) { this.x = this.minX; this.facing = 1; }
        if (this.x + this.w > this.maxX) { this.x = this.maxX - this.w; this.facing = -1; }
        this.y = this.baseY + Math.sin(this.timer * 3.8) * 26;
      } else {
        // Ground / hopping enemies
        if (this.hurtFlash <= 0) {
          const wantVx = this.facing * this.speed;
          this.vx += (wantVx - this.vx) * Math.min(1, dt * 7);
        }

        if (this.type === 'grape' && Math.abs(this.vy) < 5 && Math.sin(this.timer * 4.5) > 0.92) {
          this.vy = -340;
          this.facing = player.centerX >= this.centerX ? 1 : -1;
        }

        if (this.type === 'spider') {
          this.shootCd -= dt;
          const dx = player.centerX - this.centerX;
          const dy = player.centerY - this.centerY;
          const dist = Math.hypot(dx, dy);
          if (this.shootCd <= 0 && dist < 360) {
            this.shootCd = 2.1;
            this.facing = dx >= 0 ? 1 : -1;
            const ang = Math.atan2(dy, dx);
            GV.Audio.sfx('webShoot');
            game.projectiles.push({
              kind: 'miniWeb',
              fromBoss: false,
              x: this.centerX,
              y: this.centerY,
              vx: Math.cos(ang) * 260,
              vy: Math.sin(ang) * 260,
              r: 8,
              dmg: 1,
              deflectable: true,
              life: 2.4
            });
          }
        }

        this.vy = Math.min(GV.PHYS.MAX_FALL, this.vy + GV.PHYS.GRAVITY * dt);
        this.x += this.vx * dt;

        // Horizontal patrol bounds & walls
        const edgeC = Math.floor((this.facing > 0 ? this.x + this.w : this.x) / TILE);
        const midR = Math.floor(this.centerY / TILE);
        if (this.x < this.minX || (this.facing < 0 && GV.isSolidTile(room, edgeC, midR, false))) {
          this.facing = 1;
          this.vx = this.speed;
        } else if (this.x + this.w > this.maxX || (this.facing > 0 && GV.isSolidTile(room, edgeC, midR, false))) {
          this.facing = -1;
          this.vx = -this.speed;
        }

        const prevBot = this.y + this.h;
        this.y += this.vy * dt;
        const footR = Math.floor((this.y + this.h) / TILE);
        const midC = Math.floor(this.centerX / TILE);
        const footTile = GV.getTileAt(room, midC, footR);
        if (GV.isSolidTile(room, midC, footR, false) ||
            (footTile === '=' && prevBot <= footR * TILE + 8 && this.vy >= 0)) {
          this.y = footR * TILE - this.h;
          this.vy = 0;
        }
      }

      // Check Garfo melee hit
      const atk = player.getAttackBox();
      if (atk && !player.attackHitIds.has(this.uid) && GV.rectsOverlap(atk, this)) {
        player.attackHitIds.add(this.uid);
        this.hit(game, player.damage, player.centerX <= this.centerX ? 1 : -1);
        if (player.attackDir === 'down') {
          player.vy = -445;
          player.airJumpsLeft = player.abilities.doubleJump ? 1 : 0;
        }
        return;
      }

      // Contact damage to player
      if (!this.dead && GV.rectsOverlap(player, this)) {
        player.takeDamage(game, 1, player.centerX >= this.centerX ? 1 : -1, false);
      }
    }
  }

  GV.Player = Player;
  GV.Enemy = Enemy;
})(window.GV = window.GV || {});
