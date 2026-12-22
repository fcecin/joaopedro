(function (CV) {
  'use strict';

  const TILE = CV.TILE;
  const W = CV.VIEW_W;
  const H = CV.VIEW_H;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new CV.Renderer(canvas);
      this.mode = 'title';
      this.easyMode = false;

      this.time = 0;
      this.playTime = 0;
      this.hitstop = 0;
      this.shake = 0;

      this.mouseX = 0;
      this.mouseY = 0;
      this.keys = new Set();
      this.justPressed = new Set();
      this.mouseAttackQueued = false;
      this.mouseDodgeQueued = false;
      this.prevPadButtons = {};

      this.rooms = CV.buildRooms();
      this.room = this.rooms.lagoa;
      this.visitedRooms = new Set(['lagoa']);
      this.collectedIds = new Set();
      this.hitsTaken = 0;
      this.perfectDodges = 0;

      this.player = new CV.Player(4 * TILE, 14.5 * TILE, this.easyMode);
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.texts = [];
      this.drops = [];
      this.webPatches = [];
      this.boss = null;
      this.bossDefeated = false;

      this.camX = 0;
      this.camY = 0;
      this.banner = null;
      this.checkpoint = { roomId: 'lagoa', col: 4, row: 14.5 };
      this.checkpointHealCd = 0;

      this._bindEvents();
    }

    _bindEvents() {
      window.addEventListener('keydown', (e) => {
        CV.Audio.unlock();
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
      window.addEventListener('blur', () => this.keys.clear());

      this.canvas.addEventListener('mousemove', (e) => {
        const pt = this._canvasCoords(e);
        this.mouseX = pt.x;
        this.mouseY = pt.y;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        CV.Audio.unlock();
        const pt = this._canvasCoords(e);
        this.mouseX = pt.x;
        this.mouseY = pt.y;

        if (this.mode !== 'playing') {
          this._handleUiClick(pt.x, pt.y);
          return;
        }
        if (e.button === 0) this.mouseAttackQueued = true;
        else if (e.button === 2) this.mouseDodgeQueued = true;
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
        if (!document.fullscreenElement) this.canvas.requestFullscreen && this.canvas.requestFullscreen().catch(() => {});
        else document.exitFullscreen && document.exitFullscreen().catch(() => {});
        return;
      }
      if (code === 'KeyU') {
        CV.Audio.toggleMute();
        return;
      }
      if (this.mode === 'title' || this.mode === 'victory') {
        if (code === 'Enter' || code === 'Space') this.startAdventure();
        return;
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
          else if (b.id === 'resume') this.mode = 'playing';
          else if (b.id === 'mute') CV.Audio.toggleMute();
          else if (b.id === 'respawn') {
            this.mode = 'playing';
            this.respawnAtCheckpoint();
          } else if (b.id === 'title') {
            this.mode = 'title';
            CV.Audio.setTrack('forest');
          }
          return;
        }
      }
    }

    startAdventure() {
      this.rooms = CV.buildRooms();
      this.visitedRooms = new Set(['lagoa']);
      this.collectedIds = new Set();
      this.hitsTaken = 0;
      this.perfectDodges = 0;
      this.playTime = 0;
      this.bossDefeated = false;
      this.boss = null;
      this.player = new CV.Player(4 * TILE, 14.5 * TILE, this.easyMode);
      this.checkpoint = { roomId: 'lagoa', col: 4, row: 14.5 };
      this.enterRoom('lagoa', 4, 14.5);
      this.mode = 'playing';
      this.banner = {
        title: 'CAPIVARA METROIDVANIA — FASE 1',
        subtitle: 'Explore 5 salas, aprenda a AGARRAR NAS PAREDES e enfrente o Copo de Suco Ciclope!',
        timer: 3.2,
        color: '#ffae42'
      };
    }

    startBossDirect() {
      this.rooms = CV.buildRooms();
      this.visitedRooms = new Set(['lagoa', 'bosque', 'xadrez', 'torre', 'corredor', 'arena_suco']);
      this.collectedIds = new Set(['ability_wallCling', 'sharp_claws']);
      this.hitsTaken = 0;
      this.perfectDodges = 0;
      this.playTime = 0;
      this.bossDefeated = false;
      this.boss = null;
      this.player = new CV.Player(3 * TILE, 14.5 * TILE, this.easyMode);
      this.player.maxHp = this.easyMode ? 12 : 10;
      this.player.hp = this.player.maxHp;
      this.player.abilities.wallCling = true;
      this.player.abilities.sharpClaws = true;
      this.checkpoint = { roomId: 'arena_suco', col: 3, row: 14.5 };
      this.enterRoom('arena_suco', 3, 14.5);
      this.mode = 'playing';
      this.banner = {
        title: 'BOSS DA FASE 1: COPO DE SUCO CICLOPE!',
        subtitle: 'Agarrar Parede & Garras Afiadas ativos! Use SHIFT/K/C para Esquiva Precisa!',
        timer: 2.8,
        color: '#ff5268'
      };
    }

    enterRoom(roomId, spawnCol, spawnRow) {
      const room = this.rooms[roomId];
      if (!room) return;
      this.room = room;
      this.visitedRooms.add(roomId);
      this.player.x = spawnCol * TILE;
      this.player.y = spawnRow * TILE;
      this.player.lastSafeX = this.player.x;
      this.player.lastSafeY = this.player.y;
      this.player.vx = 0;
      if (this.player.vy > 180) this.player.vy = 180;

      this.projectiles = [];
      this.particles = [];
      this.texts = [];
      this.drops = [];
      this.webPatches = [];
      this.enemies = room.enemies.map((def) => new CV.Enemy(def));

      if (room.isBossRoom) {
        if (!this.bossDefeated) {
          this.boss = new CV.Boss();
          room.bossLocked = false;
          CV.Audio.setTrack('chess');
        }
      } else {
        CV.Audio.setTrack(CV.ZONES[room.zone].music);
      }
      this._snapCamera();
    }

    respawnAtCheckpoint() {
      this.player.hp = this.player.maxHp;
      this.player.invulnTimer = 1.2;
      this.player.webbedTimer = 0;
      this.enterRoom(this.checkpoint.roomId, this.checkpoint.col, this.checkpoint.row);
      CV.Audio.sfx('heal');
    }

    onPlayerDeath() {
      this.banner = {
        title: 'A CAPIVARA CAIU!',
        subtitle: 'Voltando ao último Checkpoint com vida cheia...',
        timer: 2.0,
        color: '#ff6b7d'
      };
      this.respawnAtCheckpoint();
    }

    triggerVictory() {
      this.bossDefeated = true;
      this.mode = 'victory';
      CV.Audio.sfx('victory');
      CV.Audio.setTrack('victory');
    }

    _readInput() {
      const k = this.keys;
      const jp = this.justPressed;

      let gpLeft = false, gpRight = false, gpUp = false, gpDown = false;
      let gpJumpHeld = false, gpJumpPressed = false, gpAtkPressed = false, gpDodgePressed = false;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        const ax = pad.axes[0] || 0;
        const ay = pad.axes[1] || 0;
        gpLeft = ax < -0.35 || (pad.buttons[14] && pad.buttons[14].pressed);
        gpRight = ax > 0.35 || (pad.buttons[15] && pad.buttons[15].pressed);
        gpUp = ay < -0.45 || (pad.buttons[12] && pad.buttons[12].pressed);
        gpDown = ay > 0.45 || (pad.buttons[13] && pad.buttons[13].pressed);
        const btnA = !!(pad.buttons[0] && pad.buttons[0].pressed);
        const btnX = !!((pad.buttons[2] && pad.buttons[2].pressed) || (pad.buttons[1] && pad.buttons[1].pressed));
        const btnR = !!((pad.buttons[5] && pad.buttons[5].pressed) || (pad.buttons[7] && pad.buttons[7].pressed));
        gpJumpHeld = btnA;
        gpJumpPressed = btnA && !this.prevPadButtons.a;
        gpAtkPressed = btnX && !this.prevPadButtons.x;
        gpDodgePressed = btnR && !this.prevPadButtons.r;
        this.prevPadButtons = { a: btnA, x: btnX, r: btnR };
      }

      const input = {
        left: k.has('ArrowLeft') || k.has('KeyA') || gpLeft,
        right: k.has('ArrowRight') || k.has('KeyD') || gpRight,
        up: k.has('ArrowUp') || k.has('KeyW') || gpUp,
        down: k.has('ArrowDown') || k.has('KeyS') || gpDown,
        jumpHeld: k.has('Space') || k.has('KeyZ') || k.has('ArrowUp') || k.has('KeyW') || gpJumpHeld,
        jumpPressed: jp.has('Space') || jp.has('KeyZ') || jp.has('ArrowUp') || jp.has('KeyW') || gpJumpPressed,
        attackPressed: jp.has('KeyX') || jp.has('KeyJ') || jp.has('Enter') || this.mouseAttackQueued || gpAtkPressed,
        dodgePressed: jp.has('ShiftLeft') || jp.has('ShiftRight') || jp.has('KeyK') || jp.has('KeyC') || this.mouseDodgeQueued || gpDodgePressed
      };

      this.justPressed.clear();
      this.mouseAttackQueued = false;
      this.mouseDodgeQueued = false;
      return input;
    }

    update(dt) {
      this.time += dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);
      if (this.checkpointHealCd > 0) this.checkpointHealCd -= dt;
      if (this.banner && this.banner.timer > 0) {
        this.banner.timer -= dt;
        if (this.banner.timer <= 0) this.banner = null;
      }

      if (this.mode !== 'playing') {
        this.justPressed.clear();
        return;
      }

      this.playTime += dt;
      const input = this._readInput();

      if (this.hitstop > 0) {
        this.hitstop -= dt;
        return;
      }

      this.player.update(dt, this, this.room, input);
      this._updateRoomInteractions(dt);

      for (let i = 0; i < this.enemies.length; i++) {
        this.enemies[i].update(dt, this, this.room, this.player);
      }

      if (this.room.isBossRoom && this.boss) {
        this.boss.update(dt, this, this.room, this.player);
      }

      for (let i = this.webPatches.length - 1; i >= 0; i--) {
        this.webPatches[i].life -= dt;
        if (this.webPatches[i].life <= 0) this.webPatches.splice(i, 1);
      }

      this._updateProjectiles(dt);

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
        if (tx.life <= 0) this.texts.splice(i, 1);
      }

      this._checkRoomExits();
      this._updateCamera(dt);
    }

    _updateRoomInteractions(dt) {
      const p = this.player;
      const room = this.room;

      room.checkpoints.forEach((cp) => {
        const cx = cp.col * TILE;
        const cy = (cp.row + 1) * TILE - 16;
        if (Math.hypot(p.centerX - cx, p.centerY - cy) < 44) {
          const isNew = this.checkpoint.roomId !== room.id;
          if (isNew || (p.hp < p.maxHp && this.checkpointHealCd <= 0)) {
            this.checkpoint = { roomId: room.id, col: cp.col, row: cp.row - 0.5 };
            p.hp = p.maxHp;
            this.checkpointHealCd = 1.8;
            CV.Audio.sfx('heal');
            CV.addText(this, cx, cy - 36, 'CHECKPOINT & VIDA CHEIA!', '#7affc2', 15, 1.3);
            CV.spawnBurst(this, cx, cy - 16, 16, { color: ['#7affc2', '#ffffff', '#ffae42'], speedMin: 60, speedMax: 180 });
          }
        }
      });

      room.pickups.forEach((pk) => {
        if (this.collectedIds.has(pk.id)) return;
        const box = { x: pk.col * TILE - 18, y: pk.row * TILE - 18, w: 36, h: 36 };
        if (!CV.rectsOverlap(p, box)) return;

        if (pk.type === 'heal') {
          if (p.hp >= p.maxHp) return;
          this.collectedIds.add(pk.id);
          p.hp = Math.min(p.maxHp, p.hp + 2);
          CV.Audio.sfx('heal');
          CV.addText(this, p.centerX, p.y - 12, '+2 VIDA', '#7affc2', 16, 1.0);
        } else {
          this.collectedIds.add(pk.id);
          CV.Audio.sfx('powerup');
          this.hitstop = 0.08;
          this.shake = 8;
          if (pk.type === 'wallCling') p.abilities.wallCling = true;
          else if (pk.type === 'sharpClaws') p.abilities.sharpClaws = true;
          else if (pk.type === 'maxHp') {
            p.maxHp = Math.min(14, p.maxHp + 2);
            p.hp = p.maxHp;
          }
          this.banner = {
            title: pk.title || 'HABILIDADE OBTIDA!',
            subtitle: pk.subtitle || '',
            timer: 3.6,
            color: pk.type === 'wallCling' ? '#78f7ff' : '#ffae42'
          };
          CV.spawnBurst(this, pk.col * TILE, pk.row * TILE, 26, {
            color: ['#ffffff', '#78f7ff', '#ffae42'],
            speedMin: 80,
            speedMax: 290
          });
        }
      });

      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.life -= dt;
        d.vy = Math.min(500, d.vy + 1100 * dt);
        d.y += d.vy * dt;
        const r = Math.floor((d.y + d.h) / TILE);
        const c = Math.floor((d.x + d.w * 0.5) / TILE);
        if (CV.isSolidTile(room, c, r, true) && d.vy > 0) {
          d.y = r * TILE - d.h;
          d.vy = 0;
        }
        if (CV.rectsOverlap(p, d)) {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          CV.Audio.sfx('heal');
          CV.addText(this, p.centerX, p.y - 10, '+1 VIDA', '#ffd166', 14, 0.7);
          this.drops.splice(i, 1);
        } else if (d.life <= 0) {
          this.drops.splice(i, 1);
        }
      }
    }

    _updateProjectiles(dt) {
      const p = this.player;
      const room = this.room;
      const atk = p.getAttackBox();

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        // Smoke trail for Missiles!
        if (pr.kind === 'missile' && Math.random() < 0.8) {
          this.particles.push({
            x: pr.x - Math.sign(pr.vx || 1) * 12,
            y: pr.y + (Math.random() - 0.5) * 6,
            vx: -pr.vx * 0.15,
            vy: -20 + (Math.random() - 0.5) * 30,
            size: 3 + Math.random() * 4,
            color: Math.random() < 0.45 ? '#ff9f2e' : '#cccccc',
            life: 0.30,
            maxLife: 0.30,
            gravity: -20
          });
        }

        const pBox = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };

        // Capivara can slice Spider Webs mid-air!
        if (atk && pr.deflectable && CV.rectsOverlap(atk, pBox)) {
          CV.Audio.sfx('webBreak');
          CV.spawnBurst(this, pr.x, pr.y, 8, { color: '#ffffff', speedMin: 60, speedMax: 180 });
          CV.addText(this, pr.x, pr.y - 10, 'CORTOU!', '#e8f6ff', 13, 0.55);
          this.projectiles.splice(i, 1);
          continue;
        }

        // Hit Capivara (triggers Perfect Dodge if dodging!)
        if (CV.rectsOverlap(pBox, p)) {
          if (pr.kind === 'spiderWeb') {
            p.applyWebTrap(this, 0.9);
            p.takeDamage(this, pr.dmg, pr.vx >= 0 ? 1 : -1, false);
          } else {
            const hit = p.takeDamage(this, pr.dmg, pr.vx >= 0 ? 1 : -1, false);
            if (pr.kind === 'missile' && hit) {
              CV.Audio.sfx('explosion');
              this.shake = Math.max(this.shake, 12);
              CV.spawnBurst(this, pr.x, pr.y, 20, { color: ['#ff3b30', '#ffae42', '#ffe552', '#ffffff'], speedMin: 90, speedMax: 300 });
            }
            if (!hit && pr.kind === 'missile') {
              // Perfectly dodged right through the missile! Let missile continue flying past!
              continue;
            }
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        const tc = Math.floor(pr.x / TILE);
        const tr = Math.floor(pr.y / TILE);
        const hitWall = CV.isSolidTile(room, tc, tr, false);

        if (pr.kind === 'spiderWeb' && (pr.y + pr.r >= 480 || hitWall)) {
          if (pr.y + pr.r >= 465) {
            this.webPatches.push({ x: pr.x - 36, y: 468, w: 72, h: 14, life: 4.5 });
          }
          CV.spawnBurst(this, pr.x, pr.y, 8, { color: '#eef8ff', speedMin: 40, speedMax: 130 });
          this.projectiles.splice(i, 1);
          continue;
        } else if (hitWall && pr.kind !== 'pillowWave') {
          if (pr.kind === 'missile') {
            CV.Audio.sfx('explosion');
            this.shake = Math.max(this.shake, 9);
            CV.spawnBurst(this, pr.x, pr.y, 18, { color: ['#ff3b30', '#ffae42', '#ffe552', '#dddddd'], speedMin: 70, speedMax: 260 });
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (pr.life <= 0 || pr.x < -120 || pr.x > room.width + 120 || pr.y < -100 || pr.y > room.height + 100) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    _checkRoomExits() {
      const p = this.player;
      const room = this.room;
      const cxTile = p.centerX / TILE;
      const cyTile = p.centerY / TILE;

      for (let i = 0; i < room.exits.length; i++) {
        const ex = room.exits[i];
        if (ex.side === 'right' && p.x + p.w > room.width - 8 && cyTile >= ex.minTile - 0.5 && cyTile <= ex.maxTile + 1.2) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
        if (ex.side === 'left' && p.x < 8 && cyTile >= ex.minTile - 0.5 && cyTile <= ex.maxTile + 1.2) {
          if (room.bossLocked) return;
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
        if (ex.side === 'down' && p.y + p.h > room.height - 6 && cxTile >= ex.minTile - 0.5 && cxTile <= ex.maxTile + 1.5) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
        if (ex.side === 'up' && p.y < 14 && cxTile >= ex.minTile - 0.5 && cxTile <= ex.maxTile + 1.5) {
          this.enterRoom(ex.toRoom, ex.spawnCol, ex.spawnRow);
          return;
        }
      }
    }

    _snapCamera() {
      const maxX = Math.max(0, this.room.width - W);
      const maxY = Math.max(0, this.room.height - H);
      this.camX = Math.max(0, Math.min(maxX, this.player.centerX - W * 0.5));
      this.camY = Math.max(0, Math.min(maxY, this.player.centerY - H * 0.5));
    }

    _updateCamera(dt) {
      const maxX = Math.max(0, this.room.width - W);
      const maxY = Math.max(0, this.room.height - H);
      const targetX = Math.max(0, Math.min(maxX, this.player.centerX + this.player.facing * 45 - W * 0.5));
      const targetY = Math.max(0, Math.min(maxY, this.player.centerY - H * 0.5));
      this.camX += (targetX - this.camX) * Math.min(1, dt * 8);
      this.camY += (targetY - this.camY) * Math.min(1, dt * 8);
    }

    start() {
      const FIXED_DT = 1 / 60;
      let acc = 0;
      let last = performance.now();
      const loop = (now) => {
        const elapsed = Math.min(0.05, (now - last) / 1000);
        last = now;
        acc += elapsed;
        while (acc >= FIXED_DT) {
          this.update(FIXED_DT);
          acc -= FIXED_DT;
        }
        this.renderer.render(this);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game');
    const game = new Game(canvas);
    window.__CAPIVARA__ = game;
    game.start();
  });
})(window.CV = window.CV || {});
