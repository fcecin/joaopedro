(function (GV) {
  'use strict';

  const TILE = GV.TILE;
  const W = GV.VIEW_W;
  const H = GV.VIEW_H;

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.renderer = new GV.Renderer(canvas);
      this.mode = 'title'; // title, playing, paused, map, victory
      this.easyMode = false;
      this.bossRushMode = false;

      this.time = 0;
      this.playTime = 0;
      this.hitstop = 0;
      this.shake = 0;
      this.webHintCd = 0;

      this.mouseX = 0;
      this.mouseY = 0;
      this.keys = new Set();
      this.justPressed = new Set();
      this.mouseAttackQueued = false;
      this.mouseDashQueued = false;
      this.prevPadButtons = {};

      this.rooms = GV.buildRooms();
      this.room = this.rooms.gaveta;
      this.visitedRooms = new Set(['gaveta']);
      this.collectedIds = new Set();
      this.upgradesFound = 0;
      this.hitsTaken = 0;

      this.player = new GV.Player(4 * TILE, 14.5 * TILE, this.easyMode);
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.texts = [];
      this.drops = [];
      this.webPatches = [];
      this.bananaWarnings = [];
      this.boss = null;
      this.bossDefeated = false;

      this.camX = 0;
      this.camY = 0;
      this.banner = null;
      this.checkpoint = { roomId: 'gaveta', col: 4, row: 14.5 };
      this.checkpointHealCd = 0;

      this._bindEvents();
    }

    _bindEvents() {
      window.addEventListener('keydown', (e) => {
        GV.Audio.unlock();
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.keys.has(e.code)) {
          this.justPressed.add(e.code);
          this._onKeyPress(e.code);
        }
        this.keys.add(e.code);
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const pt = this._canvasCoords(e);
        this.mouseX = pt.x;
        this.mouseY = pt.y;
      });

      this.canvas.addEventListener('mousedown', (e) => {
        GV.Audio.unlock();
        const pt = this._canvasCoords(e);
        this.mouseX = pt.x;
        this.mouseY = pt.y;

        if (this.mode !== 'playing') {
          this._handleUiClick(pt.x, pt.y);
          return;
        }
        if (e.button === 0) {
          this.mouseAttackQueued = true;
        } else if (e.button === 2) {
          this.mouseDashQueued = true;
        }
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
        GV.Audio.toggleMute();
        return;
      }

      if (this.mode === 'title') {
        if (code === 'Enter' || code === 'Space') {
          this.startAdventure();
        }
        return;
      }

      if (this.mode === 'victory') {
        if (code === 'Enter' || code === 'Space') {
          this.startAdventure();
        }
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
          else if (b.id === 'mute') GV.Audio.toggleMute();
          else if (b.id === 'respawn') {
            this.mode = 'playing';
            this.respawnAtCheckpoint();
          } else if (b.id === 'title') {
            this.mode = 'title';
            GV.Audio.setTrack('explore');
          }
          return;
        }
      }
    }

    startAdventure() {
      this.bossRushMode = false;
      this.rooms = GV.buildRooms();
      this.visitedRooms = new Set(['gaveta']);
      this.collectedIds = new Set();
      this.upgradesFound = 0;
      this.hitsTaken = 0;
      this.playTime = 0;
      this.bossDefeated = false;
      this.boss = null;
      this.player = new GV.Player(4 * TILE, 14.5 * TILE, this.easyMode);
      this.checkpoint = { roomId: 'gaveta', col: 4, row: 14.5 };
      this.enterRoom('gaveta', 4, 14.5);
      this.mode = 'playing';
      this.banner = {
        title: 'GARFO & A BANANA',
        subtitle: 'Explore a cozinha, ganhe poderes e derrote o Boss pela Banana!',
        timer: 3.0,
        color: '#ffd84d'
      };
    }

    startBossDirect() {
      this.bossRushMode = true;
      this.rooms = GV.buildRooms();
      this.visitedRooms = new Set(['gaveta', 'pia', 'geladeira', 'despensa', 'microondas', 'temperos', 'antecamara', 'trono']);
      this.collectedIds = new Set(['ability_doubleJump', 'ability_dash', 'sharp_prongs']);
      this.upgradesFound = 5;
      this.hitsTaken = 0;
      this.playTime = 0;
      this.bossDefeated = false;
      this.boss = null;
      this.player = new GV.Player(3 * TILE, 14.5 * TILE, this.easyMode);
      this.player.maxHp = this.easyMode ? 12 : 10;
      this.player.hp = this.player.maxHp;
      this.player.abilities.doubleJump = true;
      this.player.abilities.dash = true;
      this.player.abilities.sharpProngs = true;
      this.checkpoint = { roomId: 'trono', col: 3, row: 14.5 };
      this.enterRoom('trono', 3, 14.5);
      this.mode = 'playing';
      this.banner = {
        title: 'MODO BOSS DIRETO!',
        subtitle: 'Avance para enfrentar LORDE BANANARANHA! (Pulo Duplo + Dash + Dentes Afiados)',
        timer: 2.8,
        color: '#ff6b6b'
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
      this.bananaWarnings = [];
      this.enemies = room.enemies.map((def) => new GV.Enemy(def));

      if (room.isBossRoom) {
        if (!this.bossDefeated) {
          this.boss = new GV.Boss();
          room.bossLocked = false;
          GV.Audio.setTrack('spice');
        } else if (!this.boss) {
          this.boss = new GV.Boss();
          this.boss.state = 'defeated';
          room.bossLocked = false;
          GV.Audio.setTrack('victory');
        }
      } else {
        const zone = GV.ZONES[room.zone];
        GV.Audio.setTrack(zone.music);
      }

      this._snapCamera();
    }

    respawnAtCheckpoint() {
      this.player.hp = this.player.maxHp;
      this.player.invulnTimer = 1.2;
      this.player.webbedTimer = 0;
      this.enterRoom(this.checkpoint.roomId, this.checkpoint.col, this.checkpoint.row);
      GV.Audio.sfx('heal');
    }

    onPlayerDeath() {
      this.banner = {
        title: 'SIR GARFO CAIU!',
        subtitle: 'Voltando ao último Checkpoint com vida cheia...',
        timer: 2.0,
        color: '#ff6b7d'
      };
      this.respawnAtCheckpoint();
    }

    triggerVictory() {
      this.bossDefeated = true;
      this.mode = 'victory';
      GV.Audio.sfx('bananaGet');
      GV.Audio.setTrack('victory');
    }

    _readInput() {
      const k = this.keys;
      const jp = this.justPressed;

      // Optional Gamepad polling
      let gpLeft = false, gpRight = false, gpUp = false, gpDown = false;
      let gpJumpHeld = false, gpJumpPressed = false, gpAtkPressed = false, gpDashPressed = false;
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
        gpDashPressed = btnR && !this.prevPadButtons.r;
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
        dashPressed: jp.has('ShiftLeft') || jp.has('ShiftRight') || jp.has('KeyK') || jp.has('KeyC') || this.mouseDashQueued || gpDashPressed
      };

      this.justPressed.clear();
      this.mouseAttackQueued = false;
      this.mouseDashQueued = false;
      return input;
    }

    update(dt) {
      this.time += dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);
      if (this.webHintCd > 0) this.webHintCd -= dt;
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

      // 1. Update Garfo Player
      this.player.update(dt, this, this.room, input);

      // 2. Check Checkpoints & Pickups & Drops
      this._updateRoomInteractions(dt);

      // 3. Update regular enemies
      for (let i = 0; i < this.enemies.length; i++) {
        this.enemies[i].update(dt, this, this.room, this.player);
      }

      // 4. Update Boss if in Boss room
      if (this.room.isBossRoom && this.boss) {
        this.boss.update(dt, this, this.room, this.player);
      }

      // 5. Update sticky web patches
      for (let i = this.webPatches.length - 1; i >= 0; i--) {
        this.webPatches[i].life -= dt;
        if (this.webPatches[i].life <= 0) this.webPatches.splice(i, 1);
      }

      // 6. Update Phase 2 Falling Banana Warnings -> Spawn Falling Giant Bananas!
      for (let i = this.bananaWarnings.length - 1; i >= 0; i--) {
        const bw = this.bananaWarnings[i];
        bw.timer -= dt;
        if (bw.timer <= 0) {
          GV.Audio.sfx('bananaThrow');
          this.projectiles.push({
            kind: 'bananaFall',
            fromBoss: true,
            x: bw.x,
            y: 66,
            vx: 0,
            vy: 610,
            r: 20,
            rot: 0,
            dmg: 1,
            deflectable: false,
            life: 2.0
          });
          this.bananaWarnings.splice(i, 1);
        }
      }

      // 7. Update Projectiles (collisions, deflections, red Hadouken trail, Spider Webs, Bananas!)
      this._updateProjectiles(dt);

      // 8. Update Particles & Floating Texts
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

      // 9. Check room exits
      this._checkRoomExits();

      // 10. Smooth camera tracking
      this._updateCamera(dt);
    }

    _updateRoomInteractions(dt) {
      const p = this.player;
      const room = this.room;

      // Checkpoints
      room.checkpoints.forEach((cp) => {
        const cx = cp.col * TILE;
        const cy = (cp.row + 1) * TILE - 16;
        if (Math.hypot(p.centerX - cx, p.centerY - cy) < 42) {
          const isNew = this.checkpoint.roomId !== room.id;
          if (isNew || (p.hp < p.maxHp && this.checkpointHealCd <= 0)) {
            this.checkpoint = { roomId: room.id, col: cp.col, row: cp.row - 0.5 };
            p.hp = p.maxHp;
            this.checkpointHealCd = 1.8;
            GV.Audio.sfx('heal');
            GV.addText(this, cx, cy - 36, 'CHECKPOINT & VIDA CHEIA!', '#7affc2', 15, 1.3);
            GV.spawnBurst(this, cx, cy - 16, 16, { color: ['#7affc2', '#ffffff', '#ffd84d'], speedMin: 60, speedMax: 180 });
          }
        }
      });

      // Pickups
      room.pickups.forEach((pk) => {
        if (this.collectedIds.has(pk.id)) return;
        const box = { x: pk.col * TILE - 18, y: pk.row * TILE - 18, w: 36, h: 36 };
        if (!GV.rectsOverlap(p, box)) return;

        if (pk.type === 'heal') {
          if (p.hp >= p.maxHp) return;
          this.collectedIds.add(pk.id);
          p.hp = Math.min(p.maxHp, p.hp + 2);
          GV.Audio.sfx('heal');
          GV.addText(this, p.centerX, p.y - 12, '+2 VIDA', '#7affc2', 16, 1.0);
        } else {
          this.collectedIds.add(pk.id);
          this.upgradesFound++;
          GV.Audio.sfx('powerup');
          this.hitstop = 0.08;
          this.shake = 8;
          if (pk.type === 'doubleJump') {
            p.abilities.doubleJump = true;
            p.airJumpsLeft = 1;
          } else if (pk.type === 'dash') {
            p.abilities.dash = true;
          } else if (pk.type === 'sharpProngs') {
            p.abilities.sharpProngs = true;
          } else if (pk.type === 'maxHp') {
            p.maxHp = Math.min(12, p.maxHp + 2);
            p.hp = p.maxHp;
          }
          this.banner = {
            title: pk.title || 'PODER OBTIDO!',
            subtitle: pk.subtitle || '',
            timer: 3.4,
            color: pk.type === 'doubleJump' ? '#70f3ff' : (pk.type === 'dash' ? '#ffd84d' : '#ff85a2')
          };
          GV.spawnBurst(this, pk.col * TILE, pk.row * TILE, 26, {
            color: ['#ffffff', '#ffd84d', '#70f3ff'],
            speedMin: 80,
            speedMax: 290
          });
        }
      });

      // Enemy drops (honey hearts)
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.life -= dt;
        d.vy = Math.min(500, d.vy + 1100 * dt);
        d.y += d.vy * dt;
        const r = Math.floor((d.y + d.h) / TILE);
        const c = Math.floor((d.x + d.w * 0.5) / TILE);
        if (GV.isSolidTile(room, c, r, true) && d.vy > 0) {
          d.y = r * TILE - d.h;
          d.vy = 0;
        }
        if (GV.rectsOverlap(p, d)) {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          GV.Audio.sfx('heal');
          GV.addText(this, p.centerX, p.y - 10, '+1 VIDA', '#ffd166', 14, 0.7);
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
        if (pr.ax) pr.vx += pr.ax * dt;
        if (pr.rot !== undefined) pr.rot += dt * 13;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        // Fiery trail for Sinister Red Hadouken!
        if (pr.kind === 'redHadouken' && Math.random() < 0.85) {
          this.particles.push({
            x: pr.x - (pr.facing || 1) * 18 + (Math.random() - 0.5) * 18,
            y: pr.y + (Math.random() - 0.5) * 34,
            vx: -(pr.facing || 1) * (60 + Math.random() * 80),
            vy: (Math.random() - 0.5) * 50,
            size: 3 + Math.random() * 5,
            color: Math.random() < 0.5 ? '#ff2436' : '#ff8c42',
            life: 0.25,
            maxLife: 0.25,
            gravity: 0
          });
        }

        // Deflectable / Sliceable enemy & boss shots with Garfo's melee slash!
        const pBox = { x: pr.x - pr.r, y: pr.y - pr.r, w: pr.r * 2, h: pr.r * 2 };
        if (atk && pr.deflectable && !pr.reflected && GV.rectsOverlap(atk, pBox)) {
          GV.Audio.sfx('deflect');
          GV.spawnBurst(this, pr.x, pr.y, 9, { color: ['#ffffff', '#9cf4ff', '#ffe57f'], speedMin: 70, speedMax: 220 });
          if (pr.kind === 'smallShot' && room.isBossRoom && this.boss && this.boss.isActive) {
            // Reflect small shot right back into Lorde Bananaranha!
            pr.reflected = true;
            const ang = Math.atan2(this.boss.centerY - pr.y, this.boss.centerX - pr.x);
            pr.vx = Math.cos(ang) * 560;
            pr.vy = Math.sin(ang) * 560;
            pr.life = 1.6;
            GV.addText(this, pr.x, pr.y - 12, 'REBATEU!', '#9cf4ff', 14, 0.65);
          } else {
            // Slice spider web clean out of the air!
            GV.addText(this, pr.x, pr.y - 10, 'CORTOU!', '#e8f6ff', 13, 0.55);
            this.projectiles.splice(i, 1);
          }
          continue;
        }

        // Reflected shot hits Boss!
        if (pr.reflected && room.isBossRoom && this.boss && this.boss.isActive && GV.rectsOverlap(pBox, this.boss)) {
          this.boss.hit(this, 16);
          this.projectiles.splice(i, 1);
          continue;
        }

        // Projectile hits Player
        if (!pr.reflected && GV.rectsOverlap(pBox, p)) {
          if (pr.kind === 'spiderWeb' || pr.kind === 'miniWeb') {
            p.applyWebTrap(this, pr.kind === 'spiderWeb' ? 0.95 : 0.6);
            p.takeDamage(this, pr.dmg, pr.vx >= 0 ? 1 : -1, false);
          } else {
            p.takeDamage(this, pr.dmg, pr.vx >= 0 ? 1 : -1, false);
          }
          if (pr.kind !== 'redHadouken') {
            this.projectiles.splice(i, 1);
            continue;
          }
        }

        // Solid tile / floor impacts
        const tc = Math.floor(pr.x / TILE);
        const tr = Math.floor(pr.y / TILE);
        const hitWall = GV.isSolidTile(room, tc, tr, false);

        if (pr.kind === 'bigShot' && pr.bounces > 0 && pr.y + pr.r >= 480 && pr.vy > 0) {
          pr.bounces--;
          pr.y = 480 - pr.r;
          pr.vy = -Math.abs(pr.vy) * 0.85 - 120;
          GV.Audio.sfx('bananaSlam');
          GV.spawnBurst(this, pr.x, 480, 10, { color: '#e580ff', speedMin: 50, speedMax: 160 });
        } else if (pr.kind === 'spiderWeb' && (pr.y + pr.r >= 480 || hitWall)) {
          // Leave sticky web patch on the arena floor!
          if (pr.y + pr.r >= 465) {
            this.webPatches.push({ x: pr.x - 36, y: 468, w: 72, h: 14, life: 4.5 });
          }
          GV.spawnBurst(this, pr.x, pr.y, 8, { color: '#eef8ff', speedMin: 40, speedMax: 130 });
          this.projectiles.splice(i, 1);
          continue;
        } else if (pr.kind === 'bananaFall' && pr.y + pr.r >= 480) {
          this.shake = Math.max(this.shake, 7);
          GV.Audio.sfx('bananaSlam');
          GV.spawnBurst(this, pr.x, 476, 14, { color: ['#ffe548', '#ffb700', '#ffffff'], angle: -Math.PI / 2, spread: 2.3, speedMin: 80, speedMax: 240 });
          this.projectiles.splice(i, 1);
          continue;
        } else if (hitWall && pr.kind !== 'bananaSpin' && pr.kind !== 'bananaWave') {
          GV.spawnBurst(this, pr.x, pr.y, 6, { color: pr.kind === 'redHadouken' ? '#ff2a3c' : '#ffffff', speedMin: 40, speedMax: 140 });
          this.projectiles.splice(i, 1);
          continue;
        }

        if (pr.life <= 0 || pr.x < -140 || pr.x > room.width + 140 || pr.y < -100 || pr.y > room.height + 100) {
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
    window.__GARFO__ = game;
    game.start();
  });
})(window.GV = window.GV || {});
