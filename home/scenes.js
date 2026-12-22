// Animated backgrounds of the home page, one fragment shader for each world.
(function (JP) {
  'use strict';

  const VERTEX = `
    attribute vec2 pos;
    void main() { gl_Position = vec4(pos, 0., 1.); }`;

  // uCenter and uSize put the origin in the center of the world. y goes up.
  const COMMON = `
    precision highp float;
    uniform vec2 uCenter, uLook;
    uniform float uSize, uTime, uHot, uWarp;
    const float TAU = 6.2831853;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    vec2 screen() { return (gl_FragCoord.xy - uCenter) / uSize * (1. - .75 * uWarp); }
    void show(vec3 c) { gl_FragColor = vec4(mix(pow(max(c, 0.), vec3(.92)), vec3(1.), uWarp * uWarp), 1.); }
  `;

  // Garfo: a twisted tunnel of kitchen tiles, with golden bananas in it.
  const KITCHEN = `
    vec3 tunnel(vec2 p) {
      float r = length(p) + 1e-4;
      float z = .42 / r + uTime * .9;
      float a = atan(p.y, p.x) / TAU + .06 * sin(z * .33) + uTime * .015;
      vec2 uv = vec2(a * 14., z * 2.2);
      vec2 id = vec2(mod(floor(uv.x), 14.), floor(uv.y)), f = fract(uv);
      float odd = mod(id.x + id.y, 2.);
      float edge = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
      vec3 c = mix(vec3(.27, .08, .62), vec3(.52, .25, .95), odd);
      c += .16 * smoothstep(.35, .0, length(f - vec2(.3, .72)));
      float lit = step(.9, hash(id + floor(uTime * .8)));
      c = mix(c, vec3(1., .45, .75), lit * .75);
      c = mix(vec3(.13, .03, .33), c, smoothstep(.03, .09, edge));
      c *= .55 + .75 * smoothstep(.05, .75, r);
      return mix(vec3(1., .78, .25), c, smoothstep(.0, .3 + .05 * sin(uTime * 3.), r));
    }
    vec2 banana(vec3 q) {
      q.y += .5;
      float a = clamp(atan(q.x, q.y), -.98, .98);
      vec3 d = q - .5 * vec3(sin(a), cos(a), 0.);
      float k = a / 1.12;
      float phi = atan(d.z, length(q.xy) - .5);
      float w = .15 * sqrt(1. - k * k) * (1. + .05 * cos(phi * 5.));
      return vec2((length(d) - w) * .75, abs(a));
    }
    vec2 map(vec3 p) {
      p.z += uTime * 2.6;
      float id = floor(p.z / 1.9);
      p.z = mod(p.z, 1.9) - .95;
      float h = hash(vec2(id, 3.));
      p.xy -= rot(id * 2.4 + uTime * .25) * vec2(.95 + .5 * h, 0.);
      p.xy = rot(uTime * (1. + h) + id) * p.xy;
      p.yz = rot(uTime * 1.3 + id * 2.) * p.yz;
      return banana(p);
    }
    void main() {
      vec2 p = screen() - uLook * .05;
      vec3 rd = normalize(vec3(p, .62)), c = tunnel(p);
      float t = .5;
      vec2 m = vec2(1.);
      for (int i = 0; i < 52; i++) {
        m = map(rd * t);
        if (m.x < .004 || t > 13.) break;
        t += min(m.x, .42);
      }
      if (m.x < .02) {
        vec3 q = rd * t;
        vec2 e = vec2(.004, 0.);
        vec3 n = normalize(vec3(map(q + e.xyy).x - map(q - e.xyy).x, map(q + e.yxy).x - map(q - e.yxy).x, map(q + e.yyx).x - map(q - e.yyx).x));
        float l = max(dot(n, normalize(vec3(-.5, .8, -.6))), 0.);
        float rim = pow(1. - max(dot(n, -rd), 0.), 3.);
        vec3 b = mix(vec3(1., .77, .08), vec3(.28, .13, .04), smoothstep(.84, .93, m.y));
        b = b * (.42 + .75 * l) + pow(l, 24.) * .8 + rim * vec3(1., .4, .6) * .7;
        c = mix(b, c, smoothstep(6., 13., t));
      }
      show(c);
    }`;

  // Capivara: a sea of orange juice below a sun that is a slice of orange.
  const JUICE = `
    vec3 sky(vec2 p) {
      vec3 c = mix(vec3(.86, .93, .36), vec3(.02, .47, .42), smoothstep(-.05, .5, p.y));
      vec2 q = p - vec2(0., .2);
      float r = length(q) / .31, a = atan(q.y, q.x);
      float ray = smoothstep(-.15, .15, sin(a * 12. - uTime * .7));
      c = mix(c, c * 1.22 + .03, ray * smoothstep(3., .9, r));
      a = (a + uTime * .35) / TAU * 10.;
      float s = (.5 - abs(fract(a) - .5)) * r * .63;
      float px = 2.5 / (uSize * .31);
      vec3 pulp = mix(vec3(1., .42, .02), vec3(1., .68, .1), .5 + .5 * sin(r * 26. + 6. * hash(vec2(floor(a), 1.)) + sin(a * 21.) * 1.6));
      vec3 o = mix(vec3(1., .9, .62), pulp, smoothstep(.02, .02 + px, s) * smoothstep(.85, .85 - px, r) * smoothstep(.09, .09 + px, r));
      o = mix(o, vec3(1., .5, .0), smoothstep(.91, .91 + px, r));
      return mix(o, c, smoothstep(1., 1. + px, r));
    }
    float wave(vec2 p) {
      float h = 0., a = .2;
      for (int i = 0; i < 4; i++) {
        h += a * (1. - abs(sin(p.x + uTime * 1.1 + sin(p.y * .7))));
        p = rot(1.1) * p * 1.65;
        a *= .5;
      }
      return h * (1. + .8 * uHot);
    }
    void main() {
      vec2 p = screen() - uLook * vec2(.04, .02);
      vec3 rd = normalize(vec3(p.x, p.y + .06, .8)), ro = vec3(0., 1.35, uTime * .9);
      vec3 c = sky(p);
      if (rd.y < -.002) {
        float t = .9 / -rd.y * .6;
        for (int i = 0; i < 32; i++) {
          vec3 q = ro + rd * t;
          float d = q.y - wave(q.xz);
          if (d < .003 * t || t > 45.) break;
          t += d * .75;
        }
        vec3 q = ro + rd * t;
        float e = .01 + t * .004, h = wave(q.xz);
        vec3 n = normalize(vec3(h - wave(q.xz + vec2(e, 0.)), e, h - wave(q.xz + vec2(0., e))));
        vec3 rf = reflect(rd, n);
        rf.y = abs(rf.y);
        float fres = .08 + .7 * pow(1. - max(dot(n, -rd), 0.), 4.);
        vec3 j = mix(vec3(.86, .25, .0), vec3(1., .69, .07), smoothstep(.02, .42, h));
        j += .35 * pow(max(dot(rf, normalize(vec3(0., .28, .8))), 0.), 30.);
        j = mix(j, sky(rf.xy / max(rf.z, .3) * .8), fres);
        c = mix(j, vec3(.96, .85, .34), smoothstep(8., 45., t));
      }
      show(c);
    }`;

  // Dino: stone columns that go up and down, because the Golem pulls the ground out.
  const STONES = `
    vec3 sky(vec2 p) {
      vec3 c = mix(vec3(1., .77, .28), vec3(.91, .2, .23), smoothstep(-.1, .55, p.y));
      vec2 q = p - vec2(0., .17);
      float r = length(q), a = atan(q.y, q.x);
      c = mix(c, vec3(1., .62, .22), .5 * smoothstep(-.12, .12, sin(a * 10. + uTime * .5)) * smoothstep(1., .2, r));
      float cut = step(0., sin(q.y * 95. + uTime * 2.) + .5 + q.y * 5.);
      return mix(c, vec3(1., .95, .66), smoothstep(.31, .305, r) * cut);
    }
    float height(vec2 c) {
      float h = hash(c), w = sin(c.x * .55 + uTime * 1.3) + sin(c.y * .42 - uTime * .9);
      float pull = step(.91, h) * max(0., sin(uTime * 1.6 + h * 90.));
      return .42 * w * (1. + .6 * uHot) + h * .35 + pull * (1.2 + uHot);
    }
    void main() {
      vec2 p = screen() - uLook * .04;
      vec3 rd = normalize(vec3(p.x + 1e-4, p.y - .1, .78)), ro = vec3(.5, 3.7, uTime * 2.);
      vec3 col = sky(p);
      vec2 c = floor(ro.xz), ri = 1. / rd.xz, st = sign(rd.xz);
      vec2 dis = (c - ro.xz + .5 + st * .5) * ri, side = vec2(0.);
      float t = 0.;
      for (int i = 0; i < 60; i++) {
        float h = height(c), y = ro.y + rd.y * t, far = min(dis.x, dis.y);
        float top = rd.y < 0. ? (h - ro.y) / rd.y : 1e5;
        bool wall = y < h;
        if (wall || top < far) {
          if (!wall) t = top;
          vec3 q = ro + rd * t;
          vec2 f = fract(q.xz);
          float odd = mod(c.x + c.y, 2.), under = h - q.y;
          if (wall) {
            float u = side.x > .5 ? f.y : f.x;
            float brick = min(fract(under * 2.), min(u, 1. - u) * 2.);
            col = vec3(.42, .3, .43) * (side.x > .5 ? .72 : 1.05) * (.7 + .3 * smoothstep(.04, .1, brick));
            col = mix(vec3(.1, .56, .29), col, step(.17 + .06 * sin(u * 19.), under));
            col *= exp(-under * .28);
          } else {
            float edge = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
            col = mix(vec3(.15, .69, .34), vec3(.3, .82, .38), odd);
            col += .16 * smoothstep(.09, .04, edge);
          }
          col = mix(col, vec3(1., .72, .27), smoothstep(9., 34., t));
          break;
        }
        t = far;
        side = dis.x < dis.y ? vec2(1., 0.) : vec2(0., 1.);
        c += side * st;
        dis += side * abs(ri);
        if (t > 36.) break;
      }
      show(col);
    }`;

  const SOURCES = { garfo: KITCHEN, capivara: JUICE, dinossauro: STONES };
  const UNIFORMS = ['uCenter', 'uLook', 'uSize', 'uTime', 'uHot', 'uWarp'];

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  class Scenes {
    constructor(canvas) {
      this.canvas = canvas;
      this.scale = 0.8;
      this.gl = canvas.getContext('webgl', { antialias: false, alpha: false });
      // Without WebGL, the page shows its CSS background.
      canvas.hidden = !this.gl;
      if (!this.gl) return;
      this.build();
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.programs = null; });
      canvas.addEventListener('webglcontextrestored', () => this.build());
    }

    build() {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      this.programs = {};
      for (const id in SOURCES) {
        const program = gl.createProgram();
        gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
        gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, COMMON + SOURCES[id]));
        gl.bindAttribLocation(program, 0, 'pos');
        gl.linkProgram(program);
        const at = {};
        for (const name of UNIFORMS) at[name] = gl.getUniformLocation(program, name);
        this.programs[id] = { program, at };
      }
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }

    // Each world has `corners`, which go around the shape in CSS pixels.
    draw(worlds, width, height, look) {
      const gl = this.gl;
      if (!gl || !this.programs) return;
      const s = this.scale, w = Math.round(width * s), h = Math.round(height * s);
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      for (const world of worlds) {
        const { program, at } = this.programs[world.id];
        const [a, b, c, d] = world.corners.map(([x, y]) => [x / width * 2 - 1, 1 - y / height * 2]);
        gl.useProgram(program);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...a, ...b, ...d, ...c]), gl.STREAM_DRAW);
        gl.uniform2f(at.uCenter, (world.x + world.w / 2) * s, (height - world.y - world.h / 2) * s);
        gl.uniform1f(at.uSize, Math.max(world.h, world.w * 0.7) * s);
        gl.uniform2f(at.uLook, look.x, look.y);
        gl.uniform1f(at.uTime, world.time);
        gl.uniform1f(at.uHot, world.hot);
        gl.uniform1f(at.uWarp, world.warp);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }

  JP.Scenes = Scenes;
})(window.JP = window.JP || {});
