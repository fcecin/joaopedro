// A pelican on a bicycle. The origin is on the road, between the wheels.
(function (JP) {
  'use strict';

  const INK = '#1d0b3a';
  const WHEEL = 31;
  const REAR = [-45, -WHEEL], FRONT = [47, -WHEEL], CRANK = [-4, -29];
  const SEAT = [-19, -76], HEAD = [31, -81], GRIP = [43, -99];

  function line(ctx, points, width, color) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function shape(ctx, fill, path, width) {
    ctx.beginPath();
    path();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = width || 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // The knee of a leg with two equal parts. It bends to the front.
  function knee(hip, foot, part) {
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.hypot(dx, dy);
    const out = Math.sqrt(Math.max(0, part * part - d * d / 4));
    return [(hip[0] + foot[0]) / 2 + dy / d * out, (hip[1] + foot[1]) / 2 - dx / d * out];
  }

  function wheel(ctx, [x, y], turn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * WHEEL, Math.sin(a) * WHEEL);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, WHEEL - 2.5, 0, 7);
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, WHEEL - 6, 0, 7);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffd23c';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, 7);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
  }

  function leg(ctx, angle, color) {
    const pedal = [CRANK[0] + Math.cos(angle) * 12, CRANK[1] + Math.sin(angle) * 12];
    const hip = [-12, -88], foot = [pedal[0] - 2, pedal[1] - 4], bend = knee(hip, foot, 37);
    line(ctx, [CRANK, pedal], 4, INK);
    line(ctx, [[pedal[0] - 7, pedal[1]], [pedal[0] + 7, pedal[1]]], 4, INK);
    line(ctx, [hip, bend, foot], 8.5, INK);
    line(ctx, [hip, bend, foot], 4.5, color);
    shape(ctx, color, () => {
      ctx.moveTo(foot[0] - 4, foot[1] - 3);
      ctx.lineTo(foot[0] + 14, foot[1] + 2);
      ctx.lineTo(foot[0] - 5, foot[1] + 3);
      ctx.closePath();
    }, 2);
  }

  function frame(ctx) {
    const parts = [[REAR, CRANK, SEAT, REAR], [CRANK, HEAD, SEAT], [[28, -90], HEAD, FRONT]];
    for (const p of parts) line(ctx, p, 8, INK);
    for (const p of parts) line(ctx, p, 4, '#ff4f5e');
    line(ctx, [[28, -90], [26, -97], [44, -98]], 5, INK);
    line(ctx, [SEAT, [-20, -82]], 5, INK);
    line(ctx, [[-31, -84], [-9, -83]], 7, INK);
  }

  function cape(ctx, time) {
    const f = (i) => Math.sin(time * 11 - i) * 5;
    shape(ctx, '#e8384f', () => {
      ctx.moveTo(8, -128);
      ctx.bezierCurveTo(-18, -138 + f(0), -46, -122 + f(1), -80, -132 + f(2));
      ctx.lineTo(-73, -101 + f(3));
      ctx.bezierCurveTo(-46, -96 + f(2), -20, -106 + f(1), 6, -112);
      ctx.closePath();
    });
  }

  function body(ctx) {
    shape(ctx, '#fff', () => {
      ctx.moveTo(-52, -99);
      ctx.quadraticCurveTo(-30, -126, 2, -124);
      ctx.bezierCurveTo(20, -124, 9, -146, 13, -160);
      ctx.bezierCurveTo(17, -180, 43, -178, 42, -160);
      ctx.bezierCurveTo(40, -144, 31, -142, 31, -124);
      ctx.bezierCurveTo(31, -94, 6, -80, -16, -82);
      ctx.quadraticCurveTo(-36, -84, -52, -99);
      ctx.closePath();
    });
    line(ctx, [[-49, -99], [-36, -101]], 3, INK);
    line(ctx, [[-44, -94], [-32, -97]], 3, INK);
  }

  function head(ctx, time) {
    const gulp = Math.sin(time * 5) * 3;
    // The pouch hangs below the long bill.
    shape(ctx, '#ff9d2e', () => {
      ctx.moveTo(37, -156);
      ctx.bezierCurveTo(42, -126 + gulp, 74, -124 + gulp, 103, -148);
      ctx.closePath();
    });
    shape(ctx, '#ffd23c', () => {
      ctx.moveTo(38, -168);
      ctx.quadraticCurveTo(72, -161, 105, -153);
      ctx.quadraticCurveTo(110, -148, 104, -143);
      ctx.quadraticCurveTo(102, -149, 37, -154);
      ctx.closePath();
    });
    shape(ctx, '#fff', () => {
      ctx.moveTo(17, -171);
      ctx.quadraticCurveTo(6, -182, 0, -180);
      ctx.quadraticCurveTo(8, -174, 13, -164);
    }, 2.5);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(31, -165, 3.6, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(32.2, -166.3, 1.3, 0, 7);
    ctx.fill();
  }

  // The wing is the arm that holds the handlebar.
  function wing(ctx) {
    shape(ctx, '#e4e6f7', () => {
      ctx.moveTo(-14, -115);
      ctx.bezierCurveTo(2, -124, 18, -113, GRIP[0] + 3, GRIP[1] - 4);
      ctx.quadraticCurveTo(GRIP[0] + 5, GRIP[1] + 3, GRIP[0] - 2, GRIP[1] + 4);
      ctx.quadraticCurveTo(22, -95, 12, -91);
      ctx.quadraticCurveTo(-12, -90, -14, -115);
      ctx.closePath();
    });
  }

  // `distance` is the length of road behind the bicycle, so that the wheels do not slip.
  JP.drawPelican = function (ctx, distance, time) {
    const turn = distance / WHEEL, pedal = turn * 0.45;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.rotate(Math.sin(pedal * 2) * 0.012);
    leg(ctx, pedal + Math.PI, '#d9681c');
    wheel(ctx, REAR, turn);
    wheel(ctx, FRONT, turn);
    frame(ctx);
    ctx.beginPath();
    ctx.arc(CRANK[0], CRANK[1], 7, 0, 7);
    ctx.fillStyle = '#ffd23c';
    ctx.fill();
    ctx.translate(0, Math.sin(pedal * 2) * 1.2);
    cape(ctx, time);
    body(ctx);
    head(ctx, time);
    wing(ctx);
    ctx.translate(0, -Math.sin(pedal * 2) * 1.2);
    leg(ctx, pedal, '#ff8a2b');
    ctx.restore();
  };
})(window.JP = window.JP || {});
