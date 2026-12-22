(function (GV) {
  'use strict';

  const TILE = GV.TILE;
  const W = GV.VIEW_W;
  const H = GV.VIEW_H;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBananaShape(ctx, x, y, scale, rot, golden) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(scale || 1, scale || 1);

    if (golden) {
      ctx.shadowColor = '#ffe44d';
      ctx.shadowBlur = 18;
    }

    // Curved banana crescent
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.bezierCurveTo(-18, 6, -4, 18, 16, 12);
    ctx.bezierCurveTo(6, 8, -4, 0, -6, -15);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-16, -16, 16, 16);
    if (golden) {
      grad.addColorStop(0, '#fff7a8');
      grad.addColorStop(0.45, '#ffd93b');
      grad.addColorStop(1, '#e89b00');
    } else {
      grad.addColorStop(0, '#fff176');
      grad.addColorStop(0.55, '#ffd52e');
      grad.addColorStop(1, '#d99600');
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#734500';
    ctx.stroke();

    // Specular highlight
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.quadraticCurveTo(-8, 6, 6, 9);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Stem & tip
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#5c3b16';
    ctx.fillRect(-13, -18, 6, 5);
    ctx.beginPath();
    ctx.arc(16, 12, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawSpiderWebGraphic(ctx, x, y, radius, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha !== undefined ? alpha : 0.9;
    ctx.strokeStyle = '#eef8ff';
    ctx.lineWidth = 1.6;
    const spokes = 8;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      ctx.stroke();
    }
    for (let ring = 0.35; ring <= 1.0; ring += 0.32) {
      ctx.beginPath();
      for (let i = 0; i <= spokes; i++) {
        const a = (i / spokes) * Math.PI * 2;
        const px = Math.cos(a) * radius * ring;
        const py = Math.sin(a) * radius * ring;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGarfo(ctx, x, y, w, h, opts) {
    opts = opts || {};
    const facing = opts.facing || 1;
    const anim = opts.anim || 0;
    const moving = opts.moving || false;
    const grounded = opts.grounded !== undefined ? opts.grounded : true;
    const squashX = opts.squashX || 1;
    const squashY = opts.squashY || 1;
    const spin = opts.spin || 0;
    const sharp = opts.sharp || false;
    const hurtFlash = opts.hurtFlash || 0;
    const webbed = opts.webbed || false;
    const webShake = opts.webShake || 0;
    const alpha = opts.alpha !== undefined ? opts.alpha : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = x + w * 0.5 + (webShake > 0 ? Math.sin(anim * 70) * 3 : 0);
    const footY = y + h;
    ctx.translate(cx, footY);

    if (spin > 0) {
      ctx.translate(0, -h * 0.5);
      ctx.rotate(facing * spin * Math.PI * 8);
      ctx.translate(0, h * 0.5);
    }

    const lean = moving ? facing * 0.11 : 0;
    ctx.rotate(lean);
    ctx.scale(facing * squashX, squashY);

    const bob = moving && grounded ? Math.abs(Math.sin(anim * 14)) * 3 : Math.sin(anim * 3.5) * 1.2;

    // Flowing red hero scarf behind handle!
    ctx.save();
    const scarfWave = Math.sin(anim * 12) * 4;
    ctx.beginPath();
    ctx.moveTo(-2, -20 - bob);
    ctx.quadraticCurveTo(-15, -22 - bob + scarfWave, -24, -15 - bob + scarfWave * 1.4);
    ctx.lineTo(-21, -10 - bob + scarfWave * 1.2);
    ctx.quadraticCurveTo(-12, -16 - bob + scarfWave * 0.5, -2, -15 - bob);
    ctx.closePath();
    ctx.fillStyle = '#e8384f';
    ctx.fill();
    ctx.restore();

    // Little animated metallic feet/bounce base
    const legStride = moving && grounded ? Math.sin(anim * 16) * 4.5 : 0;
    ctx.fillStyle = '#8fa3b8';
    ctx.beginPath();
    ctx.ellipse(-3 + legStride, -2, 3.5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(3 - legStride, -2, 3.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Metallic gradient for the FORK body!
    const metalGrad = ctx.createLinearGradient(-10, -44, 10, -4);
    if (hurtFlash > 0) {
      metalGrad.addColorStop(0, '#ffffff');
      metalGrad.addColorStop(1, '#ff99a8');
    } else if (sharp) {
      metalGrad.addColorStop(0, '#fffce0');
      metalGrad.addColorStop(0.4, '#e6eef8');
      metalGrad.addColorStop(0.75, '#b8cbe0');
      metalGrad.addColorStop(1, '#ffd466');
    } else {
      metalGrad.addColorStop(0, '#ffffff');
      metalGrad.addColorStop(0.45, '#d5e2f0');
      metalGrad.addColorStop(0.85, '#96adc4');
      metalGrad.addColorStop(1, '#6d8299');
    }

    ctx.fillStyle = metalGrad;
    ctx.strokeStyle = '#243142';
    ctx.lineWidth = 1.8;

    // Fork handle (tapered bottom)
    ctx.beginPath();
    ctx.moveTo(-4, -3 - bob);
    ctx.lineTo(-3, -24 - bob);
    ctx.lineTo(3, -24 - bob);
    ctx.lineTo(4, -3 - bob);
    ctx.quadraticCurveTo(0, -1 - bob, -4, -3 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fork shoulders / head (where the eyes live!)
    roundRect(ctx, -10.5, -34 - bob, 21, 13, 5);
    ctx.fill();
    ctx.stroke();

    // 4 gleaming silver prongs pointing up!
    const prongXs = [-9, -3.6, 1.8, 7.2];
    for (let i = 0; i < 4; i++) {
      const px = prongXs[i];
      ctx.beginPath();
      ctx.moveTo(px, -33 - bob);
      ctx.lineTo(px + 0.5, -45 - bob);
      ctx.lineTo(px + 2.4, -45 - bob);
      ctx.lineTo(px + 2.8, -33 - bob);
      ctx.closePath();
      ctx.fillStyle = sharp ? '#fff4b3' : '#f2f7fc';
      ctx.fill();
      ctx.stroke();
    }

    // Specular shine stripe
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-1.5, -21 - bob, 2.2, 14);

    // Expressive hero eyes on the fork head!
    const blink = (Math.floor(anim * 0.7) % 5 === 0) && ((anim * 0.7) % 1 > 0.94);
    ctx.fillStyle = '#141b29';
    if (blink) {
      ctx.fillRect(0.5, -29 - bob, 4, 1.5);
      ctx.fillRect(6, -29 - bob, 4, 1.5);
    } else {
      // Determined eyes looking forward
      ctx.beginPath();
      ctx.ellipse(2.5, -28.5 - bob, 2.2, 2.9, 0, 0, Math.PI * 2);
      ctx.ellipse(7.8, -28.5 - bob, 2.1, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      // White eye sparkles
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2.7, -30.2 - bob, 1.4, 1.5);
      ctx.fillRect(8.0, -30.2 - bob, 1.4, 1.5);
    }

    // Red scarf collar around neck
    ctx.fillStyle = '#e8384f';
    roundRect(ctx, -5.5, -23.5 - bob, 11, 4.2, 2);
    ctx.fill();

    // If tangled in Spider-Man web, draw crisscrossing silk over Garfo!
    if (webbed) {
      ctx.strokeStyle = 'rgba(245, 252, 255, 0.95)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-13, -38 - bob); ctx.lineTo(13, -10 - bob);
      ctx.moveTo(13, -38 - bob); ctx.lineTo(-13, -10 - bob);
      ctx.moveTo(-14, -24 - bob); ctx.lineTo(14, -24 - bob);
      ctx.moveTo(-12, -16 - bob); ctx.lineTo(12, -32 - bob);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBoss(ctx, boss) {
    if (boss.state === 'dormant') return;

    // Ceiling spider-web line during intro or Spider-Man web swing!
    if (boss.state === 'intro') {
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 248, 255, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(boss.centerX, 60);
      ctx.lineTo(boss.centerX, boss.y + 18);
      ctx.stroke();
      ctx.restore();
    } else if (boss.state === 'web_swing' && boss.subStep === 1) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#bfe8ff';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(boss.webAnchorX, boss.webAnchorY);
      ctx.lineTo(boss.centerX + boss.facing * 24, boss.y + 20);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    const cx = boss.centerX;
    const cy = boss.centerY;
    ctx.translate(cx, cy);

    // Phase 2 raging crimson-gold aura!
    if (boss.phase === 2 && boss.state !== 'defeated') {
      const pulse = 1 + Math.sin(boss.animTime * 14) * 0.08;
      const auraGrad = ctx.createRadialGradient(0, 0, 18, 0, 0, 72 * pulse);
      auraGrad.addColorStop(0, 'rgba(255, 50, 50, 0.45)');
      auraGrad.addColorStop(0.6, 'rgba(255, 190, 40, 0.25)');
      auraGrad.addColorStop(1, 'rgba(255, 40, 40, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 72 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Defeated comic slumped pose with spinning stars!
    if (boss.state === 'defeated') {
      ctx.save();
      ctx.translate(0, -14);
      // Drooping spider legs
      ctx.strokeStyle = '#26142e';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s * 24, 0);
        ctx.lineTo(s * 48, 8);
        ctx.lineTo(s * 54, 16);
        ctx.stroke();
      });
      ctx.fillStyle = '#33162b';
      ctx.beginPath();
      ctx.ellipse(0, -2, 36, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#140812';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Crooked red bandana
      ctx.fillStyle = '#e62236';
      ctx.fillRect(-26, -18, 52, 6);
      // Dizzy X eyes
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 3;
      [-10, 10].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 5, -8); ctx.lineTo(ex + 5, 2);
        ctx.moveTo(ex + 5, -8); ctx.lineTo(ex - 5, 2);
        ctx.stroke();
      });
      // Spinning stars overhead!
      for (let i = 0; i < 3; i++) {
        const a = boss.animTime * 4 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(a) * 28;
        const sy = -34 + Math.sin(a) * 8;
        ctx.fillStyle = '#ffe552';
        ctx.beginPath();
        ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
      return;
    }

    const crouch = (boss.state === 'red_hadouken' && boss.subStep === 0) ? 10 : 0;
    const bob = Math.sin(boss.animTime * (boss.phase === 2 ? 10 : 6)) * 3.5;
    ctx.translate(0, crouch + bob);
    ctx.scale(boss.facing, 1);

    // 4 articulated spider legs sprouting from Boss's back!
    ctx.strokeStyle = boss.phase === 2 ? '#591026' : '#26142e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const side = i < 2 ? -1 : 1;
      const idx = i % 2;
      const wiggle = Math.sin(boss.animTime * 8 + i * 1.4) * 7;
      const baseY = -14 + idx * 14;
      const kneeX = side * (46 + idx * 10);
      const kneeY = -34 + idx * 18 + wiggle;
      const tipX = side * (62 + idx * 8);
      const tipY = 12 + idx * 16 + wiggle * 0.5;

      ctx.beginPath();
      ctx.moveTo(side * 16, baseY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Crimson claw tip
      ctx.fillStyle = '#ff384c';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main muscular Spider-Gorilla body
    const bodyGrad = ctx.createLinearGradient(-34, -44, 34, 46);
    if (boss.hurtFlash > 0) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(1, '#ff9aa8');
    } else if (boss.phase === 2) {
      bodyGrad.addColorStop(0, '#6b1227');
      bodyGrad.addColorStop(0.55, '#3b091b');
      bodyGrad.addColorStop(1, '#1d050e');
    } else {
      bodyGrad.addColorStop(0, '#46214f');
      bodyGrad.addColorStop(0.55, '#2b1236');
      bodyGrad.addColorStop(1, '#180921');
    }

    // Legs / feet
    ctx.fillStyle = '#1e0b26';
    roundRect(ctx, -26, 26, 20, 22, 7);
    ctx.fill();
    roundRect(ctx, 6, 26, 20, 22, 7);
    ctx.fill();

    // Torso
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = boss.phase === 2 ? '#ffaa33' : '#120617';
    ctx.lineWidth = 3;
    roundRect(ctx, -34, -26, 68, 58, 20);
    ctx.fill();
    ctx.stroke();

    // Chest armor emblem (Golden Banana Spider crest!)
    ctx.fillStyle = boss.phase === 2 ? '#ff4444' : '#d49a2a';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(13, 4);
    ctx.lineTo(0, 18);
    ctx.lineTo(-13, 4);
    ctx.closePath();
    ctx.fill();
    drawBananaShape(ctx, 1, 4, 0.45, 0.25, boss.phase === 2);

    // Head
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(4, -32, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Martial Arts Red Headband (for the Hadouken!)
    ctx.fillStyle = '#e62236';
    ctx.fillRect(-20, -45, 48, 8);
    // Fluttering bandana tails
    const tailWave = Math.sin(boss.animTime * 14) * 6;
    ctx.beginPath();
    ctx.moveTo(-20, -43);
    ctx.quadraticCurveTo(-36, -46 + tailWave, -48, -36 + tailWave);
    ctx.lineTo(-45, -31 + tailWave);
    ctx.quadraticCurveTo(-34, -39 + tailWave, -20, -37);
    ctx.closePath();
    ctx.fill();

    // Menacing glowing eyes (4 spider-gorilla eyes!)
    const eyeGlow = boss.state === 'red_hadouken' ? '#ff1e2d' : (boss.phase === 2 ? '#ffdd33' : '#ff3d4d');
    ctx.fillStyle = eyeGlow;
    ctx.shadowColor = eyeGlow;
    ctx.shadowBlur = 10;
    // Main fierce eyes
    ctx.beginPath();
    ctx.moveTo(0, -35); ctx.lineTo(10, -32); ctx.lineTo(2, -29); ctx.closePath();
    ctx.moveTo(14, -32); ctx.lineTo(23, -35); ctx.lineTo(21, -29); ctx.closePath();
    ctx.fill();
    // Upper tiny spider eyes
    ctx.beginPath();
    ctx.arc(6, -38, 2.2, 0, Math.PI * 2);
    ctx.arc(17, -38, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Grinning fanged mouth
    ctx.fillStyle = '#14040a';
    roundRect(ctx, 2, -23, 20, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(5, -23); ctx.lineTo(8, -18); ctx.lineTo(10, -23);
    ctx.moveTo(14, -23); ctx.lineTo(16, -18); ctx.lineTo(19, -23);
    ctx.fill();

    // Arms posed dynamically per attack!
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#120617';
    ctx.lineWidth = 2.5;
    if (boss.state === 'red_hadouken' && boss.subStep === 0) {
      // Iconic cupped Hadouken charging stance behind hip!
      roundRect(ctx, -34, -6, 22, 16, 7); ctx.fill(); ctx.stroke();
      roundRect(ctx, -28, 6, 22, 16, 7); ctx.fill(); ctx.stroke();
      // Crackling SINISTER RED HADOUKEN SPHERE between hands!
      const cr = 12 + boss.chargeRatio * 24;
      const hx = -20;
      const hy = 8;
      const hGrad = ctx.createRadialGradient(hx, hy, 2, hx, hy, cr * 1.5);
      hGrad.addColorStop(0, '#fff0e6');
      hGrad.addColorStop(0.35, '#ff1a2a');
      hGrad.addColorStop(0.75, '#8f0018');
      hGrad.addColorStop(1, 'rgba(80, 0, 12, 0)');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.arc(hx, hy, cr * 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Crackling crimson lightning rings
      ctx.strokeStyle = '#ff5266';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const a = boss.animTime * 16 + k * 1.6;
        ctx.beginPath();
        ctx.arc(hx, hy, cr * (0.7 + (k % 2) * 0.4), a, a + 1.1);
        ctx.stroke();
      }
    } else if (boss.state === 'red_hadouken' && boss.subStep >= 1) {
      // Thrust both palms forward!
      roundRect(ctx, 20, -8, 28, 16, 7); ctx.fill(); ctx.stroke();
      roundRect(ctx, 20, 6, 28, 16, 7); ctx.fill(); ctx.stroke();
    } else if (boss.state === 'web_shoot') {
      // Spider-Man wrist thrust!
      roundRect(ctx, 20, -10, 30, 14, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(50, -3, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (boss.state === 'banana_flurry') {
      // Wielding COLOSSAL GOLDEN BANANA CLUB!
      const swingAng = boss.bananaClubSwing > 0 ? 1.15 : -1.15;
      ctx.save();
      ctx.translate(22, -6);
      ctx.rotate(swingAng);
      drawBananaShape(ctx, 32, -16, 2.35, -0.5, true);
      if (boss.bananaClubSwing > 0) {
        // Massive golden slash smear!
        ctx.strokeStyle = 'rgba(255, 234, 82, 0.85)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(0, 0, 66, -1.6, 0.3);
        ctx.stroke();
      }
      ctx.restore();
      roundRect(ctx, 16, -12, 22, 16, 7); ctx.fill(); ctx.stroke();
    } else {
      // Normal muscular fists + big_shots orb overhead
      roundRect(ctx, -44, -8, 18, 26, 8); ctx.fill(); ctx.stroke();
      roundRect(ctx, 26, -8, 18, 26, 8); ctx.fill(); ctx.stroke();
      if (boss.state === 'big_shots' && boss.chargeRatio > 0) {
        const br = 8 + boss.chargeRatio * 18;
        ctx.fillStyle = '#d46bff';
        ctx.shadowColor = '#e68aff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(38, -24, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    ctx.restore();

    // Floating Boss Attack Callout above his head!
    if (boss.calloutTimer > 0 && boss.callout) {
      ctx.save();
      ctx.font = '900 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, boss.calloutTimer * 2.5);
      const tx = Math.max(120, Math.min(W - 120, boss.centerX));
      const ty = Math.max(82, boss.y - 22);
      ctx.fillStyle = 'rgba(10, 4, 16, 0.72)';
      const tw = ctx.measureText(boss.callout).width + 20;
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
      this.bgStars = [];
      for (let i = 0; i < 42; i++) {
        this.bgStars.push({
          x: Math.random() * W,
          y: Math.random() * H,
          s: 1 + Math.random() * 2.5,
          sp: 12 + Math.random() * 28,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.uiButtons = [];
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
      const zone = GV.ZONES[room.zone];

      // 1. Background & parallax zone scenery
      this._drawBackground(ctx, game, room, zone);

      // 2. World space transform with camera + screen shake
      ctx.save();
      const sx = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake * 1.4 : 0;
      const sy = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake * 1.4 : 0;
      ctx.translate(-Math.round(game.camX) + sx, -Math.round(game.camY) + sy);

      // 3. Room tiles (walls, platforms, spikes, thick spider webs, boss gate)
      this._drawTiles(ctx, room, zone, game.time);

      // 4. Signs, checkpoints, pickups, drops
      this._drawRoomObjects(ctx, game, room);

      // 5. Sticky floor spider-web patches
      this._drawWebPatches(ctx, game);

      // 6. Phase 2 Falling Banana Warning Beams!
      this._drawBananaWarnings(ctx, game);

      // 7. Enemies
      game.enemies.forEach((e) => {
        if (!e.dead) this._drawEnemy(ctx, e);
      });

      // 8. Boss & Golden Banana Reward
      if (room.isBossRoom && game.boss) {
        drawBoss(ctx, game.boss);
        if (game.boss.goldenBanana && !game.boss.goldenBanana.collected) {
          this._drawGoldenBananaReward(ctx, game.boss.goldenBanana, game.time);
        }
      }

      // 9. Garfo Dash Ghosts + Hero + 4-Prong Slash Arc
      this._drawPlayer(ctx, game.player);

      // 10. Projectiles (Small shots, Big shots, SINISTER RED HADOUKEN, Spider Webs, Spinning Bananas!)
      this._drawProjectiles(ctx, game);

      // 11. Particles & floating combat texts
      this._drawParticlesAndTexts(ctx, game);

      ctx.restore();

      // 12. HUD (Hearts, Abilities, Minimap, Boss HP Bar, Banners)
      this._drawHUD(ctx, game);

      // 13. Overlays (Pause/Map or Victory!)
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

      if (room.zone === 'boss' || room.zone === 'throne') {
        // Grand arched stained-glass GOLDEN BANANA window in Boss Throne!
        ctx.fillStyle = 'rgba(255, 200, 70, 0.07)';
        ctx.beginPath();
        ctx.arc(W * 0.5, 210, 125, Math.PI, 0);
        ctx.lineTo(W * 0.5 + 125, 420);
        ctx.lineTo(W * 0.5 - 125, 420);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 210, 80, 0.22)';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Subtle stained glass banana silhouette in background
        ctx.save();
        ctx.globalAlpha = 0.22;
        drawBananaShape(ctx, W * 0.5, 245, 3.2, 0.15, true);
        ctx.restore();

        // Giant decorative spider webs in the upper corners of the Throne!
        drawSpiderWebGraphic(ctx, 84, 86, 86, 0.22);
        drawSpiderWebGraphic(ctx, W - 84, 86, 86, 0.22);
      } else if (room.zone === 'fridge') {
        // Frosty translucent shelf bars & icicles
        ctx.fillStyle = 'rgba(130, 215, 255, 0.07)';
        for (let y = 110; y < H; y += 130) {
          ctx.fillRect(0, y, W, 14);
        }
        for (let i = 0; i < 14; i++) {
          const ix = ((i * 85 - px * 0.4) % (W + 80) + W + 80) % (W + 80) - 40;
          ctx.beginPath();
          ctx.moveTo(ix, 55);
          ctx.lineTo(ix + 12, 55 + 26 + (i % 3) * 16);
          ctx.lineTo(ix + 24, 55);
          ctx.fill();
        }
      } else {
        // Kitchen / Pantry / Spice brick tiles & hanging utensil silhouettes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        for (let x = -(px % 60); x < W; x += 60) {
          ctx.beginPath();
          ctx.moveTo(x, 0); ctx.lineTo(x, H);
          ctx.stroke();
        }
        for (let y = 0; y < H; y += 45) {
          ctx.beginPath();
          ctx.moveTo(0, y); ctx.lineTo(W, y);
          ctx.stroke();
        }
        // Hanging pans silhouette
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let i = 0; i < 6; i++) {
          const hx = ((i * 190 - px * 0.6) % (W + 160) + W + 160) % (W + 160) - 80;
          ctx.fillRect(hx - 2, 58, 4, 48 + (i % 2) * 18);
          ctx.beginPath();
          ctx.arc(hx, 118 + (i % 2) * 18, 22 + (i % 3) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Ambient drifting dust / snow / embers
      for (let i = 0; i < this.bgStars.length; i++) {
        const s = this.bgStars[i];
        let x, y;
        if (zone.ambient === 'snow') {
          x = (s.x + Math.sin(game.time * 1.4 + s.phase) * 18 + W) % W;
          y = (s.y + game.time * s.sp * 1.2) % H;
          ctx.fillStyle = 'rgba(210, 245, 255, 0.45)';
        } else if (zone.ambient === 'ember') {
          x = (s.x + Math.sin(game.time * 2 + s.phase) * 14 + W) % W;
          y = (H - ((s.y + game.time * s.sp * 1.4) % H));
          ctx.fillStyle = 'rgba(255, 130, 60, 0.5)';
        } else {
          x = (s.x + Math.sin(game.time + s.phase) * 10 + W) % W;
          y = (s.y + Math.cos(game.time * 0.7 + s.phase) * 8 + H) % H;
          ctx.fillStyle = 'rgba(255, 230, 160, 0.25)';
        }
        ctx.beginPath();
        ctx.arc(x, y, s.s, 0, Math.PI * 2);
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
            // Bright top cap if tile above is open
            if (r > 0 && room.grid[r - 1][c] !== '#') {
              ctx.fillStyle = zone.tileTop;
              ctx.fillRect(x, y, TILE, 6);
            }
          } else if (ch === '=') {
            // One-way shelf platform
            ctx.fillStyle = zone.platColor;
            roundRect(ctx, x, y + 1, TILE, 9, 3);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(x + 2, y + 2, TILE - 4, 2.5);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(x + 2, y + 9, TILE - 4, 3);
          } else if (ch === '^') {
            // Spikes / sizzling hazards
            const glow = 0.75 + Math.sin(time * 8 + c) * 0.25;
            ctx.fillStyle = room.zone === 'fridge' ? '#8ce8ff' : `rgba(255, 85, 45, ${glow})`;
            for (let k = 0; k < 2; k++) {
              const bx = x + k * 15;
              ctx.beginPath();
              ctx.moveTo(bx + 1, y + TILE);
              ctx.lineTo(bx + 7.5, y + 7);
              ctx.lineTo(bx + 14, y + TILE);
              ctx.closePath();
              ctx.fill();
            }
          } else if (ch === 'W') {
            // Thick Spider-Web Barrier (breakable with Dash Espetado!)
            ctx.fillStyle = 'rgba(225, 242, 255, 0.22)';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.strokeStyle = 'rgba(245, 252, 255, 0.9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y); ctx.lineTo(x + TILE, y + TILE);
            ctx.moveTo(x + TILE, y); ctx.lineTo(x, y + TILE);
            ctx.moveTo(x + TILE / 2, y); ctx.lineTo(x + TILE / 2, y + TILE);
            ctx.moveTo(x, y + TILE / 2); ctx.lineTo(x + TILE, y + TILE / 2);
            ctx.stroke();
          } else if (ch === 'B' && room.bossLocked) {
            // Locked Crimson Boss Gate!
            ctx.fillStyle = '#5c1428';
            ctx.fillRect(x + 2, y, TILE - 4, TILE);
            ctx.strokeStyle = '#ffd84d';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 4, y + 2, TILE - 8, TILE - 4);
          }
        }
      }
    }

    _drawRoomObjects(ctx, game, room) {
      const t = game.time;

      // In-world friendly hint signs
      room.signs.forEach((s) => {
        const sx = s.col * TILE;
        const sy = (s.row + 1) * TILE;
        // Little wooden signpost
        ctx.fillStyle = '#734b2c';
        ctx.fillRect(sx - 3, sy - 24, 6, 24);
        ctx.fillStyle = '#c99357';
        roundRect(ctx, sx - 14, sy - 34, 28, 16, 3);
        ctx.fill();
        ctx.strokeStyle = '#3b2412';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#3b2412';
        ctx.fillRect(sx - 9, sy - 29, 18, 2);
        ctx.fillRect(sx - 9, sy - 24, 13, 2);

        // Show readable tooltip when Garfo is near!
        const dist = Math.hypot(game.player.centerX - sx, game.player.centerY - (sy - 20));
        if (dist < 115) {
          ctx.save();
          ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(s.text).width + 22;
          const bx = Math.max(room.grid ? 20 : 0, Math.min(room.width - tw - 20, sx - tw / 2));
          const by = sy - 72;
          ctx.fillStyle = 'rgba(14, 10, 24, 0.88)';
          roundRect(ctx, bx, by, tw, 28, 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 216, 77, 0.7)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#fff8dc';
          ctx.fillText(s.text, bx + tw / 2, by + 18);
          ctx.restore();
        }
      });

      // Checkpoints (Cozy glowing Kitchen Stove / Toaster Altar!)
      room.checkpoints.forEach((cp) => {
        const cx = cp.col * TILE;
        const cy = (cp.row + 1) * TILE;
        const active = game.checkpoint.roomId === room.id;
        const glow = 26 + Math.sin(t * 5) * 6;
        const grad = ctx.createRadialGradient(cx, cy - 22, 4, cx, cy - 22, glow + 18);
        grad.addColorStop(0, active ? 'rgba(120, 255, 190, 0.5)' : 'rgba(255, 200, 90, 0.4)');
        grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy - 22, glow + 18, 0, Math.PI * 2);
        ctx.fill();

        // Cozy toaster-hearth pedestal
        ctx.fillStyle = '#8b9eb3';
        roundRect(ctx, cx - 18, cy - 28, 36, 28, 6);
        ctx.fill();
        ctx.strokeStyle = '#253140';
        ctx.lineWidth = 2;
        ctx.stroke();
        // Warm glowing flame / toast slot
        ctx.fillStyle = active ? '#6effc2' : '#ffae42';
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 28);
        ctx.quadraticCurveTo(cx, cy - 48 - Math.sin(t * 9) * 4, cx + 8, cy - 28);
        ctx.fill();

        ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = active ? '#a3ffda' : '#ffe39c';
        ctx.fillText(active ? 'SALVO & CURADO' : 'CHECKPOINT', cx, cy - 52);
      });

      // Pickups (Abilities, Max HP, Sharp Prongs, Heal)
      room.pickups.forEach((p) => {
        if (game.collectedIds.has(p.id)) return;
        const px = p.col * TILE;
        const py = p.row * TILE + Math.sin(t * 4 + px) * 5;

        ctx.save();
        if (p.type === 'doubleJump' || p.type === 'dash' || p.type === 'sharpProngs') {
          const glowColor = p.type === 'doubleJump' ? '#70f3ff' : (p.type === 'dash' ? '#ffd84d' : '#ff914d');
          const g = ctx.createRadialGradient(px, py, 4, px, py, 34);
          g.addColorStop(0, glowColor);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = 0.65;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          // Pedestal diamond emblem
          ctx.fillStyle = glowColor;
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

          // Symbol label
          ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#141021';
          const icon = p.type === 'doubleJump' ? '2x' : (p.type === 'dash' ? '>>' : '⚔');
          ctx.fillText(icon, px, py + 4);

          ctx.fillStyle = '#ffffff';
          ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
          const tag = p.type === 'doubleJump' ? 'PULO DUPLO' : (p.type === 'dash' ? 'DASH ESPETADO' : 'DENTES AFIADOS');
          ctx.fillText(tag, px, py - 24);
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

      // Enemy honey-heart drops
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

    _drawBananaWarnings(ctx, game) {
      game.bananaWarnings.forEach((w) => {
        const pulse = 0.5 + Math.sin(game.time * 28) * 0.5;
        ctx.save();
        ctx.fillStyle = `rgba(255, 215, 50, ${0.14 + pulse * 0.16})`;
        ctx.fillRect(w.x - 18, 60, 36, 420);
        ctx.strokeStyle = `rgba(255, 80, 60, ${0.5 + pulse * 0.5})`;
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w.x, 60);
        ctx.lineTo(w.x, 480);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '900 18px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe552';
        ctx.fillText('!', w.x, 86);
        ctx.restore();
      });
    }

    _drawEnemy(ctx, e) {
      ctx.save();
      const cx = e.centerX;
      const cy = e.centerY;
      ctx.translate(cx, cy);
      if (e.hurtFlash > 0) {
        ctx.scale(1.12, 0.9);
      }

      if (e.type === 'toast') {
        // Angry Toast slice!
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#d69956';
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = 3;
        roundRect(ctx, -14, -15, 28, 30, 7);
        ctx.fill();
        ctx.stroke();
        // Eyes + angry brow
        ctx.fillStyle = '#241008';
        ctx.fillRect(-7, -4, 4, 5);
        ctx.fillRect(3, -4, 4, 5);
        ctx.strokeStyle = '#241008';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-9, -8); ctx.lineTo(-2, -5);
        ctx.moveTo(9, -8); ctx.lineTo(2, -5);
        ctx.stroke();
      } else if (e.type === 'grape') {
        // Bouncing evil purple Grape cluster!
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#8b3fd6';
        ctx.strokeStyle = '#3a1066';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4ad66d';
        ctx.fillRect(-3, -16, 6, 5);
        ctx.fillStyle = '#ffe866';
        ctx.fillRect(-6, -3, 4, 4);
        ctx.fillRect(2, -3, 4, 4);
      } else if (e.type === 'ice') {
        // Frosty Ice Cube enemy!
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#7ae3ff';
        ctx.strokeStyle = '#1b6b94';
        ctx.lineWidth = 2.5;
        roundRect(ctx, -15, -15, 30, 30, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(-10, -10, 7, 14);
        ctx.fillStyle = '#0e2b45';
        ctx.fillRect(-6, -2, 4, 5);
        ctx.fillRect(3, -2, 4, 5);
      } else if (e.type === 'pepper') {
        // Flying spicy Chili Pepper!
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#ff3b30';
        ctx.strokeStyle = '#690909';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 11, 15, e.facing * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Little fiery wings
        const flap = Math.sin(e.timer * 20) * 6;
        ctx.fillStyle = '#ffd046';
        ctx.beginPath();
        ctx.ellipse(-13, -2 + flap * 0.4, 7, 4, -0.4, 0, Math.PI * 2);
        ctx.ellipse(13, -2 + flap * 0.4, 7, 4, 0.4, 0, Math.PI * 2);
        ctx.fill();
        // Eyes
        ctx.fillStyle = '#fff59d';
        ctx.fillRect(-5, -3, 3.5, 4);
        ctx.fillRect(2, -3, 3.5, 4);
      } else if (e.type === 'spider') {
        // Mini Kitchen Spider!
        ctx.strokeStyle = '#1d1329';
        ctx.lineWidth = 2.5;
        for (let i = -1; i <= 1; i += 2) {
          for (let k = 0; k < 3; k++) {
            const w = Math.sin(e.timer * 12 + k) * 3;
            ctx.beginPath();
            ctx.moveTo(i * 8, -2 + k * 4);
            ctx.lineTo(i * 19, -8 + k * 6 + w);
            ctx.lineTo(i * 22, 6 + k * 3);
            ctx.stroke();
          }
        }
        ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : '#351b4d';
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff384c';
        ctx.fillRect(-6, -3, 3.5, 3.5);
        ctx.fillRect(2.5, -3, 3.5, 3.5);
      }

      // Tiny HP bar when damaged
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(-15, -e.h * 0.5 - 10, 30, 4);
        ctx.fillStyle = '#ff5768';
        ctx.fillRect(-15, -e.h * 0.5 - 10, 30 * (e.hp / e.maxHp), 4);
      }

      ctx.restore();
    }

    _drawPlayer(ctx, p) {
      // Dash trail ghosts
      for (let i = 0; i < p.dashGhosts.length; i++) {
        const g = p.dashGhosts[i];
        drawGarfo(ctx, g.x, g.y, p.w, p.h, {
          facing: g.facing,
          alpha: (g.life / g.maxLife) * 0.42,
          sharp: true
        });
      }

      // Blink slightly during post-hit invulnerability
      const blinkHide = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
      if (!blinkHide) {
        drawGarfo(ctx, p.x, p.y, p.w, p.h, {
          facing: p.facing,
          anim: p.animTime,
          moving: Math.abs(p.vx) > 25,
          grounded: p.grounded,
          squashX: p.squashX,
          squashY: p.squashY,
          spin: p.spinTimer,
          sharp: p.abilities.sharpProngs,
          hurtFlash: p.hurtFlash,
          webbed: p.webbedTimer > 0,
          webShake: p.webShakeAnim
        });
      }

      // 4-Prong Fork Slash Arc!
      if (p.attackTimer > 0) {
        const prog = 1 - p.attackTimer / 0.14;
        ctx.save();
        ctx.translate(p.centerX, p.centerY);
        if (p.attackDir === 'up') {
          ctx.rotate(-Math.PI / 2);
        } else if (p.attackDir === 'down') {
          ctx.rotate(Math.PI / 2);
        } else if (p.facing < 0) {
          ctx.scale(-1, 1);
        }

        const slashColor = p.abilities.sharpProngs ? '#ffe866' : '#e6f7ff';
        ctx.strokeStyle = slashColor;
        ctx.shadowColor = p.abilities.sharpProngs ? '#ffb82e' : '#8ae4ff';
        ctx.shadowBlur = 12;
        ctx.globalAlpha = Math.max(0, 1 - prog * 0.75);

        // Draw 4 parallel curved prong streaks!
        for (let i = 0; i < 4; i++) {
          const r = 34 + i * 7.5;
          ctx.lineWidth = i === 1 || i === 2 ? 3.2 : 2.1;
          ctx.beginPath();
          ctx.arc(10, 0, r, -0.95 + prog * 0.35, 0.95 + prog * 0.2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawProjectiles(ctx, game) {
      for (let i = 0; i < game.projectiles.length; i++) {
        const pr = game.projectiles[i];
        ctx.save();

        if (pr.kind === 'smallShot') {
          // Crisp orange-magenta energy pellet (deflectable!)
          ctx.shadowColor = '#ffae42';
          ctx.shadowBlur = 10;
          ctx.fillStyle = '#ff6b3d';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff5b8';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'bigShot') {
          // Giant pulsing plasma cannonball!
          const pulse = 1 + Math.sin(game.time * 18) * 0.08;
          ctx.shadowColor = '#d46bff';
          ctx.shadowBlur = 18;
          const g = ctx.createRadialGradient(pr.x, pr.y, 4, pr.x, pr.y, pr.r * pulse);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.4, '#e580ff');
          g.addColorStop(1, '#7a1ca8');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd1ff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        } else if (pr.kind === 'redHadouken') {
          // MASSIVE SINISTER RED HADOUKEN!
          const dir = pr.facing || (pr.vx >= 0 ? 1 : -1);
          ctx.translate(pr.x, pr.y);
          ctx.scale(dir, 1);

          // Long roaring dark-red flame tail
          const tailGrad = ctx.createLinearGradient(-110, 0, 42, 0);
          tailGrad.addColorStop(0, 'rgba(120, 0, 16, 0)');
          tailGrad.addColorStop(0.45, 'rgba(210, 12, 32, 0.72)');
          tailGrad.addColorStop(1, 'rgba(255, 50, 40, 0.95)');
          ctx.fillStyle = tailGrad;
          ctx.beginPath();
          ctx.moveTo(-115, 0);
          ctx.quadraticCurveTo(-50, -40, 26, -34);
          ctx.arc(14, 0, 36, -Math.PI / 2, Math.PI / 2);
          ctx.quadraticCurveTo(-50, 40, -115, 0);
          ctx.fill();

          // Blazing crimson energy core
          ctx.shadowColor = '#ff1a2c';
          ctx.shadowBlur = 26;
          const coreGrad = ctx.createRadialGradient(14, 0, 4, 8, 0, 38);
          coreGrad.addColorStop(0, '#fff5e6');
          coreGrad.addColorStop(0.32, '#ff3b30');
          coreGrad.addColorStop(0.75, '#b80018');
          coreGrad.addColorStop(1, 'rgba(90, 0, 10, 0)');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(12, 0, 38, 0, Math.PI * 2);
          ctx.fill();

          // Sinister glowing claw-wave crescent front!
          ctx.strokeStyle = '#ffccd2';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(16, 0, 31, -1.1, 1.1);
          ctx.stroke();
        } else if (pr.kind === 'spiderWeb' || pr.kind === 'miniWeb') {
          // Spider-Man trailing silk thread + detailed concentric web!
          if (pr.originX !== undefined) {
            ctx.strokeStyle = 'rgba(240, 248, 255, 0.35)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(pr.originX, pr.originY);
            ctx.lineTo(pr.x, pr.y);
            ctx.stroke();
          }
          drawSpiderWebGraphic(ctx, pr.x, pr.y, pr.r + 3, 0.96);
        } else if (pr.kind === 'bananaSpin' || pr.kind === 'bananaFall') {
          // Giant Spinning or Sky-Falling Banana!
          drawBananaShape(ctx, pr.x, pr.y, pr.kind === 'bananaFall' ? 1.55 : 1.25, pr.rot || 0, true);
        } else if (pr.kind === 'bananaWave') {
          // Golden Banana-Club shockwave crescent!
          const dir = pr.vx >= 0 ? 1 : -1;
          ctx.translate(pr.x, pr.y);
          ctx.scale(dir, 1);
          ctx.shadowColor = '#ffe44d';
          ctx.shadowBlur = 16;
          drawBananaShape(ctx, 0, 0, 1.35, 0.25, true);
        }

        ctx.restore();
      }
    }

    _drawGoldenBananaReward(ctx, b, time) {
      const y = b.y + Math.sin(b.bob) * 7;
      ctx.save();
      // Heavenly golden pillar of light!
      const beam = ctx.createLinearGradient(b.x, 60, b.x, 480);
      beam.addColorStop(0, 'rgba(255, 240, 120, 0.04)');
      beam.addColorStop(0.5, 'rgba(255, 226, 80, 0.26)');
      beam.addColorStop(1, 'rgba(255, 215, 60, 0.45)');
      ctx.fillStyle = beam;
      ctx.fillRect(b.x - 42, 60, 84, 420);

      // Rotating golden rays behind the Banana
      ctx.translate(b.x, y);
      ctx.save();
      ctx.rotate(time * 0.9);
      ctx.fillStyle = 'rgba(255, 238, 120, 0.28)';
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-8, -56);
        ctx.lineTo(8, -56);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      drawBananaShape(ctx, 0, 0, 1.95, Math.sin(b.bob * 0.7) * 0.14, true);

      // Prompt text
      ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff5ad';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 6;
      ctx.fillText('PEGUE A BANANA DOURADA!', 0, -56);
      ctx.restore();
    }

    _drawParticlesAndTexts(ctx, game) {
      for (let i = 0; i < game.particles.length; i++) {
        const pt = game.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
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

      // Top-left panel: Hearts + Abilities + Room Name
      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 20, 0.65)';
      roundRect(ctx, 12, 10, Math.max(216, p.maxHp * 22 + 24), 68, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 225, 110, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (let i = 0; i < p.maxHp; i++) {
        this._drawHeart(ctx, 28 + i * 21, 28, 8, i < p.hp, '#ff4762');
      }

      // Ability chips
      const chips = [
        { label: 'Pulo Duplo', on: p.abilities.doubleJump, color: '#70f3ff' },
        { label: 'Dash', on: p.abilities.dash, color: '#ffd84d' },
        { label: 'Afiado', on: p.abilities.sharpProngs, color: '#ff914d' }
      ];
      let cx = 20;
      ctx.textAlign = 'left';
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      chips.forEach((ch) => {
        const w = ctx.measureText(ch.label).width + 14;
        ctx.fillStyle = ch.on ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.04)';
        roundRect(ctx, cx, 46, w, 20, 6);
        ctx.fill();
        ctx.strokeStyle = ch.on ? ch.color : 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = ch.on ? ch.color : 'rgba(255,255,255,0.3)';
        ctx.fillText(ch.label, cx + 7, 60);
        cx += w + 6;
      });

      // Room title pill (top center)
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const roomLabel = game.room.title.toUpperCase();
      const rw = ctx.measureText(roomLabel).width + 26;
      ctx.fillStyle = 'rgba(10, 8, 20, 0.65)';
      roundRect(ctx, W * 0.5 - rw * 0.5, 10, rw, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#ffe58f';
      ctx.fillText(roomLabel, W * 0.5, 28);

      // Top-right Metroidvania Minimap
      this._drawMinimap(ctx, game, W - 152, 10, 140, 74);

      // Boss Health Bar tucked cleanly inside the bottom stone floor margin (never covers arena!)
      if (game.room.isBossRoom && game.boss && game.boss.isActive) {
        const b = game.boss;
        const bw = 560;
        const bx = (W - bw) * 0.5;
        const by = 512;
        ctx.fillStyle = 'rgba(14, 6, 18, 0.90)';
        roundRect(ctx, bx - 12, by - 25, bw + 24, 44, 10);
        ctx.fill();
        ctx.strokeStyle = b.phase === 2 ? '#ffe347' : '#ff4757';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = b.phase === 2 ? '#ffe347' : '#ff8a96';
        ctx.fillText(`${b.name}  —  ${b.phase === 2 ? 'FASE 2: FÚRIA DAS BANANADAS!' : 'FASE 1'}`, bx, by - 9);

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        roundRect(ctx, bx, by - 1, bw, 13, 6);
        ctx.fill();

        const ratio = Math.max(0, b.hp / b.maxHp);
        const barGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
        if (b.phase === 2) {
          barGrad.addColorStop(0, '#ff2a3c');
          barGrad.addColorStop(0.5, '#ff9824');
          barGrad.addColorStop(1, '#ffe548');
        } else {
          barGrad.addColorStop(0, '#a31639');
          barGrad.addColorStop(1, '#ff4757');
        }
        ctx.fillStyle = barGrad;
        roundRect(ctx, bx, by - 1, bw * ratio, 13, 6);
        ctx.fill();

        // 50% Phase 2 divider tick
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + bw * 0.5 - 1, by - 3, 2, 17);
      }

      // Dramatic Milestone Banner (Ability Get / Phase 2 / Boss Defeated)
      if (game.banner && game.banner.timer > 0) {
        const a = Math.min(1, game.banner.timer * 2.2);
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(10, 6, 20, 0.86)';
        roundRect(ctx, W * 0.5 - 270, 96, 540, 74, 14);
        ctx.fill();
        ctx.strokeStyle = game.banner.color || '#ffd84d';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '900 22px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = game.banner.color || '#ffd84d';
        ctx.fillText(game.banner.title, W * 0.5, 128);
        ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = '#f2eeff';
        ctx.fillText(game.banner.subtitle, W * 0.5, 154);
      }

      ctx.restore();
    }

    _drawMinimap(ctx, game, x, y, w, h) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 20, 0.72)';
      roundRect(ctx, x, y, w, h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 225, 110, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const cellW = 22;
      const cellH = 16;
      const padX = x + 12;
      const padY = y + 12;

      Object.values(game.rooms).forEach((rm) => {
        const visited = game.visitedRooms.has(rm.id);
        const isCurrent = game.room.id === rm.id;
        if (!visited && !rm.isBossRoom) return;

        const rx = padX + rm.gx * (cellW + 4);
        const ry = padY + rm.gy * (cellH + 4);
        if (rm.isBossRoom) {
          ctx.fillStyle = isCurrent ? '#ff384c' : 'rgba(255, 210, 60, 0.45)';
        } else {
          ctx.fillStyle = isCurrent ? '#70f3ff' : 'rgba(195, 185, 230, 0.45)';
        }
        roundRect(ctx, rx, ry, cellW, cellH, 3);
        ctx.fill();

        if (isCurrent) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        if (rm.isBossRoom) {
          ctx.font = '900 10px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#180614';
          ctx.fillText('B', rx + cellW * 0.5, ry + 12);
        }
      });

      ctx.restore();
    }

    _drawButton(ctx, id, x, y, w, h, label, primary, hovered) {
      this.uiButtons.push({ id, x, y, w, h });
      ctx.save();
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      if (primary) {
        grad.addColorStop(0, hovered ? '#ffec70' : '#ffd84d');
        grad.addColorStop(1, hovered ? '#f5aa14' : '#e09100');
      } else {
        grad.addColorStop(0, hovered ? 'rgba(95, 72, 130, 0.92)' : 'rgba(54, 38, 82, 0.88)');
        grad.addColorStop(1, hovered ? 'rgba(65, 45, 96, 0.92)' : 'rgba(34, 24, 54, 0.88)');
      }
      ctx.fillStyle = grad;
      roundRect(ctx, x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = primary ? '#fff8c4' : (hovered ? '#ffd84d' : 'rgba(255,255,255,0.3)');
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = primary ? '900 18px "Segoe UI", system-ui, sans-serif' : '700 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = primary ? '#1d1002' : '#f4efff';
      ctx.fillText(label, x + w * 0.5, y + h * 0.62);
      ctx.restore();
    }

    _drawTitle(ctx, game) {
      const t = game.time;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#14081c');
      grad.addColorStop(0.55, '#2b1236');
      grad.addColorStop(1, '#120714');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Decorative spider webs in corners
      drawSpiderWebGraphic(ctx, 70, 70, 90, 0.25);
      drawSpiderWebGraphic(ctx, W - 70, 70, 90, 0.25);

      // Glowing Golden Banana centerpiece
      const glow = ctx.createRadialGradient(W * 0.5, 168, 12, W * 0.5, 168, 165);
      glow.addColorStop(0, 'rgba(255, 224, 72, 0.42)');
      glow.addColorStop(1, 'rgba(255, 224, 72, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(W * 0.5, 168, 165, 0, Math.PI * 2);
      ctx.fill();

      drawBananaShape(ctx, W * 0.5, 155 + Math.sin(t * 2.8) * 7, 2.5, Math.sin(t * 1.7) * 0.12, true);

      // Sir Garfo posing heroically on the left!
      ctx.save();
      ctx.translate(185, 390);
      ctx.scale(2.4, 2.4);
      drawGarfo(ctx, -11, -44, 22, 44, { facing: 1, anim: t, sharp: true });
      ctx.restore();

      // Menacing Boss preview on the right!
      ctx.save();
      const previewBoss = {
        state: 'idle',
        phase: 2,
        centerX: 775,
        centerY: 326,
        x: 736,
        y: 278,
        w: 78,
        h: 96,
        facing: -1,
        animTime: t,
        hurtFlash: 0,
        calloutTimer: 0,
        chargeRatio: 0,
        bananaClubSwing: 0
      };
      drawBoss(ctx, previewBoss);
      ctx.restore();

      // Title Typography
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#1b081e';
      ctx.strokeText('GARFO & A BANANA', W * 0.5, 92);
      const tGrad = ctx.createLinearGradient(0, 44, 0, 96);
      tGrad.addColorStop(0, '#fff7b8');
      tGrad.addColorStop(0.5, '#ffd84d');
      tGrad.addColorStop(1, '#ff8d29');
      ctx.fillStyle = tGrad;
      ctx.fillText('GARFO & A BANANA', W * 0.5, 92);

      ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#e4dcff';
      ctx.fillText('UM METROIDVANIA DE COZINHA • ENFRENTE O LORDE BANANARANHA!', W * 0.5, 240);
      ctx.restore();

      const mx = game.mouseX;
      const my = game.mouseY;
      const hit = (x, y, w, h) => mx >= x && mx <= x + w && my >= y && my <= y + h;

      this._drawButton(ctx, 'start_adventure', W * 0.5 - 165, 278, 330, 52, 'JOGAR AVENTURA (METROIDVANIA)', true, hit(W * 0.5 - 165, 278, 330, 52));
      this._drawButton(ctx, 'start_boss', W * 0.5 - 165, 344, 330, 44, 'IR DIRETO PRO BOSS (PODERES MAX)', false, hit(W * 0.5 - 165, 344, 330, 44));
      this._drawButton(
        ctx,
        'toggle_easy',
        W * 0.5 - 165,
        402,
        330,
        40,
        `Dificuldade: ${game.easyMode ? 'FÁCIL (10 Corações)' : 'NORMAL (6 Corações)'}`,
        false,
        hit(W * 0.5 - 165, 402, 330, 40)
      );

      ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(235, 228, 255, 0.72)';
      ctx.fillText('Aperte ENTER / ESPAÇO ou clique para começar!', W * 0.5, 474);
    }

    _drawPauseOrMap(ctx, game) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 5, 16, 0.82)';
      ctx.fillRect(0, 0, W, H);

      const pw = 660;
      const ph = 420;
      const px = (W - pw) * 0.5;
      const py = (H - ph) * 0.5;
      ctx.fillStyle = '#1a122b';
      roundRect(ctx, px, py, pw, ph, 16);
      ctx.fill();
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffd84d';
      ctx.fillText(game.mode === 'map' ? 'MAPA DA COZINHA' : 'JOGO PAUSADO', W * 0.5, py + 42);

      // Large detailed Metroidvania World Map
      const mapX = px + 36;
      const mapY = py + 72;
      const cw = 110;
      const ch = 64;
      const gap = 9;

      Object.values(game.rooms).forEach((rm) => {
        const visited = game.visitedRooms.has(rm.id);
        const isCur = game.room.id === rm.id;
        const rx = mapX + rm.gx * (cw + gap);
        const ry = mapY + rm.gy * (ch + gap);

        ctx.fillStyle = isCur
          ? '#275c78'
          : (rm.isBossRoom ? 'rgba(130, 26, 48, 0.85)' : (visited ? '#342652' : 'rgba(255,255,255,0.06)'));
        roundRect(ctx, rx, ry, cw, ch, 8);
        ctx.fill();
        ctx.strokeStyle = isCur ? '#70f3ff' : (rm.isBossRoom ? '#ffd84d' : 'rgba(255,255,255,0.22)');
        ctx.lineWidth = isCur ? 2.5 : 1.3;
        ctx.stroke();

        ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = visited || rm.isBossRoom ? '#f6f2ff' : 'rgba(255,255,255,0.28)';
        const label = visited || rm.isBossRoom ? rm.title : '???';
        ctx.fillText(label.length > 16 ? label.slice(0, 15) + '…' : label, rx + cw * 0.5, ry + 32);
        if (isCur) {
          ctx.fillStyle = '#70f3ff';
          ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('VOCÊ ESTÁ AQUI', rx + cw * 0.5, ry + 50);
        } else if (rm.isBossRoom) {
          ctx.fillStyle = '#ffe347';
          ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillText('BOSS & BANANA', rx + cw * 0.5, ry + 50);
        }
      });

      const mx = game.mouseX;
      const my = game.mouseY;
      const hit = (x, y, w, h) => mx >= x && mx <= x + w && my >= y && my <= y + h;

      const by = py + ph - 66;
      this._drawButton(ctx, 'resume', px + 36, by, 140, 42, 'CONTINUAR', true, hit(px + 36, by, 140, 42));
      this._drawButton(ctx, 'mute', px + 190, by, 140, 42, GV.Audio.muted ? 'SOM: MUDO' : 'SOM: LIGADO', false, hit(px + 190, by, 140, 42));
      this._drawButton(ctx, 'respawn', px + 344, by, 140, 42, 'CHECKPOINT', false, hit(px + 344, by, 140, 42));
      this._drawButton(ctx, 'title', px + 498, by, 126, 42, 'MENU INICIAL', false, hit(px + 498, by, 126, 42));
      ctx.restore();
    }

    _drawVictory(ctx, game) {
      const t = game.time;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 6, 22, 0.84)';
      ctx.fillRect(0, 0, W, H);

      // Animated celebration fireworks & glowing starburst
      const glow = ctx.createRadialGradient(W * 0.5, 220, 14, W * 0.5, 220, 220);
      glow.addColorStop(0, 'rgba(255, 232, 85, 0.45)');
      glow.addColorStop(1, 'rgba(255, 232, 85, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(W * 0.5, 220, 220, 0, Math.PI * 2);
      ctx.fill();

      // Sir Garfo triumphantly holding A TÃO DESEJADA BANANA!
      ctx.save();
      ctx.translate(W * 0.5, 290);
      ctx.scale(2.1, 2.1);
      drawGarfo(ctx, -11, -44, 22, 44, { facing: 1, anim: t * 1.4, sharp: true });
      ctx.restore();
      drawBananaShape(ctx, W * 0.5, 165 + Math.sin(t * 4) * 5, 2.35, Math.sin(t * 2) * 0.14, true);

      ctx.textAlign = 'center';
      ctx.font = '900 42px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffe552';
      ctx.fillText('VOCÊ CONSEGUIU A BANANA!', W * 0.5, 84);

      ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#f5f0ff';
      ctx.fillText('Lorde Bananaranha foi derrotado e Sir Garfo garantiu a tão desejada Banana Dourada! FIM!', W * 0.5, 118);

      // Stats strip
      const secs = Math.floor(game.playTime);
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      roundRect(ctx, W * 0.5 - 240, 322, 480, 56, 12);
      ctx.fill();
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffe58f';
      ctx.fillText(`TEMPO: ${mm}:${ss}   •   MELHORIAS: ${game.upgradesFound}/5   •   GOLPES SOFRIDOS: ${game.hitsTaken}`, W * 0.5, 356);

      const mx = game.mouseX;
      const my = game.mouseY;
      const hit = (x, y, w, h) => mx >= x && mx <= x + w && my >= y && my <= y + h;

      this._drawButton(ctx, 'start_adventure', W * 0.5 - 245, 404, 235, 48, 'JOGAR DE NOVO', true, hit(W * 0.5 - 245, 404, 235, 48));
      this._drawButton(ctx, 'start_boss', W * 0.5 + 10, 404, 235, 48, 'REVANCHE NO BOSS', false, hit(W * 0.5 + 10, 404, 235, 48));

      ctx.restore();
    }
  }

  GV.Renderer = Renderer;
  GV.drawBoss = drawBoss;
})(window.GV = window.GV || {});
