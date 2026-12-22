(function (CV) {
  'use strict';

  const TILE = CV.TILE;
  let nextUid = 1;

  class Enemy {
    constructor(def) {
      this.uid = 'ce_' + (nextUid++);
      this.type = def.type; // 'ze_cogumelo', 'rei_xadrez', 'super_manga'
      this.minX = (def.minCol || (def.col - 4)) * TILE;
      this.maxX = (def.maxCol || (def.col + 4)) * TILE;
      this.facing = -1;
      this.timer = Math.random() * 1.5;
      this.hurtFlash = 0;
      this.dead = false;

      this.state = 'patrol';
      this.stateTimer = 0;
      this.attackCd = 0.8 + Math.random() * 0.7;
      this.callout = '';
      this.calloutTimer = 0;
      this.activeAttackBox = null;
      this.aimTargetX = 0;
      this.aimTargetY = 0;

      if (this.type === 'ze_cogumelo') {
        this.name = 'Zé Cogumelo';
        this.w = 34;
        this.h = 38;
        this.hp = 46;
        this.maxHp = 46;
        this.speed = 72;
      } else if (this.type === 'rei_xadrez') {
        this.name = 'Rei do Xadrez';
        this.w = 34;
        this.h = 52;
        this.hp = 62;
        this.maxHp = 62;
        this.speed = 76;
      } else if (this.type === 'super_manga') {
        this.name = 'Super Manga';
        this.w = 36;
        this.h = 46;
        this.hp = 68;
        this.maxHp = 68;
        this.speed = 115;
      }

      this.x = def.col * TILE;
      this.y = (def.row + 1) * TILE - this.h;
      this.vx = 0;
      this.vy = 0;
      this.grounded = true;
    }

    get centerX() { return this.x + this.w * 0.5; }
    get centerY() { return this.y + this.h * 0.5; }

    say(text, dur) {
      this.callout = text;
      this.calloutTimer = dur || 0.75;
    }

    hit(game, dmg, knockDir) {
      if (this.dead) return;
      this.hp -= dmg;
      this.hurtFlash = 0.15;
      if (this.state !== 'stomp' && this.state !== 'hang') {
        this.vx = (knockDir || 1) * 165;
        if (this.grounded) this.vy = -140;
      }
      game.hitstop = Math.max(game.hitstop, 0.038);
      game.shake = Math.max(game.shake, 4.5);
      CV.Audio.sfx('hit');
      CV.addText(game, this.centerX, this.y - 10, `${dmg}`, '#ffe97d', 15, 0.65);
      CV.spawnBurst(game, this.centerX, this.centerY, 10, {
        color: ['#fff2a8', '#ffffff', '#ff9e64'],
        speedMin: 60,
        speedMax: 200
      });

      if (this.hp <= 0) {
        this.dead = true;
        CV.spawnBurst(game, this.centerX, this.centerY, 20, {
          color: ['#ffd56b', '#ff6666', '#ffffff'],
          speedMin: 80,
          speedMax: 260
        });
        if (game.player.hp < game.player.maxHp && Math.random() < 0.72) {
          game.drops.push({
            x: this.centerX - 9,
            y: this.centerY - 9,
            w: 18,
            h: 18,
            vy: -220,
            life: 14
          });
        }
      }
    }

    update(dt, game, room, player) {
      if (this.dead) return;
      this.timer += dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.calloutTimer > 0) this.calloutTimer -= dt;
      if (this.attackCd > 0) this.attackCd -= dt;
      this.activeAttackBox = null;

      const dx = player.centerX - this.centerX;
      const dy = player.centerY - this.centerY;
      const dist = Math.hypot(dx, dy);

      if (this.type === 'ze_cogumelo') {
        this._updateZeCogumelo(dt, game, player, dx, dist);
      } else if (this.type === 'rei_xadrez') {
        this._updateReiXadrez(dt, game, player, dx, dy, dist);
      } else if (this.type === 'super_manga') {
        this._updateSuperManga(dt, game, player, dx, dist);
      }

      // Physics & room collision
      if (this.state !== 'hang') {
        this.vy = Math.min(820, this.vy + CV.PHYS.GRAVITY * dt);
      }
      this.x += this.vx * dt;
      // Keep inside patrol corridor or walls
      const edgeC = Math.floor((this.vx >= 0 ? this.x + this.w : this.x) / TILE);
      const midR = Math.floor(this.centerY / TILE);
      if (CV.isSolidTile(room, edgeC, midR, false)) {
        if (this.vx >= 0) this.x = edgeC * TILE - this.w - 0.1;
        else this.x = (edgeC + 1) * TILE + 0.1;
        this.vx = -this.vx * 0.4;
      }
      if (this.x < this.minX) { this.x = this.minX; if (this.state === 'patrol') this.facing = 1; }
      if (this.x + this.w > this.maxX) { this.x = this.maxX - this.w; if (this.state === 'patrol') this.facing = -1; }

      const prevBot = this.y + this.h;
      this.y += this.vy * dt;
      this.grounded = false;
      const footR = Math.floor((this.y + this.h) / TILE);
      const midC = Math.floor(this.centerX / TILE);
      const footTile = CV.getTileAt(room, midC, footR);
      if (this.vy >= 0 && (CV.isSolidTile(room, midC, footR, false) || (footTile === '=' && prevBot <= footR * TILE + 10))) {
        this.y = footR * TILE - this.h;
        if (this.type === 'ze_cogumelo' && this.state === 'stomp') {
          this._onZeStompLand(game, player);
        }
        this.vy = 0;
        this.grounded = true;
      }

      // Player melee hit check
      const atk = player.getAttackBox();
      if (atk && !player.attackHitIds.has(this.uid) && CV.rectsOverlap(atk, this)) {
        player.attackHitIds.add(this.uid);
        this.hit(game, player.damage, player.centerX <= this.centerX ? 1 : -1);
        if (player.attackDir === 'down') {
          player.vy = -445;
        }
        return;
      }

      // Enemy active attack hitbox (Karate punch / Super Manga combo & knee / Ze stomp!)
      if (this.activeAttackBox && CV.rectsOverlap(player, this.activeAttackBox)) {
        player.takeDamage(game, 1, player.centerX >= this.centerX ? 1 : -1, false);
      }

      // Body contact damage
      if (!this.dead && CV.rectsOverlap(player, this)) {
        player.takeDamage(game, 1, player.centerX >= this.centerX ? 1 : -1, false);
      }
    }

    // 1. ZÉ COGUMELO — Único ataque: PISAR EM CIMA DE VOCÊ!
    _updateZeCogumelo(dt, game, player, dx, dist) {
      if (this.state === 'patrol') {
        this.vx = this.facing * this.speed;
        if (dist < 250 && this.grounded && this.attackCd <= 0) {
          this.facing = dx >= 0 ? 1 : -1;
          this.state = 'windup';
          this.stateTimer = 0.36;
          this.vx = 0;
          this.say('VOU PISAR!', 0.65);
        }
      } else if (this.state === 'windup') {
        this.vx = 0;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'leap';
          this.grounded = false;
          this.vy = -610;
          // Aim horizontally to land right above Capivara!
          const aimVx = Math.max(-240, Math.min(240, (player.centerX - this.centerX) * 1.45));
          this.vx = aimVx;
          CV.Audio.sfx('jump');
        }
      } else if (this.state === 'leap') {
        // When near apex or directly above Capivara -> pause briefly & STOMP!
        if (this.vy >= -40 || Math.abs(player.centerX - this.centerX) < 18) {
          this.state = 'hang';
          this.stateTimer = 0.20;
          this.vx = 0;
          this.vy = 0;
          this.say('PISÃO!!', 0.65);
        }
      } else if (this.state === 'hang') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'stomp';
          this.vy = 780;
          this.vx = 0;
        }
      } else if (this.state === 'stomp') {
        this.vx = 0;
        this.activeAttackBox = { x: this.x - 8, y: this.y + 8, w: this.w + 16, h: this.h };
      } else if (this.state === 'recover') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'patrol';
          this.attackCd = 1.05;
        }
      }
    }

    _onZeStompLand(game, player) {
      this.state = 'recover';
      this.stateTimer = 0.65;
      game.shake = Math.max(game.shake, 7);
      CV.Audio.sfx('stomp');
      CV.spawnBurst(game, this.centerX, this.y + this.h, 14, {
        color: ['#ff5e62', '#ffffff', '#d6b28d'],
        angle: -Math.PI / 2,
        spread: 2.6,
        speedMin: 60,
        speedMax: 210
      });
      // Ground stomp shockwave right underneath Ze Cogumelo!
      const shockBox = { x: this.centerX - 44, y: this.y + this.h - 24, w: 88, h: 28 };
      if (CV.rectsOverlap(player, shockBox)) {
        player.takeDamage(game, 1, player.centerX >= this.centerX ? 1 : -1, false);
      }
    }

    // 2. REI DO XADREZ — Lança-Míssil + Soco de Caratê!
    _updateReiXadrez(dt, game, player, dx, dy, dist) {
      if (this.state === 'patrol') {
        this.vx = this.facing * this.speed;
        if (this.attackCd <= 0 && this.grounded && Math.abs(dy) < 160) {
          this.facing = dx >= 0 ? 1 : -1;
          if (dist < 125) {
            // SOCO DE CARATÊ!
            this.state = 'karate_windup';
            this.stateTimer = 0.30;
            this.vx = 0;
            this.say('SOCO DE CARATÊ!', 0.75);
          } else if (dist < 430) {
            // LANÇA-MÍSSIL!
            this.state = 'missile_aim';
            this.stateTimer = 0.58;
            this.vx = 0;
            this.aimTargetX = player.centerX;
            this.aimTargetY = player.centerY;
            this.say('LANÇA-MÍSSIL!', 0.85);
          }
        }
      } else if (this.state === 'karate_windup') {
        this.vx = 0;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'karate_strike';
          this.stateTimer = 0.16;
          this.vx = this.facing * 260;
          CV.Audio.sfx('karate');
          CV.spawnBurst(game, this.centerX + this.facing * 28, this.centerY, 8, {
            color: ['#ffffff', '#ffe866'],
            angle: this.facing > 0 ? 0 : Math.PI,
            spread: 0.7,
            speedMin: 80,
            speedMax: 200,
            gravity: 0
          });
        }
      } else if (this.state === 'karate_strike') {
        this.stateTimer -= dt;
        this.activeAttackBox = {
          x: this.facing > 0 ? this.x + this.w - 4 : this.x - 46,
          y: this.y + 8,
          w: 50,
          h: 34
        };
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.55;
          this.vx = 0;
        }
      } else if (this.state === 'missile_aim') {
        this.vx = 0;
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        this.aimTargetX = player.centerX;
        this.aimTargetY = player.centerY;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          // FIRE MISSILE!
          const sx = this.centerX + this.facing * 24;
          const sy = this.y + 18;
          const ang = Math.atan2(this.aimTargetY - sy, this.aimTargetX - sx);
          CV.Audio.sfx('missile');
          game.projectiles.push({
            kind: 'missile',
            fromBoss: false,
            x: sx,
            y: sy,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            r: 10,
            dmg: 1,
            life: 3.0
          });
          CV.spawnBurst(game, sx, sy, 10, { color: ['#ffae42', '#ff4757', '#dcdcdc'], speedMin: 40, speedMax: 150, gravity: 0 });
          this.state = 'recover';
          this.stateTimer = 0.75;
        }
      } else if (this.state === 'recover') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'patrol';
          this.attackCd = 1.15;
        }
      }
    }

    // 3. SUPER MANGA — Combo de 3 Socos + Joelhada!
    _updateSuperManga(dt, game, player, dx, dist) {
      if (this.state === 'patrol') {
        if (dist < 320) {
          this.facing = dx >= 0 ? 1 : -1;
          this.vx = this.facing * this.speed;
        } else {
          this.vx = this.facing * (this.speed * 0.65);
        }
        if (dist < 145 && this.grounded && this.attackCd <= 0) {
          this.facing = dx >= 0 ? 1 : -1;
          this.state = 'combo_windup';
          this.stateTimer = 0.28;
          this.vx = 0;
          this.say('COMBO DE SOCOS!', 0.9);
        }
      } else if (this.state === 'combo_windup') {
        this.vx = 0;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'punch1';
          this.stateTimer = 0.16;
          this.vx = this.facing * 180;
          CV.Audio.sfx('punch');
        }
      } else if (this.state === 'punch1' || this.state === 'punch2' || this.state === 'punch3') {
        this.stateTimer -= dt;
        this.activeAttackBox = {
          x: this.facing > 0 ? this.x + this.w - 4 : this.x - 42,
          y: this.y + 6,
          w: 46,
          h: 34
        };
        if (this.stateTimer <= 0) {
          if (this.state === 'punch1') {
            this.state = 'punch2';
            this.stateTimer = 0.16;
            this.vx = this.facing * 190;
            CV.Audio.sfx('punch');
          } else if (this.state === 'punch2') {
            this.state = 'punch3';
            this.stateTimer = 0.16;
            this.vx = this.facing * 200;
            CV.Audio.sfx('punch');
          } else {
            this.state = 'knee_windup';
            this.stateTimer = 0.22;
            this.vx = 0;
            this.say('JOELHADA!!', 0.85);
          }
        }
      } else if (this.state === 'knee_windup') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'knee_strike';
          this.stateTimer = 0.28;
          this.vx = this.facing * 350;
          this.vy = -270;
          this.grounded = false;
          CV.Audio.sfx('knee');
          CV.spawnBurst(game, this.centerX, this.centerY, 12, {
            color: ['#ffe347', '#ff8c24', '#ff3b30'],
            speedMin: 70,
            speedMax: 220,
            gravity: 0
          });
        }
      } else if (this.state === 'knee_strike') {
        this.stateTimer -= dt;
        this.activeAttackBox = {
          x: this.facing > 0 ? this.x + this.w - 6 : this.x - 46,
          y: this.y + 2,
          w: 52,
          h: 42
        };
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.85;
          this.vx *= 0.3;
        }
      } else if (this.state === 'recover') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'patrol';
          this.attackCd = 1.05;
        }
      }
    }
  }

  CV.Enemy = Enemy;
})(window.CV = window.CV || {});
