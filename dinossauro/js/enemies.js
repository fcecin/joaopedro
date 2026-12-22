(function (DH) {
  'use strict';

  const TILE = DH.TILE;

  // =========================================================================
  // WOODEN KUNAI CRATE
  // =========================================================================
  class Crate {
    constructor(def) {
      this.id = def.id;
      this.w = 30;
      this.h = 30;
      this.x = def.col * TILE;
      this.y = (def.row + 1) * TILE - this.h;
      this.broken = false;
      this.kunaiAmount = def.kunaiAmount || 5;
      this.hitFlash = 0;
    }

    get cx() { return this.x + this.w * 0.5; }
    get cy() { return this.y + this.h * 0.5; }

    smash(game) {
      if (this.broken) return;
      this.broken = true;
      DH.Audio.play('crateBreak');
      DH.spawnBurst(game, this.cx, this.cy, 14, {
        color: ['#b45309', '#d97706', '#fde68a'],
        speedMin: 70,
        speedMax: 240,
        gravity: 520,
        square: true
      });
      game.player.addKunais(this.kunaiAmount, game);
      DH.spawnCoins(game, this.cx, this.cy - 6, 2);
    }
  }

  // =========================================================================
  // COIN DROPS (For the Shop Menu!)
  // =========================================================================
  DH.spawnCoins = function (game, x, y, totalValue) {
    // Split into shiny collectible coins worth 1 or 2 each
    let rem = totalValue;
    while (rem > 0) {
      const val = rem >= 4 ? 2 : 1;
      rem -= val;
      game.coins.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 190,
        vy: -170 - Math.random() * 140,
        val: val,
        r: val > 1 ? 8 : 6.5,
        life: 16,
        spin: Math.random() * Math.PI * 2
      });
    }
  };

  // =========================================================================
  // BASE ENEMY
  // =========================================================================
  class Enemy {
    constructor(def, stats) {
      this.type = def.type;
      this.name = stats.name;
      this.w = stats.w;
      this.h = stats.h;
      this.x = def.col * TILE;
      this.y = (def.row + 1) * TILE - this.h;
      this.minX = (def.minCol !== undefined ? def.minCol : def.col - 4) * TILE;
      this.maxX = (def.maxCol !== undefined ? def.maxCol : def.col + 4) * TILE;

      this.maxHp = stats.hp;
      this.hp = stats.hp;
      this.coinDrop = stats.coins;
      this.speed = stats.speed;

      this.vx = 0;
      this.vy = 0;
      this.facing = -1;
      this.grounded = false;
      this.dead = false;

      this.state = 'patrol'; // 'patrol', 'chase', 'windup', 'attack', 'recover'
      this.stateTimer = 0;
      this.attackType = null;
      this.attackDidHit = false;
      this.attackCd = 0.4 + Math.random() * 0.5;
      this.hitFlash = 0;
      this.anim = Math.random() * 10;
      this.callout = null;
      this.calloutTimer = 0;
    }

    get cx() { return this.x + this.w * 0.5; }
    get cy() { return this.y + this.h * 0.5; }

    showCallout(text, dur) {
      this.callout = text;
      this.calloutTimer = dur || 0.75;
    }

    takeDamage(game, dmg, knockDir) {
      if (this.dead) return false;
      this.hp -= dmg;
      this.hitFlash = 0.16;
      this.vx = (knockDir || 1) * (this.type === 'ovo_jonas' ? 110 : 190);
      this.vy = this.type === 'ovo_jonas' ? -90 : -150;
      DH.Audio.play('hit');
      DH.spawnBurst(game, this.cx, this.cy, 8, {
        color: ['#ffffff', '#fde047', '#f87171'],
        speedMin: 60,
        speedMax: 210
      });
      DH.addText(game, this.cx, this.y - 8, `${dmg}`, '#ffffff', 16, 0.7);
      game.player.registerEnemyHit(game);

      if (this.hp <= 0) {
        this.dead = true;
        DH.Audio.play('enemyDie');
        DH.spawnBurst(game, this.cx, this.cy, 18, {
          color: this.getDeathColors(),
          speedMin: 70,
          speedMax: 260
        });
        DH.spawnCoins(game, this.cx, this.cy - 8, this.coinDrop);
        DH.addText(game, this.cx, this.y - 14, `+$${this.coinDrop}`, '#fde047', 16, 0.95);
        return true;
      }
      return false;
    }

    getDeathColors() {
      return ['#ffffff', '#94a3b8'];
    }

    _applyPhysics(dt, room, game) {
      this.vy = Math.min(720, this.vy + 1400 * dt);

      // Horizontal + tile wall check
      this.x += this.vx * dt;
      const topR = Math.floor((this.y + 4) / TILE);
      const botR = Math.floor((this.y + this.h - 4) / TILE);
      if (this.vx > 0) {
        const c = Math.floor((this.x + this.w) / TILE);
        for (let r = topR; r <= botR; r++) {
          if (DH.isSolidTile(room, c, r, false, game)) {
            this.x = c * TILE - this.w - 0.1;
            this.vx = 0;
            this.facing = -1;
            break;
          }
        }
      } else if (this.vx < 0) {
        const c = Math.floor(this.x / TILE);
        for (let r = topR; r <= botR; r++) {
          if (DH.isSolidTile(room, c, r, false, game)) {
            this.x = (c + 1) * TILE + 0.1;
            this.vx = 0;
            this.facing = 1;
            break;
          }
        }
      }

      // Vertical + floor check
      const prevBot = this.y + this.h;
      this.y += this.vy * dt;
      this.grounded = false;
      const leftC = Math.floor((this.x + 4) / TILE);
      const rightC = Math.floor((this.x + this.w - 4) / TILE);
      if (this.vy >= 0) {
        const r = Math.floor((this.y + this.h) / TILE);
        for (let c = leftC; c <= rightC; c++) {
          const solid = DH.isSolidTile(room, c, r, false, game);
          const oneWay = !solid && DH.isSolidTile(room, c, r, true, game) && prevBot <= r * TILE + 6;
          if (solid || oneWay) {
            this.y = r * TILE - this.h;
            this.vy = 0;
            this.grounded = true;
            break;
          }
        }
      }

      // Clamp to patrol zone gently
      if (this.x < this.minX) {
        this.x = this.minX;
        if (this.state === 'patrol') this.facing = 1;
      } else if (this.x + this.w > this.maxX) {
        this.x = this.maxX - this.w;
        if (this.state === 'patrol') this.facing = -1;
      }
    }

    getAttackHitbox() {
      return null;
    }

    update(dt, room, game) {
      if (this.dead) return;
      this.anim += dt * 7;
      if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
      if (this.attackCd > 0) this.attackCd = Math.max(0, this.attackCd - dt);
      if (this.calloutTimer > 0) {
        this.calloutTimer = Math.max(0, this.calloutTimer - dt);
        if (this.calloutTimer <= 0) this.callout = null;
      }
      this._updateAI(dt, room, game);
      this._applyPhysics(dt, room, game);
    }

    _updateAI() {}
  }

  // =========================================================================
  // 1. ZÉ FLORILDO (Fase 1 & 2 — Socos e Chutes, 1–2 hits para matar!)
  // =========================================================================
  class ZeFlorildo extends Enemy {
    constructor(def) {
      super(def, {
        name: 'Zé Florildo',
        w: 32,
        h: 40,
        hp: 24, // 2 hits base (15x2=30) ou 1 hit carregado / melhorado!
        coins: 6,
        speed: 96
      });
    }

    getDeathColors() {
      return ['#38bdf8', '#fde047', '#f97316'];
    }

    getAttackHitbox() {
      if (this.state !== 'attack') return null;
      const reach = this.attackType === 'kick' ? 34 : 26;
      const yOff = this.attackType === 'kick' ? 16 : 8;
      return {
        x: this.facing > 0 ? this.x + this.w - 4 : this.x - reach + 4,
        y: this.y + yOff,
        w: reach,
        h: 22,
        dmg: 1
      };
    }

    _updateAI(dt, room, game) {
      const p = game.player;
      const dx = p.cx - this.cx;
      const dy = p.cy - this.cy;
      const distX = Math.abs(dx);
      const sameFloor = Math.abs(dy) < 58;

      if (this.state === 'patrol' || this.state === 'chase') {
        if (sameFloor && distX < 230) {
          this.state = 'chase';
          this.facing = dx >= 0 ? 1 : -1;
          if (distX < 46 && this.attackCd <= 0) {
            this.attackType = Math.random() < 0.5 ? 'punch' : 'kick';
            this.state = 'windup';
            this.stateTimer = 0.28;
            this.attackDidHit = false;
            this.vx = 0;
            this.showCallout(this.attackType === 'kick' ? 'CHUTE!' : 'SOCO!', 0.45);
          } else {
            this.vx = this.facing * (this.speed * 1.15);
          }
        } else {
          this.state = 'patrol';
          this.vx = this.facing * this.speed * 0.72;
          if (this.x <= this.minX + 4) this.facing = 1;
          else if (this.x + this.w >= this.maxX - 4) this.facing = -1;
        }
      } else if (this.state === 'windup') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'attack';
          this.stateTimer = 0.18;
          this.vx = this.facing * (this.attackType === 'kick' ? 165 : 115);
        }
      } else if (this.state === 'attack') {
        this.vx *= 0.88;
        this.stateTimer -= dt;
        const hb = this.getAttackHitbox();
        if (hb && !this.attackDidHit && DH.rectsOverlap(hb, p)) {
          this.attackDidHit = true;
          p.takeDamage(game, hb.dmg, this.facing);
        }
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.42;
          this.attackCd = 0.75;
        }
      } else if (this.state === 'recover') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) this.state = 'patrol';
      }
    }
  }

  // =========================================================================
  // 2. MANGA LUTADORA (Fase 2 & 3 — Socos/Chutes Fracos e Fortes, 2–3 hits!)
  // =========================================================================
  class MangaLutadora extends Enemy {
    constructor(def) {
      super(def, {
        name: 'Manga Lutadora',
        w: 36,
        h: 44,
        hp: 42, // 3 hits base (15x3=45) ou 2 hits melhorado / carregado!
        coins: 11,
        speed: 116
      });
    }

    getDeathColors() {
      return ['#fbbf24', '#f97316', '#ef4444', '#22c55e'];
    }

    getAttackHitbox() {
      if (this.state !== 'attack') return null;
      const isStrong = this.attackType === 'strong_punch' || this.attackType === 'strong_kick';
      const isKick = this.attackType === 'weak_kick' || this.attackType === 'strong_kick';
      const reach = isKick ? (isStrong ? 44 : 34) : (isStrong ? 38 : 28);
      return {
        x: this.facing > 0 ? this.x + this.w - 4 : this.x - reach + 4,
        y: this.y + (isKick ? 18 : 8),
        w: reach,
        h: isStrong ? 28 : 22,
        dmg: isStrong ? 2 : 1
      };
    }

    _updateAI(dt, room, game) {
      const p = game.player;
      const dx = p.cx - this.cx;
      const dy = p.cy - this.cy;
      const distX = Math.abs(dx);
      const sameFloor = Math.abs(dy) < 68;

      if (this.state === 'patrol' || this.state === 'chase') {
        if (sameFloor && distX < 280) {
          this.state = 'chase';
          this.facing = dx >= 0 ? 1 : -1;
          if (distX < 56 && this.attackCd <= 0) {
            const moves = ['weak_punch', 'strong_punch', 'weak_kick', 'strong_kick'];
            this.attackType = moves[Math.floor(Math.random() * moves.length)];
            const isStrong = this.attackType.startsWith('strong_');
            this.state = 'windup';
            this.stateTimer = isStrong ? 0.44 : 0.22;
            this.attackDidHit = false;
            this.vx = 0;
            const labels = {
              weak_punch: 'Soco Fraco!',
              strong_punch: 'SOCO FORTE!',
              weak_kick: 'Chute Fraco!',
              strong_kick: 'CHUTE FORTE!'
            };
            this.showCallout(labels[this.attackType], isStrong ? 0.65 : 0.45);
          } else {
            this.vx = this.facing * (this.speed * 1.18);
          }
        } else {
          this.state = 'patrol';
          this.vx = this.facing * this.speed * 0.72;
          if (this.x <= this.minX + 4) this.facing = 1;
          else if (this.x + this.w >= this.maxX - 4) this.facing = -1;
        }
      } else if (this.state === 'windup') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'attack';
          const isStrong = this.attackType.startsWith('strong_');
          this.stateTimer = isStrong ? 0.22 : 0.16;
          this.vx = this.facing * (isStrong ? 235 : 135);
          if (this.attackType === 'strong_kick') this.vy = -170;
        }
      } else if (this.state === 'attack') {
        this.vx *= 0.9;
        this.stateTimer -= dt;
        const hb = this.getAttackHitbox();
        if (hb && !this.attackDidHit && DH.rectsOverlap(hb, p)) {
          this.attackDidHit = true;
          p.takeDamage(game, hb.dmg, this.facing);
        }
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = this.attackType.startsWith('strong_') ? 0.52 : 0.34;
          this.attackCd = 0.65;
        }
      } else if (this.state === 'recover') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) this.state = 'patrol';
      }
    }
  }

  // =========================================================================
  // 3. OVO JONAS BOXEADOR (Fase 3 — Hulk Esmaga ~1/5 HP + Pisão alcance médio!)
  // =========================================================================
  class OvoJonas extends Enemy {
    constructor(def) {
      super(def, {
        name: 'Ovo Jonas Boxeador',
        w: 44,
        h: 54,
        hp: 88,
        coins: 18,
        speed: 98
      });
      this.smashImpactTimer = 0;
    }

    getDeathColors() {
      return ['#ffffff', '#fef08a', '#ef4444', '#22c55e'];
    }

    getAttackHitbox() {
      if (this.state === 'attack' && this.attackType === 'hulk_smash') {
        // Big heavy slam shock zone right around Ovo Jonas!
        return {
          x: this.cx - 66,
          y: this.y + 8,
          w: 132,
          h: this.h - 4,
          isHulkSmash: true
        };
      }
      return null;
    }

    _updateAI(dt, room, game) {
      const p = game.player;
      const dx = p.cx - this.cx;
      const dy = p.cy - this.cy;
      const distX = Math.abs(dx);
      const sameFloor = Math.abs(dy) < 95;
      if (this.smashImpactTimer > 0) this.smashImpactTimer = Math.max(0, this.smashImpactTimer - dt);

      if (this.state === 'patrol' || this.state === 'chase') {
        if (sameFloor && distX < 340) {
          this.state = 'chase';
          this.facing = dx >= 0 ? 1 : -1;

          // Close range: HULK ESMAGA! Mid range: PISÃO!
          if (distX < 86 && this.attackCd <= 0) {
            this.attackType = 'hulk_smash';
            this.state = 'windup';
            this.stateTimer = 0.58;
            this.attackDidHit = false;
            this.vx = 0;
            this.vy = -210;
            this.showCallout('HULK ESMAGA!!', 0.95);
          } else if (distX >= 86 && distX < 245 && this.attackCd <= 0) {
            this.attackType = 'stomp';
            this.state = 'windup';
            this.stateTimer = 0.44;
            this.attackDidHit = false;
            this.vx = 0;
            this.showCallout('PISÃO!', 0.7);
          } else {
            this.vx = this.facing * this.speed;
          }
        } else {
          this.state = 'patrol';
          this.vx = this.facing * this.speed * 0.65;
          if (this.x <= this.minX + 4) this.facing = 1;
          else if (this.x + this.w >= this.maxX - 4) this.facing = -1;
        }
      } else if (this.state === 'windup') {
        this.vx *= 0.85;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'attack';
          if (this.attackType === 'hulk_smash') {
            this.stateTimer = 0.24;
            this.smashImpactTimer = 0.35;
            game.shake = Math.max(game.shake, 9);
            DH.Audio.play('hulkSmash');
            DH.spawnBurst(game, this.cx, this.y + this.h, 20, {
              color: ['#4ade80', '#fde047', '#ffffff'],
              speedMin: 90,
              speedMax: 300,
              gravity: 340
            });
          } else {
            // PISÃO: spawns medium-range ground shockwave (~235px distance!)
            this.stateTimer = 0.2;
            game.shake = Math.max(game.shake, 5);
            DH.Audio.play('stomp');
            game.projectiles.push({
              fromPlayer: false,
              kind: 'stomp_wave',
              x: this.cx + this.facing * 20,
              y: this.y + this.h - 16,
              vx: this.facing * 355,
              vy: 0,
              w: 28,
              h: 22,
              r: 14,
              dmg: 1,
              life: 0.66 // ~234px range: medium-long, not too long!
            });
            DH.spawnBurst(game, this.cx + this.facing * 18, this.y + this.h, 10, {
              color: ['#fbbf24', '#ffffff'],
              speedMin: 60,
              speedMax: 180
            });
          }
        }
      } else if (this.state === 'attack') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        const hb = this.getAttackHitbox();
        if (hb && !this.attackDidHit && DH.rectsOverlap(hb, p)) {
          this.attackDidHit = true;
          // ~1/5 of player's max HP! ("muita vida, mas não toda, mais ou menos 1/5")
          const hulkDmg = Math.max(1, Math.round(p.maxHp / 5));
          p.takeDamage(game, hulkDmg, this.facing, `HULK ESMAGA! -${hulkDmg} ♥`);
        }
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.65;
          this.attackCd = 1.05;
        }
      } else if (this.state === 'recover') {
        this.vx *= 0.8;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) this.state = 'patrol';
      }
    }
  }

  DH.Crate = Crate;
  DH.createEnemy = function (def) {
    if (def.type === 'ze_florildo') return new ZeFlorildo(def);
    if (def.type === 'manga_lutadora') return new MangaLutadora(def);
    if (def.type === 'ovo_jonas') return new OvoJonas(def);
    return new ZeFlorildo(def);
  };
})(window.DH = window.DH || {});
