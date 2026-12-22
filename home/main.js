// Home page. CSS sets the layout of the worlds, and the two canvases follow it.
(function (JP) {
  'use strict';

  const INK = '#1d0b3a';
  const MESSAGE = 'E aí! João Pedro apresenta três jogos: Garfo & A Banana, Capivara e Dino Herói!' +
    '      Um abraço pro Zé Florildo, pro Zé Cogumelo, pro Rei do Xadrez, pro Super Manga, pro Ovo Jonas Boxeador e pra gatinha Sophie!' +
    '      Cuidado com o Lorde Bananaranha, com o Copo de Suco Ciclope e com o Golem de Pedra!' +
    '      O pelicano só está de passagem.' +
    '      Escolha com as setas e aperte Enter. Bom jogo!      ';

  const stage = document.getElementById('actors');
  const ctx = stage.getContext('2d');
  // The pelican goes in front of the text, so it has its own canvas.
  const pelican = document.getElementById('pelican');
  const pelicanCtx = pelican.getContext('2d');
  const scenes = new JP.Scenes(document.getElementById('scenes'));
  const footer = document.querySelector('footer');
  const title = document.querySelector('h1');
  const pauseButton = document.getElementById('pause');
  const links = [...document.querySelectorAll('.world')];
  const worlds = links.map((el, i) => ({ el, id: el.id, time: 4 + i * 7, hot: 0, warp: 0 }));
  const look = { x: 0, y: 0, toX: 0, toY: 0 };

  let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let clock = 0;
  let last = 0;
  let queued = false;
  let leaving = null;

  // ---- Layout ----

  const portrait = matchMedia('(max-aspect-ratio: 1/1)');

  function measure() {
    const slant = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--slant'));
    worlds.forEach((world, i) => {
      const r = world.el.getBoundingClientRect();
      const a = i > 0 ? slant : 0, b = i < worlds.length - 1 ? slant : 0;
      Object.assign(world, { x: r.left, y: r.top, w: r.width, h: r.height });
      world.corners = portrait.matches
        ? [[r.left, r.top + a], [r.right, r.top], [r.right, r.bottom - b], [r.left, r.bottom]]
        : [[r.left + a, r.top], [r.right, r.top], [r.right - b, r.bottom], [r.left, r.bottom]];
    });
  }

  function trace(corners) {
    ctx.beginPath();
    corners.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
  }

  // ---- Drawing ----

  function at(x, y, scale, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }

  function plank(x, y, width, unit) {
    ctx.beginPath();
    ctx.roundRect(x - width / 2, y, width, 17 * unit, 6 * unit);
    ctx.fillStyle = '#c98240';
    ctx.fill();
    ctx.fillStyle = '#f3bd74';
    ctx.fillRect(x - width / 2 + 5 * unit, y + 2 * unit, width - 10 * unit, 5 * unit);
    ctx.lineWidth = 4 * unit;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function drawWorld(world) {
    const actor = JP.actors[world.id];
    const { x, y, w, h, time, hot } = world;
    const tall = portrait.matches;
    const unit = tall ? Math.min(w / 640, h / 330) : Math.min(w / 440, h / 760);
    const cx = x + w * (tall ? 0.76 : 0.5) + look.x * 10;
    const base = y + h * (tall ? 0.8 : 0.63);
    const bob = Math.sin(time * 1.7) * 7 * unit;
    const jump = Math.abs(Math.sin(time * 3.5)) * 26 * unit * hot;

    ctx.save();
    trace(world.corners);
    ctx.clip();
    const bossY = base - (170 + 12 * hot) * unit - bob;
    at(cx + 62 * unit + look.x * 14, bossY, actor.bossScale * unit * (1 + 0.14 * hot), () => actor.boss(ctx, time, hot));
    plank(cx - 62 * unit, base + bob, 210 * unit, unit);
    at(cx - 72 * unit, base + bob - jump, actor.heroScale * unit, () => actor.hero(ctx, time, hot));
    if (actor.friend) at(cx + 6 * unit, base + bob, 2.1 * unit, () => actor.friend(ctx, time));
    if (world.warp > 0) {
      ctx.globalAlpha = world.warp * world.warp;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }

  function drawDividers() {
    ctx.lineCap = 'butt';
    for (const world of worlds.slice(1)) {
      const [a, b, , d] = world.corners;
      const end = portrait.matches ? b : d;
      for (const [width, color] of [[17, INK], [8, '#fff']]) {
        ctx.beginPath();
        ctx.moveTo(...a);
        ctx.lineTo(...end);
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
    }
  }

  let letters = [];
  let messageWidth = 1;
  let messageFont = '';

  function measureMessage(size) {
    messageFont = `${size}px "Bagel Fat One", system-ui, sans-serif`;
    ctx.font = messageFont;
    let x = 0;
    letters = [...MESSAGE].map((char) => {
      const letter = { char, x };
      x += ctx.measureText(char).width + size * 0.03;
      return letter;
    });
    messageWidth = x;
  }

  function drawRoad(width, top, height) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, top, width, height);
    // Copper bars, as on an Amiga.
    for (let i = 0; i < 7; i++) {
      const y = top + height * (0.5 + 0.42 * Math.sin(clock * 1.5 + i * 0.42)), size = height * 0.13;
      const bar = ctx.createLinearGradient(0, y - size, 0, y + size);
      const color = `hsl(${(258 + i * 17) % 360} 75% 42%`;
      bar.addColorStop(0, color + ' / 0)');
      bar.addColorStop(0.5, color + ' / 1)');
      bar.addColorStop(1, color + ' / 0)');
      ctx.fillStyle = bar;
      ctx.fillRect(0, Math.max(top, y - size), width, Math.min(top + height, y + size) - Math.max(top, y - size));
    }
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, top, width, 5);

    const offset = clock * 150 - width * 0.12;
    ctx.font = messageFont;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = height * 0.1;
    ctx.strokeStyle = INK;
    for (const letter of letters) {
      const x = ((letter.x - offset + 80) % messageWidth + messageWidth) % messageWidth - 80;
      if (x > width) continue;
      const y = top + height * 0.52 + Math.sin(x * 0.011 + clock * 3.2) * height * 0.15;
      ctx.strokeText(letter.char, x, y);
      ctx.fillStyle = `hsl(${46 + 26 * Math.sin(x * 0.006 - clock * 2)} 100% 66%)`;
      ctx.fillText(letter.char, x, y);
    }
  }

  function drawPelican(width, top, height, dpr) {
    const w = 260, h = 220, scale = height / 84 * 0.95;
    const ridden = clock * 135 + width * 0.3;
    const x = ridden % (width + 700) - 150;
    if (pelican.width !== w * dpr) {
      pelican.width = w * dpr;
      pelican.height = h * dpr;
    }
    pelican.style.transform = `translate(${x - w / 2}px, ${top + 3 - h + 10}px)`;
    pelicanCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pelicanCtx.clearRect(0, 0, w, h);
    pelicanCtx.translate(w / 2, h - 10);
    pelicanCtx.scale(scale, scale);
    JP.drawPelican(pelicanCtx, ridden / scale, clock);
  }

  title.innerHTML = [...title.textContent].map((c) => `<span aria-hidden="true">${c}</span>`).join('');
  const titleLetters = [...title.children];

  function waveTitle() {
    titleLetters.forEach((el, i) => {
      const a = clock * 2.6 - i * 0.42;
      el.style.transform = `translateY(${(Math.sin(a) * 0.09).toFixed(3)}em) rotate(${(Math.cos(a) * 5).toFixed(2)}deg)`;
    });
  }

  function render() {
    const width = innerWidth, height = innerHeight, dpr = Math.min(2, Math.ceil(devicePixelRatio || 1));
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    const road = footer.getBoundingClientRect();
    if (stage.width !== w || stage.height !== h) {
      stage.width = w;
      stage.height = h;
      measureMessage(Math.round(road.height * 0.44));
    }
    measure();
    scenes.draw(worlds, width, height, look);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    worlds.forEach(drawWorld);
    drawDividers();
    drawRoad(width, road.top, road.height);
    drawPelican(width, road.top, road.height, dpr);
    waveTitle();
  }

  // ---- Time ----

  // A slow computer gets a background with fewer pixels.
  let slow = 0;
  function adapt(ms) {
    slow = slow * 0.95 + (ms > 24 ? 0.05 : 0);
    if (slow > 0.6 && scenes.scale > 0.3) {
      scenes.scale *= 0.75;
      slow = 0;
    }
  }

  function step(dt) {
    clock += dt;
    const ease = 1 - Math.exp(-dt * 7);
    look.x += (look.toX - look.x) * ease;
    look.y += (look.toY - look.y) * ease;
    for (const world of worlds) {
      const on = world.el.classList.contains('on') ? 1 : 0;
      world.hot += (on - world.hot) * ease;
      world.time += dt * (1 + world.hot * 0.8);
      world.warp = leaving === world ? Math.min(1, world.warp + dt / 0.5) : 0;
    }
  }

  function tick(now) {
    queued = false;
    const ms = now - last;
    last = now;
    if (running) {
      if (ms < 250) adapt(ms);
      step(Math.min(0.05, ms / 1000));
    }
    render();
    if (running) queue();
  }

  function queue() {
    if (!queued) requestAnimationFrame(tick);
    queued = true;
  }

  function setRunning(value) {
    running = value;
    pauseButton.classList.toggle('paused', !running);
    pauseButton.title = running ? 'Pausar animação' : 'Ligar animação';
    pauseButton.setAttribute('aria-label', pauseButton.title);
    last = performance.now();
    queue();
  }

  // ---- Selection ----

  function select(link) {
    if (leaving) return;
    links.forEach((el) => el.classList.toggle('on', el === link));
    queue();
  }

  function move(direction) {
    const now = links.findIndex((el) => el.classList.contains('on'));
    const next = now < 0 ? (direction > 0 ? 0 : links.length - 1) : (now + direction + links.length) % links.length;
    links[next].focus();
    select(links[next]);
  }

  function enter(world) {
    if (leaving) return;
    leaving = world;
    world.el.classList.add('go');
    setTimeout(() => { location.href = world.el.href; }, 520);
  }

  worlds.forEach((world) => {
    const { el } = world;
    el.addEventListener('pointerenter', () => select(el));
    el.addEventListener('pointerleave', () => select(links.find((other) => other === document.activeElement)));
    el.addEventListener('focus', () => select(el));
    el.addEventListener('blur', () => select(null));
    el.addEventListener('click', (e) => {
      if (!running || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      enter(world);
    });
    el.addEventListener('transitionend', queue);
  });

  addEventListener('keydown', (e) => {
    const direction = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!direction || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    move(direction);
  });

  addEventListener('pointermove', (e) => {
    look.toX = e.clientX / innerWidth * 2 - 1;
    look.toY = 1 - e.clientY / innerHeight * 2;
  });

  // The games accept a gamepad, so the menu accepts one too.
  let padHeld = true;
  setInterval(() => {
    const pad = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
    if (!pad || document.hidden) return;
    const pressed = (i) => pad.buttons[i] && pad.buttons[i].pressed;
    const axis = Math.abs(pad.axes[0]) > 0.5 ? Math.sign(pad.axes[0]) : 0;
    const direction = pressed(14) || pressed(12) ? -1 : pressed(15) || pressed(13) ? 1 : axis;
    const chosen = worlds.find((world) => world.el.classList.contains('on'));
    if (!padHeld && direction) move(direction);
    else if (!padHeld && pressed(0) && chosen) chosen.el.click();
    padHeld = Boolean(direction || pressed(0));
  }, 50);

  pauseButton.addEventListener('click', () => setRunning(!running));
  addEventListener('resize', queue);
  // The browser can show this page again from its cache, after the player comes back.
  addEventListener('pageshow', () => {
    leaving = null;
    links.forEach((el) => el.classList.remove('go'));
    queue();
  });
  document.fonts.load('40px "Bagel Fat One"').finally(() => {
    stage.width = 0;
    queue();
  });

  setRunning(running);
})(window.JP = window.JP || {});
