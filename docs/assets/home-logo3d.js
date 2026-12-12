/* The same folded metal band forms the Devlarion D and the open loop.
   Scroll drives the morph. home-orbit.js owns the layout and project screens. */
(() => {
  const cover = document.querySelector('[data-studio-cover]');
  const orbit = cover?.querySelector('[data-studio-orbit]');
  if (!orbit) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'studio-orbit-logo';
  canvas.setAttribute('aria-hidden', 'true');
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch { /* The poster stays as the fallback. */ }
  if (!gl) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const compact = matchMedia('(max-width: 700px), (max-width: 950px) and (orientation: portrait)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const TAU = Math.PI * 2;
  const TURN_END = .74; // the opening ends here, see home-showcase.js
  const DIST = 6;       // camera distance in model units
  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => value * value * (3 - 2 * value);
  // Each cross section has a satin face, narrow polished bevels and a cut edge.
  const quadrant = [
    // half width, half thickness, surface normal angle, polished fraction
    [1, 0, 0, .7], [1, .53, 0, .7], [.99, .75, .75, 1],
    [.95, .95, 1.38, 1], [.935, .967, 1.46, 0], [.76, .98, 1.5, 0],
    [0, 1, Math.PI / 2, 0],
  ];
  const around = (quadrant.length - 1) * 4;

  const shaders = [`#version 300 es
layout(location=0) in vec3 aPosA;
layout(location=1) in vec3 aNrmA;
layout(location=2) in vec3 aPosB;
layout(location=3) in vec3 aNrmB;
layout(location=4) in vec3 aSurface;
uniform float uE;
uniform float uWave;
uniform float uTime;
uniform mat3 uRot;
uniform float uDist;
uniform float uScale;
out vec3 vN;
out vec3 vP;
out vec2 vSurface;
void main() {
  float phi = aSurface.x * 6.2831853;
  vec3 p = mix(aPosA, aPosB, uE);
  p.z += uWave * sin(3.0 * phi - uTime * 1.7);
  p.y += uWave * .5 * sin(2.0 * phi + uTime * 1.1);
  vP = uRot * p;
  // Leave the foreground project screens enough room to pass under the band.
  vP.xy += vec2(-.11 * (1.0 - uE), .15);
  vN = uRot * mix(aNrmA, aNrmB, uE);
  vSurface = aSurface.yz;
  gl_Position = vec4(vP.xy * uScale * uDist, -vP.z, uDist - vP.z);
}`, `#version 300 es
precision highp float;
uniform float uDist;
uniform vec3 uMetal;
uniform vec3 uKey;
uniform vec3 uFill;
uniform vec3 uRim;
uniform vec3 uHorizon;
in vec3 vN;
in vec3 vP;
in vec2 vSurface;
out vec4 outColor;

// Reflections of the studio softboxes, with narrower highlights on the bevels.
float strip(float d, float width) {
  return 1.0 - smoothstep(.0, width, abs(d));
}
void main() {
  vec3 v = normalize(vec3(0.0, 0.0, uDist) - vP);
  vec3 n = normalize(vN);
  float edge = vSurface.y;
  vec3 r = reflect(-v, n);
  vec3 champagne = mix(uKey, vec3(1), .47);
  vec3 bronze = mix(uMetal, uKey, .3);
  float grazing = 1.0 - clamp(abs(dot(n, v)), 0.0, 1.0);
  float sweep = vP.y + .32 * vP.x - .28 * r.y;
  float bar = dot(r, normalize(vec3(-.72, .35, .78)));
  float rim = dot(r, normalize(vec3(.58, .25, -.78)));
  vec3 light = vec3(.022, .027, .039) + bronze * (.04 + .045 * (n.y + 1.0));
  light += uFill * .42 * smoothstep(.1, .84, bar);
  light += uKey * 1.45 * smoothstep(.88, 1.0, bar);
  light += uRim * .28 * smoothstep(.5, .99, rim);
  light += champagne * 2.4 * strip(sweep - .44, .145 - .07 * edge);
  light += uHorizon * .95 * strip(sweep - .59, .54);
  light += uKey * .68 * strip(sweep + .74, .26);
  vec3 c = light * mix(bronze, champagne, edge) * (.49 + edge * .86);
  float rimBar = strip(vP.x - .3 * vP.y - .38, .52);
  c += champagne * ((.075 + .69 * rimBar) * edge + .19 * pow(grazing, 4.0));
  // Fine brushing and a milled groove run along both sides of the strip.
  float brush = sin(vSurface.x * 214.0) * sin(vSurface.x * 89.2);
  float footprint = min(fwidth(vSurface.x), .06);
  c *= 1.0 + .14 * brush * (1.0 - smoothstep(.008, .033, footprint));
  float line = strip(abs(vSurface.x) - .82, .016 + footprint);
  c *= 1.0 - .78 * line;
  c += champagne * strip(abs(vSurface.x) - .862, .011 + footprint) * .34;
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  outColor = vec4(c + (grain - .5) * .034, 1.0);
}`];

  function program(pair) {
    const make = (type, text) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'shader');
      return shader;
    };
    const handle = gl.createProgram();
    gl.attachShader(handle, make(gl.VERTEX_SHADER, pair[0]));
    gl.attachShader(handle, make(gl.FRAGMENT_SHADER, pair[1]));
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(handle) || 'link');
    const uniforms = {};
    for (let i = 0, count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); i < count; i++) {
      const name = gl.getActiveUniform(handle, i).name;
      uniforms[name] = gl.getUniformLocation(handle, name);
    }
    return { handle, uniforms };
  }

  /* ---------- geometry ---------- */
  // Follow the D counterclockwise from its bow to the two tight bends in its stem.
  function outline() {
    const points = [];
    function cubic(a, b, c, d, steps) {
      for (let i = 0; i < steps; i++) {
        const t = i / steps, u = 1 - t;
        points.push([0, 1].map(k => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]));
      }
    }
    cubic([.93, 0], [.93, .54], [.52, .87], [-.02, .87], 82);
    cubic([-.02, .87], [-.62, .87], [-.76, .87], [-.76, .49], 50);
    cubic([-.76, .49], [-.76, .16], [-.76, -.16], [-.76, -.49], 56);
    cubic([-.76, -.49], [-.76, -.87], [-.62, -.87], [-.02, -.87], 50);
    cubic([-.02, -.87], [.52, -.87], [.93, -.54], [.93, 0], 82);
    return points;
  }

  const silhouette = outline();
  const rings = silhouette.length;
  const norm = v => { const length = Math.hypot(...v); return v.map(x => x / length); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // A periodic twist in both poses keeps the polished edges continuous through the morph.
  function frames(path, twist, width) {
    return path.map((center, i) => {
      const next = path[(i + 1) % rings], prev = path[(i + rings - 1) % rings];
      const tangent = norm(next.map((v, k) => v - prev[k]));
      const out = norm([tangent[1], -tangent[0], 0]);
      const front = cross(out, tangent);
      const angle = twist(i * TAU / rings);
      const wide = front.map((v, k) => v * Math.cos(angle) + out[k] * Math.sin(angle));
      const thin = cross(tangent, wide);
      return { center, wide, thin, width };
    });
  }

  function buildBand() {
    const mark = [], loop = [];
    silhouette.forEach(([x, y], i) => {
      const a = i * TAU / rings;
      mark.push([x, y, 0]);
      loop.push([1.13 * Math.cos(a), .73 * Math.sin(a), .28 * Math.sin(2 * a + .44)]);
    });
    const start = frames(mark, a => -.83 * Math.cos(a) - .14 * Math.sin(a) - .29, .48);
    const end = frames(loop, a => -1.11 * Math.sin(a) - .19 * Math.cos(2 * a), .55);
    const data = new Float32Array(rings * around * 15);
    const indices = new Uint16Array(rings * around * 6);
    for (let j = 0; j < around; j++) {
      const q = around / 4;
      const [x, y, angle, polish] = quadrant[q - Math.abs(j % (2 * q) - q)];
      const sx = j > q && j < 3 * q ? -1 : 1, sy = j > 2 * q ? -1 : 1;
      const point = ({ center, wide, thin, width }) =>
        center.map((v, k) => v + wide[k] * sx * x * width * .5 + thin[k] * sy * y * .039);
      for (const pose of [start, end]) {
        const edge = pose.map(point);
        pose.forEach(({ wide, thin }, i) => {
          const prev = edge[(i + rings - 1) % rings], next = edge[(i + 1) % rings];
          const tangent = next.map((v, k) => v - prev[k]);
          const across = wide.map((v, k) => thin[k] * sx * Math.cos(angle) - v * sy * Math.sin(angle));
          const normal = norm(cross(across, tangent));
          const offset = (i * around + j) * 15 + (pose === start ? 0 : 6);
          data.set(edge[i], offset);
          data.set(normal, offset + 3);
        });
      }
      for (let i = 0; i < rings; i++) {
        const a = i * around + j, b = i * around + (j + 1) % around;
        const c = (i + 1) % rings * around + j, d = (i + 1) % rings * around + (j + 1) % around;
        data.set([i / rings, sx * x, polish], a * 15 + 12);
        indices.set([a, b, c, b, d, c], a * 6);
      }
    }
    return { data, indices };
  }

  /* ---------- GPU objects ---------- */
  let bandProgram, bandVao, indexCount;
  try {
    bandProgram = program(shaders);
    const geometry = buildBand();
    indexCount = geometry.indices.length;
    bandVao = gl.createVertexArray();
    gl.bindVertexArray(bandVao);
    const bandBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bandBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, geometry.data, gl.STATIC_DRAW);
    for (let slot = 0; slot < 5; slot++) {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 15 * 4, slot * 3 * 4);
    }
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);
  } catch {
    return; // The poster stays visible.
  }

  /* ---------- palette: follows the active site theme ---------- */
  const parse = text => {
    const hex = text.trim().replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
    return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  };
  const fallback = { metal: [.95, .46, .27], key: [1, .66, .44], fill: [1, .48, .27], rim: [.33, .64, 1], horizon: [1, .58, .35] };
  const palette = { now: structuredClone(fallback), to: structuredClone(fallback) };
  function readPalette(instant) {
    const style = getComputedStyle(cover);
    for (const name of Object.keys(fallback)) {
      palette.to[name] = parse(style.getPropertyValue('--logo-' + name)) ?? fallback[name];
      if (instant) palette.now[name] = palette.to[name].slice();
    }
  }
  function blendPalette(dt) {
    let moving = false;
    const k = 1 - Math.exp(-dt * 5);
    for (const name of Object.keys(fallback)) {
      palette.now[name] = palette.now[name].map((value, i) => {
        const next = value + (palette.to[name][i] - value) * k;
        if (Math.abs(next - palette.to[name][i]) > .002) moving = true;
        return Math.abs(next - palette.to[name][i]) > .002 ? next : palette.to[name][i];
      });
    }
    return moving;
  }
  readPalette(true);
  // The theme picker sets data-theme on the root; the metal follows it with a short colour fade.
  new MutationObserver(() => { readPalette(!motion.matches); schedule(); if (!motion.matches) jump(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- motion ---------- */
  // Near-critical damping keeps the mark close to the scroll position.
  const spring = (stiffness, damping) => ({ x: 0, v: 0, to: 0, stiffness, damping });
  const yaw = spring(150, 23), pitch = spring(135, 21), roll = spring(125, 21), unfold = spring(140, 23), grow = spring(80, 16);
  const channels = [yaw, pitch, roll, unfold, grow];
  let colourMoving = false;
  let quality = 1;     // lowered on slow GPUs
  let slowFrames = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let target = 0;
  let layout = null;
  let frame = 0;
  let last = 0;
  let visible = true;
  let gone = false;
  let lost = false;
  let wave = 0;
  const rotation = new Float32Array(9);

  function aim() {
    const turn = target;
    // One full turn that comes to rest at a three-quarter view, so the ribbon never stops edge-on.
    yaw.to = -.3 + smooth(turn) * (TAU + .73) + pointer.x * .2;
    pitch.to = .18 + Math.sin(turn * Math.PI * 1.4) * .22 + pointer.y * .14;
    roll.to = -.038 + Math.sin(turn * TAU) * .19;
    unfold.to = smooth(clamp((turn - .05) / .5));
    grow.to = 1;
  }

  function step(dt) {
    aim();
    for (const channel of channels) {
      const acceleration = channel.stiffness * (channel.to - channel.x) - channel.damping * channel.v;
      channel.v += acceleration * dt;
      channel.x += channel.v * dt;
    }
    // The faster the mark turns, the more the ribbon ripples.
    const energy = Math.min(1, Math.abs(yaw.v) * .22 + Math.abs(unfold.v) * .35);
    wave += (energy * .12 - wave) * Math.min(1, dt * 9);
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 6);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 6);
    colourMoving = blendPalette(dt);
  }

  function settled() {
    return channels.every(channel => Math.abs(channel.v) < .002 && Math.abs(channel.to - channel.x) < .0008)
      && wave < .001 && !colourMoving && Math.abs(pointer.tx - pointer.x) < .002 && Math.abs(pointer.ty - pointer.y) < .002;
  }

  function matrix() {
    const y = yaw.x, x = pitch.x, z = roll.x;
    const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x), cz = Math.cos(z), sz = Math.sin(z);
    // R = Rz * Rx * Ry, stored column by column for WebGL.
    const ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
    const rx = [1, 0, 0, 0, cx, -sx, 0, sx, cx];
    const rz = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
    const mul = (a, b) => {
      const m = new Array(9);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
      return m;
    };
    const m = mul(rz, mul(rx, ry));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) rotation[c * 3 + r] = m[r * 3 + c];
  }

  /* ---------- drawing ---------- */
  function draw(resolution = quality) {
    if (!layout || lost) return;
    // Render only the square around the mark. The orbit and copy are DOM layers.
    const ratio = Math.min(2, Math.max(1.6, devicePixelRatio));
    const side = Math.max(1, Math.min(1400, Math.round(layout.side * ratio * resolution)));
    if (canvas.width !== side) canvas.width = canvas.height = side;
    const e = clamp(unfold.x);
    const size = layout.base * grow.x * (.78 + .09 * smooth(e));
    matrix();

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);

    gl.useProgram(bandProgram.handle);
    const { uniforms } = bandProgram;
    gl.uniform3fv(uniforms.uMetal, palette.now.metal);
    gl.uniform3fv(uniforms.uKey, palette.now.key);
    gl.uniform3fv(uniforms.uFill, palette.now.fill);
    gl.uniform3fv(uniforms.uRim, palette.now.rim);
    gl.uniform3fv(uniforms.uHorizon, palette.now.horizon);
    gl.uniformMatrix3fv(uniforms.uRot, false, rotation);
    gl.uniform1f(uniforms.uDist, DIST);
    gl.uniform1f(uniforms.uScale, 2 * size / layout.side);
    gl.uniform1f(uniforms.uTime, yaw.x);
    gl.uniform1f(uniforms.uE, e);
    gl.uniform1f(uniforms.uWave, wave);
    gl.bindVertexArray(bandVao);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    gl.bindVertexArray(null);
  }

  function tick(time) {
    frame = 0;
    if (lost || !visible || document.hidden || gone) { last = 0; return; }
    const dt = last ? Math.min(.05, (time - last) / 1000) : 1 / 60;
    last = time;
    const steps = Math.ceil(dt * 120) || 1;
    for (let i = 0; i < steps; i++) step(dt / steps);
    if (settled()) { last = 0; jump(); return; }
    draw();
    // A GPU that cannot hold 40 fps gets a smaller canvas instead of a stuttering scene.
    slowFrames = dt < .025 ? Math.max(0, slowFrames - 1) : slowFrames + 1;
    if (layout.side > 410 && slowFrames > 24 && quality > .55) { quality = Math.max(.55, quality * .82); slowFrames = 0; }
    schedule();
  }

  function schedule() {
    if (layout && !frame && !lost && motion.matches && visible && !document.hidden && !gone) frame = requestAnimationFrame(tick);
  }

  function jump() {
    // At rest, even a slow GPU can draw the exact scroll pose at full resolution.
    pointer.x = pointer.tx; pointer.y = pointer.ty;
    aim();
    for (const channel of channels) { channel.x = channel.to; channel.v = 0; }
    wave = 0;
    draw(1);
  }

  function setLayout() {
    const next = orbit.geometry;
    if (!next) return;
    const base = Math.min(next.rx * .62, next.ry * (compact.matches ? .75 : .87));
    layout = { ...next, base, side: Math.ceil(base * 3.65) };
    orbit.style.setProperty('--logo-size', layout.side + 'px');
    orbit.style.setProperty('--logo-x', next.cx.toFixed(1) + 'px');
    orbit.style.setProperty('--logo-y', next.cy.toFixed(1) + 'px');
    orbit.style.setProperty('--logo-r', Math.min(next.cx, next.width - next.cx, next.cy, next.height - next.cy, next.rx * 1.5).toFixed(0) + 'px');
    // Draw at once, so the first paint never waits for an animation frame.
    if (motion.matches) { draw(); schedule(); } else jump();
  }

  /* ---------- wiring ---------- */
  cover.addEventListener('studio-progress', ({ detail }) => {
    const progress = Number(detail) || 0;
    target = clamp(progress / TURN_END);
    const done = cover.hasAttribute('data-orbit-gone');
    if (done !== gone) {
      gone = done;
      last = 0;
      if (!done) jump();
    }
    if (!motion.matches) jump(); else schedule();
  });
  orbit.addEventListener('orbit-measure', setLayout);
  // A tap or click on the mark gives it a spin that settles back on its springs.
  cover.addEventListener('click', event => {
    if (!layout || !motion.matches || gone || event.target.closest('a, button')) return;
    const box = orbit.getBoundingClientRect();
    if (Math.hypot(event.clientX - box.left - layout.cx, event.clientY - box.top - layout.cy) > layout.rx * .9) return;
    yaw.v += (event.clientX - box.left > layout.cx ? -1 : 1) * 9;
    wave = Math.min(.2, wave + .09);
    schedule();
  }, { passive: true });
  if (finePointer.matches) {
    cover.addEventListener('pointermove', event => {
      if (gone || !motion.matches) return;
      const box = orbit.getBoundingClientRect();
      pointer.tx = ((event.clientX - box.left) / box.width - .5) * 2;
      pointer.ty = ((event.clientY - box.top) / Math.max(1, Math.min(box.height, innerHeight)) - .5) * 2;
      schedule();
    }, { passive: true });
    cover.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; schedule(); });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) { last = 0; schedule(); }
    }).observe(cover.querySelector('.studio-cover-panel'));
  }
  document.addEventListener('visibilitychange', () => { last = 0; schedule(); });
  motion.addEventListener('change', () => {
    pointer.x = pointer.y = pointer.tx = pointer.ty = 0;
    cancelAnimationFrame(frame);
    frame = last = 0;
    readPalette(true);
    setLayout();
  });
  compact.addEventListener('change', setLayout);
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    cancelAnimationFrame(frame);
    cover.removeAttribute('data-logo3d');
    canvas.remove();
    cover.dispatchEvent(new CustomEvent('logo3d-off'));
  }, { once: true });

  orbit.prepend(canvas);
  cover.setAttribute('data-logo3d', '');
  target = clamp((Number(cover.dataset.studioProgress) || 0) / TURN_END);
  gone = cover.hasAttribute('data-orbit-gone');
  aim();
  for (const channel of channels) channel.x = channel.to;
  // On a fresh visit the mark swings in and settles on its springs.
  if (motion.matches && target === 0) { yaw.x -= .34; pitch.x -= .11; grow.x = .9; }
  if (orbit.geometry) setLayout();
})();
