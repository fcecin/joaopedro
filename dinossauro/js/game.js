(function (DH) {
  'use strict';

  const TILE = DH.TILE;
  const W = DH.VIEW_W;
  const H = DH.VIEW_H;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new DH.Renderer(canvas);
      this.mode = 'title'; // 'title', 'playing', 'shop', 'map', 'paused', 'victory'
      this.easyMode = false;

      this.time = 0;
      this.playTime = 0;
      this.hitstop = 0;
      this.shake = 0;

      this.mouseX = 0;
      this.mouseY = 0;
      this.keys = new Set();
      this.justPressed = new Set();
      this.mouseLeftHeld = false;
      this.mouseAttackQueued = false;
      this.mouseKunaiQueued = false;
      this.prevPadButtons = {};

      this.rooms = DH.buildRooms();
      this.room = this.rooms.fase1_vale;
      this.visitedRooms = new Set(['fase1_vale']);
      this.collectedIds = new Set();
      this.hitsTaken = 0;

      this.player = new DH.DinoPlayer(4 * TILE, 14.5 * TILE, this.easyMode);
      this.enemies = [];
      this.crates = [];
      this.coins = [];
      this.projectiles = [];
      this.particles = [];
      this.texts = [];
      this.boss = null;
      this.bossDefeated = false;

      this.camX = 0;
      this.camY = 0;
      this.banner = null;
      this.checkpoint = { roomId: 'fase1_vale', col: 5, row: 14.5 };
      this.checkpointCd = 0;

      this._bindEvents();
    }

    _bindEvents() {
      window.addEventListener('keydown', (e) => {
        DH.Audio.unlock();
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.keys.has(e.code)) {
          this.justPressed.add(e.code);
          this._onKeyPress(e.code);
        }
        this.keys.add(e.code);
      });

      window.addEventListener('keyup', (e) => this.keys.delete(e.code));
      window.addEventListener('blur', () => {
        this.keys.clear();
        this.mouseLeftHeld = false;
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const pt = this._canvasCoords(e);
        this.mouseX = pt.x;
        this.mouseY = pt.y;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        DH.Audio.unlock();
        const pt = this._canvasCoords(e);
        this.mouseX = pt.x;
        this.mouseY = pt.y;

        if (this.mode !== 'playing') {
          this._handleUiClick(pt.x, pt.y);
          return;
        }
        // Check clickable HUD button (e.g., LOJA [B])
        if (this._handleUiClick(pt.x, pt.y)) {
          return;
        }
        if (e.button === 0) {
          this.mouseAttackQueued = true;
          this.mouseLeftHeld = true;
        } else if (e.button === 2) {
          this.mouseKunaiQueued = true;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouseLeftHeld = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    _canvasCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * W,
        y: ((e.clientY - rect.top) / rect.height) * H
      };
    }

    _onKeyPress(code) {
      if (code === 'KeyF') {
        if (!document.fullscreenElement) {
          this.canvas.requestFullscreen && this.canvas.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen && document.exitFullscreen().catch(() => {});
        }
        return;
      }
      if (code === 'KeyU') {
        DH.Audio.toggleMute();
        return;
      }
      if (this.mode === 'title' || this.mode === 'victory') {
        if (code === 'Enter' || code === 'Space') this.startAdventure();
        return;
      }
      // Shop menu keyboard shortcuts!
      if (this.mode === 'shop') {
        if (code === 'Digit1' || code === 'Numpad1') {
          this.player.buyDamageUpgrade(this);
        } else if (code === 'Digit2' || code === 'Numpad2') {
          this.player.buyHpUpgrade(this);
        } else if (code === 'KeyB' || code === 'KeyE' || code === 'Escape') {
          this.mode = 'playing';
        }
        return;
      }
      if (code === 'KeyB' || code === 'KeyE') {
        if (this.mode === 'playing' || this.mode === 'paused') {
          this.mode = 'shop';
          return;
        }
      }
      if (code === 'Escape' || code === 'KeyP') {
        this.mode = this.mode === 'playing' ? 'paused' : 'playing';
        return;
      }
      if (code === 'KeyM' || code === 'Tab') {
        if (this.mode === 'playing') this.mode = 'map';
        else if (this.mode === 'map' || this.mode === 'paused') this.mode = 'playing';
      }
    }

    _handleUiClick(mx, my) {
      const btns = this.renderer.uiButtons;
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
          if (b.id === 'start_adventure') this.startAdventure();
          else if (b.id === 'start_boss') this.startBossDirect();
          else if (b.id === 'toggle_easy') this.easyMode = !this.easyMode;
          else if (b.id === 'open_shop') this.mode = 'shop';
          else if (b.id === 'close_shop' || b.id === 'resume') this.mode = 'playing';
          else if (b.id === 'buy_damage') this.player.buyDamageUpgrade(this);
          else if (b.id === 'buy_hp') this.player.buyHpUpgrade(this);
          else if (b.id === 'respawn') {
            this.mode = 'playing';
            this.respawnAtCheckpoint();
          } else if (b.id === 'title') {
            this.mode = 'title';
            DH.Audio.setTrack('fase1');
          }
          return true;
        }
      }
      return false;
    }

    startAdventure() {
      this.rooms = DH.buildRooms();
      this.visitedRooms = new Set(['fase1_vale']);
      this.collectedIds = new Set();
      this.hitsTaken = 0;
      this.playTime = 0;
      this.bossDefeated = false;
      this.boss = null;
      this.player = new DH.DinoPlayer(4 * TILE, 14.5 * TILE, this.easyMode);
      this.checkpoint = { roomId: 'fase1_vale', col: 5, row: 14.5 };
      this.enterRoom('fase1_vale', 4, 14.5);
      this.mode = 'playing';
      this.banner = {
        title: 'DINO HERÓI — FASE 1',
        subtitle: 'Enfrente os Zé Florildos, quebre caixas de Kunai e pegue o DASH!',
        timer: 3.0,
        color: '#4ade80'
      };
    }

    startBossDirect() {
      this.rooms = DH.buildRooms();
      Object.keys(this.rooms).forEach((id) => this.visitedRooms.add(id));
      this.collectedIds = new Set(['ability_dash', 'ability_doubleJump', 'dmg_dojo_katana', 'hp_ponte_maior', 'hp_terraco_maior']);
      this.hitsTaken = 0;
      this.playTime = 0;
      this.bossDefeated = false;
      this.boss = null;
      this.player = new DH.DinoPlayer(15 * TILE, 13.5 * TILE, this.easyMode);
      this.player.maxHp = this.easyMode ? 14 : 11;
      this.player.hp = this.player.maxHp;
      this.player.abilities.dash = true;
      this.player.abilities.doubleJump = true;
      this.player.bonusDamage = 6;
      this.player.shopDamageLevel = 2;
      this.player.kunais = 12;
      this.player.coins = 45;
      this.checkpoint = { roomId: 'fase3_portao', col: 9, row: 14.5 };
      this.enterRoom('arena_golem', 15, 13.5);
      this.mode = 'playing';
    }

    enterRoom(roomId, spawnCol, spawnRow) {
      this.room = this.rooms[roomId];
      this.visitedRooms.add(roomId);
      this.enemies = [];
      this.crates = [];
      this.coins = [];
      this.projectiles = [];
      this.particles = [];
      this.texts = [];

      this.player.x = spawnCol * TILE;
      this.player.y = spawnRow * TILE;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.holdingAfterAttack = false;
      this.player.chargeTime = 0;

      // Spawn enemies
      for (let i = 0; i < this.room.enemies.length; i++) {
        this.enemies.push(DH.createEnemy(this.room.enemies[i]));
      }

      // Spawn crates (refill fresh when entering rooms!)
      for (let i = 0; i < this.room.crates.length; i++) {
        this.crates.push(new DH.Crate(this.room.crates[i]));
      }

      // Boss Arena init
      if (this.room.isBossRoom && !this.bossDefeated) {
        this.room.bossLocked = true;
        this.boss = new DH.GolemBoss(this.easyMode);
        DH.Audio.setTrack('boss1');
        this.banner = {
          title: 'BOSS FINAL: GOLEM DE PEDRA!',
          subtitle: 'Ele fica no fundo e SÓ TOMA DANO NA CABEÇA! Use Double Jump & Kunais!',
          timer: 3.2,
          color: '#ef4444'
        };
      } else {
        this.boss = null;
        this.room.bossLocked = false;
        DH.Audio.setTrack(this.room.zoneData.music);
      }

      this._snapCamera();
    }

    respawnAtCheckpoint() {
      const cp = this.checkpoint;
      this.player.hp = this.player.maxHp;
      this.player.healHits = 0;
      this.player.kunais = Math.max(this.player.kunais, 6);
      this.player.invulnTimer = 1.0;
      this.enterRoom(cp.roomId, cp.col, cp.row);
      DH.addText(this, this.player.cx, this.player.y - 20, 'Voltou ao Checkpoint!', '#4ade80', 16, 1.0);
    }

    onBossVictory() {
      this.bossDefeated = true;
      this.room.bossLocked = false;
      this.mode = 'victory';
      DH.Audio.setTrack('victory');
    }

    _snapCamera() {
      const targetX = this.player.cx - W * 0.5;
      const targetY = this.player.cy - H * 0.52;
      this.camX = Math.max(0, Math.min(Math.max(0, this.room.width - W), targetX));
      this.camY = Math.max(0, Math.min(Math.max(0, this.room.height - H), targetY));
    }

    _readInput() {
      const k = this.keys;
      const jp = this.justPressed;

      // Optional Gamepad support
      let padLeft = false, padRight = false, padUp = false, padDown = false;
      let padJumpHeld = false, padJumpPressed = false;
      let padAttackHeld = false, padAttackPressed = false;
      let padKunaiPressed = false, padDashPressed = false, padHealPressed = false;

      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        padLeft = ax < -0.35 || (pad.buttons[14] && pad.buttons[14].pressed);
        padRight = ax > 0.35 || (pad.buttons[15] && pad.buttons[15].pressed);
        padUp = ay < -0.45 || (pad.buttons[12] && pad.buttons[12].pressed);
        padDown = ay > 0.45 || (pad.buttons[13] && pad.buttons[13].pressed);

        const btn = (idx) => !!(pad.buttons[idx] && pad.buttons[idx].pressed);
        const just = (idx) => btn(idx) && !this.prevPadButtons[idx];

        padJumpHeld = btn(0);
        padJumpPressed = just(0);
        padAttackHeld = btn(2);
        padAttackPressed = just(2);
        padKunaiPressed = just(1);
        padDashPressed = just(5) || just(7);
        padHealPressed = just(3);
        if (just(4) && this.mode === 'playing') this.mode = 'shop';

        for (let i = 0; i < pad.buttons.length; i++) {
          this.prevPadButtons[i] = btn(i);
        }
      }

      const left = k.has('ArrowLeft') || k.has('KeyA') || padLeft;
      const right = k.has('ArrowRight') || k.has('KeyD') || padRight;
      const up = k.has('ArrowUp') || k.has('KeyW') || padUp;
      const down = k.has('ArrowDown') || k.has('KeyS') || padDown;

      const jumpHeld = k.has('Space') || k.has('KeyZ') || k.has('KeyW') || k.has('ArrowUp') || padJumpHeld;
      const jumpPressed = jp.has('Space') || jp.has('KeyZ') || jp.has('KeyW') || jp.has('ArrowUp') || padJumpPressed;

      const attackHeld = k.has('KeyX') || k.has('KeyJ') || k.has('Enter') || this.mouseLeftHeld || padAttackHeld;
      const attackPressed = jp.has('KeyX') || jp.has('KeyJ') || jp.has('Enter') || this.mouseAttackQueued || padAttackPressed;

      const kunaiPressed = jp.has('KeyC') || jp.has('KeyK') || this.mouseKunaiQueued || padKunaiPressed;
      const dashPressed = jp.has('ShiftLeft') || jp.has('ShiftRight') || jp.has('KeyL') || padDashPressed;
      const healPressed = jp.has('KeyQ') || jp.has('KeyH') || padHealPressed;

      this.mouseAttackQueued = false;
      this.mouseKunaiQueued = false;

      return {
        left, right, up, down,
        jumpHeld, jumpPressed,
        attackHeld, attackPressed,
        kunaiPressed, dashPressed, healPressed
      };
    }

    update(dt) {
      this.time += dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
      if (this.banner && this.banner.timer > 0) {
        this.banner.timer = Math.max(0, this.banner.timer - dt);
      }

      if (this.mode !== 'playing') {
        this.justPressed.clear();
        return;
      }

      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - dt);
        this.justPressed.clear();
        return;
      }

      this.playTime += dt;
      if (this.checkpointCd > 0) this.checkpointCd = Math.max(0, this.checkpointCd - dt);

      const input = this._readInput();
      this.justPressed.clear();

      // 1. Update Dino Player
      this.player.update(dt, input, this.room, this);

      // 2. Update Enemies
      for (let i = 0; i < this.enemies.length; i++) {
        this.enemies[i].update(dt, this.room, this);
      }

      // 3. Update Golem Boss & Sophie
      if (this.boss) {
        this.boss.update(dt, this.room, this);
      }

      // 4. Resolve Katanada Collisions (Crates, Enemies, Boss Head/Body, Sophie)
      this._handleKatanaHits();

      // 5. Update & Collide Projectiles (Kunais, Pisão shockwave, Sophie Hearts/Stars)
      this._updateProjectiles(dt);

      // 6. Update Coins & Magnet Pickup
      this._updateCoins(dt);

      // 7. Pickups & Checkpoints
      this._checkPickupsAndCheckpoints();

      // 8. Room Transitions
      this._checkRoomExits();

      // 9. Particles & Floating Texts
      this._updateParticlesAndTexts(dt);

      // 10. Death check
      if (this.player.hp <= 0) {
        this.respawnAtCheckpoint();
      }

      // 11. Smooth Camera Follow
      const targetX = Math.max(0, Math.min(Math.max(0, this.room.width - W), this.player.cx - W * 0.5));
      const targetY = Math.max(0, Math.min(Math.max(0, this.room.height - H), this.player.cy - H * 0.52));
      this.camX += (targetX - this.camX) * Math.min(1, dt * 8);
      this.camY += (targetY - this.camY) * Math.min(1, dt * 8);
    }

    _handleKatanaHits() {
      const p = this.player;
      const hb = p.getAttackBox();
      if (!hb) return;

      const dmg = p.getKatanaDamage(p.attackChargedLevel);

      // Hit Wooden Kunai Crates
      for (let i = 0; i < this.crates.length; i++) {
        const c = this.crates[i];
        if (!c.broken && !p.attackHitSet.has(c) && DH.rectsOverlap(hb, c)) {
          p.attackHitSet.add(c);
          c.smash(this);
          if (p.attackDir === 'down') p.vy = -420;
        }
      }

      // Hit Enemies
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.dead && !p.attackHitSet.has(e) && DH.rectsOverlap(hb, e)) {
          p.attackHitSet.add(e);
          const knock = e.cx >= p.cx ? 1 : -1;
          e.takeDamage(this, dmg, knock);
          this.hitstop = Math.max(this.hitstop, p.attackChargedLevel === 2 ? 0.06 : 0.03);
          if (p.attackDir === 'down') {
            p.vy = -470;
            p.airDashAvailable = true;
          }
        }
      }

      // Hit Golem Boss (HEAD ONLY!) or Sophie!
      if (this.boss) {
        const head = this.boss.getHeadRect();
        if (head && !p.attackHitSet.has('boss_head') && DH.rectsOverlap(hb, head)) {
          p.attackHitSet.add('boss_head');
          if (this.boss.takeHeadDamage(this, dmg, head.x + head.w * 0.5, head.y + head.h * 0.5)) {
            this.hitstop = Math.max(this.hitstop, p.attackChargedLevel === 2 ? 0.055 : 0.025);
            if (p.attackDir === 'down') {
              p.vy = -490;
              p.airDashAvailable = true;
            }
          }
        } else {
          const body = this.boss.getBodyRect();
          if (body && !p.attackHitSet.has('boss_head') && !p.attackHitSet.has('boss_body') && DH.rectsOverlap(hb, body)) {
            p.attackHitSet.add('boss_body');
            this.boss.onHitBody(this, hb.x + hb.w * 0.5, hb.y + hb.h * 0.5);
          }
        }

        const sophieRect = this.boss.getSophieRect();
        if (sophieRect && !p.attackHitSet.has('sophie') && DH.rectsOverlap(hb, sophieRect)) {
          p.attackHitSet.add('sophie');
          this.boss.onHitSophie(this, sophieRect.x + sophieRect.w * 0.5, sophieRect.y);
        }
      }
    }

    _updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.gravity) pr.vy += pr.gravity * dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        if (pr.life <= 0) {
          this.projectiles.splice(i, 1);
          continue;
        }

        // Solid tile wall check
        const c = Math.floor(pr.x / TILE);
        const r = Math.floor(pr.y / TILE);
        if (pr.kind === 'kunai' && DH.isSolidTile(this.room, c, r, false, this)) {
          DH.spawnBurst(this, pr.x, pr.y, 4, { color: ['#cbd5e1', '#38bdf8'], speedMin: 30, speedMax: 100 });
          this.projectiles.splice(i, 1);
          continue;
        }

        const prBox = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };

        if (pr.fromPlayer) {
          let hit = false;

          // Kunai can break crates too!
          for (let j = 0; j < this.crates.length; j++) {
            const cr = this.crates[j];
            if (!cr.broken && DH.rectsOverlap(prBox, cr)) {
              cr.smash(this);
              hit = true;
              break;
            }
          }

          if (!hit) {
            for (let j = 0; j < this.enemies.length; j++) {
              const e = this.enemies[j];
              if (!e.dead && DH.rectsOverlap(prBox, e)) {
                e.takeDamage(this, pr.dmg, pr.vx >= 0 ? 1 : -1);
                hit = true;
                break;
              }
            }
          }

          if (!hit && this.boss) {
            const head = this.boss.getHeadRect();
            const body = this.boss.getBodyRect();
            const sophie = this.boss.getSophieRect();
            if (head && DH.rectsOverlap(prBox, head)) {
              this.boss.takeHeadDamage(this, pr.dmg, pr.x, pr.y);
              hit = true;
            } else if (body && DH.rectsOverlap(prBox, body)) {
              this.boss.onHitBody(this, pr.x, pr.y);
              hit = true;
            } else if (sophie && DH.rectsOverlap(prBox, sophie)) {
              this.boss.onHitSophie(this, pr.x, pr.y);
              hit = true;
            }
          }

          if (hit) {
            this.projectiles.splice(i, 1);
          }
        } else {
          // Enemy / Sophie projectiles vs Player
          if (DH.rectsOverlap(prBox, p)) {
            const lbl = pr.kind === 'cute_heart' || pr.kind === 'cute_star' ? 'FOFURA! -1 ♥' : null;
            if (p.takeDamage(this, pr.dmg || 1, pr.vx >= 0 ? 1 : -1, lbl)) {
              this.projectiles.splice(i, 1);
            }
          }
        }
      }
    }

    _updateCoins(dt) {
      const p = this.player;
      for (let i = this.coins.length - 1; i >= 0; i--) {
        const cn = this.coins[i];
        cn.life -= dt;
        cn.spin += dt * 9;
        if (cn.life <= 0) {
          this.coins.splice(i, 1);
          continue;
        }

        // Gentle magnet toward Dino!
        const dx = p.cx - cn.x;
        const dy = p.cy - cn.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 100 && dist > 1) {
          cn.vx += (dx / dist) * 650 * dt;
          cn.vy += (dy / dist) * 650 * dt;
        } else {
          cn.vy = Math.min(600, cn.vy + 1100 * dt);
          cn.vx *= Math.max(0, 1 - dt * 2.4);
        }

        cn.x += cn.vx * dt;
        cn.y += cn.vy * dt;

        // Floor bounce
        const col = Math.floor(cn.x / TILE);
        const row = Math.floor((cn.y + cn.r) / TILE);
        if (cn.vy > 0 && DH.isSolidTile(this.room, col, row, true, this)) {
          cn.y = row * TILE - cn.r;
          cn.vy = -cn.vy * 0.42;
          if (Math.abs(cn.vy) < 40) cn.vy = 0;
        }

        // Collect coin!
        if (dist < 26) {
          p.coins += cn.val;
          DH.Audio.play('coin');
          DH.spawnBurst(this, cn.x, cn.y, 4, { color: ['#fde047', '#ffffff'], speedMin: 30, speedMax: 100 });
          this.coins.splice(i, 1);
        }
      }
    }

    _checkPickupsAndCheckpoints() {
      const p = this.player;

      // Checkpoints
      for (let i = 0; i < this.room.checkpoints.length; i++) {
        const cp = this.room.checkpoints[i];
        const cx = cp.col * TILE;
        const cy = (cp.row + 1) * TILE - 20;
        if (Math.hypot(p.cx - cx, p.cy - cy) < 38) {
          const isNew = this.checkpoint.roomId !== this.room.id;
          this.checkpoint = { roomId: this.room.id, col: cp.col, row: cp.row - 0.5 };
          if (isNew || (p.hp < p.maxHp && this.checkpointCd <= 0)) {
            this.checkpointCd = 2.5;
            p.hp = p.maxHp;
            p.kunais = Math.max(p.kunais, 6);
            DH.Audio.play('checkpoint');
            DH.spawnBurst(this, cx, cy - 10, 14, { color: ['#4ade80', '#ffffff'], speedMin: 40, speedMax: 160, gravity: -40 });
            DH.addText(this, cx, cy - 30, 'CHECKPOINT! Vida cheia!', '#4ade80', 15, 1.2);
          }
        }
      }

      // World Pickups (Dash, Double Jump, HP Max, HP Max Maior, Damage Up)
      for (let i = 0; i < this.room.pickups.length; i++) {
        const pk = this.room.pickups[i];
        if (this.collectedIds.has(pk.id)) continue;
        const px = pk.col * TILE + 15;
        const py = pk.row * TILE + 12;
        if (Math.hypot(p.cx - px, p.cy - py) < 34) {
          this.collectedIds.add(pk.id);
          DH.Audio.play('pickup');
          DH.spawnBurst(this, px, py, 24, { color: ['#fde047', '#4ade80', '#38bdf8', '#ffffff'], speedMin: 60, speedMax: 260 });

          if (pk.type === 'ability') {
            p.abilities[pk.ability] = true;
          } else if (pk.type === 'maxHp') {
            const amt = pk.amount || 1;
            p.maxHp += amt;
            p.hp = p.maxHp;
          } else if (pk.type === 'damage') {
            p.bonusDamage += pk.amount || 5;
          }

          this.banner = {
            title: pk.title,
            subtitle: pk.subtitle,
            timer: 3.2,
            color: pk.type === 'maxHp' ? '#f43f5e' : pk.type === 'damage' ? '#fde047' : '#38bdf8'
          };
        }
      }
    }

    _checkRoomExits() {
      const p = this.player;
      const room = this.room;
      if (room.bossLocked) return;

      for (let i = 0; i < room.exits.length; i++) {
        const ex = room.exits[i];
        const minPx = ex.minTile * TILE;
        const maxPx = (ex.maxTile + 1) * TILE;

        if (ex.side === 'right' && p.x + p.w >= room.width - 6 && p.cy >= minPx && p.cy <= maxPx) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
        if (ex.side === 'left' && p.x <= 6 && p.cy >= minPx && p.cy <= maxPx) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
        if (ex.side === 'top' && p.y <= 8 && p.cx >= minPx && p.cx <= maxPx) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
        if (ex.side === 'bottom' && p.y + p.h >= room.height - 6 && p.cx >= minPx && p.cx <= maxPx) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
      }
    }

    _updateParticlesAndTexts(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const tx = this.texts[i];
        tx.life -= dt;
        tx.y += tx.vy * dt;
        tx.vy *= 0.94;
        if (tx.life <= 0) this.texts.splice(i, 1);
      }
    }

    render() {
      this.renderer.render(this);
    }
  }

  // Bootstrap!
  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game');
    if (!canvas) return;
    const game = new Game(canvas);
    window.__DH_GAME__ = game;

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      game.update(dt);
      game.render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
})(window.DH = window.DH || {});
