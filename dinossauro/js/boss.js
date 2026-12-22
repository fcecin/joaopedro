(function (DH) {
  'use strict';

  const TILE = DH.TILE;
  const FLOOR_Y = 15 * TILE; // 450px
  const CENTER_X = 480;

  class GolemBoss {
    constructor(easyMode) {
      this.easyMode = !!easyMode;
      const mult = easyMode ? 0.78 : 1.0;

      // Phase 1 & 3 have LESS HP; Phase 2 has MUCH MORE HP & is the hardest!
      this.phaseMaxHp = {
        1: Math.round(150 * mult),
        2: Math.round(420 * mult),
        3: Math.round(150 * mult)
      };

      // Stage machine:
      // 'intro' -> 'phase1' -> 'trans2' -> 'phase2' -> 'trans3' -> 'phase3'
      // -> 'golem_fake_death' -> 'sophie_intro' -> 'sophie_attack' -> 'sophie_pet'
      // -> 'sophie_ally' -> 'golem_revive' -> 'duo_ready' -> 'duo_finisher' -> 'defeated'
      this.stage = 'intro';
      this.stageTimer = 1.6;

      this.phase = 1;
      this.hp = this.phaseMaxHp[1];
      this.maxHp = this.phaseMaxHp[1];

      // Background Golem position & Head (ONLY HITBOX!)
      this.bodyX = CENTER_X;
      this.bodyY = 250; // rises/drops during fake death & revive
      this.headW = 104;
      this.headH = 82;
      this.headDip = 0; // dips down after attacks so melee Katana feels awesome
      this.headHitFlash = 0;
      this.bodyClinkCd = 0;
      this.swayTime = 0;

      // Comic speech bubble above Golem
      this.speech = null;
      this.speechTimer = 0;

      // Destructible 7-segment arena floor!
      this.floorSegments = DH.BOSS_FLOOR_SEGMENTS.map((seg) => ({
        id: seg.id,
        minCol: seg.minCol,
        maxCol: seg.maxCol,
        x: seg.minCol * TILE,
        w: (seg.maxCol - seg.minCol + 1) * TILE,
        state: 'solid', // 'solid', 'warning', 'gone', 'regen'
        timer: 0
      }));

      // Active Boss Attack Object (rendered in foreground!)
      this.attack = null;
      this.attackCd = 1.1;
      this.lastAttackKind = '';
      this.floorRipCd = 5.5;
      this.crateDropCd = 14.0;
      this.phase3AttackCount = 0;

      // SOPHIE — The Adorable Kitten!
      this.sophie = {
        active: false,
        x: CENTER_X,
        y: FLOOR_Y - 34,
        vx: 0,
        vy: 0,
        facing: -1,
        w: 36,
        h: 34,
        hasCape: false,
        happyTimer: 0,
        hopAnim: 0,
        speech: null,
        speechTimer: 0,
        attackTimer: 0,
        attackWave: 0,
        petCount: 0,
        petTarget: 10
      };

      // Duo Finisher animation data
      this.duo = {
        timer: 0,
        hitDone: false,
        dinoX: CENTER_X - 40,
        dinoY: FLOOR_Y - 36,
        sophieX: CENTER_X + 30,
        sophieY: FLOOR_Y - 34,
        slashFlash: 0
      };

      this.golemShattered = false;
      this.victoryTriggered = false;
    }

    // -----------------------------------------------------------------------
    // FLOOR SEGMENT QUERIES
    // -----------------------------------------------------------------------
    isFloorColSolid(col) {
      for (let i = 0; i < this.floorSegments.length; i++) {
        const s = this.floorSegments[i];
        if (col >= s.minCol && col <= s.maxCol) {
          return s.state === 'solid' || s.state === 'warning';
        }
      }
      return true;
    }

    getSafeFloorSpot() {
      // Prefer center segment (3), else first solid segment
      const center = this.floorSegments[3];
      if (center.state === 'solid' || center.state === 'warning') {
        return { x: center.x + center.w * 0.5, y: FLOOR_Y };
      }
      for (let i = 0; i < this.floorSegments.length; i++) {
        const s = this.floorSegments[i];
        if (s.state === 'solid' || s.state === 'warning') {
          return { x: s.x + s.w * 0.5, y: FLOOR_Y };
        }
      }
      return { x: CENTER_X, y: FLOOR_Y };
    }

    // -----------------------------------------------------------------------
    // HEAD-ONLY HITBOX & BODY CLINK BOX
    // -----------------------------------------------------------------------
    getHeadRect() {
      if (
        this.golemShattered ||
        this.stage === 'golem_fake_death' ||
        this.stage === 'sophie_intro' ||
        this.stage === 'sophie_attack' ||
        this.stage === 'sophie_pet' ||
        this.stage === 'sophie_ally' ||
        this.stage === 'defeated'
      ) {
        return null;
      }
      const hx = this.bodyX - this.headW * 0.5;
      const hy = this.bodyY - 22 + this.headDip;
      return { x: hx, y: hy, w: this.headW, h: this.headH };
    }

    getBodyRect() {
      if (this.golemShattered || !this.getHeadRect()) return null;
      return {
        x: this.bodyX - 108,
        y: this.bodyY + 62 + this.headDip * 0.4,
        w: 216,
        h: 170
      };
    }

    getSophieRect() {
      if (!this.sophie.active) return null;
      return {
        x: this.sophie.x - this.sophie.w * 0.5,
        y: this.sophie.y,
        w: this.sophie.w,
        h: this.sophie.h
      };
    }

    isForcedPettingActive() {
      return this.stage === 'sophie_pet';
    }

    isDuoFinisherReady() {
      return this.stage === 'duo_ready';
    }

    sayGolem(text, dur) {
      this.speech = text;
      this.speechTimer = dur || 2.0;
    }

    saySophie(text, dur) {
      this.sophie.speech = text;
      this.sophie.speechTimer = dur || 2.0;
    }

    // -----------------------------------------------------------------------
    // RECEIVING HITS (HEAD ONLY!)
    // -----------------------------------------------------------------------
    onHitBody(game, x, y) {
      if (this.bodyClinkCd > 0) return;
      this.bodyClinkCd = 0.55;
      DH.Audio.play('clink');
      DH.spawnBurst(game, x, y, 5, { color: ['#cbd5e1', '#94a3b8'], speedMin: 40, speedMax: 120 });
      DH.addText(game, x, y - 10, 'Só na CABEÇA!', '#cbd5e1', 13, 0.75);
    }

    onHitSophie(game, x, y) {
      if (this.stage === 'sophie_attack') {
        DH.Audio.play('meow');
        DH.spawnBurst(game, x, y, 6, {
          color: ['#f472b6', '#fbcfe8', '#ffffff'],
          speedMin: 40,
          speedMax: 120,
          gravity: -60,
          heart: true
        });
        DH.addText(game, x, y - 14, 'Fofa demais! ♥', '#f9a8d4', 14, 0.75);
      }
    }

    takeHeadDamage(game, dmg, hitX, hitY) {
      if (this.stage !== 'phase1' && this.stage !== 'phase2' && this.stage !== 'phase3') {
        return false;
      }
      // Keep Phase 2 feeling substantial even with max upgrades, while rewarding upgrades!
      const applied = Math.max(1, Math.round(dmg));
      this.hp = Math.max(0, this.hp - applied);
      this.headHitFlash = 0.16;
      game.shake = Math.max(game.shake, 4.5);
      DH.Audio.play('hit');
      DH.spawnBurst(game, hitX || this.bodyX, hitY || (this.bodyY + 20), 9, {
        color: ['#fde047', '#f87171', '#ffffff'],
        speedMin: 70,
        speedMax: 220
      });
      DH.addText(game, hitX || this.bodyX, (hitY || this.bodyY) - 12, `${applied}`, '#fde047', 18, 0.75);
      game.player.registerEnemyHit(game);

      if (this.hp <= 0) {
        if (this.stage === 'phase1') {
          this._enterPhase2Transition(game);
        } else if (this.stage === 'phase2') {
          this._enterPhase3Transition(game);
        } else if (this.stage === 'phase3') {
          this._triggerThirdFinalAttackSummon(game);
        }
      }
      return true;
    }

    // -----------------------------------------------------------------------
    // PHASE TRANSITIONS
    // -----------------------------------------------------------------------
    _enterPhase2Transition(game) {
      this.stage = 'trans2';
      this.stageTimer = 2.0;
      this.attack = null;
      this.phase = 2;
      this.maxHp = this.phaseMaxHp[2];
      this.hp = this.maxHp;
      game.projectiles = game.projectiles.filter((pr) => pr.fromPlayer);
      DH.Audio.play('phase');
      DH.Audio.setTrack('boss2');
      game.shake = 12;
      this.sayGolem('AGORA VAI FICAR DIFÍCIL!!', 2.0);
      game.banner = {
        title: 'GOLEM DE PEDRA — FASE 2',
        subtitle: 'A fase mais difícil! Cuidado com os chutes e o chão desaparecendo!',
        timer: 2.6,
        color: '#f97316'
      };
    }

    _enterPhase3Transition(game) {
      this.stage = 'trans3';
      this.stageTimer = 2.2;
      this.attack = null;
      this.phase = 3;
      this.maxHp = this.phaseMaxHp[3];
      this.hp = this.maxHp;
      this.phase3AttackCount = 0;
      game.projectiles = game.projectiles.filter((pr) => pr.fromPlayer);
      DH.Audio.play('phase');
      DH.Audio.setTrack('boss3');
      game.shake = 14;

      // Ensure center segment 3 is solid & warn all other 6 segments!
      for (let i = 0; i < this.floorSegments.length; i++) {
        const seg = this.floorSegments[i];
        if (seg.id === 3) {
          seg.state = 'solid';
          seg.timer = 0;
        } else {
          seg.state = 'warning';
          seg.timer = 1.45;
        }
      }

      // Gently nudge player toward center platform if they're way out on the edges
      const p = game.player;
      if (p.cx < 370 || p.cx > 590) {
        p.x = CENTER_X - p.w * 0.5;
        p.y = FLOOR_Y - p.h - 40;
        p.vx = 0;
        p.vy = -120;
      }

      this.sayGolem('Vou tirar QUASE TODO o chão!', 2.2);
      game.banner = {
        title: 'GOLEM DE PEDRA — FASE 3',
        subtitle: 'Só sobrou 1 plataforma! Atenção à Bengalada de Vó e à Lata de Sardinha!',
        timer: 2.8,
        color: '#ef4444'
      };
    }

    _triggerThirdFinalAttackSummon(game) {
      // 3rd & Final Attack: Golem uses his last attack, "dies", and summons SOPHIE!
      this.stage = 'golem_fake_death';
      this.stageTimer = 2.9;
      this.attack = null;
      this.hp = 0;
      game.projectiles = game.projectiles.filter((pr) => pr.fromPlayer);
      DH.Audio.play('phase');
      game.shake = 15;
      this.sayGolem('MEU ÚLTIMO ATAQUE... VEM, SOPHIE!!', 2.4);

      // Dramatic pink-gold summoning pillar onto center platform
      DH.spawnBurst(game, CENTER_X, FLOOR_Y - 40, 32, {
        color: ['#f472b6', '#fde047', '#ffffff'],
        speedMin: 60,
        speedMax: 280,
        gravity: -40,
        heart: true
      });
      game.banner = {
        title: 'TERCEIRO E ÚLTIMO ATAQUE!',
        subtitle: 'O Golem caiu... MAS A LUTA NÃO ACABOU!!',
        timer: 2.6,
        color: '#f472b6'
      };
    }

    // -----------------------------------------------------------------------
    // SOPHIE PETTING & DUO FINISHER (Triggered by Player's SAME Attack Key!)
    // -----------------------------------------------------------------------
    petSophie(game) {
      if (this.stage !== 'sophie_pet') return;
      const p = game.player;
      const s = this.sophie;

      // Gently pull Dino right next to Sophie so petting ALWAYS connects & looks adorable!
      const side = p.cx <= s.x ? -1 : 1;
      const targetX = s.x + side * 34 - p.w * 0.5;
      p.x += (targetX - p.x) * 0.55;
      p.facing = -side;
      p.petAnimTimer = 0.22;

      s.petCount++;
      s.happyTimer = 0.45;
      DH.Audio.play('pet');
      if (s.petCount % 3 === 0) DH.Audio.play('meow');

      DH.spawnBurst(game, s.x, s.y - 6, 8, {
        color: ['#f472b6', '#fb7185', '#fde047', '#ffffff'],
        speedMin: 40,
        speedMax: 140,
        gravity: -110,
        heart: true
      });
      const cutePhrases = ['Purrrr~ ♥', 'Miau! ♥', 'Carinho bom! ♥', '^w^ ♥'];
      DH.addText(
        game,
        s.x + (Math.random() - 0.5) * 30,
        s.y - 18,
        cutePhrases[s.petCount % cutePhrases.length],
        '#f472b6',
        16,
        0.8
      );

      if (s.petCount >= s.petTarget) {
        this.stage = 'sophie_ally';
        this.stageTimer = 2.0;
        s.hasCape = true; // Tiny red hero cape appears on Sophie!!
        DH.Audio.play('pickup');
        DH.spawnBurst(game, s.x, s.y, 26, {
          color: ['#ef4444', '#f472b6', '#fde047', '#ffffff'],
          speedMin: 80,
          speedMax: 240,
          gravity: -40,
          heart: true
        });
        this.saySophie('Miau!! Agora sou sua aliada! ♥', 2.0);
        game.banner = {
          title: 'SOPHIE SE ALIOU A VOCÊ! ♥',
          subtitle: 'Ela até colocou uma mini capa de herói!!',
          timer: 2.2,
          color: '#f472b6'
        };
      }
    }

    triggerDuoFinisher(game) {
      if (this.stage !== 'duo_ready') return;
      this.stage = 'duo_finisher';
      this.duo.timer = 1.55;
      this.duo.hitDone = false;
      this.duo.slashFlash = 0;

      const p = game.player;
      p.duoFinisherTimer = 1.55;
      p.vx = 0;
      p.vy = 0;
      this.duo.dinoX = p.cx;
      this.duo.dinoY = p.cy;
      this.duo.sophieX = this.sophie.x;
      this.duo.sophieY = this.sophie.y + 12;

      DH.Audio.play('duoFinisher');
      this.saySophie('GOLPE FINAL JUNTOS!!', 1.4);
      game.banner = {
        title: 'SUPER GOLPE DUPLO: DINO + SOPHIE!',
        subtitle: 'UM HIT FINAL JUNTOS!!',
        timer: 1.8,
        color: '#fde047'
      };
    }

    // -----------------------------------------------------------------------
    // MAIN UPDATE LOOP
    // -----------------------------------------------------------------------
    update(dt, room, game) {
      this.swayTime += dt;
      if (this.headHitFlash > 0) this.headHitFlash = Math.max(0, this.headHitFlash - dt);
      if (this.bodyClinkCd > 0) this.bodyClinkCd = Math.max(0, this.bodyClinkCd - dt);
      if (this.speechTimer > 0) {
        this.speechTimer = Math.max(0, this.speechTimer - dt);
        if (this.speechTimer <= 0) this.speech = null;
      }
      if (this.sophie.speechTimer > 0) {
        this.sophie.speechTimer = Math.max(0, this.sophie.speechTimer - dt);
        if (this.sophie.speechTimer <= 0) this.sophie.speech = null;
      }
      if (this.sophie.happyTimer > 0) {
        this.sophie.happyTimer = Math.max(0, this.sophie.happyTimer - dt);
      }

      this._updateFloorSegments(dt, game);

      // Gentle background sway toward player (keeps head comfortably reachable!)
      const p = game.player;
      if (this.stage === 'phase1' || this.stage === 'phase2' || this.stage === 'phase3') {
        const swayLimit = this.stage === 'phase3' ? 42 : 95;
        const desiredX = Math.max(CENTER_X - swayLimit, Math.min(CENTER_X + swayLimit, p.cx));
        this.bodyX += (desiredX - this.bodyX) * Math.min(1, dt * 1.4);
        const bob = Math.sin(this.swayTime * 2.4) * 8;
        this.bodyY += (250 + bob - this.bodyY) * Math.min(1, dt * 6);
        this.headDip *= Math.max(0, 1 - dt * 2.5);
      }

      // Periodically drop a fresh Kunai crate in Phase 2/3 if player is low on kunais
      if (this.stage === 'phase2' || this.stage === 'phase3') {
        this.crateDropCd -= dt;
        if (this.crateDropCd <= 0 && game.player.kunais <= 5 && game.crates.every((c) => c.broken)) {
          this.crateDropCd = 16;
          game.crates.push(new DH.Crate({ id: 'boss_resupply_' + Math.random(), col: 15.5, row: 14, kunaiAmount: 5 }));
          DH.addText(game, CENTER_X, FLOOR_Y - 56, 'Caixa de Kunais!', '#38bdf8', 14, 1.0);
        }
      }

      switch (this.stage) {
        case 'intro':
          this.bodyY = 250 + Math.sin(this.swayTime * 2) * 5;
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.stage = 'phase1';
            this.attackCd = 0.85;
            this.sayGolem('Só a minha cabeça é fraca... tente alcançar!', 2.5);
          }
          break;

        case 'phase1':
          this._updateCombatPhase(dt, game, 1);
          break;

        case 'trans2':
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.stage = 'phase2';
            this.attackCd = 0.65;
            this.floorRipCd = 3.4;
          }
          break;

        case 'phase2':
          this._updateCombatPhase(dt, game, 2);
          break;

        case 'trans3':
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.stage = 'phase3';
            this.attackCd = 0.7;
          }
          break;

        case 'phase3':
          this._updateCombatPhase(dt, game, 3);
          break;

        case 'golem_fake_death':
          // Golem crumbles down out of sight as if dead!
          this.bodyY += 165 * dt;
          if (Math.random() < 0.4) {
            DH.spawnBurst(game, this.bodyX + (Math.random() - 0.5) * 140, Math.min(FLOOR_Y, this.bodyY), 2, {
              color: ['#9ca3af', '#6b7280', '#f472b6'],
              speedMin: 40,
              speedMax: 150
            });
          }
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.stage = 'sophie_intro';
            this.stageTimer = 2.0;
            this.sophie.active = true;
            this.sophie.x = CENTER_X;
            this.sophie.y = FLOOR_Y - this.sophie.h - 140;
            this.sophie.vy = 0;
            DH.Audio.setTrack('sophie');
            DH.Audio.play('meow');
            this.saySophie('Miau! Eu sou a Sophie! ♥', 2.2);
            game.banner = {
              title: 'A GATA FOFINHA: SOPHIE! ♥',
              subtitle: 'Desvie dos golpes de fofura dela!',
              timer: 2.5,
              color: '#f472b6'
            };
          }
          break;

        case 'sophie_intro':
          this.sophie.y += (FLOOR_Y - this.sophie.h - this.sophie.y) * Math.min(1, dt * 4.5);
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.sophie.y = FLOOR_Y - this.sophie.h;
            this.stage = 'sophie_attack';
            this.sophie.attackTimer = 0.7;
            this.sophie.attackWave = 0;
          }
          break;

        case 'sophie_attack':
          this._updateSophieAttack(dt, game);
          break;

        case 'sophie_pet':
          // Sophie sits adorably in center waiting for pets!
          this.sophie.x += (CENTER_X - this.sophie.x) * Math.min(1, dt * 6);
          this.sophie.y = FLOOR_Y - this.sophie.h;
          this.sophie.facing = p.cx < this.sophie.x ? -1 : 1;
          break;

        case 'sophie_ally':
          // Sophie wears tiny red hero cape and hops beside Dino!
          this.sophie.hopAnim += dt * 10;
          this.sophie.x += (p.cx + 40 - this.sophie.x) * Math.min(1, dt * 5);
          this.sophie.y = FLOOR_Y - this.sophie.h - Math.abs(Math.sin(this.sophie.hopAnim)) * 10;
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.stage = 'golem_revive';
            this.stageTimer = 2.1;
            this.bodyX = CENTER_X;
            this.bodyY = 540;
            this.hp = 1;
            this.maxHp = 1;
            DH.Audio.play('phase');
            DH.Audio.setTrack('boss3');
            game.shake = 14;
            this.sayGolem('HAHAHA! EU NÃO MORRI DE VERDADE!!', 2.4);
          }
          break;

        case 'golem_revive':
          this.bodyY += (245 - this.bodyY) * Math.min(1, dt * 4.5);
          this.stageTimer -= dt;
          if (this.stageTimer <= 0) {
            this.stage = 'duo_ready';
            this.bodyY = 245;
            this.saySophie('Vamos dar UM HIT JUNTOS nele!!', 4.0);
          }
          break;

        case 'duo_ready':
          this.bodyY = 245 + Math.sin(this.swayTime * 4) * 5;
          this.sophie.x += (Math.min(575, Math.max(385, p.cx + 38)) - this.sophie.x) * Math.min(1, dt * 6);
          this.sophie.y = FLOOR_Y - this.sophie.h;
          break;

        case 'duo_finisher':
          this._updateDuoFinisher(dt, game);
          break;

        case 'defeated':
          this.sophie.hopAnim += dt * 9;
          this.sophie.y = FLOOR_Y - this.sophie.h - Math.abs(Math.sin(this.sophie.hopAnim)) * 12;
          this.stageTimer -= dt;
          if (this.stageTimer <= 0 && !this.victoryTriggered) {
            this.victoryTriggered = true;
            game.onBossVictory();
          }
          break;

        default:
          break;
      }
    }

    _updateFloorSegments(dt, game) {
      for (let i = 0; i < this.floorSegments.length; i++) {
        const s = this.floorSegments[i];
        if (s.state === 'warning') {
          s.timer -= dt;
          if (s.timer <= 0) {
            s.state = 'gone';
            // Regenerate in Phase 2; stay gone permanently in Phase 3+!
            s.timer = this.phase === 2 ? 6.5 : 99999;
            DH.Audio.play('floorRip');
            game.shake = Math.max(game.shake, 9);
            DH.spawnBurst(game, s.x + s.w * 0.5, FLOOR_Y + 12, 16, {
              color: ['#9ca3af', '#6b7280', '#473e47'],
              speedMin: 50,
              speedMax: 220,
              gravity: 520,
              square: true
            });
          }
        } else if (s.state === 'gone' && this.phase === 2 && this.stage === 'phase2') {
          s.timer -= dt;
          if (s.timer <= 0) {
            s.state = 'regen';
            s.timer = 0.7;
          }
        } else if (s.state === 'regen') {
          s.timer -= dt;
          if (s.timer <= 0) {
            s.state = 'solid';
            s.timer = 0;
            DH.spawnBurst(game, s.x + s.w * 0.5, FLOOR_Y, 10, {
              color: ['#fde047', '#cbd5e1'],
              speedMin: 40,
              speedMax: 130,
              gravity: -60
            });
          }
        }
      }
    }

    _updateCombatPhase(dt, game, phase) {
      // Phase 2 periodic floor removal ("Vou tirar o chão!")
      if (phase === 2) {
        this.floorRipCd -= dt;
        if (this.floorRipCd <= 0 && !this.attack) {
          this.floorRipCd = 7.4;
          this._startPhase2FloorRip();
          this.attackCd = Math.max(this.attackCd, 1.15);
          return;
        }
      }

      if (!this.attack) {
        this.attackCd -= dt;
        if (this.attackCd <= 0) {
          this._chooseAttack(game, phase);
        }
        return;
      }

      this._updateActiveAttack(dt, game, phase);
    }

    _startPhase2FloorRip() {
      // Pick 2 solid segments to warn & rip away (always leaving at least 4 safe segments!)
      const solidSegs = this.floorSegments.filter((s) => s.state === 'solid');
      if (solidSegs.length <= 4) return;
      this.sayGolem('Vou tirar o chão!', 2.1);

      // Shuffle solid candidates (avoid removing all of center + both neighbors at once)
      const shuffled = solidSegs.slice().sort(() => Math.random() - 0.5);
      const count = Math.min(2, solidSegs.length - 4);
      for (let i = 0; i < count; i++) {
        shuffled[i].state = 'warning';
        shuffled[i].timer = 1.35;
      }
    }

    _chooseAttack(game, phase) {
      const p = game.player;
      if (phase === 1) {
        // Phase 1: ONLY not-too-fast punches!
        const kind = this.lastAttackKind === 'slow_punch' ? 'slam_punch' : 'slow_punch';
        this.lastAttackKind = kind;
        const fromLeft = Math.random() < 0.5;
        if (kind === 'slow_punch') {
          this.attack = {
            kind: 'slow_punch',
            state: 'windup',
            timer: 0.85,
            dir: fromLeft ? 1 : -1,
            x: fromLeft ? 75 : 885,
            y: FLOOR_Y - 46,
            w: 76,
            h: 48,
            speed: 360,
            didHit: false,
            dmg: 1
          };
        } else {
          this.attack = {
            kind: 'slam_punch',
            state: 'windup',
            timer: 0.9,
            x: Math.max(120, Math.min(840, p.cx)),
            y: 120,
            w: 78,
            h: 64,
            didHit: false,
            dmg: 1
          };
        }
      } else if (phase === 2) {
        // Phase 2 (HARDEST!): Faster punches + kicks + floor removal!
        const pool = ['fast_punch', 'kick', 'slam_punch', 'kick'];
        let kind = pool[Math.floor(Math.random() * pool.length)];
        if (kind === this.lastAttackKind) kind = pool[(pool.indexOf(kind) + 1) % pool.length];
        this.lastAttackKind = kind;
        const fromLeft = p.cx > CENTER_X;

        if (kind === 'fast_punch') {
          this.attack = {
            kind: 'fast_punch',
            state: 'windup',
            timer: 0.62,
            dir: fromLeft ? 1 : -1,
            x: fromLeft ? 70 : 890,
            y: FLOOR_Y - 56,
            w: 82,
            h: 52,
            speed: 485,
            didHit: false,
            dmg: 2
          };
        } else if (kind === 'kick') {
          this.sayGolem('CHUTE DE PEDRA!', 0.9);
          this.attack = {
            kind: 'kick',
            state: 'windup',
            timer: 0.64,
            dir: fromLeft ? 1 : -1,
            x: fromLeft ? 64 : 896,
            y: FLOOR_Y - 40,
            w: 92,
            h: 40,
            speed: 510,
            didHit: false,
            dmg: 2
          };
        } else {
          this.attack = {
            kind: 'slam_punch',
            state: 'windup',
            timer: 0.68,
            x: Math.max(120, Math.min(840, p.cx)),
            y: 110,
            w: 82,
            h: 66,
            didHit: false,
            dmg: 2
          };
        }
      } else if (phase === 3) {
        // Phase 3: Alternating BENGALADA DE VÓ & LATA DE SARDINHA!
        const kind = this.phase3AttackCount % 2 === 0 ? 'grandma_cane' : 'sardine_can';
        this.phase3AttackCount++;
        const fromLeft = Math.random() < 0.5;

        if (kind === 'grandma_cane') {
          this.sayGolem('BENGALADA DE VÓ!', 1.2);
          this.attack = {
            kind: 'grandma_cane',
            state: 'windup',
            timer: 0.78,
            dir: fromLeft ? 1 : -1,
            // Sweeps right across the single center platform (x = 360..600) at ankle height!
            x: fromLeft ? 280 : 680,
            y: FLOOR_Y - 28,
            w: 108,
            h: 26,
            speed: 520,
            didHit: false,
            dmg: 2
          };
        } else {
          this.sayGolem('LATA DE SARDINHA!', 0.9);
          this.attack = {
            kind: 'sardine_can',
            state: 'windup',
            timer: 0.44, // Fast!
            dir: fromLeft ? 1 : -1,
            x: fromLeft ? 250 : 710,
            y: Math.max(FLOOR_Y - 82, Math.min(FLOOR_Y - 30, p.cy - 12)),
            w: 44,
            h: 26,
            speed: 620,
            didHit: false,
            dmg: 1 // Low damage ("ataque rápido, mas não vai tirar muita vida")!
          };
        }
      }
    }

    _updateActiveAttack(dt, game, phase) {
      const a = this.attack;
      const p = game.player;

      if (a.state === 'windup') {
        a.timer -= dt;
        // Track player slightly during slam windup
        if (a.kind === 'slam_punch') {
          const targetX = Math.max(120, Math.min(840, p.cx));
          a.x += (targetX - a.x) * Math.min(1, dt * 4.2);
        }
        if (a.timer <= 0) {
          a.state = 'active';
          if (a.kind === 'slow_punch' || a.kind === 'fast_punch' || a.kind === 'slam_punch') {
            DH.Audio.play('golemPunch');
          } else if (a.kind === 'kick') {
            DH.Audio.play('golemKick');
          } else if (a.kind === 'grandma_cane') {
            DH.Audio.play('caneSweep');
          } else if (a.kind === 'sardine_can') {
            DH.Audio.play('sardine');
          }
        }
      } else if (a.state === 'active') {
        if (a.kind === 'slam_punch') {
          a.y += 680 * dt;
          if (a.y + a.h >= FLOOR_Y) {
            a.y = FLOOR_Y - a.h;
            a.state = 'recover';
            a.timer = phase === 1 ? 0.85 : 0.55;
            this.headDip = 28; // Dip head down so Dino can smack it!
            game.shake = Math.max(game.shake, 8);
            DH.spawnBurst(game, a.x, FLOOR_Y, 16, {
              color: ['#9ca3af', '#fde047', '#ffffff'],
              speedMin: 60,
              speedMax: 240
            });
          }
        } else {
          // Horizontal sweep (punch, kick, grandma_cane, sardine_can)
          a.x += a.dir * a.speed * dt;
          const outLeft = a.dir < 0 && a.x < (phase === 3 ? 210 : 30);
          const outRight = a.dir > 0 && a.x > (phase === 3 ? 750 : 930);
          if (outLeft || outRight) {
            a.state = 'recover';
            a.timer = phase === 1 ? 0.65 : (phase === 2 ? 0.42 : 0.46);
            this.headDip = 24;
          }
        }

        // Hitbox check against player
        const hb = { x: a.x - a.w * 0.5, y: a.y, w: a.w, h: a.h };
        if (!a.didHit && DH.rectsOverlap(hb, p)) {
          a.didHit = true;
          const label =
            a.kind === 'grandma_cane'
              ? 'BENGALADA! -2 ♥'
              : a.kind === 'sardine_can'
              ? 'Latada! -1 ♥'
              : null;
          p.takeDamage(game, a.dmg, a.dir || (p.cx < a.x ? -1 : 1), label);
        }
      } else if (a.state === 'recover') {
        a.timer -= dt;
        if (a.timer <= 0) {
          this.attack = null;
          this.attackCd = phase === 1 ? 0.95 : (phase === 2 ? 0.55 : 0.62);
        }
      }
    }

    _updateSophieAttack(dt, game) {
      const s = this.sophie;
      const p = game.player;

      // Sophie hops cutely around the single platform (x = 395..565)
      s.hopAnim += dt * 7.5;
      const targetX = CENTER_X + Math.sin(s.hopAnim * 0.42) * 75;
      s.facing = p.cx < s.x ? -1 : 1;
      s.x += (targetX - s.x) * Math.min(1, dt * 4);
      s.y = FLOOR_Y - s.h - Math.abs(Math.sin(s.hopAnim)) * 18;

      s.attackTimer -= dt;
      if (s.attackTimer <= 0) {
        s.attackWave++;
        if (s.attackWave <= 3) {
          DH.Audio.play('meow');
          if (s.attackWave === 1) {
            this.saySophie('Golpe de Fofura! ♥', 1.5);
            // Fan of floating cute pink hearts!
            for (let i = -1; i <= 1; i++) {
              const dir = p.cx < s.x ? -1 : 1;
              game.projectiles.push({
                fromPlayer: false,
                kind: 'cute_heart',
                x: s.x,
                y: s.y + 8,
                vx: dir * (165 + i * 45) + i * 70,
                vy: -130 - Math.abs(i) * 40,
                gravity: 220,
                r: 11,
                dmg: 1,
                life: 2.2
              });
            }
            s.attackTimer = 2.3;
          } else if (s.attackWave === 2) {
            this.saySophie('Chuva de Estrelinhas! ✦', 1.5);
            for (let i = 0; i < 4; i++) {
              const sx = 385 + i * 62;
              game.projectiles.push({
                fromPlayer: false,
                kind: 'cute_star',
                x: sx,
                y: 120 - i * 35,
                vx: (Math.random() - 0.5) * 35,
                vy: 190,
                gravity: 0,
                r: 10,
                dmg: 1,
                life: 2.6
              });
            }
            s.attackTimer = 2.5;
          } else {
            this.saySophie('Miadinho Fofo! ♥', 1.5);
            const dir = p.cx < s.x ? -1 : 1;
            for (let i = 0; i < 2; i++) {
              game.projectiles.push({
                fromPlayer: false,
                kind: 'cute_heart',
                x: s.x + dir * 12,
                y: FLOOR_Y - 22 - i * 46,
                vx: dir * (220 + i * 40),
                vy: 0,
                gravity: 0,
                r: 11,
                dmg: 1,
                life: 2.0
              });
            }
            s.attackTimer = 2.4;
          }
        } else {
          // Now comes the FORCED PETTING PHASE!
          game.projectiles = [];
          this.stage = 'sophie_pet';
          s.petCount = 0;
          DH.Audio.play('meow');
          this.saySophie('Miau... faz carinho em mim? ♥', 999);
          game.banner = {
            title: 'HORA DO CARINHO NA SOPHIE! ♥',
            subtitle: 'Aperte [X / J / Clique] (tecla de ataque!) várias vezes para fazer carinho!',
            timer: 3.4,
            color: '#f472b6'
          };
        }
      }
    }

    _updateDuoFinisher(dt, game) {
      const d = this.duo;
      const p = game.player;
      d.timer -= dt;
      const progress = Math.min(1, (1.55 - d.timer) / 0.55);

      const targetX = this.bodyX;
      const targetY = this.bodyY + 20;

      if (!d.hitDone) {
        // Both Dino & Sophie rocket in twin hero arcs straight into the Golem's head!
        const e = progress * progress;
        p.x = d.dinoX + (targetX - 30 - d.dinoX) * e - p.w * 0.5;
        p.y = d.dinoY + (targetY - d.dinoY) * e - Math.sin(progress * Math.PI) * 55 - p.h * 0.5;
        this.sophie.x = d.sophieX + (targetX + 30 - d.sophieX) * e;
        this.sophie.y = d.sophieY + (targetY - d.sophieY) * e - Math.sin(progress * Math.PI) * 55;

        if (Math.random() < 0.85) {
          DH.spawnBurst(game, p.cx, p.cy, 2, { color: ['#fde047', '#4ade80', '#ef4444'], speedMin: 20, speedMax: 90, gravity: 0 });
          DH.spawnBurst(game, this.sophie.x, this.sophie.y + 12, 2, { color: ['#f472b6', '#ffffff', '#ef4444'], speedMin: 20, speedMax: 90, gravity: 0, heart: true });
        }

        if (progress >= 1) {
          d.hitDone = true;
          d.slashFlash = 0.65;
          this.hp = 0;
          this.golemShattered = true;
          game.shake = 22;
          game.hitstop = 0.14;
          DH.Audio.play('phase');
          DH.spawnBurst(game, targetX, targetY, 55, {
            color: ['#fde047', '#f472b6', '#ffffff', '#9ca3af', '#ef4444'],
            speedMin: 90,
            speedMax: 420,
            gravity: 300,
            sizeMin: 4,
            sizeMax: 10
          });
          DH.addText(game, targetX, targetY - 26, '9999!! GOLPE JUNTOS!!', '#fde047', 26, 1.5);
          this.sayGolem('NÃÃÃÃÃO!!', 1.2);
        }
      } else {
        d.slashFlash = Math.max(0, d.slashFlash - dt);
        // Land gracefully back on the center platform together!
        p.x += (CENTER_X - 42 - p.x) * Math.min(1, dt * 6);
        p.y += (FLOOR_Y - p.h - p.y) * Math.min(1, dt * 6);
        this.sophie.x += (CENTER_X + 36 - this.sophie.x) * Math.min(1, dt * 6);
        this.sophie.y += (FLOOR_Y - this.sophie.h - this.sophie.y) * Math.min(1, dt * 6);
      }

      if (d.timer <= 0) {
        p.duoFinisherTimer = 0;
        p.x = CENTER_X - 42;
        p.y = FLOOR_Y - p.h;
        p.vx = 0;
        p.vy = 0;
        this.sophie.x = CENTER_X + 36;
        this.sophie.y = FLOOR_Y - this.sophie.h;
        this.stage = 'defeated';
        this.stageTimer = 1.6;
        DH.Audio.setTrack('victory');
        this.saySophie('Vencemos juntos! Miau! ♥', 3.0);
      }
    }
  }

  DH.GolemBoss = GolemBoss;
})(window.DH = window.DH || {});
