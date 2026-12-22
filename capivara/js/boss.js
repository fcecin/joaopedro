(function (CV) {
  'use strict';

  const ARENA_LEFT = 64;
  const ARENA_RIGHT = 896;
  const FLOOR_Y = 480;
  const CEIL_Y = 60;

  class OrangeJuiceBoss {
    constructor() {
      this.name = 'COPO DE SUCO DE LARANJA';
      this.subtitle = 'Ciclope Vermelho — Boss da Fase 1';

      // Grandinha hitbox as requested!
      this.w = 104;
      this.h = 132;
      this.x = 690;
      this.y = FLOOR_Y - this.h;
      this.vx = 0;
      this.vy = 0;
      this.facing = -1;

      // Bastante vida! 3 Fases: 720 -> 480 -> 240 -> 0
      this.maxHp = 720;
      this.hp = this.maxHp;
      this.phase = 1;

      this.state = 'dormant';
      this.stateTimer = 0;
      this.subStep = 0;
      this.subTimer = 0;
      this.animTime = 0;
      this.hurtFlash = 0;
      this.attackBag = [];
      this.lastAttack = '';

      // Visual & combat state
      this.callout = '';
      this.calloutColor = '#ffae42';
      this.calloutTimer = 0;
      this.eyeTargetX = 200;
      this.eyeTargetY = 440;

      // Active weapon / limb visual indicators for renderer
      this.punchFlash = 0;
      this.punchSide = 1; // alternates left/right fist
      this.clothActive = false;
      this.clothWarn = 0; // bright pre-strike telegraph flash for precise dodge!
      this.clothWhipTimer = 0;
      this.clothSpinAngle = 0;
      this.pillowSwing = 0;
      this.kickTimer = 0;
      this.rocketAimTimer = 0;
      this.aimX = 200;
      this.aimY = 440;

      // Spider-Man web swing state (Phase 3)
      this.webAnchorX = 480;
      this.webAnchorY = CEIL_Y;
      this.swingAngle = 0;
      this.swingDir = 1;
      this.swingLen = 265;

      this.activeAttackBox = null;
      this.activeAttackWarn = null;
    }

    get centerX() { return this.x + this.w * 0.5; }
    get centerY() { return this.y + this.h * 0.5; }
    get isActive() { return this.state !== 'dormant' && this.state !== 'defeated'; }

    setCallout(text, color, dur) {
      this.callout = text;
      this.calloutColor = color || '#ffae42';
      this.calloutTimer = dur || 1.1;
    }

    startIntro(game, room) {
      if (this.state !== 'dormant') return;
      room.bossLocked = true;
      this.state = 'intro';
      this.stateTimer = 1.35;
      this.x = 695;
      this.y = 70;
      this.facing = -1;
      CV.Audio.setTrack('boss1');
      this.setCallout('EU SOU O COPO DE SUCO CICLOPE!', '#ff6242', 1.6);
      // Phase 1 ONLY fast punches!
      this.attackBag = ['fast_punch_combo', 'lightning_dash_punch', 'rapid_flurry_punches'];
    }

    hit(game, dmg) {
      if (this.state === 'dormant' || this.state === 'intro' || this.state === 'phase_transition' || this.state === 'dying' || this.state === 'defeated') {
        return;
      }
      this.hp = Math.max(0, this.hp - dmg);
      this.hurtFlash = 0.13;
      game.hitstop = Math.max(game.hitstop, 0.04);
      game.shake = Math.max(game.shake, 5);
      CV.Audio.sfx('hit');
      CV.addText(game, this.centerX + (Math.random() - 0.5) * 44, this.y - 6, `${dmg}`, '#ffe97d', 17, 0.65);
      CV.spawnBurst(game, this.centerX, this.centerY, 9, {
        color: ['#ff9f2e', '#ff3b30', '#fff0a8'],
        speedMin: 80,
        speedMax: 240
      });

      // Phase 2 at 66.7% HP (480 HP) — PANO LOUCO!
      if (this.phase === 1 && this.hp > 0 && this.hp <= this.maxHp * (2 / 3)) {
        this._enterPhase(game, 2);
        return;
      }
      // Phase 3 at 33.3% HP (240 HP) — TEIA + TRAVESSEIRADA + CHUTE + LANÇA-MÍSSIL!
      if (this.phase === 2 && this.hp > 0 && this.hp <= this.maxHp * (1 / 3)) {
        this._enterPhase(game, 3);
        return;
      }
      if (this.hp <= 0) {
        this._enterDying(game);
      }
    }

    _enterPhase(game, newPhase) {
      this.phase = newPhase;
      this.state = 'phase_transition';
      this.stateTimer = 1.65;
      this.subStep = 0;
      this.vx = 0;
      this.vy = 0;
      this.punchFlash = 0;
      this.clothWarn = 0;
      this.clothWhipTimer = 0;
      this.pillowSwing = 0;
      this.kickTimer = 0;
      this.rocketAimTimer = 0;
      this.activeAttackBox = null;
      this.activeAttackWarn = null;
      this.clothActive = (newPhase === 2);

      game.projectiles = [];
      game.hitstop = 0.11;
      game.shake = 18;
      CV.Audio.sfx('phase');

      if (newPhase === 2) {
        CV.Audio.setTrack('boss2');
        this.setCallout('FASE 2: FÚRIA DO PANO LOUCO!!', '#ffffff', 2.2);
        game.banner = {
          title: 'FASE 2 — O PANO LOUCO!',
          subtitle: 'Ele sacou um PANO e ficou louco! Use a ESQUIVA PRECISA (Shift/K/C)!',
          timer: 2.6,
          color: '#ff964f'
        };
        this.attackBag = ['crazy_cloth_frenzy', 'crazy_cloth_whirlwind', 'crazy_cloth_pounce'];
      } else {
        CV.Audio.setTrack('boss3');
        this.setCallout('FASE 3: CAOS TOTAL DO CICLOPE!!', '#ff3b30', 2.2);
        game.banner = {
          title: 'FASE 3 — CAOS TOTAL!',
          subtitle: 'Teias do Homem-Aranha, Travesseiradas, Chutes e Lança-Míssil!',
          timer: 2.6,
          color: '#ff4252'
        };
        this.attackBag = ['boss_rocket_launcher', 'pillow_smash', 'spider_web_shoot', 'ciclope_kicks', 'spider_web_swing'];
      }

      CV.spawnBurst(game, this.centerX, this.centerY, 36, {
        color: ['#ff3b30', '#ff9f2e', '#ffffff', '#ffe552'],
        speedMin: 120,
        speedMax: 420,
        sizeMin: 3,
        sizeMax: 8
      });
    }

    _enterDying(game) {
      this.state = 'dying';
      this.stateTimer = 2.2;
      this.subTimer = 0;
      this.clothActive = false;
      this.activeAttackBox = null;
      this.activeAttackWarn = null;
      game.projectiles = [];
      game.webPatches = [];
      game.hitstop = 0.15;
      game.shake = 22;
      CV.Audio.sfx('bossDie');
      this.setCallout('MEU SUCOOO!! NÃÃÃO!!', '#ffb347', 2.2);
    }

    _pickNextAttack(player) {
      if (this.attackBag.length === 0) {
        let pool;
        if (this.phase === 1) {
          pool = ['fast_punch_combo', 'lightning_dash_punch', 'rapid_flurry_punches'];
        } else if (this.phase === 2) {
          pool = ['crazy_cloth_frenzy', 'crazy_cloth_whirlwind', 'crazy_cloth_pounce'];
        } else {
          pool = ['spider_web_shoot', 'spider_web_swing', 'pillow_smash', 'ciclope_kicks', 'boss_rocket_launcher'];
        }
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
        }
        if (pool[0] === this.lastAttack && pool.length > 1) {
          const t = pool[0]; pool[0] = pool[1]; pool[1] = t;
        }
        this.attackBag = pool;
      }

      const next = this.attackBag.shift();
      this.lastAttack = next;
      this.facing = player.centerX >= this.centerX ? 1 : -1;
      this.state = next;
      this.subStep = 0;
      this.subTimer = 0;
      this.punchFlash = 0;
      this.clothWarn = 0;
      this.clothWhipTimer = 0;
      this.pillowSwing = 0;
      this.kickTimer = 0;
      this.rocketAimTimer = 0;

      if (next === 'fast_punch_combo') {
        this.stateTimer = 0.28;
        this.setCallout('SOCOS RÁPIDOS!', '#ff7d47', 0.9);
      } else if (next === 'lightning_dash_punch') {
        this.stateTimer = 0.34;
        this.setCallout('SOCO RELÂMPAGO!', '#ff4757', 1.0);
      } else if (next === 'rapid_flurry_punches') {
        this.stateTimer = 0.26;
        this.setCallout('RAJADA DE SOCOS!', '#ff9f43', 0.9);
      } else if (next === 'crazy_cloth_frenzy') {
        this.stateTimer = 0.30;
        this.setCallout('PANADA LOUCA!!', '#ffffff', 1.2);
      } else if (next === 'crazy_cloth_whirlwind') {
        this.stateTimer = 0.32;
        this.setCallout('TORNADO DE PANO!', '#ffd1dc', 1.2);
      } else if (next === 'crazy_cloth_pounce') {
        this.stateTimer = 0.28;
        this.setCallout('PANO FRENÉTICO!', '#ffffff', 1.1);
      } else if (next === 'spider_web_shoot') {
        this.stateTimer = 0.38;
        this.setCallout('TEIA DO HOMEM-ARANHA!', '#e8f6ff', 1.2);
      } else if (next === 'spider_web_swing') {
        this.stateTimer = 0.30;
        this.setCallout('BALANÇO DE TEIA!', '#ffffff', 1.1);
      } else if (next === 'pillow_smash') {
        this.stateTimer = 0.40;
        this.setCallout('TRAVESSEIRADA!!', '#fff8e7', 1.3);
      } else if (next === 'ciclope_kicks') {
        this.stateTimer = 0.36;
        this.setCallout('CHUTAÇO CICLOPE!', '#ff4757', 1.2);
      } else if (next === 'boss_rocket_launcher') {
        this.stateTimer = 0.52;
        this.setCallout('LANÇA-MÍSSIL!!', '#90ff70', 1.3);
      }
    }

    update(dt, game, room, player) {
      this.animTime += dt;
      if (this.hurtFlash > 0) this.hurtFlash -= dt;
      if (this.calloutTimer > 0) this.calloutTimer -= dt;
      if (this.punchFlash > 0) this.punchFlash -= dt;
      if (this.clothWarn > 0) this.clothWarn -= dt;
      if (this.clothWhipTimer > 0) this.clothWhipTimer -= dt;
      if (this.pillowSwing > 0) this.pillowSwing -= dt;
      if (this.kickTimer > 0) this.kickTimer -= dt;
      if (this.rocketAimTimer > 0) this.rocketAimTimer -= dt;
      this.activeAttackBox = null;
      this.activeAttackWarn = null;
      this.eyeTargetX = player.centerX;
      this.eyeTargetY = player.centerY;

      if (this.state === 'dormant') {
        if (player.x > 155) this.startIntro(game, room);
        return;
      }

      if (this.state === 'intro') {
        this.stateTimer -= dt;
        this.y = Math.min(FLOOR_Y - this.h, this.y + 420 * dt);
        if (this.stateTimer <= 0) {
          this.y = FLOOR_Y - this.h;
          game.shake = 12;
          CV.Audio.sfx('stomp');
          CV.spawnBurst(game, this.centerX, FLOOR_Y, 22, {
            color: ['#ff9f2e', '#ff3b30', '#ffe552'],
            angle: -Math.PI / 2,
            spread: 2.3,
            speedMin: 80,
            speedMax: 260
          });
          this.state = 'idle';
          this.stateTimer = 0.55;
        }
        return;
      }

      if (this.state === 'phase_transition') {
        this.stateTimer -= dt;
        this.x += (480 - this.w * 0.5 - this.x) * Math.min(1, dt * 4);
        this.y += ((FLOOR_Y - this.h) - this.y) * Math.min(1, dt * 6);
        if (Math.random() < 0.7) {
          CV.spawnBurst(game, this.centerX, this.centerY, 3, {
            color: this.phase === 2 ? ['#ffffff', '#ff5268', '#ffae42'] : ['#ff2a3c', '#ffe347', '#ffffff'],
            speedMin: 90,
            speedMax: 280,
            gravity: -120
          });
        }
        if (this.stateTimer <= 0) {
          this.state = 'idle';
          this.stateTimer = 0.25;
        }
        return;
      }

      if (this.state === 'dying') {
        this.stateTimer -= dt;
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = 0.15;
          game.shake = Math.max(game.shake, 10);
          CV.spawnBurst(game, this.centerX + (Math.random() - 0.5) * 80, this.centerY + (Math.random() - 0.5) * 90, 14, {
            color: ['#ff9f2e', '#ff3b30', '#ffe552', '#ffffff'],
            speedMin: 100,
            speedMax: 340
          });
        }
        this.y = Math.min(FLOOR_Y - this.h, this.y + 260 * dt);
        if (this.stateTimer <= 0) {
          this.state = 'defeated';
          room.bossLocked = false;
          game.triggerVictory();
        }
        return;
      }

      if (this.state === 'defeated') return;

      this._updateCombat(dt, game, player);

      if (this.state !== 'spider_web_swing') {
        if (this.x < ARENA_LEFT) this.x = ARENA_LEFT;
        if (this.x + this.w > ARENA_RIGHT) this.x = ARENA_RIGHT - this.w;
        if (this.y + this.h > FLOOR_Y) {
          this.y = FLOOR_Y - this.h;
          this.vy = 0;
        }
      }

      // Check Capivara melee attack hitting Boss (big juicy hitbox!)
      const atk = player.getAttackBox();
      if (atk && !player.attackHitIds.has('boss') && CV.rectsOverlap(atk, this)) {
        player.attackHitIds.add('boss');
        this.hit(game, player.damage);
        if (player.attackDir === 'down') {
          player.vy = -465;
        }
      }

      // Active Boss weapon/attack hitbox (triggers Perfect Dodge if Capivara dodges cleanly!)
      if (this.activeAttackBox && CV.rectsOverlap(player, this.activeAttackBox)) {
        player.takeDamage(game, 1, this.facing, false);
      }

      // Boss body contact hitbox
      const bodyBox = { x: this.x + 12, y: this.y + 14, w: this.w - 24, h: this.h - 18 };
      if (CV.rectsOverlap(player, bodyBox)) {
        player.takeDamage(game, 1, player.centerX >= this.centerX ? 1 : -1, false);
      }
    }

    _updateCombat(dt, game, player) {
      if (this.state === 'idle') {
        this.stateTimer -= dt;
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        const dist = player.centerX - this.centerX;
        const stalkSpeed = this.phase === 2 ? 205 : (this.phase === 3 ? 150 : 145);
        if (Math.abs(dist) > 170) {
          this.x += Math.sign(dist) * stalkSpeed * dt;
        }
        this.y = FLOOR_Y - this.h;
        if (this.stateTimer <= 0) this._pickNextAttack(player);
        return;
      }

      // ==================== FASE 1: SÓ SOCOS RÁPIDOS! ====================
      if (this.state === 'fast_punch_combo') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          this.x += this.facing * 180 * dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.punchesLeft = 3;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          if (this.punchFlash > 0) {
            this.x += this.facing * 260 * dt;
            this.activeAttackBox = {
              x: this.facing > 0 ? this.x + this.w - 8 : this.x - 68,
              y: this.y + 24,
              w: 76,
              h: 82
            };
          }
          if (this.subTimer <= 0 && this.punchesLeft > 0) {
            this.punchesLeft--;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this.punchSide *= -1;
            this.punchFlash = 0.14;
            this.subTimer = 0.25;
            CV.Audio.sfx('punch');
            game.shake = Math.max(game.shake, 5);
            CV.spawnBurst(game, this.centerX + this.facing * 68, this.centerY, 8, {
              color: ['#ff6242', '#ffe552', '#ffffff'],
              angle: this.facing > 0 ? 0 : Math.PI,
              spread: 0.8,
              speedMin: 90,
              speedMax: 240,
              gravity: 0
            });
          }
          if (this.punchesLeft <= 0 && this.subTimer <= -0.15) {
            this.state = 'idle';
            this.stateTimer = 0.42;
          }
        }
        return;
      }

      if (this.state === 'lightning_dash_punch') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          this.x -= this.facing * 75 * dt; // dramatic windup step back
          this.activeAttackWarn = {
            x: this.facing > 0 ? this.x + this.w : this.x - 160,
            y: this.y + 26,
            w: 160,
            h: 80
          };
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 0.28;
            this.punchFlash = 0.28;
            CV.Audio.sfx('punch');
            game.shake = Math.max(game.shake, 9);
          }
        } else {
          this.subTimer -= dt;
          this.x += this.facing * 690 * dt;
          this.activeAttackBox = {
            x: this.facing > 0 ? this.x + this.w - 10 : this.x - 78,
            y: this.y + 22,
            w: 88,
            h: 88
          };
          if (this.subTimer <= 0) {
            this.state = 'idle';
            this.stateTimer = 0.48;
          }
        }
        return;
      }

      if (this.state === 'rapid_flurry_punches') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          const dist = player.centerX - this.centerX;
          if (Math.abs(dist) > 110) this.x += Math.sign(dist) * 260 * dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.punchesLeft = 4;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          if (this.punchFlash > 0) {
            this.x += this.facing * 160 * dt;
            this.activeAttackBox = {
              x: this.facing > 0 ? this.x + this.w - 8 : this.x - 66,
              y: this.y + 20,
              w: 74,
              h: 92
            };
          }
          if (this.subTimer <= 0 && this.punchesLeft > 0) {
            this.punchesLeft--;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this.punchSide *= -1;
            this.punchFlash = 0.11;
            this.subTimer = 0.18;
            CV.Audio.sfx('punch');
          }
          if (this.punchesLeft <= 0 && this.subTimer <= -0.18) {
            this.state = 'idle';
            this.stateTimer = 0.45;
          }
        }
        return;
      }

      // ==================== FASE 2: SACA UM PANO E BATE QUE NEM UM LOUCO! ====================
      if (this.state === 'crazy_cloth_frenzy') {
        this.clothActive = true;
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          this.clothWarn = 0.15;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.whipsLeft = 6;
            this.subTimer = 0.14;
            this.clothWarn = 0.14;
          }
        } else {
          this.subTimer -= dt;
          // Chase Capivara aggressively like a maniac!
          const dist = player.centerX - this.centerX;
          this.facing = dist >= 0 ? 1 : -1;
          if (Math.abs(dist) > 85) {
            this.x += Math.sign(dist) * 285 * dt;
          }

          // Clear bright telegraph right before each super-fast cloth whip!
          if (this.subTimer > 0 && this.subTimer <= 0.13 && this.whipsLeft > 0) {
            this.clothWarn = 0.13;
            this.activeAttackWarn = {
              x: this.facing > 0 ? this.x + this.w - 10 : this.x - 108,
              y: this.y + 12,
              w: 118,
              h: 112
            };
          }

          if (this.clothWhipTimer > 0) {
            this.activeAttackBox = {
              x: this.facing > 0 ? this.x + this.w - 10 : this.x - 108,
              y: this.y + 12,
              w: 118,
              h: 112
            };
          }

          if (this.subTimer <= 0 && this.whipsLeft > 0) {
            this.whipsLeft--;
            this.clothWhipTimer = 0.12;
            this.subTimer = 0.27; // VERY fast manic rhythm!
            this.punchSide *= -1;
            CV.Audio.sfx('clothWhip');
            game.shake = Math.max(game.shake, 6);
            CV.spawnBurst(game, this.centerX + this.facing * 88, this.centerY, 8, {
              color: ['#ffffff', '#ff4757', '#ffdd88'],
              angle: this.facing > 0 ? 0 : Math.PI,
              spread: 1.2,
              speedMin: 110,
              speedMax: 290,
              gravity: 0
            });
          }

          if (this.whipsLeft <= 0 && this.subTimer <= -0.18) {
            this.state = 'idle';
            this.stateTimer = 0.36;
          }
        }
        return;
      }

      if (this.state === 'crazy_cloth_whirlwind') {
        this.clothActive = true;
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          this.clothWarn = 0.15;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.subTimer = 1.15;
            this.whipSoundCd = 0;
          }
        } else {
          this.subTimer -= dt;
          this.clothSpinAngle += dt * 26;
          this.clothWhipTimer = 0.08;
          this.x += this.facing * 355 * dt;
          if (this.x <= ARENA_LEFT + 8) this.facing = 1;
          if (this.x + this.w >= ARENA_RIGHT - 8) this.facing = -1;

          this.whipSoundCd -= dt;
          if (this.whipSoundCd <= 0) {
            this.whipSoundCd = 0.14;
            CV.Audio.sfx('clothWhip');
          }
          // Wide spinning cloth around both sides -> precise dodge through him or Wall-Cling!
          this.activeAttackBox = {
            x: this.x - 58,
            y: this.y + 18,
            w: this.w + 116,
            h: 98
          };
          if (this.subTimer <= 0) {
            this.state = 'idle';
            this.stateTimer = 0.42;
          }
        }
        return;
      }

      if (this.state === 'crazy_cloth_pounce') {
        this.clothActive = true;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          this.clothWarn = 0.15;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.pouncesLeft = 3;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          this.vy = Math.min(760, this.vy + 1500 * dt);
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          if (this.y + this.h >= FLOOR_Y) {
            this.y = FLOOR_Y - this.h;
            if (this.vy > 180) {
              this.clothWhipTimer = 0.15;
              CV.Audio.sfx('clothWhip');
              game.shake = Math.max(game.shake, 7);
              CV.spawnBurst(game, this.centerX, FLOOR_Y, 12, { color: ['#ffffff', '#ff4757'], angle: -Math.PI / 2, spread: 2.5, speedMin: 70, speedMax: 240 });
            }
            this.vy = 0;
            this.vx *= 0.5;
          }
          if (this.clothWhipTimer > 0) {
            this.activeAttackBox = {
              x: this.facing > 0 ? this.x + this.w - 14 : this.x - 102,
              y: this.y + 14,
              w: 116,
              h: 110
            };
          }
          if (this.subTimer <= 0 && this.pouncesLeft > 0) {
            this.pouncesLeft--;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this.vx = this.facing * 310;
            this.vy = -440;
            this.subTimer = 0.46;
            this.clothWarn = 0.18;
            CV.Audio.sfx('jump');
          }
          if (this.pouncesLeft <= 0 && this.subTimer <= -0.15 && this.y + this.h >= FLOOR_Y - 2) {
            this.vx = 0;
            this.state = 'idle';
            this.stateTimer = 0.40;
          }
        }
        return;
      }

      // ==================== FASE 3: TEIAS, TRAVESSEIRADAS, CHUTES & LANÇA-MÍSSIL! ====================
      if (this.state === 'spider_web_shoot') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.shotsLeft = 3;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          if (this.subTimer <= 0 && this.shotsLeft > 0) {
            this.subTimer = 0.24;
            this.shotsLeft--;
            const sx = this.centerX + this.facing * 44;
            const sy = this.y + 52;
            const ang = Math.atan2(player.centerY - sy, player.centerX - sx) + (this.shotsLeft - 1) * 0.16;
            CV.Audio.sfx('webShoot');
            game.projectiles.push({
              kind: 'spiderWeb',
              fromBoss: true,
              x: sx,
              y: sy,
              originX: sx,
              originY: sy,
              vx: Math.cos(ang) * 370,
              vy: Math.sin(ang) * 370,
              r: 13,
              dmg: 1,
              deflectable: true,
              life: 3.0
            });
          }
          if (this.shotsLeft <= 0 && this.subTimer <= -0.18) {
            this.state = 'idle';
            this.stateTimer = 0.42;
          }
        }
        return;
      }

      if (this.state === 'spider_web_swing') {
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.webAnchorX = 480;
            this.webAnchorY = CEIL_Y;
            this.swingDir = this.centerX > 480 ? -1 : 1;
            this.swingAngle = this.swingDir > 0 ? -0.90 : 0.90;
            this.swingLen = 260;
            this.subTimer = 0.22;
            CV.Audio.sfx('webShoot');
          }
        } else if (this.subStep === 1) {
          this.swingAngle += this.swingDir * 2.55 * dt;
          this.x = this.webAnchorX + Math.sin(this.swingAngle) * this.swingLen - this.w * 0.5;
          this.y = this.webAnchorY + Math.cos(this.swingAngle) * this.swingLen - this.h * 0.5;
          this.facing = this.swingDir;

          this.subTimer -= dt;
          if (this.subTimer <= 0) {
            this.subTimer = 0.30;
            CV.Audio.sfx('webShoot');
            const ang = Math.atan2(player.centerY - this.centerY, player.centerX - this.centerX);
            game.projectiles.push({
              kind: 'spiderWeb',
              fromBoss: true,
              x: this.centerX,
              y: this.centerY + 24,
              originX: this.centerX,
              originY: this.centerY,
              vx: Math.cos(ang) * 310,
              vy: Math.sin(ang) * 310,
              r: 12,
              dmg: 1,
              deflectable: true,
              life: 2.8
            });
          }
          if ((this.swingDir > 0 && this.swingAngle >= 0.90) || (this.swingDir < 0 && this.swingAngle <= -0.90)) {
            this.subStep = 2;
            this.vy = 140;
          }
        } else {
          this.vy = Math.min(760, this.vy + 1480 * dt);
          this.y += this.vy * dt;
          if (this.y + this.h >= FLOOR_Y) {
            this.y = FLOOR_Y - this.h;
            this.vy = 0;
            game.shake = 8;
            CV.Audio.sfx('stomp');
            this.state = 'idle';
            this.stateTimer = 0.42;
          }
        }
        return;
      }

      if (this.state === 'pillow_smash') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.smashesLeft = 3;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          if (this.pillowSwing > 0) {
            this.x += this.facing * 240 * dt;
            this.activeAttackBox = {
              x: this.facing > 0 ? this.x + this.w - 10 : this.x - 106,
              y: this.y + 10,
              w: 116,
              h: 114
            };
          }
          if (this.subTimer <= 0 && this.smashesLeft > 0) {
            this.smashesLeft--;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this.pillowSwing = 0.22;
            this.subTimer = 0.44;
            game.shake = Math.max(game.shake, 10);
            CV.Audio.sfx('pillow');
            CV.addText(game, this.centerX + this.facing * 60, this.y - 6, 'TRAVESSEIRADA!', '#fff8e7', 17, 0.7);
            // Burst of floating white pillow feathers!
            CV.spawnBurst(game, this.centerX + this.facing * 75, this.centerY, 18, {
              color: ['#ffffff', '#fff7e6', '#dceeff'],
              speedMin: 60,
              speedMax: 240,
              gravity: 95,
              lifeMin: 0.45,
              lifeMax: 1.0,
              feather: true
            });
            // Send a fluffy shockwave puff forward!
            game.projectiles.push({
              kind: 'pillowWave',
              fromBoss: true,
              x: this.centerX + this.facing * 64,
              y: FLOOR_Y - 34,
              vx: this.facing * 410,
              vy: 0,
              r: 22,
              dmg: 1,
              deflectable: false,
              life: 2.0
            });
          }
          if (this.smashesLeft <= 0 && this.subTimer <= -0.15) {
            this.state = 'idle';
            this.stateTimer = 0.45;
          }
        }
        return;
      }

      if (this.state === 'ciclope_kicks') {
        if (this.subStep === 0) {
          this.facing = player.centerX >= this.centerX ? 1 : -1;
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.kicksLeft = 2;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          if (this.kickTimer > 0) {
            this.x += this.facing * 520 * dt;
            this.activeAttackBox = {
              x: this.facing > 0 ? this.x + this.w - 14 : this.x - 86,
              y: this.y + 44,
              w: 100,
              h: 82
            };
          }
          if (this.subTimer <= 0 && this.kicksLeft > 0) {
            this.kicksLeft--;
            this.facing = player.centerX >= this.centerX ? 1 : -1;
            this.kickTimer = 0.28;
            this.subTimer = 0.50;
            this.vy = this.kicksLeft === 0 ? -320 : 0; // second kick is a flying jump-kick!
            CV.Audio.sfx('kick');
            game.shake = Math.max(game.shake, 9);
            CV.addText(game, this.centerX + this.facing * 50, this.y - 8, 'CHUTAÇO!', '#ff4757', 18, 0.7);
            CV.spawnBurst(game, this.centerX + this.facing * 64, this.y + 92, 12, {
              color: ['#ff3b30', '#ffae42', '#ffffff'],
              angle: this.facing > 0 ? 0 : Math.PI,
              spread: 0.9,
              speedMin: 110,
              speedMax: 300,
              gravity: 0
            });
          }
          if (this.y + this.h < FLOOR_Y || this.vy < 0) {
            this.vy = Math.min(720, this.vy + 1450 * dt);
            this.y += this.vy * dt;
          }
          if (this.kicksLeft <= 0 && this.subTimer <= -0.15 && this.y + this.h >= FLOOR_Y - 2) {
            this.state = 'idle';
            this.stateTimer = 0.45;
          }
        }
        return;
      }

      if (this.state === 'boss_rocket_launcher') {
        this.facing = player.centerX >= this.centerX ? 1 : -1;
        this.aimX = player.centerX;
        this.aimY = player.centerY;
        if (this.subStep === 0) {
          this.stateTimer -= dt;
          this.rocketAimTimer = 0.15;
          if (this.stateTimer <= 0) {
            this.subStep = 1;
            this.rocketsLeft = 3;
            this.subTimer = 0;
          }
        } else {
          this.subTimer -= dt;
          this.rocketAimTimer = this.rocketsLeft > 0 ? 0.15 : 0;
          if (this.subTimer <= 0 && this.rocketsLeft > 0) {
            this.rocketsLeft--;
            this.subTimer = 0.42;
            const sx = this.centerX + this.facing * 52;
            const sy = this.y + 42;
            const ang = Math.atan2(this.aimY - sy, this.aimX - sx);
            CV.Audio.sfx('missile');
            game.shake = Math.max(game.shake, 7);
            game.projectiles.push({
              kind: 'missile',
              fromBoss: true,
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 390,
              vy: Math.sin(ang) * 390,
              r: 12,
              dmg: 1,
              life: 3.2
            });
            CV.spawnBurst(game, sx, sy, 12, { color: ['#ffae42', '#ff3b30', '#cccccc'], speedMin: 60, speedMax: 180, gravity: 0 });
          }
          if (this.rocketsLeft <= 0 && this.subTimer <= -0.18) {
            this.state = 'idle';
            this.stateTimer = 0.48;
          }
        }
      }
    }
  }

  CV.Boss = OrangeJuiceBoss;
})(window.CV = window.CV || {});
