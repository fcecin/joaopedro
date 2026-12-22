(function (DH) {
  'use strict';

  const TILE = DH.TILE;

  DH.PHYS = {
    GRAVITY: 1480,
    MAX_FALL: 780,
    RUN_SPEED: 278,
    DASH_PASSIVE_RUN_SPEED: 318, // Unlocking Dash upgrades overall movement feel!
    GROUND_ACCEL: 2600,
    AIR_ACCEL: 1900,
    JUMP_VY: -568,
    DOUBLE_JUMP_VY: -548,
    DASH_SPEED: 665,
    DASH_DUR: 0.21,
    DASH_CD: 0.36,
    DASH_JUMP_VX: 425,
    COYOTE: 0.11,
    JUMP_BUF: 0.12
  };

  DH.SHOP_PRICES = [15, 25, 40, 60, 85];

  DH.rectsOverlap = function (a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  };

  DH.isSolidTile = function (room, c, r, includeOneWay, game) {
    if (r < 0 || r >= room.rows || c < 0 || c >= room.cols) return false;
    // Dynamic destructible floor segments in Golem Boss Arena!
    if (room.isBossRoom && (r === 15 || r === 16) && c >= 2 && c <= 29 && game && game.boss) {
      return game.boss.isFloorColSolid(c);
    }
    const ch = room.grid[r][c];
    if (ch === '#') return true;
    if (ch === 'B' && room.bossLocked) return true;
    if (includeOneWay && ch === '=') return true;
    return false;
  };

  DH.spawnBurst = function (game, x, y, count, opts) {
    opts = opts || {};
    const color = opts.color || '#ffffff';
    const speedMin = opts.speedMin !== undefined ? opts.speedMin : 50;
    const speedMax = opts.speedMax !== undefined ? opts.speedMax : 220;
    const sizeMin = opts.sizeMin || 2.5;
    const sizeMax = opts.sizeMax || 5.5;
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
        heart: !!opts.heart,
        star: !!opts.star,
        square: !!opts.square
      });
    }
  };

  DH.addText = function (game, x, y, text, color, size, life) {
    game.texts.push({
      x: x,
      y: y,
      vy: -46,
      text: text,
      color: color || '#ffffff',
      size: size || 16,
      life: life || 0.9,
      maxLife: life || 0.9
    });
  };

  class DinoPlayer {
    constructor(x, y, easyMode) {
      this.x = x;
      this.y = y;
      this.w = 30;
      this.h = 36;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.grounded = false;

      // Health & Combat Progression
      this.easyMode = !!easyMode;
      this.maxHp = easyMode ? 10 : 6;
      this.hp = this.maxHp;
      this.baseDamage = 15;
      this.bonusDamage = 0;       // From world pickups (Fase 2 Dojo)
      this.shopDamageLevel = 0;   // 0..5 (+4 dmg per level)
      this.shopHpLevel = 0;       // 0..5 (+1 maxHp per level)
      this.coins = 0;

      // Healing by hitting enemies (3 hits = heal +2 hearts!)
      this.healHits = 0;          // 0..3
      this.healAuraTimer = 0;

      // Kunai ranged ammo (refilled from breaking crates!)
      this.kunais = 6;
      this.maxKunais = 15;
      this.kunaiCd = 0;

      // Metroidvania Abilities
      this.abilities = {
        dash: false,
        doubleJump: false
      };

      // Movement timers
      this.coyoteTimer = 0;
      this.jumpBufTimer = 0;
      this.dropThroughTimer = 0;
      this.airJumpsLeft = 0;

      // Dash state
      this.dashTimer = 0;
      this.dashCd = 0;
      this.dashDir = 1;
      this.airDashAvailable = true;
      this.afterimages = [];

      // Katanada + Hold-After-Attack Charge mechanic
      this.attackTimer = 0;
      this.attackDur = 0.16;
      this.attackCd = 0;
      this.attackDir = 'side'; // 'side', 'up', 'down'
      this.attackId = 0;
      this.attackHitSet = new Set();
      this.attackChargedLevel = 0; // 0 = normal, 1 = partial hold, 2 = full Super Katanada!

      // Hold-after-attack state
      this.holdingAfterAttack = false;
      this.chargeTime = 0;
      this.chargeReadyNotified = false;

      // Damage / Invulnerability / Visual animation
      this.invulnTimer = 0;
      this.hurtTimer = 0;
      this.runAnim = 0;
      this.squashX = 1;
      this.squashY = 1;

      // Sophie petting & Duo Finisher visual hooks
      this.petAnimTimer = 0;
      this.duoFinisherTimer = 0;
      this.duoStartX = 0;
      this.duoStartY = 0;

      // Flowing Hero Cape points (6-segment trail!)
      this.cape = [];
      for (let i = 0; i < 6; i++) {
        this.cape.push({ x: x, y: y + 10 });
      }
    }

    get cx() { return this.x + this.w * 0.5; }
    get cy() { return this.y + this.h * 0.5; }

    getKatanaDamage(chargedLevel) {
      const base = this.baseDamage + this.bonusDamage + this.shopDamageLevel * 4;
      if (chargedLevel === 2) return Math.round(base * 2.1);
      if (chargedLevel === 1) return Math.round(base * 1.45);
      return base;
    }

    getKunaiDamage() {
      const base = this.baseDamage + this.bonusDamage + this.shopDamageLevel * 4;
      return Math.max(10, Math.round(base * 0.72));
    }

    getDamageUpgradePrice() {
      if (this.shopDamageLevel >= DH.SHOP_PRICES.length) return null;
      return DH.SHOP_PRICES[this.shopDamageLevel];
    }

    getHpUpgradePrice() {
      if (this.shopHpLevel >= DH.SHOP_PRICES.length) return null;
      return DH.SHOP_PRICES[this.shopHpLevel];
    }

    buyDamageUpgrade(game) {
      const price = this.getDamageUpgradePrice();
      if (price === null || this.coins < price) return false;
      this.coins -= price;
      this.shopDamageLevel++;
      DH.Audio.play('shopBuy');
      DH.addText(game, this.cx, this.y - 18, '+4 DANO!', '#fde047', 17, 1.1);
      return true;
    }

    buyHpUpgrade(game) {
      const price = this.getHpUpgradePrice();
      if (price === null || this.coins < price) return false;
      this.coins -= price;
      this.shopHpLevel++;
      this.maxHp += 1;
      this.hp = Math.min(this.maxHp, this.hp + 1);
      DH.Audio.play('shopBuy');
      DH.addText(game, this.cx, this.y - 18, '+1 CORAÇÃO MÁX!', '#f43f5e', 17, 1.1);
      return true;
    }

    registerEnemyHit(game) {
      if (this.healHits < 3) {
        this.healHits++;
        if (this.healHits === 3) {
          DH.Audio.play('healReady');
          DH.addText(game, this.cx, this.y - 24, 'CURA PRONTA! [Q]', '#4ade80', 14, 1.1);
        }
      }
    }

    tryHeal(game) {
      if (this.healHits < 3) {
        const left = 3 - this.healHits;
        DH.Audio.play('noAmmo');
        DH.addText(game, this.cx, this.y - 16, `Faltam ${left} golpe${left > 1 ? 's' : ''} para curar!`, '#fca5a5', 13, 0.85);
        return false;
      }
      if (this.hp >= this.maxHp) {
        DH.Audio.play('noAmmo');
        DH.addText(game, this.cx, this.y - 16, 'Vida já está cheia!', '#bbf7d0', 13, 0.85);
        return false;
      }
      this.healHits = 0;
      const before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + 2);
      const gained = this.hp - before;
      this.healAuraTimer = 0.55;
      DH.Audio.play('heal');
      DH.spawnBurst(game, this.cx, this.cy, 16, {
        color: ['#4ade80', '#f472b6', '#ffffff'],
        speedMin: 40,
        speedMax: 165,
        gravity: -80,
        heart: true
      });
      DH.addText(game, this.cx, this.y - 22, `+${gained} ♥ CURADO!`, '#4ade80', 18, 1.05);
      return true;
    }

    addKunais(amount, game) {
      const before = this.kunais;
      this.kunais = Math.min(this.maxKunais, this.kunais + amount);
      const added = this.kunais - before;
      if (game) {
        DH.addText(
          game,
          this.cx,
          this.y - 18,
          added > 0 ? `+${added} KUNAIS!` : 'KUNAIS NO MÁXIMO!',
          '#38bdf8',
          15,
          0.95
        );
      }
    }

    takeDamage(game, dmg, knockX, label) {
      if (this.invulnTimer > 0 || this.dashTimer > 0 || this.duoFinisherTimer > 0) return false;
      const finalDmg = Math.max(1, Math.round(dmg));
      this.hp = Math.max(0, this.hp - finalDmg);
      this.invulnTimer = this.easyMode ? 1.35 : 1.05;
      this.hurtTimer = 0.22;
      this.holdingAfterAttack = false;
      this.chargeTime = 0;
      this.vx = (knockX || -this.facing) * 260;
      this.vy = -270;
      game.hitsTaken++;
      game.shake = Math.max(game.shake, 8);
      game.hitstop = Math.max(game.hitstop, 0.055);
      DH.Audio.play('hurt');
      DH.spawnBurst(game, this.cx, this.cy, 12, {
        color: ['#ef4444', '#fca5a5', '#ffffff'],
        speedMin: 80,
        speedMax: 240
      });
      DH.addText(game, this.cx, this.y - 14, label || `-${finalDmg} ♥`, '#f87171', 17, 0.9);
      return true;
    }

    getAttackBox() {
      if (this.attackTimer <= 0) return null;
      const superBonus = this.attackChargedLevel === 2 ? 22 : (this.attackChargedLevel === 1 ? 10 : 0);
      if (this.attackDir === 'up') {
        const w = 52 + superBonus;
        const h = 44 + superBonus * 0.6;
        return { x: this.cx - w * 0.5, y: this.y - h + 6, w: w, h: h };
      }
      if (this.attackDir === 'down') {
        const w = 52 + superBonus;
        const h = 44 + superBonus * 0.5;
        return { x: this.cx - w * 0.5, y: this.y + this.h - 4, w: w, h: h };
      }
      const w = 54 + superBonus;
      const h = 38 + superBonus * 0.45;
      return {
        x: this.facing > 0 ? this.x + this.w - 6 : this.x - w + 6,
        y: this.cy - h * 0.5,
        w: w,
        h: h
      };
    }

    _triggerKatana(game, input, chargedLevel) {
      this.attackChargedLevel = chargedLevel || 0;
      this.attackDur = chargedLevel === 2 ? 0.22 : 0.16;
      this.attackTimer = this.attackDur;
      this.attackCd = chargedLevel === 2 ? 0.26 : 0.22;
      this.attackId++;
      this.attackHitSet.clear();

      if (input.up) this.attackDir = 'up';
      else if (input.down && !this.grounded) this.attackDir = 'down';
      else this.attackDir = 'side';

      if (chargedLevel === 2) {
        DH.Audio.play('superKatana');
        game.shake = Math.max(game.shake, 5);
        this.vx += this.facing * 90;
        DH.spawnBurst(game, this.cx + this.facing * 20, this.cy, 14, {
          color: ['#fde047', '#38bdf8', '#ffffff'],
          speedMin: 90,
          speedMax: 280,
          gravity: 100
        });
        DH.addText(game, this.cx, this.y - 20, 'SUPER KATANADA!', '#fde047', 15, 0.75);
      } else if (chargedLevel === 1) {
        DH.Audio.play('superKatana');
        DH.spawnBurst(game, this.cx + this.facing * 16, this.cy, 8, {
          color: ['#7dd3fc', '#fde047'],
          speedMin: 60,
          speedMax: 190,
          gravity: 120
        });
      } else {
        DH.Audio.play('katana');
      }
    }

    _throwKunai(game, input) {
      if (this.kunaiCd > 0) return;
      if (this.kunais <= 0) {
        this.kunaiCd = 0.22;
        DH.Audio.play('noAmmo');
        DH.addText(game, this.cx, this.y - 16, 'Sem Kunai! Quebre caixas!', '#fbbf24', 14, 0.9);
        return;
      }
      this.kunais--;
      this.kunaiCd = 0.2;
      DH.Audio.play('kunai');

      let dx = this.facing;
      let dy = 0;
      if (input.up && (input.left || input.right)) {
        dx = this.facing * 0.75;
        dy = -0.66;
      } else if (input.up) {
        dx = 0;
        dy = -1;
      }
      const speed = 770;
      game.projectiles.push({
        fromPlayer: true,
        kind: 'kunai',
        x: this.cx + dx * 16,
        y: this.cy - 2 + dy * 10,
        vx: dx * speed,
        vy: dy * speed,
        angle: Math.atan2(dy, dx),
        r: 7,
        dmg: this.getKunaiDamage(),
        life: 1.15
      });
      DH.spawnBurst(game, this.cx + dx * 16, this.cy, 4, {
        color: ['#e2e8f0', '#38bdf8'],
        speedMin: 40,
        speedMax: 110,
        gravity: 0
      });
    }

    update(dt, input, room, game) {
      const P = DH.PHYS;

      if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
      if (this.attackCd > 0) this.attackCd = Math.max(0, this.attackCd - dt);
      if (this.kunaiCd > 0) this.kunaiCd = Math.max(0, this.kunaiCd - dt);
      if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - dt);
      if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
      if (this.healAuraTimer > 0) this.healAuraTimer = Math.max(0, this.healAuraTimer - dt);
      if (this.petAnimTimer > 0) this.petAnimTimer = Math.max(0, this.petAnimTimer - dt);

      // Update squash recovery
      this.squashX += (1 - this.squashX) * Math.min(1, dt * 16);
      this.squashY += (1 - this.squashY) * Math.min(1, dt * 16);

      // Decay dash afterimages
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].life -= dt;
        if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
      }

      // Special Finale Mode: Duo Finisher cinematic lunge!
      if (this.duoFinisherTimer > 0) {
        this.duoFinisherTimer = Math.max(0, this.duoFinisherTimer - dt);
        this._updateCape(dt, game.time);
        return;
      }

      // Check if Sophie is currently compelling Dino to pet her (same Attack key!)
      const sophieNeedsPets = !!(game.boss && game.boss.isForcedPettingActive && game.boss.isForcedPettingActive());
      const duoReady = !!(game.boss && game.boss.isDuoFinisherReady && game.boss.isDuoFinisherReady());

      // Facing & horizontal movement
      const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveX !== 0 && this.dashTimer <= 0) this.facing = moveX;

      if (this.grounded) {
        this.coyoteTimer = P.COYOTE;
        this.airJumpsLeft = this.abilities.doubleJump ? 1 : 0;
        this.airDashAvailable = true;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (input.jumpPressed) this.jumpBufTimer = P.JUMP_BUF;
      else this.jumpBufTimer = Math.max(0, this.jumpBufTimer - dt);

      // Heal action [Q / H]
      if (input.healPressed) {
        this.tryHeal(game);
      }

      // Dash trigger [Shift / L]
      if (input.dashPressed && this.abilities.dash && this.dashCd <= 0 && this.dashTimer <= 0 && (this.grounded || this.airDashAvailable)) {
        this.dashTimer = P.DASH_DUR;
        this.dashCd = P.DASH_CD;
        this.dashDir = moveX !== 0 ? moveX : this.facing;
        this.facing = this.dashDir;
        if (!this.grounded) this.airDashAvailable = false;
        this.vx = this.dashDir * P.DASH_SPEED;
        this.vy = 0;
        this.squashX = 1.32;
        this.squashY = 0.74;
        DH.Audio.play('dash');
        DH.spawnBurst(game, this.cx, this.cy, 10, {
          color: ['#ef4444', '#4ade80', '#ffffff'],
          speedMin: 60,
          speedMax: 210,
          angle: this.dashDir > 0 ? Math.PI : 0,
          spread: 0.9,
          gravity: 50
        });
      }

      // Drop-through one-way platform
      if (input.jumpPressed && input.down && this.grounded) {
        const footRow = Math.floor((this.y + this.h + 2) / TILE);
        const colA = Math.floor((this.x + 4) / TILE);
        const colB = Math.floor((this.x + this.w - 4) / TILE);
        const tileA = room.grid[footRow] && room.grid[footRow][colA];
        const tileB = room.grid[footRow] && room.grid[footRow][colB];
        if (tileA === '=' || tileB === '=') {
          this.dropThroughTimer = 0.22;
          this.y += 4;
          this.vy = 80;
          this.grounded = false;
          this.jumpBufTimer = 0;
        }
      }

      // Jump / Dash-Jump / Double Jump
      if (this.jumpBufTimer > 0) {
        if (this.coyoteTimer > 0) {
          const wasDashing = this.dashTimer > 0;
          this.vy = P.JUMP_VY;
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpBufTimer = 0;
          if (wasDashing) {
            // Super smooth Dash-Jump momentum carry!
            this.dashTimer = 0;
            this.vx = this.dashDir * P.DASH_JUMP_VX;
            this.vy = P.JUMP_VY * 1.03;
          }
          this.squashX = 0.78;
          this.squashY = 1.24;
          DH.Audio.play('jump');
          DH.spawnBurst(game, this.cx, this.y + this.h, 6, {
            color: ['#e2e8f0', '#86efac'],
            speedMin: 30,
            speedMax: 120,
            gravity: 160
          });
        } else if (this.airJumpsLeft > 0) {
          this.airJumpsLeft--;
          this.dashTimer = 0;
          this.vy = P.DOUBLE_JUMP_VY;
          this.jumpBufTimer = 0;
          this.squashX = 0.74;
          this.squashY = 1.28;
          DH.Audio.play('doubleJump');
          DH.spawnBurst(game, this.cx, this.y + this.h, 12, {
            color: ['#c4b5fd', '#ffffff', '#ef4444'],
            speedMin: 60,
            speedMax: 190,
            gravity: 80
          });
        }
      }

      // Variable jump height cut
      if (!input.jumpHeld && this.vy < -220 && this.dashTimer <= 0) {
        this.vy += P.GRAVITY * 1.55 * dt;
      }

      // Combat / Special Sophie Petting / Duo Finisher
      if (duoReady) {
        this.holdingAfterAttack = false;
        this.chargeTime = 0;
        if (input.attackPressed) {
          game.boss.triggerDuoFinisher(game);
        }
      } else if (sophieNeedsPets) {
        this.holdingAfterAttack = false;
        this.chargeTime = 0;
        if (input.attackPressed) {
          game.boss.petSophie(game);
        }
      } else {
        // Normal Katanada + Hold-After-Attack Charge mechanic!
        if (input.attackPressed && this.attackCd <= 0) {
          this._triggerKatana(game, input, 0);
          this.holdingAfterAttack = true;
          this.chargeTime = 0;
          this.chargeReadyNotified = false;
        } else if (this.holdingAfterAttack) {
          if (input.attackHeld) {
            this.chargeTime += dt;
            if (this.chargeTime >= 0.45 && !this.chargeReadyNotified) {
              this.chargeReadyNotified = true;
              DH.Audio.play('chargeReady');
              DH.spawnBurst(game, this.cx, this.cy, 10, {
                color: ['#fde047', '#ffffff'],
                speedMin: 50,
                speedMax: 140,
                gravity: 0
              });
            }
          } else {
            // Released after holding!
            if (this.chargeTime >= 0.45) {
              this._triggerKatana(game, input, 2);
            } else if (this.chargeTime >= 0.22) {
              this._triggerKatana(game, input, 1);
            }
            this.holdingAfterAttack = false;
            this.chargeTime = 0;
            this.chargeReadyNotified = false;
          }
        }

        // Kunai Ranged Attack [C / K / Right Click]
        if (input.kunaiPressed) {
          this._throwKunai(game, input);
        }
      }

      // Horizontal & vertical velocities
      if (this.dashTimer > 0) {
        this.dashTimer = Math.max(0, this.dashTimer - dt);
        this.vx = this.dashDir * P.DASH_SPEED;
        this.vy = 0;
        if (Math.random() < 0.72) {
          this.afterimages.push({
            x: this.x,
            y: this.y,
            facing: this.facing,
            life: 0.16,
            maxLife: 0.16
          });
        }
      } else {
        const maxSpeed = this.abilities.dash ? P.DASH_PASSIVE_RUN_SPEED : P.RUN_SPEED;
        const targetVx = moveX * maxSpeed;
        const accel = this.grounded ? P.GROUND_ACCEL : P.AIR_ACCEL;
        if (this.hurtTimer <= 0) {
          if (this.vx < targetVx) this.vx = Math.min(targetVx, this.vx + accel * dt);
          else if (this.vx > targetVx) this.vx = Math.max(targetVx, this.vx - accel * dt);
        }
        this.vy = Math.min(P.MAX_FALL, this.vy + P.GRAVITY * dt);
      }

      // Move X + Solid Tile Collision
      this.x += this.vx * dt;
      this._resolveX(room, game);

      // Move Y + Solid & One-Way Collision
      const prevBottom = this.y + this.h;
      const wasGrounded = this.grounded;
      this.y += this.vy * dt;
      this.grounded = false;
      this._resolveY(room, prevBottom, game);

      if (this.grounded && !wasGrounded) {
        this.squashX = 1.22;
        this.squashY = 0.8;
      }

      // Run animation cycle
      if (this.grounded && Math.abs(this.vx) > 25) {
        this.runAnim += dt * (Math.abs(this.vx) / 28);
      } else {
        this.runAnim = 0;
      }

      // Boss Arena pit recovery (if floor segment was removed by Golem!)
      if (room.isBossRoom && this.y > room.height + 24 && game.boss) {
        const safe = game.boss.getSafeFloorSpot();
        this.x = safe.x - this.w * 0.5;
        this.y = safe.y - this.h - 28;
        this.vx = 0;
        this.vy = -220;
        this.airJumpsLeft = this.abilities.doubleJump ? 1 : 0;
        this.airDashAvailable = true;
        this.takeDamage(game, 1, 0, 'CAIU NO BURACO! -1 ♥');
      }

      this._updateCape(dt, game.time);
    }

    _resolveX(room, game) {
      const topR = Math.floor((this.y + 3) / TILE);
      const botR = Math.floor((this.y + this.h - 3) / TILE);
      if (this.vx > 0) {
        const col = Math.floor((this.x + this.w) / TILE);
        for (let r = topR; r <= botR; r++) {
          if (DH.isSolidTile(room, col, r, false, game)) {
            this.x = col * TILE - this.w - 0.01;
            this.vx = 0;
            this.dashTimer = 0;
            break;
          }
        }
      } else if (this.vx < 0) {
        const col = Math.floor(this.x / TILE);
        for (let r = topR; r <= botR; r++) {
          if (DH.isSolidTile(room, col, r, false, game)) {
            this.x = (col + 1) * TILE + 0.01;
            this.vx = 0;
            this.dashTimer = 0;
            break;
          }
        }
      }
    }

    _resolveY(room, prevBottom, game) {
      const leftC = Math.floor((this.x + 4) / TILE);
      const rightC = Math.floor((this.x + this.w - 4) / TILE);

      if (this.vy >= 0) {
        const row = Math.floor((this.y + this.h) / TILE);
        for (let c = leftC; c <= rightC; c++) {
          const solid = DH.isSolidTile(room, c, row, false, game);
          const oneWay = !solid && this.dropThroughTimer <= 0 && DH.isSolidTile(room, c, row, true, game) && prevBottom <= row * TILE + 6;
          if (solid || oneWay) {
            this.y = row * TILE - this.h;
            this.vy = 0;
            this.grounded = true;
            break;
          }
        }
      } else if (this.vy < 0) {
        const row = Math.floor(this.y / TILE);
        for (let c = leftC; c <= rightC; c++) {
          if (DH.isSolidTile(room, c, row, false, game)) {
            this.y = (row + 1) * TILE + 0.01;
            this.vy = 0;
            break;
          }
        }
      }
    }

    _updateCape(dt, time) {
      // Anchor at Dino's neck/back
      const anchorX = this.cx - this.facing * 6;
      const anchorY = this.y + 13;
      this.cape[0].x = anchorX;
      this.cape[0].y = anchorY;

      const segLen = 5.5;
      for (let i = 1; i < this.cape.length; i++) {
        const prev = this.cape[i - 1];
        const pt = this.cape[i];
        const flutter = Math.sin(time * 9 + i * 1.1) * (Math.abs(this.vx) > 40 ? 2.5 : 1.1);
        const targetX = prev.x - this.facing * (segLen + (this.dashTimer > 0 ? 4 : 0));
        const targetY = prev.y + 2.4 + flutter - Math.min(3, Math.max(-3, this.vy * 0.004));
        const lerp = Math.min(1, dt * (this.dashTimer > 0 ? 28 : 18));
        pt.x += (targetX - pt.x) * lerp;
        pt.y += (targetY - pt.y) * lerp;

        // Keep length constrained
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > segLen * 1.45) {
          pt.x = prev.x + (dx / dist) * segLen * 1.45;
          pt.y = prev.y + (dy / dist) * segLen * 1.45;
        }
      }
    }
  }

  DH.DinoPlayer = DinoPlayer;
})(window.DH = window.DH || {});
