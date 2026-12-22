(function (DH) {
  'use strict';

  const TILE = DH.TILE;
  const W = DH.VIEW_W;
  const H = DH.VIEW_H;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.uiButtons = [];
    }

    _roundRect(ctx, x, y, w, h, r) {
      r = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    _drawHeart(ctx, cx, cy, size, fill, stroke) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.moveTo(0, size * 0.35);
      ctx.bezierCurveTo(-size * 0.9, -size * 0.35, -size * 0.5, -size, 0, -size * 0.4);
      ctx.bezierCurveTo(size * 0.5, -size, size * 0.9, -size * 0.35, 0, size * 0.35);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSpeechBubble(ctx, x, y, text, borderCol) {
      ctx.save();
      ctx.font = 'bold 14px "Segoe UI", sans-serif';
      const padX = 14;
      const tw = ctx.measureText(text).width;
      const bw = Math.max(96, tw + padX * 2);
      const bh = 32;
      const bx = Math.max(18, Math.min(W - bw - 18, x - bw * 0.5));
      const by = Math.max(58, y - bh - 12);

      // Tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(Math.max(bx + 14, Math.min(bx + bw - 14, x)) - 7, by + bh - 2);
      ctx.lineTo(Math.max(bx + 14, Math.min(bx + bw - 14, x)) + 7, by + bh - 2);
      ctx.lineTo(Math.max(bx + 14, Math.min(bx + bw - 14, x)), by + bh + 11);
      ctx.closePath();
      ctx.fill();

      this._roundRect(ctx, bx, by, bw, bh, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = borderCol || '#1f2937';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + bw * 0.5, by + bh * 0.5 + 1);
      ctx.restore();
    }

    _drawButton(ctx, id, x, y, w, h, label, opts, game) {
      opts = opts || {};
      const hovered = game.mouseX >= x && game.mouseX <= x + w && game.mouseY >= y && game.mouseY <= y + h;
      this.uiButtons.push({ id: id, x: x, y: y, w: w, h: h });

      ctx.save();
      this._roundRect(ctx, x, y, w, h, opts.radius || 10);
      ctx.fillStyle = opts.disabled
        ? 'rgba(51, 65, 85, 0.7)'
        : hovered
        ? (opts.hoverBg || '#22c55e')
        : (opts.bg || '#16a34a');
      ctx.fill();
      ctx.strokeStyle = opts.disabled ? '#475569' : (opts.border || 'rgba(255,255,255,0.35)');
      ctx.lineWidth = hovered && !opts.disabled ? 2.5 : 1.5;
      ctx.stroke();

      ctx.fillStyle = opts.disabled ? '#94a3b8' : (opts.fg || '#ffffff');
      ctx.font = opts.font || 'bold 16px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // MAIN RENDER ENTRY
    // -----------------------------------------------------------------------
    render(game) {
      const ctx = this.ctx;
      this.uiButtons = [];

      if (game.mode === 'title') {
        this._renderTitle(ctx, game);
        return;
      }
      if (game.mode === 'victory') {
        this._renderVictory(ctx, game);
        return;
      }

      // 1. Clean minimalist sky & subtle geometric parallax background
      this._renderBackground(ctx, game);

      // 2. World space with camera & screen shake
      ctx.save();
      let sx = 0, sy = 0;
      if (game.shake > 0.2) {
        sx = (Math.random() - 0.5) * game.shake * 2;
        sy = (Math.random() - 0.5) * game.shake * 2;
      }
      ctx.translate(-Math.round(game.camX) + sx, -Math.round(game.camY) + sy);

      // Background Boss (Golem stands BEHIND the arena floor!)
      if (game.boss) {
        this._renderGolemBackground(ctx, game.boss, game);
      }

      // Clean minimalist tiles & platforms (+ destructible Boss floor segments)
      this._renderRoomTiles(ctx, game);

      // Signs, Checkpoints, Pickups, Crates, Coins
      this._renderRoomProps(ctx, game);

      // Enemies
      for (let i = 0; i < game.enemies.length; i++) {
        if (!game.enemies[i].dead) this._renderEnemy(ctx, game.enemies[i], game);
      }

      // Sophie (if active!)
      if (game.boss && game.boss.sophie.active) {
        this._renderSophie(ctx, game.boss.sophie, game);
      }

      // Player (Dino Herói!)
      this._renderPlayer(ctx, game.player, game);

      // Foreground Golem attacks (fists, kicks, Grandma Cane, Sardine Can!)
      if (game.boss) {
        this._renderGolemForeground(ctx, game.boss, game);
      }

      // Projectiles (Kunais, Pisão shockwave, Sophie's Cute Hearts/Stars)
      this._renderProjectiles(ctx, game);

      // Particles & Floating Combat Text
      this._renderParticlesAndTexts(ctx, game);

      // Duo Finisher flash
      if (game.boss && game.boss.duo.slashFlash > 0) {
        this._renderDuoSlash(ctx, game.boss, game);
      }

      ctx.restore();

      // 3. Screen-space speech bubbles (never clipped!)
      if (game.boss) {
        this._renderBossBubbles(ctx, game.boss);
      }

      // 4. Clean HUD
      this._renderHUD(ctx, game);

      // 5. Banner notifications
      if (game.banner && game.banner.timer > 0) {
        this._renderBanner(ctx, game.banner);
      }

      // 6. Overlays (Shop "Menuzinho", Map, Pause)
      if (game.mode === 'shop') this._renderShopOverlay(ctx, game);
      else if (game.mode === 'map') this._renderMapOverlay(ctx, game);
      else if (game.mode === 'paused') this._renderPauseOverlay(ctx, game);
    }

    // -----------------------------------------------------------------------
    // CLEAN MINIMALIST BACKGROUND (intentionally uncluttered!)
    // -----------------------------------------------------------------------
    _renderBackground(ctx, game) {
      const z = game.room.zoneData;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, z.bgTop);
      g.addColorStop(1, z.bgBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Subtle clean geometric silhouettes (minimal detail so gameplay pops!)
      ctx.fillStyle = z.shapeColor;
      const par = -(game.camX * 0.14) % 320;
      for (let i = -1; i < 5; i++) {
        const bx = par + i * 320;
        ctx.beginPath();
        ctx.moveTo(bx, H);
        ctx.lineTo(bx + 110, H - 150);
        ctx.lineTo(bx + 240, H - 90);
        ctx.lineTo(bx + 320, H);
        ctx.closePath();
        ctx.fill();
      }
    }

    // -----------------------------------------------------------------------
    // ROOM TILES & DESTRUCTIBLE BOSS FLOOR
    // -----------------------------------------------------------------------
    _renderRoomTiles(ctx, game) {
      const room = game.room;
      const z = room.zoneData;
      const startC = Math.max(0, Math.floor(game.camX / TILE) - 1);
      const endC = Math.min(room.cols - 1, Math.ceil((game.camX + W) / TILE) + 1);

      for (let r = 0; r < room.rows; r++) {
        for (let c = startC; c <= endC; c++) {
          // Handle dynamic floor segments in Boss Room separately
          if (room.isBossRoom && (r === 15 || r === 16) && c >= 2 && c <= 29) {
            continue;
          }
          const ch = room.grid[r][c];
          const x = c * TILE;
          const y = r * TILE;

          if (ch === '#' || (ch === 'B' && room.bossLocked)) {
            ctx.fillStyle = ch === 'B' ? '#7f1d1d' : z.tileFill;
            ctx.fillRect(x, y, TILE, TILE);
            // Clean top accent stripe if tile above is open
            if (r > 0 && room.grid[r - 1][c] !== '#' && room.grid[r - 1][c] !== 'B') {
              ctx.fillStyle = ch === 'B' ? '#f87171' : z.tileTop;
              ctx.fillRect(x, y, TILE, 5);
            }
            ctx.strokeStyle = z.tileEdge;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
          } else if (ch === '=') {
            // Crisp clean one-way platform
            this._roundRect(ctx, x, y, TILE, 10, 4);
            ctx.fillStyle = z.platColor;
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(x + 2, y + 1, TILE - 4, 3);
          }
        }
      }

      // Boss Arena 7 Destructible / Regenerating Floor Segments!
      if (room.isBossRoom && game.boss) {
        const segs = game.boss.floorSegments;
        const fy = 15 * TILE;
        const fh = 2 * TILE;
        for (let i = 0; i < segs.length; i++) {
          const s = segs[i];
          if (s.state === 'gone') {
            // Subtle dark pit cue
            ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
            ctx.fillRect(s.x, fy + 26, s.w, 60);
            continue;
          }

          let offsetY = 0;
          let alpha = 1;
          if (s.state === 'warning') {
            offsetY = Math.sin(game.time * 48) * 3;
          } else if (s.state === 'regen') {
            alpha = 1 - s.timer / 0.7;
            offsetY = (s.timer / 0.7) * 35;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0.2, Math.min(1, alpha));
          ctx.fillStyle = s.state === 'warning'
            ? (Math.floor(game.time * 14) % 2 === 0 ? '#dc2626' : '#7f1d1d')
            : s.state === 'regen'
            ? '#eab308'
            : '#524b59';
          this._roundRect(ctx, s.x + 1, fy + offsetY, s.w - 2, fh, 5);
          ctx.fill();

          // Top surface edge
          ctx.fillStyle = s.state === 'warning' ? '#fde047' : '#cbd5e1';
          ctx.fillRect(s.x + 2, fy + offsetY, s.w - 4, 6);

          // Cracks during warning!
          if (s.state === 'warning') {
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(s.x + s.w * 0.25, fy + offsetY + 4);
            ctx.lineTo(s.x + s.w * 0.4, fy + offsetY + 28);
            ctx.lineTo(s.x + s.w * 0.3, fy + offsetY + 52);
            ctx.moveTo(s.x + s.w * 0.7, fy + offsetY + 4);
            ctx.lineTo(s.x + s.w * 0.6, fy + offsetY + 32);
            ctx.stroke();

            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 14px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('⚠', s.x + s.w * 0.5, fy + offsetY - 8);
          }
          ctx.restore();
        }
      }
    }

    // -----------------------------------------------------------------------
    // SIGNS, CHECKPOINTS, PICKUPS, CRATES, COINS
    // -----------------------------------------------------------------------
    _renderRoomProps(ctx, game) {
      const room = game.room;
      const p = game.player;
      const t = game.time;

      // Signs
      for (let i = 0; i < room.signs.length; i++) {
        const s = room.signs[i];
        const sx = s.col * TILE;
        const sy = (s.row + 1) * TILE;
        ctx.fillStyle = '#92400e';
        ctx.fillRect(sx - 3, sy - 26, 6, 26);
        this._roundRect(ctx, sx - 16, sy - 36, 32, 18, 4);
        ctx.fillStyle = '#d97706';
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(sx - 11, sy - 31, 22, 2.5);
        ctx.fillRect(sx - 9, sy - 25, 18, 2.5);

        // Show clean floating tooltip when Dino is near
        if (Math.hypot(p.cx - sx, p.cy - (sy - 20)) < 105) {
          ctx.save();
          ctx.font = 'bold 12px "Segoe UI", sans-serif';
          const tw = ctx.measureText(s.text).width;
          const bw = tw + 22;
          const bx = Math.max(game.camX + 12, Math.min(game.camX + W - bw - 12, sx - bw * 0.5));
          const by = sy - 76;
          this._roundRect(ctx, bx, by, bw, 28, 8);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s.text, bx + bw * 0.5, by + 14);
          ctx.restore();
        }
      }

      // Checkpoints
      for (let i = 0; i < room.checkpoints.length; i++) {
        const cp = room.checkpoints[i];
        const cx = cp.col * TILE;
        const cy = (cp.row + 1) * TILE;
        const active = game.checkpoint.roomId === room.id;

        ctx.fillStyle = '#64748b';
        ctx.fillRect(cx - 14, cy - 8, 28, 8);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(cx - 3, cy - 44, 6, 38);

        // Flag / Flame
        const wave = Math.sin(t * 7) * 4;
        ctx.fillStyle = active ? '#4ade80' : '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(cx + 3, cy - 42);
        ctx.lineTo(cx + 26, cy - 35 + wave);
        ctx.lineTo(cx + 3, cy - 26);
        ctx.closePath();
        ctx.fill();

        if (active) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
          ctx.beginPath();
          ctx.arc(cx, cy - 34, 16 + Math.sin(t * 5) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Wooden Kunai Crates
      for (let i = 0; i < game.crates.length; i++) {
        const c = game.crates[i];
        if (c.broken) continue;
        ctx.save();
        this._roundRect(ctx, c.x, c.y, c.w, c.h, 4);
        ctx.fillStyle = '#b45309';
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Diagonal brace
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(c.x + 4, c.y + 4);
        ctx.lineTo(c.x + c.w - 4, c.y + c.h - 4);
        ctx.moveTo(c.x + c.w - 4, c.y + 4);
        ctx.lineTo(c.x + 4, c.y + c.h - 4);
        ctx.stroke();
        // Small kunai emblem on crate!
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(c.cx + 7, c.cy - 7);
        ctx.lineTo(c.cx + 2, c.cy + 3);
        ctx.lineTo(c.cx - 3, c.cy - 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Pickups (Dash, Double Jump, HP Max, Damage Up)
      for (let i = 0; i < room.pickups.length; i++) {
        const pk = room.pickups[i];
        if (game.collectedIds.has(pk.id)) continue;
        const px = pk.col * TILE + 15;
        const py = pk.row * TILE + 12 + Math.sin(t * 4.5) * 5;

        ctx.save();
        let glowCol = '#4ade80';
        let label = '';
        if (pk.type === 'ability' && pk.ability === 'dash') {
          glowCol = '#38bdf8';
          label = 'DASH!';
        } else if (pk.type === 'ability' && pk.ability === 'doubleJump') {
          glowCol = '#c084fc';
          label = 'DOUBLE JUMP!';
        } else if (pk.type === 'maxHp') {
          glowCol = '#f43f5e';
          label = pk.amount >= 2 ? `+${pk.amount} HP MAX` : '+1 HP MAX';
        } else if (pk.type === 'damage') {
          glowCol = '#facc15';
          label = `+${pk.amount} DANO`;
        }

        // Glow ring
        ctx.fillStyle = glowCol;
        ctx.globalAlpha = 0.25 + Math.sin(t * 6) * 0.1;
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (pk.type === 'maxHp') {
          this._drawHeart(ctx, px, py + 4, 14, '#f43f5e', '#ffffff');
        } else if (pk.type === 'damage') {
          // Gleaming Katana Emblem
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(px - 10, py + 10);
          ctx.lineTo(px + 10, py - 10);
          ctx.stroke();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px - 8, py + 2);
          ctx.lineTo(px - 2, py + 8);
          ctx.stroke();
        } else {
          // Ability Orb
          ctx.fillStyle = glowCol;
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pk.ability === 'dash' ? '»' : '▲▲', px, py + 1);
        }

        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(label, px, py - 20);
        ctx.restore();
      }

      // Shiny Coins
      for (let i = 0; i < game.coins.length; i++) {
        const cn = game.coins[i];
        const scaleX = Math.max(0.25, Math.abs(Math.cos(cn.spin)));
        ctx.save();
        ctx.translate(cn.x, cn.y);
        ctx.scale(scaleX, 1);
        ctx.fillStyle = cn.val > 1 ? '#f59e0b' : '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, cn.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 9px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 0.5);
        ctx.restore();
      }
    }

    // -----------------------------------------------------------------------
    // PLAYER: DINO HERÓI COM CAPA DE HERÓI + KATANA!
    // -----------------------------------------------------------------------
    _renderPlayer(ctx, p, game) {
      // Dash afterimages
      for (let i = 0; i < p.afterimages.length; i++) {
        const a = p.afterimages[i];
        ctx.save();
        ctx.globalAlpha = (a.life / a.maxLife) * 0.35;
        ctx.fillStyle = '#4ade80';
        this._roundRect(ctx, a.x, a.y, p.w, p.h, 8);
        ctx.fill();
        ctx.restore();
      }

      if (p.invulnTimer > 0 && Math.floor(game.time * 18) % 2 === 0 && p.duoFinisherTimer <= 0) {
        return; // Invuln blink
      }

      // 1. Flowing Red Hero Cape (drawn behind Dino!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p.cape[0].x, p.cape[0].y - 3);
      for (let i = 1; i < p.cape.length; i++) {
        ctx.lineTo(p.cape[i].x, p.cape[i].y - 2 - i * 0.7);
      }
      for (let i = p.cape.length - 1; i >= 0; i--) {
        ctx.lineTo(p.cape[i].x, p.cape[i].y + 6 + i * 1.4);
      }
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // 2. Dino Body
      ctx.save();
      ctx.translate(p.cx, p.y + p.h);
      ctx.scale(p.facing * p.squashX, p.squashY);

      // Heal aura glow
      if (p.healAuraTimer > 0) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.32)';
        ctx.beginPath();
        ctx.arc(0, -18, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      // Katana Charge aura while holding attack after attacking!
      if (p.holdingAfterAttack && p.chargeTime > 0.14) {
        const full = p.chargeTime >= 0.45;
        ctx.strokeStyle = full ? '#fde047' : '#38bdf8';
        ctx.lineWidth = full ? 3.5 : 2;
        ctx.beginPath();
        ctx.arc(0, -18, 22 + Math.sin(game.time * 24) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Dino Tail
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(-22, -7 + Math.sin(game.time * 10) * 2);
      ctx.lineTo(-10, -17);
      ctx.closePath();
      ctx.fill();

      // Legs (animated walk!)
      const stride = Math.sin(p.runAnim) * 5;
      ctx.fillStyle = '#15803d';
      this._roundRect(ctx, -9 + stride, -9, 7, 9, 3);
      ctx.fill();
      this._roundRect(ctx, 2 - stride, -9, 7, 9, 3);
      ctx.fill();

      // Torso
      ctx.fillStyle = '#22c55e';
      this._roundRect(ctx, -12, -26, 22, 20, 8);
      ctx.fill();
      // Light belly
      ctx.fillStyle = '#bbf7d0';
      this._roundRect(ctx, -2, -23, 10, 14, 5);
      ctx.fill();

      // Back Spikes
      ctx.fillStyle = '#fde047';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-12, -25 + i * 6);
        ctx.lineTo(-17, -23 + i * 6);
        ctx.lineTo(-12, -20 + i * 6);
        ctx.closePath();
        ctx.fill();
      }

      // Hero Cape Collar Clasp (Gold button!)
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-11, -25, 20, 4);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(4, -23, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Dino Head & Cute Heroic Snout
      ctx.fillStyle = '#22c55e';
      this._roundRect(ctx, -10, -39, 25, 16, 7);
      ctx.fill();
      // Nostril
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(11, -33, 1.4, 0, Math.PI * 2);
      ctx.fill();
      // Expressive Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3, -33, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4.2, -33, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Heroic brow
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -37);
      ctx.lineTo(7, -36);
      ctx.stroke();

      // Little Arm: either Petting Sophie OR holding Katana!
      if (p.petAnimTimer > 0) {
        const pat = Math.sin(p.petAnimTimer * 35) * 4;
        ctx.fillStyle = '#22c55e';
        this._roundRect(ctx, 8, -22 + pat, 13, 6, 3);
        ctx.fill();
      } else {
        // Katana held at side (glows when charging!)
        const chargeGlow = p.holdingAfterAttack && p.chargeTime >= 0.45;
        ctx.strokeStyle = chargeGlow ? '#fde047' : '#e2e8f0';
        ctx.lineWidth = chargeGlow ? 3.5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(6, -16);
        ctx.lineTo(20, -25);
        ctx.stroke();
        // Katana guard
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(5, -18, 4, 5);
      }

      ctx.restore();

      // 3. Katanada Slash Arc Visual!
      if (p.attackTimer > 0) {
        const prog = 1 - p.attackTimer / p.attackDur;
        const hb = p.getAttackBox();
        if (hb) {
          ctx.save();
          const cx = hb.x + hb.w * 0.5;
          const cy = hb.y + hb.h * 0.5;
          const isSuper = p.attackChargedLevel === 2;
          const isMid = p.attackChargedLevel === 1;
          ctx.translate(cx, cy);
          if (p.attackDir === 'up') ctx.rotate(-Math.PI * 0.5);
          else if (p.attackDir === 'down') ctx.rotate(Math.PI * 0.5);
          else if (p.facing < 0) ctx.scale(-1, 1);

          ctx.globalAlpha = 1 - prog * 0.65;
          ctx.strokeStyle = isSuper ? '#fde047' : isMid ? '#38bdf8' : '#f8fafc';
          ctx.lineWidth = isSuper ? 10 : isMid ? 7 : 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const rad = isSuper ? 34 : isMid ? 28 : 24;
          ctx.arc(-8, 0, rad, -1.15 + prog * 0.4, 1.15);
          ctx.stroke();

          ctx.strokeStyle = isSuper ? '#ffffff' : '#93c5fd';
          ctx.lineWidth = isSuper ? 4 : 2;
          ctx.beginPath();
          ctx.arc(-8, 0, rad - 5, -0.95 + prog * 0.3, 0.95);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // -----------------------------------------------------------------------
    // ENEMIES: ZÉ FLORILDO, MANGA LUTADORA, OVO JONAS BOXEADOR
    // -----------------------------------------------------------------------
    _renderEnemy(ctx, e, game) {
      ctx.save();
      const flash = e.hitFlash > 0;
      const windup = e.state === 'windup';
      const attacking = e.state === 'attack';

      ctx.translate(e.cx, e.y + e.h);
      ctx.scale(e.facing, 1);

      if (e.type === 'ze_florildo') {
        // ZÉ FLORILDO — goofy martial arts guy (Socos & Chutes!)
        const kickOff = attacking && e.attackType === 'kick' ? 14 : 0;
        const punchOff = attacking && e.attackType === 'punch' ? 14 : 0;
        const walk = Math.sin(e.anim) * 4;

        // Legs
        ctx.fillStyle = '#1e3a8a';
        this._roundRect(ctx, -9 + walk, -12, 7, 12, 3);
        ctx.fill();
        this._roundRect(ctx, 2 + kickOff - walk * 0.5, -12 - (kickOff > 0 ? 6 : 0), 7 + kickOff * 0.5, 11, 3);
        ctx.fill();

        // Blue gi torso
        ctx.fillStyle = flash ? '#ffffff' : '#38bdf8';
        this._roundRect(ctx, -12, -29, 24, 19, 6);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-12, -16, 24, 4); // Black belt!

        // Head
        ctx.fillStyle = flash ? '#ffffff' : '#fed7aa';
        ctx.beginPath();
        ctx.arc(0, -35, 10, 0, Math.PI * 2);
        ctx.fill();

        // Spiky hair + red headband!
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.moveTo(-10, -39);
        ctx.lineTo(-6, -47);
        ctx.lineTo(0, -42);
        ctx.lineTo(5, -48);
        ctx.lineTo(10, -39);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-10, -40, 20, 3);

        // Mustache & Eyes
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(4, -35, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.fillRect(1, -31, 8, 2.5);

        // Punching fist
        ctx.fillStyle = windup ? '#fde047' : '#fdba74';
        ctx.beginPath();
        ctx.arc(10 + punchOff, -22, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'manga_lutadora') {
        // MANGA LUTADORA — golden-red fighting mango (Socos & Chutes Fracos/Fortes!)
        const isStrong = e.attackType && e.attackType.startsWith('strong_');
        const isKick = e.attackType && e.attackType.endsWith('_kick');
        const walk = Math.sin(e.anim) * 4;

        if (windup && isStrong) {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
          ctx.beginPath();
          ctx.arc(0, -22, 28, 0, Math.PI * 2);
          ctx.fill();
        }

        // Legs
        ctx.fillStyle = '#7c2d12';
        this._roundRect(ctx, -9 + walk, -10, 7, 10, 3);
        ctx.fill();
        const kExt = attacking && isKick ? (isStrong ? 20 : 12) : 0;
        this._roundRect(ctx, 2, -10 - (kExt > 0 ? 5 : 0), 8 + kExt, 9, 3);
        ctx.fill();

        // Mango Body (smooth gradient!)
        const mg = ctx.createLinearGradient(-15, -42, 15, -8);
        mg.addColorStop(0, flash ? '#ffffff' : '#ef4444');
        mg.addColorStop(0.5, flash ? '#ffffff' : '#f97316');
        mg.addColorStop(1, flash ? '#ffffff' : '#facc15');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(0, -25, 16, 19, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Green Mango Leaf on top + martial headband!
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(-3, -44, 7, 3.5, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-15, -34, 30, 4);

        // Fierce Eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(6, -28, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(7, -28, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(2, -32);
        ctx.lineTo(10, -30);
        ctx.stroke();

        // Boxing-wrapped Fist
        const pExt = attacking && !isKick ? (isStrong ? 20 : 11) : 0;
        ctx.fillStyle = isStrong && (windup || attacking) ? '#fde047' : '#fef3c7';
        ctx.beginPath();
        ctx.arc(13 + pExt, -21, isStrong ? 7.5 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b91c1c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (e.type === 'ovo_jonas') {
        // OVO JONAS BOXEADOR — giant muscular boxing egg! (Hulk Esmaga + Pisão!)
        const isHulk = e.attackType === 'hulk_smash';
        const isStomp = e.attackType === 'stomp';
        const walk = Math.sin(e.anim * 0.8) * 4;

        // Hulk smash green power ring!
        if ((windup || attacking) && isHulk) {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
          ctx.beginPath();
          ctx.arc(0, -26, attacking ? 56 : 34, 0, Math.PI * 2);
          ctx.fill();
        }

        // Boots (lift one boot high for Pisão!)
        const stompLift = windup && isStomp ? -14 : 0;
        ctx.fillStyle = '#dc2626';
        this._roundRect(ctx, -13 + walk, -12, 10, 12, 4);
        ctx.fill();
        this._roundRect(ctx, 4 - walk, -12 + stompLift, 11, 12, 4);
        ctx.fill();

        // Egg Body
        ctx.fillStyle = flash ? '#ffffff' : (isHulk && windup ? '#dcfce7' : '#fefce8');
        ctx.beginPath();
        ctx.ellipse(0, -31, 20, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d4d4d8';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Boxing Shorts & Gold Championship Belt
        ctx.fillStyle = '#2563eb';
        this._roundRect(ctx, -18, -20, 36, 11, 4);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-18, -22, 36, 4);

        // Fierce Boxer Face
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(6, -37, 2.8, 0, Math.PI * 2);
        ctx.arc(-4, -37, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-9, -43);
        ctx.lineTo(-1, -40);
        ctx.moveTo(11, -43);
        ctx.lineTo(3, -40);
        ctx.stroke();
        // Determined mouth
        ctx.beginPath();
        ctx.moveTo(-3, -29);
        ctx.lineTo(8, -29);
        ctx.stroke();

        // Giant Red Boxing Gloves (raised high for Hulk Esmaga, slammed down on attack!)
        const gloveY = isHulk && windup ? -56 : (isHulk && attacking ? -8 : -28);
        const gloveX = isHulk && attacking ? 20 : 18;
        ctx.fillStyle = isHulk && (windup || attacking) ? '#22c55e' : '#ef4444';
        ctx.beginPath();
        ctx.arc(gloveX, gloveY, 10, 0, Math.PI * 2);
        ctx.arc(-gloveX * 0.7, gloveY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();

      // Enemy HP mini bar (when damaged)
      if (e.hp < e.maxHp) {
        const bw = Math.max(32, e.w);
        const bx = e.cx - bw * 0.5;
        const by = e.y - 11;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(bx, by, bw, 5);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx + 1, by + 1, (bw - 2) * Math.max(0, e.hp / e.maxHp), 3);
      }

      // Enemy Attack Callout badge
      if (e.callout) {
        ctx.save();
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.fillStyle = e.type === 'ovo_jonas' ? '#4ade80' : '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText(e.callout, e.cx, e.y - 18);
        ctx.restore();
      }
    }

    // -----------------------------------------------------------------------
    // BOSS BACKGROUND: GOLEM DE PEDRA (HEAD-ONLY WEAK SPOT!)
    // -----------------------------------------------------------------------
    _renderGolemBackground(ctx, boss, game) {
      if (boss.golemShattered) return;
      if (
        boss.stage === 'sophie_intro' ||
        boss.stage === 'sophie_attack' ||
        boss.stage === 'sophie_pet' ||
        boss.stage === 'sophie_ally' ||
        boss.stage === 'defeated'
      ) {
        return;
      }

      const cx = boss.bodyX;
      const cy = boss.bodyY + boss.headDip * 0.4;
      const head = boss.getHeadRect();

      ctx.save();
      // Massive Stone Shoulders & Torso (slightly muted/darker to clearly read as BACKGROUND!)
      ctx.fillStyle = '#332f3d';
      this._roundRect(ctx, cx - 135, cy + 56, 270, 220, 26);
      ctx.fill();
      ctx.strokeStyle = '#1f1c26';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Stone Shoulder Boulders
      ctx.fillStyle = '#423d4f';
      ctx.beginPath();
      ctx.arc(cx - 122, cy + 90, 48, 0, Math.PI * 2);
      ctx.arc(cx + 122, cy + 90, 48, 0, Math.PI * 2);
      ctx.fill();

      // Glowing Chest Rune (changes color by phase!)
      const runeCol = boss.phase === 3 || boss.stage === 'golem_revive' || boss.stage === 'duo_ready'
        ? '#ef4444'
        : boss.phase === 2
        ? '#f97316'
        : '#38bdf8';
      ctx.strokeStyle = runeCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 95);
      ctx.lineTo(cx + 26, cy + 130);
      ctx.lineTo(cx, cy + 165);
      ctx.lineTo(cx - 26, cy + 130);
      ctx.closePath();
      ctx.stroke();

      // GOLEM HEAD — Brighter, gleaming WEAK SPOT!
      if (head) {
        const flash = boss.headHitFlash > 0;
        // Subtle weak-spot halo so player ALWAYS knows to hit the head!
        ctx.fillStyle = boss.stage === 'duo_ready'
          ? 'rgba(250, 204, 21, 0.35)'
          : 'rgba(248, 113, 113, 0.16)';
        ctx.beginPath();
        ctx.ellipse(head.x + head.w * 0.5, head.y + head.h * 0.5, head.w * 0.68, head.h * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Carved Stone Head
        this._roundRect(ctx, head.x, head.y, head.w, head.h, 18);
        ctx.fillStyle = flash ? '#ffffff' : '#787182';
        ctx.fill();
        ctx.strokeStyle = flash ? '#fde047' : '#d6d3d1';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Cracks in Phase 2/3/Revive!
        if (boss.phase >= 2 || boss.stage === 'golem_revive' || boss.stage === 'duo_ready') {
          ctx.strokeStyle = '#1f1c26';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(head.x + 20, head.y + 4);
          ctx.lineTo(head.x + 32, head.y + 24);
          ctx.lineTo(head.x + 24, head.y + 42);
          ctx.stroke();
        }

        // Glowing Angry Stone Eyes
        const eyeCol = boss.phase === 3 || boss.stage === 'duo_ready' ? '#ef4444' : boss.phase === 2 ? '#fb923c' : '#fde047';
        ctx.fillStyle = eyeCol;
        ctx.fillRect(head.x + 20, head.y + 26, 20, 12);
        ctx.fillRect(head.x + head.w - 40, head.y + 26, 20, 12);

        // Heavy Stone Eyebrows
        ctx.fillStyle = '#3f3a4a';
        ctx.beginPath();
        ctx.moveTo(head.x + 14, head.y + 22);
        ctx.lineTo(head.x + 44, head.y + 28);
        ctx.lineTo(head.x + 44, head.y + 22);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(head.x + head.w - 14, head.y + 22);
        ctx.lineTo(head.x + head.w - 44, head.y + 28);
        ctx.lineTo(head.x + head.w - 44, head.y + 22);
        ctx.closePath();
        ctx.fill();

        // Jaw / Grin
        ctx.fillStyle = '#1f1c26';
        ctx.fillRect(head.x + 26, head.y + 54, head.w - 52, 12);
        ctx.fillStyle = eyeCol;
        ctx.fillRect(head.x + 34, head.y + 56, 8, 8);
        ctx.fillRect(head.x + head.w - 42, head.y + 56, 8, 8);

        // Target hint label on Phase 1
        if (boss.stage === 'phase1' && game.time % 3 < 2) {
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('▼ ACERTE A CABEÇA! ▼', head.x + head.w * 0.5, head.y - 10);
        }
      }

      // Summoning beam during Golem's 3rd & Final Attack!
      if (boss.stage === 'golem_fake_death') {
        ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
        ctx.fillRect(480 - 52, 0, 104, 450);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(480 - 18, 0, 36, 450);
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // BOSS FOREGROUND ATTACKS (Fists, Stone Boot, Grandma Cane, Sardine Can!)
    // -----------------------------------------------------------------------
    _renderGolemForeground(ctx, boss, game) {
      const a = boss.attack;
      if (!a) return;

      ctx.save();
      const warnPulse = Math.sin(game.time * 24) * 0.5 + 0.5;

      if (a.kind === 'slow_punch' || a.kind === 'fast_punch' || a.kind === 'slam_punch') {
        // Telegraph lane / shadow during windup
        if (a.state === 'windup') {
          ctx.fillStyle = `rgba(248, 113, 113, ${0.18 + warnPulse * 0.22})`;
          if (a.kind === 'slam_punch') {
            ctx.fillRect(a.x - a.w * 0.5, a.y + a.h, a.w, 450 - (a.y + a.h));
          } else {
            ctx.fillRect(60, a.y, 840, a.h);
          }
        }
        // Giant Stone Fist!
        this._roundRect(ctx, a.x - a.w * 0.5, a.y, a.w, a.h, 14);
        ctx.fillStyle = a.state === 'windup' ? '#9ca3af' : '#6b7280';
        ctx.fill();
        ctx.strokeStyle = a.kind === 'fast_punch' ? '#f97316' : '#e5e7eb';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Knuckle lines
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 2.5;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(a.x + k * 18, a.y + 8);
          ctx.lineTo(a.x + k * 18, a.y + a.h - 8);
          ctx.stroke();
        }
      } else if (a.kind === 'kick') {
        if (a.state === 'windup') {
          ctx.fillStyle = `rgba(251, 146, 60, ${0.2 + warnPulse * 0.22})`;
          ctx.fillRect(60, a.y, 840, a.h);
        }
        // Giant Stone Boot!
        ctx.translate(a.x, a.y + a.h * 0.5);
        if (a.dir < 0) ctx.scale(-1, 1);
        this._roundRect(ctx, -a.w * 0.5, -a.h * 0.5, a.w, a.h, 10);
        ctx.fillStyle = '#57534e';
        ctx.fill();
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Boot sole & toe
        ctx.fillStyle = '#292524';
        ctx.fillRect(-a.w * 0.5, a.h * 0.5 - 8, a.w, 8);
      } else if (a.kind === 'grandma_cane') {
        // BENGALADA DE VÓ! 👵🦯 Sweeps cleanly across the single platform at ankle height!
        if (a.state === 'windup') {
          ctx.fillStyle = `rgba(250, 204, 21, ${0.22 + warnPulse * 0.25})`;
          ctx.fillRect(350, a.y, 260, a.h);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 13px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('PULE A BENGALADA!', 480, a.y - 10);
        }
        ctx.translate(a.x, a.y + a.h * 0.5);
        if (a.dir < 0) ctx.scale(-1, 1);
        // Classic curved wooden Grandma Cane!
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-a.w * 0.45, 2);
        ctx.lineTo(a.w * 0.3, 2);
        ctx.arc(a.w * 0.3, -10, 12, Math.PI * 0.5, -Math.PI * 0.6, true);
        ctx.stroke();
        // Highlight wood grain
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-a.w * 0.42, 0);
        ctx.lineTo(a.w * 0.28, 0);
        ctx.stroke();
      } else if (a.kind === 'sardine_can') {
        // LATA DE SARDINHA! 🐟🥫 Fast low-damage silver-blue can!
        if (a.state === 'windup') {
          ctx.fillStyle = `rgba(56, 189, 248, ${0.22 + warnPulse * 0.25})`;
          ctx.fillRect(340, a.y, 280, a.h);
        }
        ctx.translate(a.x, a.y + a.h * 0.5);
        ctx.rotate(a.state === 'active' ? game.time * 16 * a.dir : 0);
        this._roundRect(ctx, -a.w * 0.5, -a.h * 0.5, a.w, a.h, 8);
        ctx.fillStyle = '#cbd5e1';
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Blue label stripe + tiny fish silhouette!
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-a.w * 0.42, -a.h * 0.3, a.w * 0.84, a.h * 0.6);
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.ellipse(-2, 0, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(12, -4);
        ctx.lineTo(12, 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // SOPHIE — A GATA FOFINHA! (+ MINI CAPA DE HERÓI QUANDO SE ALIA!)
    // -----------------------------------------------------------------------
    _renderSophie(ctx, s, game) {
      ctx.save();
      ctx.translate(s.x, s.y + s.h);
      ctx.scale(s.facing, 1);

      // Cute pastel aura
      ctx.fillStyle = s.hasCape ? 'rgba(250, 204, 21, 0.26)' : 'rgba(244, 114, 182, 0.22)';
      ctx.beginPath();
      ctx.arc(0, -16, 24 + Math.sin(game.time * 6) * 2, 0, Math.PI * 2);
      ctx.fill();

      // Tiny Red Hero Cape (when allied with Dino!!)
      if (s.hasCape) {
        const wave = Math.sin(game.time * 12) * 3;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(-4, -20);
        ctx.lineTo(-22, -13 + wave);
        ctx.lineTo(-19, -3 + wave);
        ctx.lineTo(-4, -10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Fluffy Wagging Tail
      ctx.strokeStyle = '#fff7ed';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.quadraticCurveTo(-20, -16 + Math.sin(game.time * 8) * 4, -15, -26);
      ctx.stroke();

      // Fluffy Kitten Body
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(0, -11, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Cute Kitten Head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(2, -23, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Cat Ears (white outer, pink inner!)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-7, -30); ctx.lineTo(-10, -40); ctx.lineTo(-1, -33); ctx.closePath();
      ctx.moveTo(4, -33); ctx.lineTo(12, -40); ctx.lineTo(11, -29); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.moveTo(-6, -31); ctx.lineTo(-8, -37); ctx.lineTo(-3, -33); ctx.closePath();
      ctx.moveTo(6, -33); ctx.lineTo(10, -37); ctx.lineTo(10, -31); ctx.closePath();
      ctx.fill();

      // Pink Bow!
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(-2, -33, 3, 0, Math.PI * 2);
      ctx.fill();

      // Big Sparkling Eyes (or happy ^ ^ eyes when being petted!)
      if (s.happyTimer > 0) {
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-2, -23, 3, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(7, -23, 3, Math.PI, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(-2, -23, 3.2, 0, Math.PI * 2);
        ctx.arc(7, -23, 3.2, 0, Math.PI * 2);
        ctx.fill();
        // Sparkle dots
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-1, -24.2, 1.3, 0, Math.PI * 2);
        ctx.arc(8, -24.2, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rosy Cheeks & Tiny :3 Mouth
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-6, -20, 2.8, 1.6, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -20, 2.8, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(2.5, -20, 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _renderDuoSlash(ctx, boss) {
      const f = boss.duo.slashFlash / 0.65;
      ctx.save();
      ctx.globalAlpha = f;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 14 * f;
      ctx.beginPath();
      ctx.moveTo(boss.bodyX - 130, boss.bodyY + 110);
      ctx.lineTo(boss.bodyX + 130, boss.bodyY - 70);
      ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 10 * f;
      ctx.beginPath();
      ctx.moveTo(boss.bodyX + 130, boss.bodyY + 110);
      ctx.lineTo(boss.bodyX - 130, boss.bodyY - 70);
      ctx.stroke();
      ctx.restore();
    }

    _renderBossBubbles(ctx, boss) {
      if (boss.speech) {
        this._drawSpeechBubble(ctx, boss.bodyX, Math.max(90, boss.bodyY - 30), boss.speech, '#ef4444');
      }
      if (boss.sophie.active && boss.sophie.speech) {
        this._drawSpeechBubble(ctx, boss.sophie.x, boss.sophie.y - 16, boss.sophie.speech, '#ec4899');
      }
    }

    // -----------------------------------------------------------------------
    // PROJECTILES (Kunai, Pisão Shockwave, Sophie Cute Hearts & Stars)
    // -----------------------------------------------------------------------
    _renderProjectiles(ctx, game) {
      for (let i = 0; i < game.projectiles.length; i++) {
        const pr = game.projectiles[i];
        ctx.save();
        ctx.translate(pr.x, pr.y);
        if (pr.kind === 'kunai') {
          ctx.rotate(pr.angle || 0);
          // Steel Kunai blade + ring pommel!
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(-2, -4.5);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-2, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Handle + ring
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(-12, 0);
          ctx.stroke();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(-14.5, 0, 2.5, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pr.kind === 'stomp_wave') {
          // Ovo Jonas Pisão Shockwave!
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.moveTo(-14, 12);
          ctx.lineTo(0, -14);
          ctx.lineTo(14, 12);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (pr.kind === 'cute_heart') {
          this._drawHeart(ctx, 0, 4, 11, '#f472b6', '#ffffff');
        } else if (pr.kind === 'cute_star') {
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#f472b6';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let s = 0; s < 10; s++) {
            const a = (s * Math.PI) / 5 + game.time * 4;
            const r = s % 2 === 0 ? 11 : 5;
            if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _renderParticlesAndTexts(ctx, game) {
      for (let i = 0; i < game.particles.length; i++) {
        const pt = game.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.heart) {
          this._drawHeart(ctx, pt.x, pt.y, pt.size * 1.4, pt.color);
        } else if (pt.square) {
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = 0; i < game.texts.length; i++) {
        const tx = game.texts[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, tx.life / (tx.maxLife * 0.45)));
        ctx.font = `bold ${tx.size}px "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
        ctx.restore();
      }
    }

    // -----------------------------------------------------------------------
    // CLEAN HUD (HP, 3-Hit Heal Meter, Kunais, Coins, Shop Button, Boss Bars!)
    // -----------------------------------------------------------------------
    _renderHUD(ctx, game) {
      const p = game.player;

      // Top-left panel
      this._roundRect(ctx, 12, 10, 340, 82, 12);
      ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Row 1: Hearts (HP)
      const heartsPerRow = Math.min(p.maxHp, 15);
      const heartSpacing = heartsPerRow > 10 ? 19 : 23;
      for (let i = 0; i < p.maxHp; i++) {
        const hx = 28 + i * heartSpacing;
        const hy = 30;
        const filled = i < p.hp;
        this._drawHeart(ctx, hx, hy, heartsPerRow > 10 ? 7.5 : 8.8, filled ? '#f43f5e' : '#334155', filled ? '#fecdd3' : '#475569');
      }

      // Row 2: 3-Hit Heal Charge Meter (3 hits = +2 ♥!)
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.fillStyle = '#cbd5e1';
      ctx.textAlign = 'left';
      ctx.fillText('CURA (+2♥):', 22, 54);
      for (let i = 0; i < 3; i++) {
        const lit = i < p.healHits;
        ctx.fillStyle = lit ? '#4ade80' : '#334155';
        ctx.beginPath();
        ctx.arc(98 + i * 16, 50, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = lit ? '#dcfce7' : '#64748b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      if (p.healHits >= 3) {
        const pulse = Math.sin(game.time * 10) * 0.5 + 0.5;
        ctx.fillStyle = pulse > 0.4 ? '#4ade80' : '#fde047';
        ctx.font = 'bold 11px "Segoe UI", sans-serif';
        ctx.fillText('[Q] PRONTA!', 144, 54);
      } else {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px "Segoe UI", sans-serif';
        ctx.fillText(`${p.healHits}/3 golpes`, 144, 54);
      }

      // Row 3: Kunais + Coins + Clickable Shop Button!
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.fillStyle = p.kunais > 0 ? '#38bdf8' : '#f87171';
      ctx.fillText(`✦ Kunais: ${p.kunais}/${p.maxKunais}`, 22, 78);

      ctx.fillStyle = '#fde047';
      ctx.fillText(`$ ${p.coins}`, 144, 78);

      this._drawButton(ctx, 'open_shop', 228, 60, 114, 24, 'LOJA [B]', {
        bg: '#ca8a04',
        hoverBg: '#eab308',
        font: 'bold 11px "Segoe UI", sans-serif',
        radius: 6
      }, game);

      // Katana Hold-Charge Bar right above Dino when charging!
      if (p.holdingAfterAttack && p.chargeTime > 0.1) {
        const pct = Math.min(1, p.chargeTime / 0.45);
        const bx = p.cx - game.camX - 24;
        const by = p.y - game.camY - 14;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(bx, by, 48, 6);
        ctx.fillStyle = pct >= 1 ? '#fde047' : '#38bdf8';
        ctx.fillRect(bx + 1, by + 1, 46 * pct, 4);
      }

      // Top-right Room & Abilities pill
      this._roundRect(ctx, W - 266, 10, 254, 52, 12);
      ctx.fillStyle = 'rgba(10, 15, 26, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.fillText(game.room.title, W - 24, 30);

      const abils = [];
      if (p.abilities.dash) abils.push('DASH ✓');
      if (p.abilities.doubleJump) abils.push('DOUBLE JUMP ✓');
      ctx.fillStyle = abils.length ? '#4ade80' : '#94a3b8';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.fillText(abils.length ? abils.join('  •  ') : 'Dano: ' + p.getKatanaDamage(0), W - 24, 50);

      // Boss / Sophie Bottom HUD Bar!
      if (game.boss) {
        this._renderBossHUD(ctx, game.boss, game);
      }
    }

    _renderBossHUD(ctx, boss, game) {
      if (boss.stage === 'sophie_pet') {
        // Forced Petting Progress Bar!
        const bw = 460;
        const bx = (W - bw) * 0.5;
        const by = H - 82;
        this._roundRect(ctx, bx - 14, by - 26, bw + 28, 72, 14);
        ctx.fillStyle = 'rgba(24, 10, 24, 0.88)';
        ctx.fill();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fbcfe8';
        ctx.font = 'bold 15px "Segoe UI", sans-serif';
        ctx.fillText('FAÇA CARINHO NA SOPHIE! Aperte [X / J / Clique] várias vezes!', W * 0.5, by - 6);

        ctx.fillStyle = '#3f1d38';
        this._roundRect(ctx, bx, by + 8, bw, 22, 8);
        ctx.fill();
        const pct = Math.min(1, boss.sophie.petCount / boss.sophie.petTarget);
        ctx.fillStyle = '#f472b6';
        this._roundRect(ctx, bx + 2, by + 10, (bw - 4) * pct, 18, 6);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.fillText(`CARINHO: ${boss.sophie.petCount} / ${boss.sophie.petTarget} ♥`, W * 0.5, by + 23);
        return;
      }

      if (boss.stage === 'duo_ready') {
        const pulse = Math.sin(game.time * 12) * 0.5 + 0.5;
        this._roundRect(ctx, W * 0.5 - 270, H - 88, 540, 56, 14);
        ctx.fillStyle = pulse > 0.5 ? 'rgba(202, 138, 4, 0.94)' : 'rgba(234, 88, 12, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 19px "Segoe UI", sans-serif';
        ctx.fillText('APERTE [X / J / Clique] — GOLPE FINAL JUNTOS!!', W * 0.5, H - 62);
        ctx.font = 'bold 12px "Segoe UI", sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('GOLEM DE PEDRA: 1 / 1 HP  •  DINO HERÓI + SOPHIE!', W * 0.5, H - 42);
        return;
      }

      if (boss.stage === 'phase1' || boss.stage === 'phase2' || boss.stage === 'phase3' || boss.stage === 'trans2' || boss.stage === 'trans3') {
        const bw = boss.phase === 2 ? 560 : 380; // Visually shows Phase 2 has MUCH more HP!
        const bx = (W - bw) * 0.5;
        const by = H - 56;
        this._roundRect(ctx, bx - 10, by - 22, bw + 20, 48, 10);
        ctx.fillStyle = 'rgba(15, 12, 20, 0.84)';
        ctx.fill();
        ctx.strokeStyle = boss.phase === 2 ? '#f97316' : '#ef4444';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        const phaseLabel = boss.phase === 2
          ? 'GOLEM DE PEDRA — FASE 2 / 3 (A MAIS DIFÍCIL!)'
          : `GOLEM DE PEDRA — FASE ${boss.phase} / 3`;
        ctx.fillText(phaseLabel, W * 0.5, by - 6);

        ctx.fillStyle = '#292524';
        this._roundRect(ctx, bx, by + 4, bw, 14, 6);
        ctx.fill();
        const pct = Math.max(0, boss.hp / Math.max(1, boss.maxHp));
        ctx.fillStyle = boss.phase === 2 ? '#f97316' : '#ef4444';
        this._roundRect(ctx, bx + 2, by + 6, (bw - 4) * pct, 10, 4);
        ctx.fill();
      }
    }

    _renderBanner(ctx, banner) {
      const alpha = Math.min(1, banner.timer * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      this._roundRect(ctx, W * 0.5 - 290, 96, 580, 62, 12);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.88)';
      ctx.fill();
      ctx.strokeStyle = banner.color || '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = banner.color || '#4ade80';
      ctx.font = 'bold 20px "Segoe UI", sans-serif';
      ctx.fillText(banner.title, W * 0.5, 121);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(banner.subtitle, W * 0.5, 144);
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // MENUZINHO DA LOJA (ONLY Damage & HP Upgrades!)
    // -----------------------------------------------------------------------
    _renderShopOverlay(ctx, game) {
      const p = game.player;
      ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
      ctx.fillRect(0, 0, W, H);

      const mw = 520, mh = 340;
      const mx = (W - mw) * 0.5;
      const my = (H - mh) * 0.5;

      this._roundRect(ctx, mx, my, mw, mh, 16);
      ctx.fillStyle = '#111827';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 24px "Segoe UI", sans-serif';
      ctx.fillText('MENUZINHO DA LOJA', W * 0.5, my + 40);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 16px "Segoe UI", sans-serif';
      ctx.fillText(`Suas Moedas:  $ ${p.coins}`, W * 0.5, my + 70);

      // Upgrade 1: DANO
      const dmgPrice = p.getDamageUpgradePrice();
      const canBuyDmg = dmgPrice !== null && p.coins >= dmgPrice;
      this._roundRect(ctx, mx + 26, my + 95, mw - 52, 82, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 17px "Segoe UI", sans-serif';
      ctx.fillText(`[1] Melhoria de Dano  (Nível ${p.shopDamageLevel}/5)`, mx + 44, my + 125);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(`Katana +4 dano & Kunai mais forte (Atual: ${p.getKatanaDamage(0)} dano)`, mx + 44, my + 150);

      this._drawButton(
        ctx,
        'buy_damage',
        mx + mw - 166,
        my + 115,
        124,
        42,
        dmgPrice === null ? 'MÁXIMO' : `COMPRAR $${dmgPrice}`,
        { bg: '#ca8a04', hoverBg: '#eab308', disabled: !canBuyDmg, font: 'bold 14px "Segoe UI", sans-serif' },
        game
      );

      // Upgrade 2: VIDA
      const hpPrice = p.getHpUpgradePrice();
      const canBuyHp = hpPrice !== null && p.coins >= hpPrice;
      this._roundRect(ctx, mx + 26, my + 190, mw - 52, 82, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 17px "Segoe UI", sans-serif';
      ctx.fillText(`[2] Melhoria de Vida  (Nível ${p.shopHpLevel}/5)`, mx + 44, my + 220);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText(`+1 Coração Máximo e cura +1♥ na hora (Atual: ${p.maxHp} ♥)`, mx + 44, my + 245);

      this._drawButton(
        ctx,
        'buy_hp',
        mx + mw - 166,
        my + 210,
        124,
        42,
        hpPrice === null ? 'MÁXIMO' : `COMPRAR $${hpPrice}`,
        { bg: '#e11d48', hoverBg: '#f43f5e', disabled: !canBuyHp, font: 'bold 14px "Segoe UI", sans-serif' },
        game
      );

      this._drawButton(ctx, 'close_shop', W * 0.5 - 105, my + mh - 50, 210, 36, 'Voltar ao Jogo [B / Esc]', {
        bg: '#334155',
        hoverBg: '#475569',
        font: 'bold 14px "Segoe UI", sans-serif'
      }, game);
    }

    // -----------------------------------------------------------------------
    // MAP OVERLAY
    // -----------------------------------------------------------------------
    _renderMapOverlay(ctx, game) {
      ctx.fillStyle = 'rgba(5, 8, 16, 0.8)';
      ctx.fillRect(0, 0, W, H);

      const mw = 740, mh = 320;
      const mx = (W - mw) * 0.5;
      const my = (H - mh) * 0.5;
      this._roundRect(ctx, mx, my, mw, mh, 16);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.fillText('MAPA — DINO HERÓI METROIDVANIA', W * 0.5, my + 38);

      const cellW = 72, cellH = 56, gapX = 6, gapY = 14;
      const ox = mx + 26;
      const oy = my + 90;

      Object.keys(game.rooms).forEach((id) => {
        const r = game.rooms[id];
        const visited = game.visitedRooms.has(id);
        const current = game.room.id === id;
        const rx = ox + r.gx * (cellW + gapX);
        const ry = oy + r.gy * (cellH + gapY);

        this._roundRect(ctx, rx, ry, cellW, cellH, 8);
        ctx.fillStyle = current
          ? '#22c55e'
          : visited
          ? (r.isBossRoom ? '#991b1b' : r.phase === 3 ? '#5b21b6' : r.phase === 2 ? '#9a3412' : '#1e40af')
          : '#1e293b';
        ctx.fill();
        ctx.strokeStyle = current ? '#ffffff' : '#475569';
        ctx.lineWidth = current ? 2.5 : 1.2;
        ctx.stroke();

        ctx.fillStyle = visited ? '#ffffff' : '#64748b';
        ctx.font = 'bold 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        const shortName = r.isBossRoom ? 'GOLEM BOSS' : r.title.replace(/^Fase \d · /, '');
        ctx.fillText(visited ? shortName.slice(0, 11) : '???', rx + cellW * 0.5, ry + cellH * 0.5 + 3);
      });

      this._drawButton(ctx, 'resume', W * 0.5 - 90, my + mh - 50, 180, 34, 'Fechar Mapa [M]', {
        bg: '#334155',
        hoverBg: '#475569',
        font: 'bold 13px "Segoe UI", sans-serif'
      }, game);
    }

    // -----------------------------------------------------------------------
    // PAUSE OVERLAY
    // -----------------------------------------------------------------------
    _renderPauseOverlay(ctx, game) {
      ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
      ctx.fillRect(0, 0, W, H);

      const mw = 340, mh = 290;
      const mx = (W - mw) * 0.5;
      const my = (H - mh) * 0.5;
      this._roundRect(ctx, mx, my, mw, mh, 16);
      ctx.fillStyle = '#111827';
      ctx.fill();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 24px "Segoe UI", sans-serif';
      ctx.fillText('PAUSA', W * 0.5, my + 44);

      this._drawButton(ctx, 'resume', mx + 50, my + 74, mw - 100, 38, 'Continuar [Esc]', { bg: '#16a34a', hoverBg: '#22c55e' }, game);
      this._drawButton(ctx, 'open_shop', mx + 50, my + 122, mw - 100, 38, 'Menuzinho da Loja [B]', { bg: '#ca8a04', hoverBg: '#eab308' }, game);
      this._drawButton(ctx, 'respawn', mx + 50, my + 170, mw - 100, 38, 'Voltar ao Checkpoint', { bg: '#2563eb', hoverBg: '#3b82f6' }, game);
      this._drawButton(ctx, 'title', mx + 50, my + 218, mw - 100, 38, 'Tela Inicial', { bg: '#475569', hoverBg: '#64748b' }, game);
    }

    // -----------------------------------------------------------------------
    // TITLE SCREEN
    // -----------------------------------------------------------------------
    _renderTitle(ctx, game) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(1, '#1e3a34');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Minimalist hero silhouette circles
      ctx.fillStyle = 'rgba(74, 222, 128, 0.08)';
      ctx.beginPath();
      ctx.arc(W * 0.5, 220, 190, 0, Math.PI * 2);
      ctx.fill();

      // Title
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.font = '900 50px "Segoe UI", sans-serif';
      ctx.fillText('DINO HERÓI', W * 0.5, 118);

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.fillText('METROIDVANIA  •  KATANA, KUNAIS, O GOLEM DE PEDRA & SOPHIE!', W * 0.5, 152);

      // Cute Hero Showcase (Dino + Sophie!)
      const dummyDino = new DH.DinoPlayer(W * 0.5 - 70, 215, false);
      dummyDino.facing = 1;
      dummyDino._updateCape(0.016, game.time);
      this._renderPlayer(ctx, dummyDino, game);

      this._renderSophie(ctx, {
        x: W * 0.5 + 56,
        y: 217,
        w: 36,
        h: 34,
        facing: -1,
        hasCape: true,
        happyTimer: Math.sin(game.time * 2) > 0.3 ? 1 : 0
      }, game);

      // Buttons
      this._drawButton(ctx, 'start_adventure', W * 0.5 - 165, 290, 330, 50, 'JOGAR AVENTURA (FASE 1 → BOSS)', {
        bg: '#16a34a',
        hoverBg: '#22c55e',
        font: 'bold 17px "Segoe UI", sans-serif'
      }, game);

      this._drawButton(ctx, 'start_boss', W * 0.5 - 165, 352, 330, 42, 'IR DIRETO AO BOSS (GOLEM & SOPHIE)', {
        bg: '#dc2626',
        hoverBg: '#ef4444',
        font: 'bold 14px "Segoe UI", sans-serif'
      }, game);

      this._drawButton(ctx, 'toggle_easy', W * 0.5 - 125, 406, 250, 34, `Modo Fácil: ${game.easyMode ? 'LIGADO (+Vida)' : 'DESLIGADO'}`, {
        bg: game.easyMode ? '#0284c7' : '#334155',
        hoverBg: game.easyMode ? '#0ea5e9' : '#475569',
        font: 'bold 13px "Segoe UI", sans-serif'
      }, game);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.fillText('Katanada (Segure após atacar = +Dano!)  •  Kunai (Quebre caixas!)  •  3 golpes = Curar +2♥ [Q]  •  Loja [B]', W * 0.5, 476);
    }

    // -----------------------------------------------------------------------
    // VICTORY SCREEN (Dino Herói + Sophie com Mini Capa!)
    // -----------------------------------------------------------------------
    _renderVictory(ctx, game) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e1b4b');
      g.addColorStop(1, '#4c1d4b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Floating celebration hearts
      for (let i = 0; i < 14; i++) {
        const hx = ((i * 83 + game.time * 24) % (W + 40)) - 20;
        const hy = (H - ((i * 67 + game.time * 38) % (H + 40)));
        this._drawHeart(ctx, hx, hy, 8 + (i % 3) * 3, i % 2 === 0 ? 'rgba(244,114,182,0.35)' : 'rgba(250,204,21,0.35)');
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = '900 44px "Segoe UI", sans-serif';
      ctx.fillText('VITÓRIA HEROICA!!', W * 0.5, 94);

      ctx.fillStyle = '#fbcfe8';
      ctx.font = 'bold 18px "Segoe UI", sans-serif';
      ctx.fillText('Dino Herói & Sophie derrotaram o Golem de Pedra com UM GOLPE JUNTOS! ♥', W * 0.5, 132);

      // Dino & Sophie celebrating side by side!
      const hero = new DH.DinoPlayer(W * 0.5 - 64, 210 - Math.abs(Math.sin(game.time * 6)) * 12, false);
      hero.facing = 1;
      hero._updateCape(0.016, game.time);
      this._renderPlayer(ctx, hero, game);

      this._renderSophie(ctx, {
        x: W * 0.5 + 48,
        y: 212 - Math.abs(Math.sin(game.time * 6 + 0.8)) * 14,
        w: 36,
        h: 34,
        facing: -1,
        hasCape: true,
        happyTimer: 1
      }, game);

      // Stats Box
      const mins = Math.floor(game.playTime / 60);
      const secs = Math.floor(game.playTime % 60);
      const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
      this._roundRect(ctx, W * 0.5 - 230, 276, 460, 108, 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px "Segoe UI", sans-serif';
      ctx.fillText(`Tempo de Aventura: ${timeStr}   •   Moedas Restantes: $${game.player.coins}`, W * 0.5, 310);
      ctx.fillText(`Melhorias da Loja: Dano Nv.${game.player.shopDamageLevel}  |  Vida Nv.${game.player.shopHpLevel}`, W * 0.5, 338);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`Vida Máxima: ${game.player.maxHp} ♥   •   Dano Katana: ${game.player.getKatanaDamage(0)}`, W * 0.5, 366);

      this._drawButton(ctx, 'start_adventure', W * 0.5 - 150, 412, 300, 48, 'JOGAR NOVAMENTE!', {
        bg: '#16a34a',
        hoverBg: '#22c55e',
        font: 'bold 17px "Segoe UI", sans-serif'
      }, game);
    }
  }

  DH.Renderer = Renderer;
})(window.DH = window.DH || {});
