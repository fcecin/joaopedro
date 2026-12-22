// Heroes and bosses of the home page. The renderers of the games draw them.
// Each function draws around the origin. The hero has its feet at y = 0.
(function (JP) {
  'use strict';

  const SLASH = 0.14;

  // While a world is selected, its hero attacks one time each 0.9 seconds.
  function attackTimer(time, hot) {
    const t = time % 0.9;
    return hot > 0.5 && t < SLASH * 1.6 ? Math.max(0.001, SLASH - t / 1.6) : 0;
  }

  function hero(w, h, time, hot, extra) {
    return Object.assign({
      x: -w / 2, y: -h, w, h, centerX: 0, centerY: -h / 2,
      facing: 1, animTime: time, vx: hot > 0.5 ? 200 : 0, grounded: true,
      squashX: 1, squashY: 1, invulnTimer: 0, hurtFlash: 0, webbedTimer: 0, webShakeAnim: 0,
      attackDir: 'side', attackTimer: attackTimer(time, hot)
    }, extra);
  }

  function boss(w, h, time, phase, extra) {
    return Object.assign({
      state: 'idle', phase, x: -w / 2, y: -h / 2, w, h, centerX: 0, centerY: 0,
      facing: -1, animTime: time, hurtFlash: 0, calloutTimer: 0
    }, extra);
  }

  const garfo = {
    heroScale: 4.1,
    bossScale: 2.5,
    hero(ctx, time, hot) {
      GV.Renderer.prototype._drawPlayer.call(null, ctx,
        hero(22, 44, time, hot, { dashGhosts: [], spinTimer: 0, abilities: { sharpProngs: true } }));
    },
    boss(ctx, time, hot) {
      GV.drawBoss(ctx, boss(78, 96, time, hot > 0.5 ? 2 : 1));
    }
  };

  const capivara = {
    heroScale: 4.4,
    bossScale: 2.1,
    hero(ctx, time, hot) {
      CV.Renderer.prototype._drawPlayer.call(null, ctx,
        hero(34, 32, time, hot, {
          dodgeGhosts: [], dodgeTimer: 0, isWallClinging: false, wallDir: 0, perfectDodgeFlash: 0,
          abilities: { sharpClaws: true }
        }));
    },
    boss(ctx, time, hot) {
      CV.drawBoss(ctx, boss(104, 132, time, hot > 0.5 ? 3 : 1, {
        eyeTargetX: -180, eyeTargetY: 60, punchSide: 1, punchFlash: hot > 0.5 && time % 0.5 < 0.14 ? 0.1 : 0,
        clothActive: false, clothWarn: 0, clothWhipTimer: 0, pillowSwing: 0, kickTimer: 0, rocketAimTimer: 0
      }));
    }
  };

  const dinoRenderer = new DH.Renderer(document.createElement('canvas'));
  const dinoPlayer = new DH.DinoPlayer(-15, -36, false);
  let dinoTime = 0;

  const dinossauro = {
    heroScale: 4.3,
    bossScale: 1.35,
    hero(ctx, time, hot) {
      const dt = Math.min(0.05, Math.max(0, time - dinoTime));
      dinoTime = time;
      dinoPlayer.vx = hot > 0.5 ? 200 : 0;
      dinoPlayer.runAnim = hot > 0.5 ? time * 14 : 0;
      dinoPlayer.attackDur = SLASH;
      dinoPlayer.attackDir = 'side';
      dinoPlayer.attackChargedLevel = 2;
      dinoPlayer.attackTimer = attackTimer(time, hot);
      dinoPlayer._updateCape(dt, time);
      dinoRenderer._renderPlayer(ctx, dinoPlayer, { time });
    },
    boss(ctx, time, hot) {
      dinoRenderer._renderGolemBackground(ctx, {
        stage: 'idle', phase: hot > 0.5 ? 3 : 1, bodyX: 0, bodyY: -80, headDip: Math.sin(time * 2) * 5, headHitFlash: 0,
        getHeadRect() { return { x: -58, y: this.bodyY - 22 + this.headDip, w: 116, h: 78 }; }
      }, { time });
    },
    friend(ctx, time) {
      dinoRenderer._renderSophie(ctx, {
        x: 0, y: -34, w: 36, h: 34, facing: -1, hasCape: true, happyTimer: Math.sin(time * 2) > 0.3 ? 1 : 0
      }, { time });
    }
  };

  JP.actors = { garfo, capivara, dinossauro };
})(window.JP = window.JP || {});
