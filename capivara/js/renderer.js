(function (CV) {
  'use strict';

  const TILE = CV.TILE;
  const W = CV.VIEW_W;
  const H = CV.VIEW_H;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSpiderWeb(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha !== undefined ? alpha : 0.92;
    ctx.strokeStyle = '#eef8ff';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    for (let ring = 0.36; ring <= 1.0; ring += 0.32) {
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * r * ring;
        const py = Math.sin(a) * r * ring;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCapivara(ctx, x, y, w, h, opts) {
    opts = opts || {};
    const facing = opts.facing || 1;
    const anim = opts.anim || 0;
    const moving = opts.moving || false;
    const grounded = opts.grounded !== undefined ? opts.grounded : true;
    const squashX = opts.squashX || 1;
    const squashY = opts.squashY || 1;
    const hurtFlash = opts.hurtFlash || 0;
    const wallCling = opts.wallCling || false;
    const wallDir = opts.wallDir || 0;
    const dodging = opts.dodging || false;
    const perfect = opts.perfect || false;
    const webbed = opts.webbed || false;
    const webShake = opts.webShake || 0;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = x + w * 0.5 + (webShake > 0 ? Math.sin(anim * 70) * 3 : 0);
    const cy = y + h * 0.5;
    ctx.translate(cx, cy);

    if (wallCling && wallDir !== 0) {
      // Cute vertical wall-clinging Capivara pose!
      ctx.rotate(wallDir > 0 ? -Math.PI / 2 : Math.PI / 2);
      ctx.scale(wallDir > 0 ? 1 : -1, 1);
    } else {
      ctx.scale(facing * squashX, squashY);
      if (dodging) ctx.rotate(0.22);
    }

    const bob = moving && grounded ? Math.abs(Math.sin(anim * 15)) * 2.5 : Math.sin(anim * 3.5) * 1;

    if (perfect || dodging) {
      ctx.shadowColor = perfect ? '#78f7ff' : '#a8f5ff';
      ctx.shadowBlur = perfect ? 18 : 10;
    }

    // Little legs
    const stride = moving && grounded ? Math.sin(anim * 16) * 4 : 0;
    ctx.fillStyle = '#5c3b24';
    roundRect(ctx, -13 + stride, 8 - bob * 0.3, 6, 8, 2.5); ctx.fill();
    roundRect(ctx, -4 - stride, 8 - bob * 0.3, 6, 8, 2.5); ctx.fill();
    roundRect(ctx, 5 + stride, 8 - bob * 0.3, 6, 8, 2.5); ctx.fill();

    // Chubby warm capybara body!
    const furGrad = ctx.createLinearGradient(-16, -14, 16, 14);
    if (hurtFlash > 0) {
      furGrad.addColorStop(0, '#ffffff');
      furGrad.addColorStop(1, '#ff9aa8');
    } else if (perfect) {
      furGrad.addColorStop(0, '#c8fbff');
      furGrad.addColorStop(1, '#d49a6a');
    } else {
      furGrad.addColorStop(0, '#c28a59');
      furGrad.addColorStop(0.55, '#9c663b');
      furGrad.addColorStop(1, '#6e4322');
    }
    ctx.fillStyle = furGrad;
    ctx.strokeStyle = '#361e0d';
    ctx.lineWidth = 2;
    roundRect(ctx, -17, -10 - bob, 28, 21, 10);
    ctx.fill();
    ctx.stroke();

    // Iconic boxy capybara head & snout!
    roundRect(ctx, 1, -15 - bob, 18, 17, 6);
    ctx.fill();
    ctx.stroke();

    // Cute rounded ears
    ctx.fillStyle = '#7c4c27';
    ctx.beginPath();
    ctx.ellipse(4, -15 - bob, 3.6, 4.4, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dark brown iconic snout tip + nostrils + tiny chill mouth
    ctx.fillStyle = '#4f2f18';
    roundRect(ctx, 13, -10 - bob, 6.5, 9, 3);
    ctx.fill();
    ctx.fillStyle = '#1f1007';
    ctx.fillRect(16, -8 - bob, 2, 2);

    // Calm determined capybara eye!
    ctx.fillStyle = '#1a0e07';
    ctx.beginPath();
    ctx.ellipse(9.5, -9.5 - bob, 2.3, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(9.8, -10.8 - bob, 1.3, 1.3);

    // Little cute bandana / leaf on head!
    ctx.fillStyle = '#4ad66d';
    ctx.beginPath();
    ctx.ellipse(2, -16 - bob, 5, 2.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b5e2d';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Hero scarf
    ctx.fillStyle = '#ff9429';
    ctx.fillRect(-1, -2 - bob, 6, 4);

    ctx.shadowBlur = 0;

    if (webbed) {
      ctx.strokeStyle = 'rgba(245, 252, 255, 0.95)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, -16); ctx.lineTo(18, 14);
      ctx.moveTo(18, -16); ctx.lineTo(-18, 14);
      ctx.moveTo(-18, 0); ctx.lineTo(18, 0);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBoss(ctx, boss) {
    if (boss.state === 'dormant') return;

    // Ceiling spider-web line during Phase 3 Spider-Man swing!
    if (boss.state === 'spider_web_swing' && boss.subStep === 1) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#bfe8ff';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(boss.webAnchorX, boss.webAnchorY);
      ctx.lineTo(boss.centerX + boss.facing * 26, boss.y + 24);
      ctx.stroke();
      ctx.restore();
    }

    // Active attack telegraph warning box (especially helpful for Phase 2 precise dodge!)
    if (boss.activeAttackWarn) {
      const w = boss.activeAttackWarn;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 60, 60, 0.22)';
      ctx.strokeStyle = 'rgba(255, 230, 120, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      roundRect(ctx, w.x, w.y, w.w, w.h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Rocket Launcher laser sight in Phase 3!
    if (boss.rocketAimTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 55, 55, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(boss.centerX + boss.facing * 52, boss.y + 42);
      ctx.lineTo(boss.aimX, boss.aimY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const cx = boss.centerX;
    const cy = boss.centerY;
    ctx.translate(cx, cy);

    // Phase 2 & 3 raging crimson aura!
    if (boss.phase >= 2 && boss.state !== 'defeated') {
      const pulse = 1 + Math.sin(boss.animTime * 15) * 0.08;
      const ag = ctx.createRadialGradient(0, 0, 26, 0, 0, 96 * pulse);
      ag.addColorStop(0, boss.phase === 3 ? 'rgba(255, 30, 45, 0.48)' : 'rgba(255, 110, 40, 0.42)');
      ag.addColorStop(1, 'rgba(255, 30, 45, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, 0, 96 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    const bob = Math.sin(boss.animTime * (boss.phase === 2 ? 15 : 7)) * 3.5;
    ctx.translate(0, bob);
    ctx.scale(boss.facing, 1);

    // Muscular RED CYCLOPS legs!
    ctx.fillStyle = '#a81924';
    ctx.strokeStyle = '#33060a';
    ctx.lineWidth = 3;
    if (boss.kickTimer > 0) {
      // Extended blazing MEGA KICK leg!
      roundRect(ctx, -28, 42, 22, 24, 8); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(16, 38);
      ctx.rotate(-0.25);
      ctx.fillStyle = '#d9212f';
      roundRect(ctx, 0, -12, 68, 24, 10); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffe552';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(46, 0, 32, -1.0, 1.0);
      ctx.stroke();
      ctx.restore();
    } else {
      roundRect(ctx, -32, 42, 24, 24, 8); ctx.fill(); ctx.stroke();
      roundRect(ctx, 8, 42, 24, 24, 8); ctx.fill(); ctx.stroke();
    }

    // Striped bending STRAW sticking out of the Orange Juice Glass!
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, -42);
    ctx.lineTo(24, -84);
    ctx.lineTo(44, -92);
    ctx.stroke();
    ctx.strokeStyle = '#ff2a3c';
    ctx.lineWidth = 10;
    ctx.setLineDash([7, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Orange slice garnish on rim!
    ctx.save();
    ctx.translate(-34, -56);
    ctx.fillStyle = '#ff8c1a';
    ctx.strokeStyle = '#fff0b3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // GIANT ORANGE JUICE GLASS BODY (Tapered glass silhouette — RED CYCLOPS TINT!)
    ctx.beginPath();
    ctx.moveTo(-48, -56);
    ctx.lineTo(48, -56);
    ctx.lineTo(38, 48);
    ctx.lineTo(-38, 48);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 240, 230, 0.25)';
    ctx.fill();

    // Bubbly Crimson-Orange Juice inside the glass!
    const juiceGrad = ctx.createLinearGradient(0, -44, 0, 46);
    if (boss.hurtFlash > 0) {
      juiceGrad.addColorStop(0, '#ffffff');
      juiceGrad.addColorStop(1, '#ffb3b3');
    } else {
      // Red Cyclops + Orange Juice fusion!
      juiceGrad.addColorStop(0, '#ff881a');
      juiceGrad.addColorStop(0.35, '#e82929');
      juiceGrad.addColorStop(1, '#990b1b');
    }
    ctx.beginPath();
    ctx.moveTo(-43, -40 + Math.sin(boss.animTime * 9) * 3);
    ctx.quadraticCurveTo(0, -46 + Math.cos(boss.animTime * 9) * 4, 43, -40 - Math.sin(boss.animTime * 9) * 3);
    ctx.lineTo(35, 44);
    ctx.lineTo(-35, 44);
    ctx.closePath();
    ctx.fillStyle = juiceGrad;
    ctx.fill();

    // Glass rim & glossy highlight
    ctx.beginPath();
    ctx.moveTo(-48, -56);
    ctx.lineTo(48, -56);
    ctx.lineTo(38, 48);
    ctx.lineTo(-38, 48);
    ctx.closePath();
    ctx.strokeStyle = '#ffe9d6';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-38, -48, 9, 84);

    // Rising juice bubbles
    ctx.fillStyle = 'rgba(255, 235, 160, 0.55)';
    for (let i = 0; i < 4; i++) {
      const by = 34 - ((boss.animTime * 42 + i * 24) % 68);
      const bx = -22 + i * 15 + Math.sin(boss.animTime * 5 + i) * 3;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // ICONIC GIANT SINGLE RED CYCLOPS EYE right in the middle of the glass!!
    const eyeX = 4;
    const eyeY = -12;
    ctx.fillStyle = '#fff5e6';
    ctx.strokeStyle = '#47060c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 24, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Red Cyclops Iris tracking the Capivara!
    const lookDx = (boss.eyeTargetX - boss.centerX) * boss.facing;
    const lookDy = boss.eyeTargetY - boss.centerY;
    const lookAng = Math.atan2(lookDy, lookDx);
    const px = eyeX + Math.cos(lookAng) * 8;
    const py = eyeY + Math.sin(lookAng) * 6;
    ctx.fillStyle = boss.phase === 3 ? '#ff1e2d' : '#ff3824';
    ctx.shadowColor = '#ff2436';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1a0306';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - 3, py - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Angry Cyclops unibrow!
    ctx.strokeStyle = '#52060d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -36);
    ctx.lineTo(4, -27);
    ctx.lineTo(28, -36);
    ctx.stroke();

    // Fierce yelling cyclops mouth
    ctx.fillStyle = '#290308';
    roundRect(ctx, -14, 16, 32, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-10, 16, 6, 5);
    ctx.fillRect(0, 16, 6, 5);
    ctx.fillRect(10, 16, 6, 5);

    // Muscular RED CYCLOPS ARMS & PHASE WEAPONS!
    ctx.fillStyle = '#c71d29';
    ctx.strokeStyle = '#3b050a';
    ctx.lineWidth = 3;

    if (boss.phase === 2 || boss.clothActive) {
      // PHASE 2 — CRAZY KITCHEN CLOTH WHIPPING LIKE A MANIAC!
      roundRect(ctx, -56, -4, 18, 32, 8); ctx.fill(); ctx.stroke();
      roundRect(ctx, 38, -8, 22, 26, 8); ctx.fill(); ctx.stroke();

      ctx.save();
      ctx.translate(54, 4);
      const whipAng = boss.state === 'crazy_cloth_whirlwind'
        ? boss.clothSpinAngle
        : (boss.clothWhipTimer > 0 ? 0.12 : (boss.clothWarn > 0 ? -1.45 : -0.65 + Math.sin(boss.animTime * 22) * 0.4));
      ctx.rotate(whipAng);

      // Long checkered white-and-red kitchen cloth!
      ctx.fillStyle = boss.clothWarn > 0 ? '#ffe552' : '#ffffff';
      ctx.strokeStyle = '#cc1b2c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(42, -20 + Math.sin(boss.animTime * 30) * 14, 96, -4);
      ctx.lineTo(96, 14);
      ctx.quadraticCurveTo(42, 4 + Math.sin(boss.animTime * 30) * 14, 0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Red cloth stripes
      ctx.fillStyle = '#e8293b';
      ctx.fillRect(22, -6, 12, 16);
      ctx.fillRect(52, -6, 12, 16);
      ctx.fillRect(78, -4, 12, 16);

      if (boss.clothWhipTimer > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(10, 0, 92, -0.7, 0.7);
        ctx.stroke();
      }
      ctx.restore();
    } else if (boss.state === 'pillow_smash') {
      // PHASE 3 — GIANT FLUFFY WHITE PILLOW SMASH (TRAVESSEIRADA!)
      roundRect(ctx, -56, -4, 18, 30, 8); ctx.fill(); ctx.stroke();
      ctx.save();
      ctx.translate(42, -4);
      ctx.rotate(boss.pillowSwing > 0 ? 0.75 : -1.1);
      // Giant puffy white pillow with soft blue stripes!
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = '#8db4d9';
      ctx.lineWidth = 3;
      roundRect(ctx, 10, -34, 86, 52, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(135, 190, 240, 0.35)';
      ctx.fillRect(24, -30, 12, 44);
      ctx.fillRect(54, -30, 12, 44);
      if (boss.pillowSwing > 0) {
        ctx.strokeStyle = 'rgba(255, 250, 230, 0.9)';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(20, 0, 88, -1.2, 0.4);
        ctx.stroke();
      }
      ctx.restore();
      roundRect(ctx, 36, -10, 22, 22, 8); ctx.fill(); ctx.stroke();
    } else if (boss.state === 'boss_rocket_launcher') {
      // PHASE 3 — GIANT ROCKET LAUNCHER ON SHOULDER!
      roundRect(ctx, -56, -4, 18, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3b5c34';
      ctx.strokeStyle = '#182914';
      ctx.lineWidth = 3;
      roundRect(ctx, -20, -32, 88, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d93829';
      ctx.fillRect(58, -35, 12, 28);
      roundRect(ctx, 22, -16, 22, 22, 8); ctx.fill(); ctx.stroke();
    } else {
      // PHASE 1 (and default) — FAST RED CYCLOPS PUNCHING FISTS!
      const extend = boss.punchFlash > 0 ? 52 : 0;
      const topY = boss.punchSide > 0 ? -12 : 12;
      roundRect(ctx, -56, -6, 20, 30, 9); ctx.fill(); ctx.stroke();
      roundRect(ctx, 36 + extend, topY, 28, 26, 10); ctx.fill(); ctx.stroke();
      if (boss.punchFlash > 0) {
        // High-speed punch shockwave ring!
        ctx.strokeStyle = '#ffe552';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(64 + extend, topY + 13, 24, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 90, 50, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(22, topY + 6); ctx.lineTo(58 + extend, topY + 6);
        ctx.moveTo(22, topY + 20); ctx.lineTo(58 + extend, topY + 20);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Boss attack callout pill above his head
    if (boss.calloutTimer > 0 && boss.callout) {
      ctx.save();
      ctx.font = '900 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, boss.calloutTimer * 2.5);
      const tx = Math.max(140, Math.min(W - 140, boss.centerX));
      const ty = Math.max(82, boss.y - 36);
      const tw = ctx.measureText(boss.callout).width + 22;
      ctx.fillStyle = 'rgba(12, 5, 14, 0.78)';
      roundRect(ctx, tx - tw / 2, ty - 16, tw, 24, 8);
      ctx.fill();
      ctx.fillStyle = boss.calloutColor;
      ctx.fillText(boss.callout, tx, ty + 2);
      ctx.restore();
    }
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.uiButtons = [];
      this.ambientDots = [];
      for (let i = 0; i < 40; i++) {
        this.ambientDots.push({
          x: Math.random() * W,
          y: Math.random() * H,
          s: 1.2 + Math.random() * 2.4,
          sp: 12 + Math.random() * 26,
          ph: Math.random() * Math.PI * 2
        });
      }
    }

    render(game) {
      const ctx = this.ctx;
      this.uiButtons = [];
      ctx.clearRect(0, 0, W, H);

      if (game.mode === 'title') {
        this._drawTitle(ctx, game);
        return;
      }

      const room = game.room;
      const zone = CV.ZONES[room.zone];

      this._drawBackground(ctx, game, room, zone);

      ctx.save();
      const sx = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake * 1.4 : 0;
      const sy = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake * 1.4 : 0;
      ctx.translate(-Math.round(game.camX) + sx, -Math.round(game.camY) + sy);

      this._drawTiles(ctx, room, zone, game.time);
      this._drawRoomObjects(ctx, game, room);
      this._drawWebPatches(ctx, game);

      game.enemies.forEach((e) => {
        if (!e.dead) this._drawEnemy(ctx, e);
      });

      if (room.isBossRoom && game.boss) {
        drawBoss(ctx, game.boss);
      }

      this._drawPlayer(ctx, game.player);
      this._drawProjectiles(ctx, game);
      this._drawParticlesAndTexts(ctx, game);

      ctx.restore();

      this._drawHUD(ctx, game);

      if (game.mode === 'paused' || game.mode === 'map') {
        this._drawPauseOrMap(ctx, game);
      } else if (game.mode === 'victory') {
        this._drawVictory(ctx, game);
      }
    }

    _drawBackground(ctx, game, room, zone) {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, zone.bgTop);
      grad.addColorStop(1, zone.bgBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const px = game.camX * 0.25;
      ctx.save();

      if (room.zone === 'chess') {
        // Subtle giant chessboard pattern in background!
        const sq = 54;
        for (let r = 0; r < Math.ceil(H / sq); r++) {
          for (let c = 0; c < Math.ceil(W / sq) + 2; c++) {
            if ((r + c) % 2 === 0) {
              ctx.fillStyle = 'rgba(255,255,255,0.035)';
              ctx.fillRect(c * sq - (px % (sq * 2)), r * sq, sq, sq);
            }
          }
        }
      } else if (room.zone === 'boss') {
        // Giant glowing Orange Slice stained arch + red cyclops banners!
        ctx.fillStyle = 'rgba(255, 140, 40, 0.08)';
        ctx.beginPath();
        ctx.arc(W * 0.5, 250, 145, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 160, 60, 0.22)';
        ctx.lineWidth = 4;
        ctx.stroke();
        drawSpiderWeb(ctx, 84, 84, 80, 0.18);
        drawSpiderWeb(ctx, W - 84, 84, 80, 0.18);
      } else {
        // Distant forest trees / giant mushrooms silhouettes
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        for (let i = 0; i < 8; i++) {
          const tx = ((i * 165 - px * 0.6) % (W + 160) + W + 160) % (W + 160) - 80;
          ctx.fillRect(tx - 10, 150, 20, 350);
          ctx.beginPath();
          ctx.arc(tx, 150 + (i % 3) * 18, 48 + (i % 2) * 16, Math.PI, 0);
          ctx.fill();
        }
      }

      for (let i = 0; i < this.ambientDots.length; i++) {
        const d = this.ambientDots[i];
        const x = (d.x + Math.sin(game.time * 1.4 + d.ph) * 14 + W) % W;
        const y = zone.ambient === 'ember'
          ? (H - ((d.y + game.time * d.sp * 1.4) % H))
          : ((d.y + game.time * d.sp * 0.45) % H);
        ctx.fillStyle = zone.ambient === 'ember'
          ? 'rgba(255, 130, 60, 0.48)'
          : (zone.ambient === 'spore' ? 'rgba(255, 160, 210, 0.32)' : 'rgba(180, 245, 160, 0.30)');
        ctx.beginPath();
        ctx.arc(x, y, d.s, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawTiles(ctx, room, zone, time) {
      for (let r = 0; r < room.rows; r++) {
        for (let c = 0; c < room.cols; c++) {
          const ch = room.grid[r][c];
          if (ch === '.') continue;
          const x = c * TILE;
          const y = r * TILE;

          if (ch === '#') {
            ctx.fillStyle = zone.tileFill;
            ctx.fillRect(x, y, TILE, TILE);
            ctx.strokeStyle = zone.tileEdge;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
            if (r > 0 && room.grid[r - 1][c] !== '#') {
              ctx.fillStyle = zone.tileTop;
              ctx.fillRect(x, y, TILE, 6);
            }
          } else if (ch === '=') {
            ctx.fillStyle = zone.platColor;
            roundRect(ctx, x, y + 1, TILE, 9, 3);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(x + 2, y + 2, TILE - 4, 2.5);
          } else if (ch === '^') {
            const glow = 0.78 + Math.sin(time * 8 + c) * 0.22;
            ctx.fillStyle = `rgba(255, 82, 52, ${glow})`;
            for (let k = 0; k < 2; k++) {
              const bx = x + k * 15;
              ctx.beginPath();
              ctx.moveTo(bx + 1, y + TILE);
              ctx.lineTo(bx + 7.5, y + 7);
              ctx.lineTo(bx + 14, y + TILE);
              ctx.closePath();
              ctx.fill();
            }
          } else if (ch === 'B' && room.bossLocked) {
            ctx.fillStyle = '#631515';
            ctx.fillRect(x + 2, y, TILE - 4, TILE);
            ctx.strokeStyle = '#ffae42';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 4, y + 2, TILE - 8, TILE - 4);
          }
        }
      }
    }

    _drawRoomObjects(ctx, game, room) {
      const t = game.time;

      room.signs.forEach((s) => {
        const sx = s.col * TILE;
        const sy = (s.row + 1) * TILE;
        ctx.fillStyle = '#6e4726';
        ctx.fillRect(sx - 3, sy - 24, 6, 24);
        ctx.fillStyle = '#d49e5c';
        roundRect(ctx, sx - 14, sy - 34, 28, 16, 3);
        ctx.fill();
        ctx.strokeStyle = '#3b2412';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const dist = Math.hypot(game.player.centerX - sx, game.player.centerY - (sy - 20));
        if (dist < 125) {
          ctx.save();
          ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(s.text).width + 22;
          const bx = Math.max(20, Math.min(room.width - tw - 20, sx - tw / 2));
          const by = sy - 74;
          ctx.fillStyle = 'rgba(14, 10, 22, 0.90)';
          roundRect(ctx, bx, by, tw, 28, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 174, 66, 0.78)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#fff8e3';
          ctx.fillText(s.text, bx + tw / 2, by + 18);
          ctx.restore();
        }
      });

      room.checkpoints.forEach((cp) => {
        const cx = cp.col * TILE;
        const cy = (cp.row + 1) * TILE;
        const active = game.checkpoint.roomId === room.id;
        const glow = 26 + Math.sin(t * 5) * 6;
        const g = ctx.createRadialGradient(cx, cy - 22, 4, cx, cy - 22, glow + 18);
        g.addColorStop(0, active ? 'rgba(110, 255, 185, 0.5)' : 'rgba(255, 185, 70, 0.42)');
        g.addColorStop(1, 'rgba(255, 185, 70, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy - 22, glow + 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#7c5130';
        roundRect(ctx, cx - 18, cy - 16, 36, 16, 5);
        ctx.fill();
        ctx.fillStyle = active ? '#6effc2' : '#ff9f2e';
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 16);
        ctx.quadraticCurveTo(cx, cy - 42 - Math.sin(t * 9) * 4, cx + 10, cy - 16);
        ctx.fill();

        ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = active ? '#a3ffda' : '#ffe09c';
        ctx.fillText(active ? 'SALVO & CURADO' : 'CHECKPOINT', cx, cy - 46);
      });

      room.pickups.forEach((p) => {
        if (game.collectedIds.has(p.id)) return;
        const px = p.col * TILE;
        const py = p.row * TILE + Math.sin(t * 4 + px) * 5;
        ctx.save();
        if (p.type === 'wallCling' || p.type === 'sharpClaws') {
          const col = p.type === 'wallCling' ? '#70f3ff' : '#ffae42';
          const g = ctx.createRadialGradient(px, py, 4, px, py, 36);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = 0.65;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          ctx.fillStyle = col;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(px, py - 18);
          ctx.lineTo(px + 16, py);
          ctx.lineTo(px, py + 18);
          ctx.lineTo(px - 16, py);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#141021';
          ctx.fillText(p.type === 'wallCling' ? '▲' : '⚔', px, py + 4);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
          ctx.fillText(p.type === 'wallCling' ? 'AGARRAR PAREDE' : 'GARRAS AFIADAS', px, py - 24);
        } else if (p.type === 'maxHp') {
          this._drawHeart(ctx, px, py, 14, true, '#ff477e');
          ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffd1e3';
          ctx.fillText('+2 VIDA MÁX', px, py - 20);
        } else if (p.type === 'heal') {
          this._drawHeart(ctx, px, py, 9, true, '#ff5c72');
        }
        ctx.restore();
      });

      game.drops.forEach((d) => {
        this._drawHeart(ctx, d.x + d.w * 0.5, d.y + d.h * 0.5, 8, true, '#ffae38');
      });
    }

    _drawWebPatches(ctx, game) {
      game.webPatches.forEach((wp) => {
        ctx.save();
        ctx.globalAlpha = Math.min(0.88, wp.life * 0.5);
        ctx.fillStyle = 'rgba(235, 246, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(wp.x + wp.w * 0.5, wp.y + wp.h * 0.7, wp.w * 0.52, wp.h * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(wp.x + 6, wp.y + wp.h);
        ctx.lineTo(wp.x + wp.w - 6, wp.y + 3);
        ctx.moveTo(wp.x + 12, wp.y + 3);
        ctx.lineTo(wp.x + wp.w - 10, wp.y + wp.h);
        ctx.stroke();
        ctx.restore();
      });
    }

    _drawEnemy(ctx, e) {
      // Laser sight when Rei do Xadrez aims missile!
      if (e.type === 'rei_xadrez' && e.state === 'missile_aim') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 60, 60, 0.8)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(e.centerX + e.facing * 20, e.y + 18);
        ctx.lineTo(e.aimTargetX, e.aimTargetY);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      const cx = e.centerX;
      const cy = e.centerY;
      ctx.translate(cx, cy);
      ctx.scale(e.facing, 1);

      if (e.type === 'ze_cogumelo') {
        // ZÉ COGUMELO — Red spotted mushroom cap, grumpy "Zé" mustache, stomping boots!
        const squish = e.state === 'windup' ? 0.78 : (e.state === 'stomp' ? 1.18 : 1);
        ctx.scale(2 - squish, squish);

        // Stomping boots
        ctx.fillStyle = e.state === 'stomp' ? '#ffdd44' : '#4f2918';
        roundRect(ctx, -12, 11, 10, 8, 3); ctx.fill();
        roundRect(ctx, 2, 11, 10, 8, 3); ctx.fill();

        // Stem body
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#f2dfc4';
        ctx.strokeStyle = '#3b2416';
        ctx.lineWidth = 2.2;
        roundRect(ctx, -12, -4, 24, 18, 6);
        ctx.fill();
        ctx.stroke();

        // Big red spotted mushroom cap
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#d92638';
        ctx.beginPath();
        ctx.arc(0, -4, 20, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // White mushroom spots
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-10, -13, 3.6, 0, Math.PI * 2);
        ctx.arc(2, -17, 4.2, 0, Math.PI * 2);
        ctx.arc(12, -11, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Grumpy Zé eyes + mustache!
        ctx.fillStyle = '#1f1008';
        ctx.fillRect(-5, 0, 3.5, 4);
        ctx.fillRect(3, 0, 3.5, 4);
        ctx.fillStyle = '#4a2511';
        ctx.beginPath();
        ctx.ellipse(-2, 7, 5, 2.2, -0.2, 0, Math.PI * 2);
        ctx.ellipse(5, 7, 5, 2.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'rei_xadrez') {
        // REI DO XADREZ — Marble King piece with Golden Crown, Black Karate Belt & Rocket Launcher!
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#edf0f7';
        ctx.strokeStyle = '#1f2538';
        ctx.lineWidth = 2.4;

        // Chess piece base & body
        ctx.beginPath();
        ctx.moveTo(-16, 25);
        ctx.lineTo(16, 25);
        ctx.lineTo(12, 16);
        ctx.lineTo(9, -8);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-12, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Black Karate Belt tied around waist!
        ctx.fillStyle = '#141722';
        ctx.fillRect(-11, 5, 22, 6);
        ctx.fillRect(-4, 10, 4, 8);

        // Head & Golden Crown with Cross
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#edf0f7';
        ctx.beginPath();
        ctx.arc(0, -13, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd84d';
        ctx.strokeStyle = '#734f00';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-11, -21);
        ctx.lineTo(-13, -30);
        ctx.lineTo(-5, -25);
        ctx.lineTo(0, -32);
        ctx.lineTo(5, -25);
        ctx.lineTo(13, -30);
        ctx.lineTo(11, -21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Little cross on crown
        ctx.fillRect(-1.8, -38, 3.6, 8);
        ctx.fillRect(-4.5, -35.5, 9, 3);

        // Determined eyes
        ctx.fillStyle = '#141722';
        ctx.fillRect(-2, -16, 3.5, 4);
        ctx.fillRect(4.5, -16, 3.5, 4);

        // Rocket Launcher when aiming!
        if (e.state === 'missile_aim') {
          ctx.fillStyle = '#3c5e34';
          ctx.strokeStyle = '#182914';
          ctx.lineWidth = 2;
          roundRect(ctx, -6, -12, 36, 11, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ff3b30';
          ctx.fillRect(26, -13, 5, 13);
        }
        // Karate Punch glow!
        if (e.state === 'karate_windup' || e.state === 'karate_strike') {
          const ext = e.state === 'karate_strike' ? 24 : -4;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#ffae42';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(12 + ext, 2, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (e.type === 'super_manga') {
        // SUPER MANGA — Heroic Mango with flowing cape, punch combo & flying knee!
        // Flowing blue superhero cape!
        ctx.fillStyle = '#2463eb';
        ctx.beginPath();
        ctx.moveTo(-8, -14);
        ctx.quadraticCurveTo(-24, -4 + Math.sin(e.timer * 14) * 5, -28, 18);
        ctx.lineTo(-10, 14);
        ctx.closePath();
        ctx.fill();

        // Vibrant ripe mango gradient body
        const mg = ctx.createLinearGradient(-14, -22, 14, 22);
        if (e.hurtFlash > 0) {
          mg.addColorStop(0, '#ffffff');
          mg.addColorStop(1, '#ffd4a3');
        } else {
          mg.addColorStop(0, '#ff3b30');
          mg.addColorStop(0.5, '#ff9f1c');
          mg.addColorStop(1, '#ffe64d');
        }
        ctx.fillStyle = mg;
        ctx.strokeStyle = '#5c2008';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 22, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Green mango leaf on top
        ctx.fillStyle = '#38c958';
        ctx.beginPath();
        ctx.ellipse(-4, -23, 8, 3.8, -0.45, 0, Math.PI * 2);
        ctx.fill();

        // Hero mask & glowing white eyes
        ctx.fillStyle = '#1b2c6b';
        roundRect(ctx, -4, -12, 18, 8, 3);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1, -10, 5, 3.5);
        ctx.fillRect(7, -10, 5, 3.5);

        // Punch combo gloves OR Flying Knee flame!
        if (e.state === 'punch1' || e.state === 'punch2' || e.state === 'punch3') {
          const py = e.state === 'punch2' ? -6 : 4;
          ctx.fillStyle = '#ffe347';
          ctx.strokeStyle = '#8f3900';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(24, py, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (e.state === 'knee_strike') {
          // Blazing flying knee!
          ctx.fillStyle = '#ff6b1a';
          ctx.shadowColor = '#ffe347';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(8, 2);
          ctx.lineTo(30, 8);
          ctx.lineTo(14, 22);
          ctx.closePath();
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      ctx.restore();

      // Callout above enemy
      if (e.calloutTimer > 0 && e.callout) {
        ctx.save();
        ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 6, 16, 0.78)';
        const tw = ctx.measureText(e.callout).width + 14;
        roundRect(ctx, cx - tw / 2, e.y - 34, tw, 19, 6);
        ctx.fill();
        ctx.fillStyle = '#ffe566';
        ctx.fillText(e.callout, cx, e.y - 20);
        ctx.restore();
      }

      // Enemy HP bar when damaged
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(cx - 18, e.y - 10, 36, 4);
        ctx.fillStyle = '#ff5768';
        ctx.fillRect(cx - 18, e.y - 10, 36 * (e.hp / e.maxHp), 4);
      }
    }

    _drawPlayer(ctx, p) {
      for (let i = 0; i < p.dodgeGhosts.length; i++) {
        const g = p.dodgeGhosts[i];
        drawCapivara(ctx, g.x, g.y, p.w, p.h, {
          facing: g.facing,
          alpha: (g.life / g.maxLife) * 0.45,
          dodging: true,
          perfect: g.perfect
        });
      }

      const blinkHide = p.invulnTimer > 0 && p.dodgeTimer <= 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
      if (!blinkHide) {
        drawCapivara(ctx, p.x, p.y, p.w, p.h, {
          facing: p.facing,
          anim: p.animTime,
          moving: Math.abs(p.vx) > 25,
          grounded: p.grounded,
          squashX: p.squashX,
          squashY: p.squashY,
          hurtFlash: p.hurtFlash,
          wallCling: p.isWallClinging,
          wallDir: p.wallDir,
          dodging: p.dodgeTimer > 0,
          perfect: p.perfectDodgeFlash > 0,
          webbed: p.webbedTimer > 0,
          webShake: p.webShakeAnim
        });
      }

      // Capivara Claw/Swipe Attack Arc!
      if (p.attackTimer > 0) {
        const prog = 1 - p.attackTimer / 0.14;
        ctx.save();
        ctx.translate(p.centerX, p.centerY);
        if (p.attackDir === 'up') ctx.rotate(-Math.PI / 2);
        else if (p.attackDir === 'down') ctx.rotate(Math.PI / 2);
        else if (p.facing < 0) ctx.scale(-1, 1);

        const col = p.abilities.sharpClaws ? '#ffe347' : '#fff0d4';
        ctx.strokeStyle = col;
        ctx.shadowColor = p.abilities.sharpClaws ? '#ff9824' : '#ffd280';
        ctx.shadowBlur = 10;
        ctx.globalAlpha = Math.max(0, 1 - prog * 0.72);
        for (let i = 0; i < 3; i++) {
          ctx.lineWidth = i === 1 ? 3.5 : 2.2;
          ctx.beginPath();
          ctx.arc(10, 0, 32 + i * 8, -0.9 + prog * 0.35, 0.9 + prog * 0.2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawProjectiles(ctx, game) {
      for (let i = 0; i < game.projectiles.length; i++) {
        const pr = game.projectiles[i];
        ctx.save();
        if (pr.kind === 'missile') {
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.translate(pr.x, pr.y);
          ctx.rotate(ang);
          // Exhaust flame
          ctx.fillStyle = '#ffae42';
          ctx.beginPath();
          ctx.moveTo(-14, -5);
          ctx.lineTo(-26 - Math.random() * 8, 0);
          ctx.lineTo(-14, 5);
          ctx.closePath();
          ctx.fill();
          // Rocket body
          ctx.fillStyle = '#4e6e44';
          ctx.strokeStyle = '#1b2917';
          ctx.lineWidth = 2;
          roundRect(ctx, -14, -6, 22, 12, 3);
          ctx.fill();
          ctx.stroke();
          // Red warhead nose cone
          ctx.fillStyle = '#ff3838';
          ctx.beginPath();
          ctx.moveTo(8, -6);
          ctx.lineTo(17, 0);
          ctx.lineTo(8, 6);
          ctx.closePath();
          ctx.fill();
        } else if (pr.kind === 'spiderWeb') {
          if (pr.originX !== undefined) {
            ctx.strokeStyle = 'rgba(240, 248, 255, 0.35)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(pr.originX, pr.originY);
            ctx.lineTo(pr.x, pr.y);
            ctx.stroke();
          }
          drawSpiderWeb(ctx, pr.x, pr.y, pr.r + 3, 0.96);
        } else if (pr.kind === 'pillowWave') {
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 14;
          ctx.fillStyle = 'rgba(255, 252, 242, 0.92)';
          ctx.strokeStyle = '#8db4d9';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(pr.x, pr.y, pr.r + 6, pr.r - 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawParticlesAndTexts(ctx, game) {
      for (let i = 0; i < game.particles.length; i++) {
        const pt = game.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        if (pt.feather) {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.life * 8);
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 2.2, pt.size * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = 0; i < game.texts.length; i++) {
        const tx = game.texts[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, tx.life / (tx.maxLife * 0.4));
        ctx.font = `900 ${tx.size}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(10, 6, 18, 0.85)';
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
        ctx.restore();
      }
    }

    _drawHeart(ctx, cx, cy, r, filled, color) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, r * 0.85);
      ctx.bezierCurveTo(-r * 1.3, r * 0.1, -r * 1.2, -r * 0.9, 0, -r * 0.25);
      ctx.bezierCurveTo(r * 1.2, -r * 0.9, r * 1.3, r * 0.1, 0, r * 0.85);
      ctx.closePath();
      ctx.fillStyle = filled ? (color || '#ff4762') : 'rgba(255,255,255,0.16)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = filled ? '#5e0a1a' : 'rgba(255,255,255,0.35)';
      ctx.stroke();
      ctx.restore();
    }

    _drawHUD(ctx, game) {
      const p = game.player;
      ctx.save();

      // Top-left panel
      ctx.fillStyle = 'rgba(12, 8, 20, 0.72)';
      roundRect(ctx, 12, 10, Math.max(255, p.maxHp * 21 + 26), 72, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 174, 66, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (let i = 0; i < p.maxHp; i++) {
        this._drawHeart(ctx, 28 + i * 20, 27, 7.8, i < p.hp, '#ff4762');
      }

      const dodgeReady = p.dodgeCd <= 0;
      const chips = [
        { label: dodgeReady ? 'Esquiva OK' : 'Esquiva...', on: dodgeReady, color: '#78f7ff' },
        { label: 'Agarrar Parede', on: p.abilities.wallCling, color: '#9cf587' },
        { label: 'Garras+', on: p.abilities.sharpClaws, color: '#ffae42' }
      ];
      let cx = 20;
      ctx.textAlign = 'left';
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      chips.forEach((ch) => {
        const w = ctx.measureText(ch.label).width + 14;
        ctx.fillStyle = ch.on ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.04)';
        roundRect(ctx, cx, 47, w, 20, 6);
        ctx.fill();
        ctx.strokeStyle = ch.on ? ch.color : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = ch.on ? ch.color : 'rgba(255,255,255,0.32)';
        ctx.fillText(ch.label, cx + 7, 61);
        cx += w + 6;
      });

      // Room Title pill
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const roomLabel = game.room.title.toUpperCase();
      const rw = ctx.measureText(roomLabel).width + 26;
      ctx.fillStyle = 'rgba(12, 8, 20, 0.72)';
      roundRect(ctx, W * 0.5 - rw * 0.5, 10, rw, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#ffcf70';
      ctx.fillText(roomLabel, W * 0.5, 28);

      // Minimap
      this._drawMinimap(ctx, game, W - 154, 10, 142, 62);

      // Boss HP Bar tucked cleanly inside bottom stone floor margin (3 Phase ticks!)
      if (game.room.isBossRoom && game.boss && game.boss.isActive) {
        const b = game.boss;
        const bw = 580;
        const bx = (W - bw) * 0.5;
        const by = 512;
        ctx.fillStyle = 'rgba(16, 6, 12, 0.92)';
        roundRect(ctx, bx - 12, by - 25, bw + 24, 44, 10);
        ctx.fill();
        ctx.strokeStyle = b.phase === 3 ? '#ff3b30' : (b.phase === 2 ? '#ffffff' : '#ff9f2e');
        ctx.lineWidth = 2;
        ctx.stroke();

        const phaseText = b.phase === 1
          ? 'FASE 1: SOCOS RÁPIDOS'
          : (b.phase === 2 ? 'FASE 2: PANO LOUCO (ESQUIVA PRECISA!)' : 'FASE 3: TEIA + TRAVESSEIRADA + CHUTE + MÍSSIL!');
        ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = b.phase === 3 ? '#ff7078' : (b.phase === 2 ? '#ffffff' : '#ffb85c');
        ctx.fillText(`${b.name} — ${phaseText}`, bx, by - 9);

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        roundRect(ctx, bx, by - 1, bw, 13, 6);
        ctx.fill();

        const ratio = Math.max(0, b.hp / b.maxHp);
        const bg = ctx.createLinearGradient(bx, by, bx + bw, by);
        bg.addColorStop(0, '#a80c1c');
        bg.addColorStop(0.5, '#ff3b30');
        bg.addColorStop(1, '#ff9f2e');
        ctx.fillStyle = bg;
        roundRect(ctx, bx, by - 1, bw * ratio, 13, 6);
        ctx.fill();

        // Phase 2 (66.7%) & Phase 3 (33.3%) divider ticks!
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + bw * (1 / 3) - 1, by - 3, 2, 17);
        ctx.fillRect(bx + bw * (2 / 3) - 1, by - 3, 2, 17);
      }

      if (game.banner && game.banner.timer > 0) {
        const a = Math.min(1, game.banner.timer * 2.2);
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(12, 6, 18, 0.88)';
        roundRect(ctx, W * 0.5 - 295, 92, 590, 74, 14);
        ctx.fill();
        ctx.strokeStyle = game.banner.color || '#ffae42';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = game.banner.color || '#ffae42';
        ctx.fillText(game.banner.title, W * 0.5, 124);
        ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = '#f5f0ff';
        ctx.fillText(game.banner.subtitle, W * 0.5, 150);
      }

      ctx.restore();
    }

    _drawMinimap(ctx, game, x, y, w, h) {
      ctx.save();
      ctx.fillStyle = 'rgba(12, 8, 20, 0.75)';
      roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 174, 66, 0.30)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const cw = 22;
      const ch = 18;
      const padX = x + 12;
      const padY = y + 12;
      Object.values(game.rooms).forEach((rm) => {
        const visited = game.visitedRooms.has(rm.id);
        const isCur = game.room.id === rm.id;
        if (!visited && !rm.isBossRoom) return;
        const rx = padX + rm.gx * (cw + 4);
        const ry = padY + rm.gy * (ch + 5);
        ctx.fillStyle = rm.isBossRoom
          ? (isCur ? '#ff3b30' : 'rgba(255, 130, 50, 0.5)')
          : (isCur ? '#78f7ff' : 'rgba(200, 190, 225, 0.45)');
        roundRect(ctx, rx, ry, cw, ch, 3);
        ctx.fill();
        if (isCur) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        if (rm.isBossRoom) {
          ctx.font = '900 10px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#1d0507';
          ctx.fillText('B', rx + cw * 0.5, ry + 13);
        }
      });
      ctx.restore();
    }

    _drawButton(ctx, id, x, y, w, h, label, primary, hovered) {
      this.uiButtons.push({ id, x, y, w, h });
      ctx.save();
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      if (primary) {
        grad.addColorStop(0, hovered ? '#ffc857' : '#ff9f2e');
        grad.addColorStop(1, hovered ? '#e85d1a' : '#d64515');
      } else {
        grad.addColorStop(0, hovered ? 'rgba(92, 56, 72, 0.92)' : 'rgba(54, 34, 46, 0.88)');
        grad.addColorStop(1, hovered ? 'rgba(64, 36, 52, 0.92)' : 'rgba(34, 20, 30, 0.88)');
      }
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = primary ? '#fff0bd' : (hovered ? '#ffae42' : 'rgba(255,255,255,0.28)');
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = primary ? '900 17px "Segoe UI", system-ui, sans-serif' : '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = primary ? '#1f0902' : '#f8f2ff';
      ctx.fillText(label, x + w * 0.5, y + h * 0.62);
      ctx.restore();
    }

    _drawTitle(ctx, game) {
      const t = game.time;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#170c14');
      grad.addColorStop(0.55, '#331419');
      grad.addColorStop(1, '#12080d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Capivara hero on the left!
      ctx.save();
      ctx.translate(165, 348);
      ctx.scale(2.5, 2.5);
      drawCapivara(ctx, -17, -16, 34, 32, { facing: 1, anim: t });
      ctx.restore();

      // Red Cyclops Orange Juice Boss preview on the right!
      const previewBoss = {
        state: 'idle',
        phase: 1,
        centerX: 802,
        centerY: 325,
        x: 750,
        y: 259,
        w: 104,
        h: 132,
        facing: -1,
        animTime: t,
        hurtFlash: 0,
        calloutTimer: 0,
        eyeTargetX: 180,
        eyeTargetY: 340,
        punchFlash: 0,
        punchSide: 1,
        clothActive: false,
        clothWarn: 0,
        clothWhipTimer: 0,
        pillowSwing: 0,
        kickTimer: 0,
        rocketAimTimer: 0
      };
      drawBoss(ctx, previewBoss);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 48px "Segoe UI", system-ui, sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#1f0709';
      ctx.strokeText('CAPIVARA METROIDVANIA', W * 0.5, 96);
      const tg = ctx.createLinearGradient(0, 48, 0, 100);
      tg.addColorStop(0, '#fff3b0');
      tg.addColorStop(0.5, '#ff9f2e');
      tg.addColorStop(1, '#ff3b30');
      ctx.fillStyle = tg;
      ctx.fillText('CAPIVARA METROIDVANIA', W * 0.5, 96);

      ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffd59e';
      ctx.fillText('ZÉ COGUMELO • REI DO XADREZ • SUPER MANGA • BOSS: COPO DE SUCO CICLOPE (3 FASES!)', W * 0.5, 138);

      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#e8dfef';
      ctx.fillText('5 Salas de Aventura • Desbloqueie AGARRAR NAS PAREDES • Esquiva Precisa contra o Pano Louco!', W * 0.5, 168);
      ctx.restore();

      const mx = game.mouseX;
      const my = game.mouseY;
      const hit = (x, y, w, h) => mx >= x && mx <= x + w && my >= y && my <= y + h;

      this._drawButton(ctx, 'start_adventure', W * 0.5 - 175, 224, 350, 52, 'JOGAR AVENTURA (FASE 1 — 5 SALAS)', true, hit(W * 0.5 - 175, 224, 350, 52));
      this._drawButton(ctx, 'start_boss', W * 0.5 - 175, 290, 350, 44, 'IR DIRETO PRO BOSS (COPO DE SUCO)', false, hit(W * 0.5 - 175, 290, 350, 44));
      this._drawButton(
        ctx,
        'toggle_easy',
        W * 0.5 - 175,
        348,
        350,
        40,
        `Dificuldade: ${game.easyMode ? 'FÁCIL (12 Corações)' : 'NORMAL (7 Corações)'}`,
        false,
        hit(W * 0.5 - 175, 348, 350, 40)
      );

      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(245, 232, 232, 0.72)';
      ctx.fillText('Aperte ENTER / ESPAÇO ou clique para começar!', W * 0.5, 424);
    }

    _drawPauseOrMap(ctx, game) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 5, 12, 0.84)';
      ctx.fillRect(0, 0, W, H);

      const pw = 660;
      const ph = 380;
      const px = (W - pw) * 0.5;
      const py = (H - ph) * 0.5;
      ctx.fillStyle = '#1f121b';
      roundRect(ctx, px, py, pw, ph, 16);
      ctx.fill();
      ctx.strokeStyle = '#ffae42';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffae42';
      ctx.fillText(game.mode === 'map' ? 'MAPA DA FASE 1' : 'JOGO PAUSADO', W * 0.5, py + 44);

      const mapX = px + 36;
      const mapY = py + 84;
      const cw = 110;
      const ch = 72;
      const gap = 9;

      Object.values(game.rooms).forEach((rm) => {
        const visited = game.visitedRooms.has(rm.id);
        const isCur = game.room.id === rm.id;
        const rx = mapX + rm.gx * (cw + gap);
        const ry = mapY + rm.gy * (ch + gap);

        ctx.fillStyle = isCur
          ? '#245c6e'
          : (rm.isBossRoom ? 'rgba(145, 28, 32, 0.88)' : (visited ? '#3b2434' : 'rgba(255,255,255,0.06)'));
        roundRect(ctx, rx, ry, cw, ch, 8);
        ctx.fill();
        ctx.strokeStyle = isCur ? '#78f7ff' : (rm.isBossRoom ? '#ffae42' : 'rgba(255,255,255,0.22)');
        ctx.lineWidth = isCur ? 2.5 : 1.3;
        ctx.stroke();

        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = visited || rm.isBossRoom ? '#fff6f0' : 'rgba(255,255,255,0.3)';
        const label = visited || rm.isBossRoom ? rm.title : '???';
        ctx.fillText(label.length > 16 ? label.slice(0, 15) + '…' : label, rx + cw * 0.5, ry + 34);
        if (isCur) {
          ctx.fillStyle = '#78f7ff';
          ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('CAPIVARA AQUI', rx + cw * 0.5, ry + 54);
        } else if (rm.isBossRoom) {
          ctx.fillStyle = '#ffcf5c';
          ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('BOSS 3 FASES', rx + cw * 0.5, ry + 54);
        }
      });

      const mx = game.mouseX;
      const my = game.mouseY;
      const hit = (x, y, w, h) => mx >= x && mx <= x + w && my >= y && my <= y + h;
      const by = py + ph - 66;
      this._drawButton(ctx, 'resume', px + 36, by, 140, 42, 'CONTINUAR', true, hit(px + 36, by, 140, 42));
      this._drawButton(ctx, 'mute', px + 190, by, 140, 42, CV.Audio.muted ? 'SOM: MUDO' : 'SOM: LIGADO', false, hit(px + 190, by, 140, 42));
      this._drawButton(ctx, 'respawn', px + 344, by, 140, 42, 'CHECKPOINT', false, hit(px + 344, by, 140, 42));
      this._drawButton(ctx, 'title', px + 498, by, 126, 42, 'MENU INICIAL', false, hit(px + 498, by, 126, 42));
      ctx.restore();
    }

    _drawVictory(ctx, game) {
      const t = game.time;
      ctx.save();
      ctx.fillStyle = 'rgba(14, 6, 12, 0.86)';
      ctx.fillRect(0, 0, W, H);

      const g = ctx.createRadialGradient(W * 0.5, 225, 16, W * 0.5, 225, 220);
      g.addColorStop(0, 'rgba(255, 174, 66, 0.42)');
      g.addColorStop(1, 'rgba(255, 174, 66, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(W * 0.5, 225, 220, 0, Math.PI * 2);
      ctx.fill();

      // Triumphant Capivara celebrating!
      ctx.save();
      ctx.translate(W * 0.5, 232 + Math.sin(t * 5) * 6);
      ctx.scale(2.8, 2.8);
      drawCapivara(ctx, -17, -16, 34, 32, { facing: 1, anim: t * 1.5 });
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.font = '900 40px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffcf5c';
      ctx.fillText('VITÓRIA DA CAPIVARA!', W * 0.5, 86);

      ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#fff4eb';
      ctx.fillText('O Copo de Suco de Laranja Ciclope (3 Fases) foi derrotado! Fase 1 completa!', W * 0.5, 122);

      const secs = Math.floor(game.playTime);
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      roundRect(ctx, W * 0.5 - 275, 314, 550, 56, 12);
      ctx.fill();
      ctx.font = '800 14.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffd580';
      ctx.fillText(`TEMPO: ${mm}:${ss}   •   ESQUIVAS PERFEITAS: ${game.perfectDodges}   •   GOLPES SOFRIDOS: ${game.hitsTaken}`, W * 0.5, 347);

      const mx = game.mouseX;
      const my = game.mouseY;
      const hit = (x, y, w, h) => mx >= x && mx <= x + w && my >= y && my <= y + h;
      this._drawButton(ctx, 'start_adventure', W * 0.5 - 245, 396, 235, 48, 'JOGAR DE NOVO', true, hit(W * 0.5 - 245, 396, 235, 48));
      this._drawButton(ctx, 'start_boss', W * 0.5 + 10, 396, 235, 48, 'REVANCHE NO BOSS', false, hit(W * 0.5 + 10, 396, 235, 48));
      ctx.restore();
    }
  }

  CV.Renderer = Renderer;
  CV.drawBoss = drawBoss;
})(window.CV = window.CV || {});
