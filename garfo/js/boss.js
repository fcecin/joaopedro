(function (GV) {
  'use strict';

  const ARENA_LEFT = 68;
  const ARENA_RIGHT = 892;
  const FLOOR_Y = 480;
  const CEIL_Y = 60;

  class Boss {
    constructor() {
      this.name = 'LORDE BANANARANHA';
      this.subtitle = 'Guardião Sinistro da Banana';
      this.w = 78;
      this.h = 96;
      this.x = 710;
      this.y = FLOOR_Y - this.h;
      this.vx = 0;
      this.vy = 0;
      this.facing = -1;

      this.maxHp = 440;
      this.hp = this.maxHp;
      this.phase = 1;

      this.state = 'dormant'; // dormant, intro, idle, small_shots, big_shots, red_hadouken, web_shoot, web_swing, phase2_transform, banana_flurry, banana_boomerang, banana_rain, dying, defeated
      this.stateTimer = 0;
      this.subStep = 0;
      this.subTimer = 0;
      this.animTime = 0;
      this.hurtFlash = 0;
      this.attackBag = [];
      this.lastAttack = '';

      // Visual state for renderer
      this.callout = '';
      this.calloutColor = '#ffd84d';
      this.calloutTimer = 0;
      this.chargeRatio = 0; // 0..1 for Hadouken / Big Shot glow
      this.webAnchorX = 480;
      this.webAnchorY = CEIL_Y;
      this.swingAngle = 0;
      this.swingDir = 1;
      this.swingLen = 270;
      this.bananaClubSwing = 0; // >0 while swinging giant banana club
      this.bananaClubActiveBox = null;

      // Golden Banana reward state after defeat
      this.goldenBanana = null;
    }

    get centerX() { return this.x + this.w * 0.5; }
    get centerY() { return this.y + this.h * 0.5; }
    get isActive() { return this.state !== 'dormant' && this.state !== 'defeated'; }

    setCallout(text, color, dur) {
      this.callout = text;
      this.calloutColor = color || '#ffd84d';
      this.calloutTimer = dur || 1.1;
    }

    startIntro(game, room) {
      if (this.state !== 'dormant') return;
      room.bossLocked = true;
      this.state = 'intro';
      this.stateTimer = 1.45;
      this.x = 700;
      this.y = 85;
      this.facing = -1;
      GV.Audio.setTrack('boss1');
      GV.Audio.sfx('webShoot');
      this.setCallout('A BANANA É MINHA!', '#ff5768', 1.5);
      // Pre-load Phase 1 opening sequence so player sees every iconic attack!
      this.attackBag = ['small_shots', 'web_shoot', 'red_hadouken', 'big_shots', 'web_swing'];
    }

    hit(game, dmg) {
      if (this.state === 'dormant' || this.state === 'intro' || this.state === 'phase2_transform' || this.state === 'dying' || this.state === 'defeated') {
        return;
      }
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtFlash = 0.14;
      game.hitstop = Math.max(game.hitstop, 0.045);
      game.shake = Math.max(game.shake, 5.5);
      GV.Audio.sfx('hit');
      GV.addText(game, this.centerX + (Math.random() - 0.5) * 30, this.y - 6, `${dmg}`, '#fff080', 17, 0.7);
      GV.spawnBurst(game, this.centerX, this.centerY, 10, {
        color: ['#fff2a8', '#ff6b6b', '#ffffff'],
        speedMin: 80,
        speedMax: 240
      });

      // Trigger Phase 2 at 50% HP!
      if (this.phase === 1 && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
        this._enterPhase2(game);
        return;
      }

      if (this.hp <= 0) {
        this._enterDying(game);
      }
    }

    _enterPhase2(game) {
      this.phase = 2;
      this.state = 'phase2_transform';
      this.stateTimer = 1.65;
      this.subStep = 0;
      this.chargeRatio = 0;
      this.bananaClubSwing = 0;
      this.bananaClubActiveBox = null;
      this.vx = 0;
      this.vy = 0;
      // Clear lingering hazards cleanly for fair Phase 2 kickoff
      game.projectiles = game.projectiles.filter((p) => !p.fromBoss);
      game.bananaWarnings = [];
      game.hitstop = 0.12;
      game.shake = 18;
      GV.Audio.sfx('phase2');
      GV.Audio.setTrack('boss2');
      this.setCallout('FASE 2: FÚRIA DAS BANANADAS!', '#ffdf38', 2.0);
      game.banner = {
        title: 'FASE 2 — FÚRIA DAS BANANADAS!',
        subtitle: 'Lorde Bananaranha ficou furioso!',
        timer: 2.2,
        color: '#ffdf38'
      };
      GV.spawnBurst(game, this.centerX, this.centerY, 34, {
        color: ['#ff3040', '#ffd84d', '#ff8c24', '#ffffff'],
        speedMin: 120,
        speedMax: 420,
        sizeMin: 3,
        sizeMax: 8
      });
      // Immediately open Phase 2 with signature Banana attacks mixed with upgraded Phase 1 moves!
      this.attackBag = ['banana_flurry', 'banana_rain', 'red_hadouken', 'banana_boomerang', 'web_swing', 'big_shots', 'small_shots', 'web_shoot'];
    }

    _enterDying(game) {
      this.state = 'dying';
      this.stateTimer = 2.2;
      this.subTimer = 0;
      this.chargeRatio = 0;
      this.bananaClubSwing = 0;
      this.bananaClubActiveBox = null;
      game.projectiles = [];
      game.webPatches = [];
      game.bananaWarnings = [];
      game.hitstop = 0.16;
      game.shake = 22;
      GV.Audio.sfx('bossDie');
      this.setCallout('NÃÃÃO! MINHA BANANA!!', '#ff99aa', 2.2);
    }

    _pickNextAttack(player) {
      if (this.attackBag.length === 0) {
        const pool = this.phase === 1
          ? ['small_shots', 'big_shots', 'red_hadouken', 'web_shoot', 'web_swing']
          : ['banana_flurry', 'banana_boomerang', 'banana_rain', 'red_hadouken', 'web_shoot', 'web_swing', 'big_shots', 'small_shots'];
        // Shuffle Fisher-Yates
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
        }
        // Avoid repeating last attack consecutively
        if (pool[0] === this.lastAttack && pool.length > 1) {
          const tmp = pool[0]; pool[0] = pool[1]; pool[1] = tmp;
        }
        this.attackBag = pool;
      }

      const next = this.attackBag.shift();
      this.lastAttack = next;
      this.facing = player.centerX >= this.centerX ? 1 : -1;
      this.state = next;
      this.subStep = 0;
      this.subTimer = 0;
      this.chargeRatio = 0;
      this.bananaClubSwing = 0;
      this.bananaClubActiveBox = null;

      if (next === 'small_shots') {
        this.stateTimer = 0.36;
        this.setCallout('TIRINHOS!', '#ffaa44', 0.85);
      } else if (next === 'big_shots') {
        this.stateTimer = 0.56;
        this.setCallout('TIRO GIGANTE!', '#d678ff', 1.0);
      } else if (next === 'red_hadouken') {
        this.stateTimer = this.phase === 2 ? 0.72 : 0.86;
        GV.Audio.sfx('hadoukenCharge');
        this.setCallout('HADOUKEN SINISTRO!', '#ff2b3a', 1.5);
      } else if (next === 'web_shoot') {
        this.stateTimer = 0.42;
        this.setCallout('TEIA ARANHA!', '#e8f6ff', 1.0);
      } else if (next === 'web_swing') {
        this.stateTimer = 0.32;
        this.setCallout('BALANÇO DE TEIA!', '#ffffff', 1.0);
      } else if (next === 'banana_flurry') {
        this.stateTimer = 0.52;
        this.setCallout('COMBO DE BANANADAS!', '#ffe347', 1.4);
      } else if (next === 'banana_boomerang') {
        this.stateTimer = 0.46;
        this.setCallout('BANANAS GIRATÓRIAS!', '#ffe347', 1.3);
      } else if (next === 'banana_rain') {
        this.stateTimer = 0.55;
        this.setCallout('CHUVA DE BANANADAS!', '#ffcf33', 1.5);
      }
    }

    update(dt, game, room, player) {
      this.animTime += dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.calloutTimer > 0) this.calloutTimer -= dt;
      this.bananaClubActiveBox = null;

      // Dormant: activate as soon as Garfo steps into the arena
      if (this.state === 'dormant') {
        if (player.x > 155) {
          this.startIntro(game, room);
        }
        return;
      }

      // Intro drop on spider web thread from ceiling!
      if (this.state === 'intro') {
        this.stateTimer -= dt;
        const targetY = FLOOR_Y - this.h;
        this.y += (targetY - this.y) * Math.min(1, dt * 4.5);
        if (this.stateTimer <= 0) {
          this.y = targetY;
          game.shake = 10;
          GV.Audio.sfx('bananaSlam');
          GV.spawnBurst(game, this.centerX, FLOOR_Y, 18, {
            color: ['#ffd84d', '#ffffff', '#ff6666'],
            angle: -Math.PI / 2,
            spread: 2.2,
            speedMin: 80,
            speedMax: 240
          });
          this.state = 'idle';
          this.stateTimer = 0.65;
        }
        return;
      }

      // Phase 2 dramatic transformation
      if (this.state === 'phase2_transform') {
        this.stateTimer -= dt;
        this.x += (480 - this.w * 0.5 - this.x) * Math.min(1, dt * 4);
        this.y += ((FLOOR_Y - this.h) - this.y) * Math.min(1, dt * 6);
        this.chargeRatio = Math.min(1, (1.65 - this.stateTimer) / 1.4);
        if (Math.random() < 0.65) {
          GV.spawnBurst(game, this.centerX, this.centerY, 3, {
            color: ['#ff2a3c', '#ffd84d', '#ffffff'],
            speedMin: 90,
            speedMax: 260,
            gravity: -120
          });
        }
        if (this.stateTimer <= 0) {
          this.chargeRatio = 0;
          this.state = 'idle';
          this.stateTimer = 0.32;
        }
        return;
      }

      // Dying explosion + comic defeat!
      if (this.state === 'dying') {
        this.stateTimer -= dt;
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = 0.16;
          game.shake = Math.max(game.shake, 9);
          GV.spawnBurst(game, this.centerX + (Math.random() - 0.5) * 60, this.centerY + (Math.random() - 0.5) * 70, 12, {
            color: ['#ffe347', '#ff4757', '#ffffff', '#ffb830'],
            speedMin: 100,
            speedMax: 320
          });
        }
        this.y = Math.min(FLOOR_Y - this.h, this.y + 260 * dt);
        if (this.stateTimer <= 0) {
          this.state = 'defeated';
          room.bossLocked = false;
          this.x = 135;
          this.y = FLOOR_Y - 38;
          GV.Audio.setTrack('victory');
          GV.Audio.sfx('powerup');
          this.goldenBanana = {
            x: 480,
            y: 120,
            targetY: FLOOR_Y - 46,
            w: 48,
            h: 56,
            bob: 0,
            collected: false
          };
          game.banner = {
            title: 'BOSS DERROTADO!',
            subtitle: 'Pegue a sua tão desejada BANANA DOURADA no centro do Trono!',
            timer: 3.4,
            color: '#ffe347'
          };
        }
        return;
      }

      // Defeated: Golden Banana floats down for the player to grab!
      if (this.state === 'defeated') {
        if (this.goldenBanana && !this.goldenBanana.collected) {
          const b = this.goldenBanana;
          b.bob += dt * 3.2;
          if (b.y < b.targetY) {
            b.y = Math.min(b.targetY, b.y + 260 * dt);
          }
          const box = { x: b.x - 28, y: b.y - 34, w: 56, h: 68 };
          if (GV.rectsOverlap(player, box)) {
            b.collected = true;
            game.triggerVictory();
          }
        }
        return;
      }

      // Active combat state machine
      this._updateCombatState(dt, game, player);

      // Keep Boss inside arena bounds (except during ceiling swing)
      if (this.state !== 'web_swing') {
        if (this.x < ARENA_LEFT) this.x = ARENA_LEFT;
        if (this.x + this.w > ARENA_RIGHT) this.x = ARENA_RIGHT - this.w;
        if (this.y + this.h > FLOOR_Y) {
          this.y = FLOOR_Y - this.h;
          this.vy = 0;
        }
      }

      // Check Garfo melee hit against Boss!
      const atk = player.getAttackBox();
      if (atk && !player.attackHitIds.has('boss') && GV.rectsOverlap(atk, this)) {
        player.attackHitIds.add('boss');
        this.hit(game, player.damage);
        if (player.attackDir === 'down') {
          player.vy = -465;
          player.airJumpsLeft = player.abilities.doubleJump ? 1 : 0;
        }
      }

      // Check Boss body contact damage
      const bodyBox = { x: this.x + 10, y: this.y + 10, w: this.w - 20, h: this.h - 14 };
      if (GV.rectsOverlap(player, bodyBox)) {
        player.takeDamage(game, 1, player.centerX >= this.centerX ? 1 : -1, false);
      }

      // Check Phase 2 Giant Banana Club hitbox
      if (this.bananaClubActiveBox && GV.rectsOverlap(player, this.bananaClubActiveBox)) {
        player.takeDamage(game, 1, this.facing, false);
      }
    }

    _updateCombatState(dt, game, player) {
      if (this.state === 'idle') {
        this.stateTimer -= dt;
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        // Subtle stalking step toward comfortable mid-range
        const dist = player.centerX - this.centerX;
        const speed = this.phase === 2 ? 115 : 80;
        if (Math.abs(dist) > 250) {
          this.x += Math.sign(dist) * speed * dt;
        } else if (Math.abs(dist) < 120) {
          this.x -= Math.sign(dist) * speed * 0.7 * dt;
        }
        this.y = FLOOR_Y - this.h;
        if (this.stateTimer <= 0) {
          this._pickNextAttack(player);
        }
        return;
      }

      // 1. TIRINHOS PEQUENOS (fast volley of small shots, deflectable with Garfada!)
      if (this.state === 'small_shots') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 0;
            this.shotsLeft = this.phase === 2 ? 7 : 5;
          }
        } else if (this.subStep === 1) {
          this.subTimer -= dt;
          if (this.subTimer <= 0 && this.shotsLeft > 0) {
            this.subTimer = this.phase === 2 ? 0.13 : 0.17;
            this.shotsLeft--;
            const sx = this.centerX + this.facing * 32;
            const sy = this.y + 42;
            const ang = Math.atan2((player.centerY - 6) - sy, player.centerX - sx) + (Math.random() - 0.5) * 0.24;
            const sp = this.phase === 2 ? 395 : 345;
            GV.Audio.sfx('bossSmall');
            game.projectiles.push({
              kind: 'smallShot',
              fromBoss: true,
              x: sx,
              y: sy,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              r: 7,
              dmg: 1,
              deflectable: true,
              life: 3.2
            });
            GV.spawnBurst(game, sx, sy, 4, { color: '#ffae42', speedMin: 40, speedMax: 120, gravity: 0 });
          }
          if (this.shotsLeft <= 0 && this.subTimer <= -0.18) {
            this.state = 'idle';
            this.stateTimer = this.phase === 2 ? 0.45 : 0.68;
          }
        }
        return;
      }

      // 2. TIRINHOS GRANDES (heavy pulsing plasma cannonballs!)
      if (this.state === 'big_shots') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          this.chargeRatio = Math.max(0, 1 - this.stateTimer / 0.56);
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 0;
            this.shotsLeft = this.phase === 2 ? 3 : 2;
          }
        } else {
          this.subTimer -= dt;
          if (this.subTimer <= 0 && this.shotsLeft > 0) {
            this.subTimer = this.phase === 2 ? 0.44 : 0.54;
            this.shotsLeft--;
            const sx = this.centerX + this.facing * 36;
            const sy = this.y + 38;
            const aimY = this.shotsLeft % 2 === 0 ? FLOOR_Y - 30 : player.centerY - 12;
            const ang = Math.atan2(aimY - sy, player.centerX - sx);
            const sp = this.phase === 2 ? 275 : 240;
            GV.Audio.sfx('bossBig');
            game.shake = Math.max(game.shake, 7);
            game.projectiles.push({
              kind: 'bigShot',
              fromBoss: true,
              x: sx,
              y: sy,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              r: 22,
              dmg: 1,
              deflectable: false,
              bounces: this.phase === 2 ? 1 : 0,
              life: 4.5
            });
            GV.spawnBurst(game, sx, sy, 12, { color: ['#d66bff', '#ff88ff', '#ffffff'], speedMin: 60, speedMax: 210, gravity: 0 });
          }
          if (this.shotsLeft <= 0 && this.subTimer <= -0.18) {
            this.chargeRatio = 0;
            this.state = 'idle';
            this.stateTimer = this.phase === 2 ? 0.48 : 0.72;
          }
        }
        return;
      }

      // 3. HADOUKEN SINISTRO VERMELHO!
      if (this.state === 'red_hadouken') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          const total = this.phase === 2 ? 0.72 : 0.86;
          this.chargeRatio = Math.min(1, Math.max(0, 1 - this.stateTimer / total));
          // Swirling sinister crimson aura particles sucked inward!
          if (Math.random() < 0.75) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 42 + Math.random() * 44;
            const hx = this.centerX - this.facing * 18;
            const hy = this.y + 52;
            game.particles.push({
              x: hx + Math.cos(ang) * dist,
              y: hy + Math.sin(ang) * dist,
              vx: -Math.cos(ang) * 140,
              vy: -Math.sin(ang) * 140,
              size: 3 + Math.random() * 4,
              color: Math.random() < 0.5 ? '#ff1e2d' : '#ff6a4d',
              life: 0.28,
              maxLife: 0.28,
              gravity: 0
            });
          }
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.chargeRatio = 0;
            this._fireRedHadouken(game, 0);
            this.subTimer = this.phase === 2 ? 0.42 : 0.58;
          }
        } else if (this.subStep === 1) {
          this.subTimer -= dt;
          if (this.phase === 2 && this.subTimer <= 0) {
            // Phase 2 double sinister red Hadouken!
            this.subStep = 2;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this._fireRedHadouken(game, -48);
            this.subTimer = 0.48;
          } else if (this.phase === 1 && this.subTimer <= 0) {
            this.state = 'idle';
            this.stateTimer = 0.75;
          }
        } else if (this.subStep === 2) {
          this.subTimer -= dt;
          if (this.subTimer <= 0) {
            this.state = 'idle';
            this.stateTimer = 0.52;
          }
        }
        return;
      }

      // 4. TEIA DO HOMEM-ARANHA (Sticky Spider-Man Web Shots!)
      if (this.state === 'web_shoot') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 0;
            this.shotsLeft = this.phase === 2 ? 4 : 3;
          }
        } else {
          this.subTimer -= dt;
          if (this.subTimer <= 0 && this.shotsLeft > 0) {
            this.subTimer = 0.24;
            this.shotsLeft--;
            const sx = this.centerX + this.facing * 32;
            const sy = this.y + 40;
            const spread = (this.shotsLeft - 1) * 0.16;
            const ang = Math.atan2(player.centerY - sy, player.centerX - sx) + spread;
            const sp = this.phase === 2 ? 385 : 335;
            GV.Audio.sfx('webShoot');
            game.projectiles.push({
              kind: 'spiderWeb',
              fromBoss: true,
              x: sx,
              y: sy,
              originX: sx,
              originY: sy,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp,
              r: 12,
              dmg: 1,
              deflectable: true,
              life: 3.0
            });
          }
          if (this.shotsLeft <= 0 && this.subTimer <= -0.18) {
            this.state = 'idle';
            this.stateTimer = this.phase === 2 ? 0.45 : 0.68;
          }
        }
        return;
      }

      // 5. BALANÇO DE TEIA DO HOMEM-ARANHA (Pendulum swing across ceiling!)
      if (this.state === 'web_swing') {
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.webAnchorX = 480;
            this.webAnchorY = CEIL_Y;
            this.swingDir = this.centerX > 480 ? -1 : 1; // swing toward opposite side
            this.swingAngle = this.swingDir > 0 ? -0.92 : 0.92;
            this.swingLen = 275;
            this.subTimer = 0.18;
            GV.Audio.sfx('webShoot');
          }
        } else if (this.subStep === 1) {
          const swingSpeed = this.phase === 2 ? 2.65 : 2.15;
          this.swingAngle += this.swingDir * swingSpeed * dt;
          this.x = this.webAnchorX + Math.sin(this.swingAngle) * this.swingLen - this.w * 0.5;
          this.y = this.webAnchorY + Math.cos(this.swingAngle) * this.swingLen - this.h * 0.5;
          this.facing = this.swingDir;

          // Rain small shots while swinging like Spider-Man!
          this.subTimer -= dt;
          if (this.subTimer <= 0) {
            this.subTimer = this.phase === 2 ? 0.20 : 0.28;
            GV.Audio.sfx('bossSmall');
            const ang = Math.atan2(player.centerY - this.centerY, player.centerX - this.centerX);
            game.projectiles.push({
              kind: 'smallShot',
              fromBoss: true,
              x: this.centerX,
              y: this.centerY + 18,
              vx: Math.cos(ang) * 290,
              vy: Math.sin(ang) * 290,
              r: 7,
              dmg: 1,
              deflectable: true,
              life: 3.0
            });
          }

          if ((this.swingDir > 0 && this.swingAngle >= 0.92) || (this.swingDir < 0 && this.swingAngle <= -0.92)) {
            this.subStep = 2;
            this.vy = 140;
          }
        } else {
          // Drop cleanly back onto the arena floor
          this.vy = Math.min(720, this.vy + 1450 * dt);
          this.y += this.vy * dt;
          if (this.y + this.h >= FLOOR_Y) {
            this.y = FLOOR_Y - this.h;
            this.vy = 0;
            game.shake = Math.max(game.shake, 7);
            GV.Audio.sfx('bananaSlam');
            this.state = 'idle';
            this.stateTimer = this.phase === 2 ? 0.42 : 0.65;
          }
        }
        return;
      }

      // 6. PHASE 2 — COMBO DE BANANADAS NO GARFO! (Giant Banana Club Flurry!)
      if (this.state === 'banana_flurry') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          this.chargeRatio = Math.max(0, 1 - this.stateTimer / 0.52);
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.flurryLeft = 3;
            this.subTimer = 0;
            this.chargeRatio = 0;
          }
        } else {
          this.subTimer -= dt;
          if (this.bananaClubSwing > 0) {
            this.bananaClubSwing -= dt;
            // Forward sliding strike + huge glowing banana club hitbox!
            this.x += this.facing * 260 * dt;
            this.bananaClubActiveBox = {
              x: this.facing > 0 ? this.x + this.w - 10 : this.x - 86,
              y: this.y + 8,
              w: 96,
              h: 82
            };
          }
          if (this.subTimer <= 0 && this.flurryLeft > 0) {
            this.flurryLeft--;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this.bananaClubSwing = 0.24;
            this.subTimer = 0.46;
            game.shake = Math.max(game.shake, 10);
            GV.Audio.sfx('bananaSlam');
            GV.addText(game, this.centerX + this.facing * 45, this.y - 6, 'BANANADA!', '#ffe64d', 18, 0.65);
            // Each bananada ALSO launches a yellow crescent banana-wave forward!
            game.projectiles.push({
              kind: 'bananaWave',
              fromBoss: true,
              x: this.centerX + this.facing * 52,
              y: FLOOR_Y - 30,
              vx: this.facing * 420,
              vy: 0,
              r: 20,
              dmg: 1,
              deflectable: false,
              life: 2.2
            });
            GV.spawnBurst(game, this.centerX + this.facing * 55, FLOOR_Y - 22, 12, {
              color: ['#ffe84d', '#ffb700', '#ffffff'],
              speedMin: 80,
              speedMax: 240
            });
          }
          if (this.flurryLeft <= 0 && this.subTimer <= -0.12) {
            this.bananaClubSwing = 0;
            this.state = 'idle';
            this.stateTimer = 0.52;
          }
        }
        return;
      }

      // 7. PHASE 2 — VÁRIAS BANANADAS GIRATÓRIAS (Spinning Boomerang Bananas!)
      if (this.state === 'banana_boomerang') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 0;
            this.shotsLeft = 5;
          }
        } else {
          this.subTimer -= dt;
          if (this.subTimer <= 0 && this.shotsLeft > 0) {
            this.subTimer = 0.19;
            this.shotsLeft--;
            const sx = this.centerX + this.facing * 30;
            const sy = this.y + 34 + (this.shotsLeft % 2) * 26;
            const dir = this.facing;
            GV.Audio.sfx('bananaThrow');
            game.projectiles.push({
              kind: 'bananaSpin',
              fromBoss: true,
              x: sx,
              y: sy,
              vx: dir * (430 + (this.shotsLeft % 3) * 35),
              vy: -90 + (this.shotsLeft % 3) * 55,
              ax: -dir * 290, // Boomerang curve back!
              r: 17,
              rot: 0,
              dmg: 1,
              deflectable: false,
              life: 3.1
            });
          }
          if (this.shotsLeft <= 0 && this.subTimer <= -0.25) {
            this.state = 'idle';
            this.stateTimer = 0.48;
          }
        }
        return;
      }

      // 8. PHASE 2 — CHUVA DE BANANADAS! (Giant Bananas slamming from the sky!)
      if (this.state === 'banana_rain') {
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 0.95;
            game.shake = 12;
            GV.Audio.sfx('bananaSlam');
            // Spawn 6 giant banana warning beams across arena (always leaving safe gaps!)
            const count = 6;
            const span = ARENA_RIGHT - ARENA_LEFT - 80;
            const step = span / count;
            for (let i = 0; i < count; i++) {
              const bx = ARENA_LEFT + 45 + i * step + (Math.random() - 0.5) * 44;
              game.bananaWarnings.push({
                x: bx,
                timer: 0.62 + i * 0.09,
                maxTimer: 0.62 + i * 0.09,
                spawned: false
              });
            }
          }
        } else {
          this.subTimer -= dt;
          if (this.subTimer <= 0) {
            this.state = 'idle';
            this.stateTimer = 0.55;
          }
        }
      }
    }

    _fireRedHadouken(game, yOffset) {
      const sx = this.centerX + this.facing * 48;
      const sy = FLOOR_Y - 46 + (yOffset || 0);
      game.shake = Math.max(game.shake, 16);
      GV.Audio.sfx('hadoukenFire');
      game.projectiles.push({
        kind: 'redHadouken',
        fromBoss: true,
        x: sx,
        y: sy,
        vx: this.facing * (this.phase === 2 ? 545 : 495),
        vy: 0,
        r: 36,
        facing: this.facing,
        dmg: 1,
        deflectable: false,
        life: 3.0
      });
      GV.spawnBurst(game, sx, sy, 22, {
        color: ['#ff1e2d', '#ff6b4a', '#590010', '#ffd2b3'],
        angle: this.facing > 0 ? 0 : Math.PI,
        spread: 1.1,
        speedMin: 110,
        speedMax: 340,
        gravity: 0
      });
    }
  }

  GV.Boss = Boss;
})(window.GV = window.GV || {});
