/* The Devlarion mark as a copper object. At the top of the page it is the solid "D" with its carved "L";
   while the visitor scrolls it unfolds into a twisted ribbon. Everything is generated here, so the scene needs
   no model file and starts drawing as soon as the script runs. home-orbit.js owns the layout and the cards. */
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
  const band = { rings: 360, around: 12 };
  const DEPTH = .46;    // how thick the solid mark is
  const WALL = .12;     // rim of the solid mark

  /* ---------- shaders ---------- */
  const common = `
uniform mat3 uRot;
uniform float uDist;
uniform float uScale;
uniform vec2 uCenter;
uniform vec2 uSize;
vec4 toClip(vec3 w) {
  // Keep clip-space W so the mask and the side walls share the same perspective.
  float depth = uDist - w.z;
  vec2 offset = (uCenter * 2.0 / uSize - 1.0) * vec2(1.0, -1.0);
  return vec4(offset * depth + w.xy * (2.0 * uScale * uDist) / uSize, -w.z, depth);
}`;
  const light = `
precision highp float;
uniform float uDist;
uniform float uTime;
uniform vec3 uMetal;
uniform vec3 uKey;
uniform vec3 uFill;
uniform vec3 uRim;
uniform vec3 uHorizon;
vec3 environment(vec3 d) {
  vec3 c = mix(vec3(.012, .017, .027), vec3(.095, .135, .185), smoothstep(-.2, 1.0, d.y * .5 + .5));
  vec3 key = normalize(vec3(-.55, .62, .56));
  float k = dot(d, key);
  c += uKey * 1.55 * smoothstep(.84, .975, k);
  c += mix(uKey, uFill, .55) * .38 * smoothstep(.3, .9, k);
  vec3 fill = normalize(vec3(.8, .12, .45));
  c += uFill * .71 * smoothstep(.78, .97, dot(d, fill));
  vec3 rim = normalize(vec3(.4, .5, -.75));
  c += uRim * 1.08 * smoothstep(.72, .96, dot(d, rim));
  // Tall strip lights, as in a product studio, give the metal crisp bright edges.
  c += mix(uKey, vec3(1.0), .25) * .8 * (1.0 - smoothstep(.0, .1, abs(d.x + .8))) * (1.0 - smoothstep(.55, .95, abs(d.y - .1))) * step(0.0, d.z + .2);
  c += uFill * .6 * (1.0 - smoothstep(.0, .07, abs(d.x - .9))) * (1.0 - smoothstep(.5, .9, abs(d.y))) * step(-.3, d.z);
  c += mix(uKey, vec3(1.0), .4) * .45 * (1.0 - smoothstep(.0, .09, abs(d.y - .72))) * step(0.0, d.z);
  c += uHorizon * .32 * exp(-pow(abs(d.y + .25) * 7.0, 2.0)) * smoothstep(-.2, .6, d.z);
  return c;
}
vec3 copper(vec3 n, vec3 v, float rough) {
  vec3 f0 = uMetal;
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 fresnel = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0);
  vec3 r = reflect(-v, n);
  vec3 spec = mix(environment(r), environment(normalize(r * .55 + n)), rough);
  vec3 body = f0 * (environment(n) * .3 + uMetal * .05);
  // A thin clear coat on top and a faint film of colour at grazing angles.
  vec3 coat = environment(r) * (.04 + .96 * pow(1.0 - nv, 5.0)) * .38;
  vec3 film = .5 + .5 * cos(6.2831 * (nv * 1.1 + vec3(.0, .33, .67)));
  vec3 tint = mix(uRim, uFill, film.r) * pow(1.0 - nv, 3.0) * .22;
  return fresnel * spec + body + coat + tint;
}
vec3 finish(vec3 c) {
  c *= .88;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}`;
  const sources = {
    band: [`#version 300 es
layout(location=0) in vec3 aPosA;
layout(location=1) in vec3 aNrmA;
layout(location=2) in vec3 aPosB;
layout(location=3) in vec3 aNrmB;
layout(location=4) in float aS;
uniform float uE;
uniform float uWave;
uniform float uTime;
uniform float uBandScale;
uniform float uTilt;
${common}
out vec3 vN;
out vec3 vP;
out float vS;
void main() {
  float phi = aS * 6.2831853;
  vec3 b = aPosB;
  b.z += uWave * sin(3.0 * phi - uTime * 1.7) * uE;
  b.y += uWave * .5 * sin(2.0 * phi + uTime * 1.1) * uE;
  vec3 p = mix(aPosA, b, uE);
  p.z += sin(3.14159 * uE) * .3 * sin(2.0 * phi + .6);
  float ct = cos(uTilt), st = sin(uTilt);
  mat3 tilt = mat3(1.0, 0.0, 0.0, 0.0, ct, st, 0.0, -st, ct);
  p = tilt * (p * uBandScale);
  vec3 w = uRot * p;
  vN = uRot * (tilt * normalize(mix(aNrmA, aNrmB, uE)));
  vP = w;
  vS = aS;
  gl_Position = toClip(w);
}`, `#version 300 es
${light}
uniform float uE;
in vec3 vN;
in vec3 vP;
in float vS;
out vec4 outColor;
void main() {
  vec3 v = normalize(vec3(0.0, 0.0, uDist) - vP);
  vec3 n = normalize(vN);
  if (dot(n, v) < 0.0) n = -n;
  vec3 c = copper(n, v, .22);
  float t = fract(vS - uTime * .06);
  c += mix(uKey, vec3(1.0), .35) * exp(-pow(abs(t - .5) * 13.0, 2.0)) * .5 * uE;
  outColor = vec4(finish(c), 1.0);
}`],
    solid: [`#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUv;
layout(location=3) in float aKind;
uniform float uShrink;
${common}
out vec3 vN;
out vec3 vP;
out vec2 vUv;
out float vKind;
void main() {
  vec3 p = aPos;
  p.xy *= uShrink;
  vec3 w = uRot * p;
  vN = uRot * aNrm;
  vP = w;
  vUv = aUv;
  vKind = aKind;
  gl_Position = toClip(w);
}`, `#version 300 es
${light}
uniform sampler2D uMask;
uniform float uAlpha;
uniform mat3 uRot;
in vec3 vN;
in vec3 vP;
in vec2 vUv;
in float vKind;
out vec4 outColor;
void main() {
  vec3 v = normalize(vec3(0.0, 0.0, uDist) - vP);
  vec3 n = normalize(vN);
  float cover = 1.0;
  if (vKind > .5) {
    vec2 m = texture(uMask, vUv).rg;
    if (m.r < .3) discard;
    cover = smoothstep(.3, .7, m.r);
    float e = 1.0 / 512.0;
    vec2 g = vec2(texture(uMask, vUv + vec2(e, 0.0)).g - texture(uMask, vUv - vec2(e, 0.0)).g,
                  texture(uMask, vUv + vec2(0.0, e)).g - texture(uMask, vUv - vec2(0.0, e)).g);
    // The blurred mask slopes down towards the edge, which gives the rim a rounded bevel.
    vec3 tilt = normalize(vec3(-g.x * 16.0, g.y * 16.0, vKind > 1.5 ? -1.0 : 1.0));
    n = normalize(uRot * tilt);
  }
  if (dot(n, v) < 0.0) n = -n;
  vec3 c = copper(n, v, .18);
  float a = cover * uAlpha;
  outColor = vec4(finish(c) * a, a);
}`],
  };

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
  // The mark as drawn in brand/mark.svg, in its own units (y grows downwards).
  const cubic = (a, b, c, d, steps) => Array.from({ length: steps }, (_, i) => {
    const t = i / steps, u = 1 - t;
    return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
  const line = (a, b) => {
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4));
    return Array.from({ length: steps }, (_, i) => [a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps]);
  };
  const HOLE = [[20, 16], [29, 16], [29, 39], [42, 39], [42, 48], [20, 48]];
  const MARK_PATH = 'M8 6h20c18 0 30 10 30 26S46 58 28 58H8V6ZM20 16h9v23h13v9H20V16Z';

  function outline() {
    // Counter-clockwise from the right-most point, so the loop starts where the ribbon does.
    let points = [
      ...cubic([58, 32], [58, 16], [46, 6], [28, 6], 120),
      ...line([28, 6], [8, 6]), ...line([8, 6], [8, 58]), ...line([8, 58], [28, 58]),
      ...cubic([28, 58], [46, 58], [58, 48], [58, 32], 120),
    ];
    // Round the corners a little, as a machined part would be.
    for (let pass = 0; pass < 3; pass++) {
      const count = points.length, window = 9;
      points = points.map((_, i) => {
        let x = 0, y = 0;
        for (let k = -window; k <= window; k++) {
          const p = points[(i + k + count) % count];
          x += p[0]; y += p[1];
        }
        return [x / (window * 2 + 1), y / (window * 2 + 1)];
      });
    }
    // Resample by arc length.
    const total = [0];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      total.push(total[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    });
    const length = total[total.length - 1];
    const result = [];
    let cursor = 0;
    for (let i = 0; i < band.rings; i++) {
      const want = length * i / band.rings;
      while (total[cursor + 1] < want) cursor++;
      const span = total[cursor + 1] - total[cursor] || 1;
      const t = (want - total[cursor]) / span;
      const a = points[cursor], b = points[(cursor + 1) % points.length];
      result.push([(a[0] + (b[0] - a[0]) * t - 33) / 26, -((a[1] + (b[1] - a[1]) * t) - 32) / 26]);
    }
    return result;
  }

  const sign = value => value < 0 ? -1 : 1;
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // A rounded rectangle: the same section serves the thick rim and the thin ribbon.
  function section(index, width, thickness, power) {
    const angle = TAU * index / band.around;
    const a = Math.cos(angle), b = Math.sin(angle);
    const x = sign(a) * Math.pow(Math.abs(a), 2 / power);
    const y = sign(b) * Math.pow(Math.abs(b), 2 / power);
    return {
      x: x * width / 2, y: y * thickness / 2,
      nx: sign(x) * Math.pow(Math.abs(x), power - 1) / (width / 2),
      ny: sign(y) * Math.pow(Math.abs(y), power - 1) / (thickness / 2),
    };
  }

  function buildBand() {
    const rim = outline();
    const rings = band.rings + 1, around = band.around;
    const data = new Float32Array(rings * around * 13);
    const ribbonWidth = .58, ribbonThickness = .11;
    let k = 0;
    for (let i = 0; i < rings; i++) {
      const j0 = i % band.rings;
      const prev = rim[(j0 - 1 + band.rings) % band.rings], next = rim[(j0 + 1) % band.rings], here = rim[j0];
      let tx = next[0] - prev[0], ty = next[1] - prev[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      const out = [ty, -tx, 0];
      const centre = [here[0] - out[0] * WALL / 2, here[1] - out[1] * WALL / 2, 0];

      const s = i / band.rings;
      const phi = TAU * s;
      const loop = f => [1.28 * Math.cos(f), .82 * Math.sin(f), .2 * Math.sin(2 * f)];
      const eps = 1e-3;
      const p0 = loop(phi - eps), p1 = loop(phi + eps), pc = loop(phi);
      const tangent = norm([p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]]);
      const zr = [0, 0, 1];
      const zr2 = norm([zr[0] - tangent[0] * tangent[2], zr[1] - tangent[1] * tangent[2], zr[2] - tangent[2] * tangent[2]]);
      const rr = cross(tangent, zr2);
      // A periodic twist avoids flipping the cross section halfway through
      // the morph, which would collapse the band to a point on the left.
      const theta = 1.28 * Math.sin(phi) + .23 * Math.cos(2 * phi);
      const wide = [0, 1, 2].map(m => Math.cos(theta) * zr2[m] + Math.sin(theta) * rr[m]);
      const thin = [0, 1, 2].map(m => -Math.sin(theta) * zr2[m] + Math.cos(theta) * rr[m]);

      for (let j = 0; j < around; j++) {
        const a = section(j, DEPTH, WALL, 5);
        const b = section(j, ribbonWidth, ribbonThickness, 5);
        const nA = norm([out[0] * a.ny, out[1] * a.ny, a.nx]);
        const posA = [centre[0] + out[0] * a.y, centre[1] + out[1] * a.y, a.x];
        const posB = [0, 1, 2].map(m => pc[m] + wide[m] * b.x + thin[m] * b.y);
        const nB = norm([0, 1, 2].map(m => wide[m] * b.nx + thin[m] * b.ny));
        data.set([...posA, ...nA, ...posB, ...nB, s], k);
        k += 13;
      }
    }
    const indices = new Uint16Array(band.rings * around * 6);
    let n = 0;
    for (let i = 0; i < band.rings; i++) {
      for (let j = 0; j < around; j++) {
        const a = i * around + j, b = i * around + (j + 1) % around;
        const c = (i + 1) * around + j, d = (i + 1) * around + (j + 1) % around;
        indices.set([a, b, c, b, d, c], n);
        n += 6;
      }
    }
    return { data, indices };
  }

  function inside(point, polygon) {
    let result = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i], b = polygon[j];
      if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
    }
    return result;
  }

  // The faces of the solid mark: two flat caps and the walls of the carved "L".
  const CAP = 256 / (9.5 * 26); // half the size of the cap square, in model units
  function buildSolid() {
    const out = [];
    const quad = (z, kind) => {
      const nz = z > 0 ? 1 : -1;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        out.push(x * CAP, y * CAP, z, 0, 0, nz, .5 + x * .5, .5 - y * .5, kind);
      }
    };
    // Offset the caps just behind the rounded rim to prevent z-fighting.
    const z = DEPTH / 2 - .003;
    quad(z, 1);
    quad(-z, 2);
    const hole = HOLE.map(([x, y]) => [(x - 33) / 26, -(y - 32) / 26]);
    for (let i = 0; i < hole.length; i++) {
      const a = hole[i], b = hole[(i + 1) % hole.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      let nx = dy / l, ny = -dx / l;
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!inside([mid[0] + nx * .01, mid[1] + ny * .01], hole)) { nx = -nx; ny = -ny; }
      for (const [p, q] of [[a, -z], [b, -z], [b, z], [a, -z], [b, z], [a, z]]) out.push(p[0], p[1], q, nx, ny, 0, 0, 0, 0);
    }
    return new Float32Array(out);
  }

  function buildMask() {
    const size = 512;
    const paint = document.createElement('canvas');
    paint.width = paint.height = size;
    const ctx = paint.getContext('2d', { willReadFrequently: true });
    ctx.translate(size / 2, size / 2);
    ctx.scale(9.5, 9.5);
    ctx.translate(-33, -32);
    ctx.fillStyle = '#fff';
    ctx.fill(new Path2D(MARK_PATH), 'evenodd');
    const pixels = ctx.getImageData(0, 0, size, size).data;
    const sharp = new Float32Array(size * size);
    for (let i = 0; i < sharp.length; i++) sharp[i] = pixels[i * 4 + 3] / 255;
    // Three box blurs approximate a Gaussian, enough for a soft bevel.
    let soft = sharp, scratch = new Float32Array(sharp.length);
    const radius = 11;
    for (let pass = 0; pass < 3; pass++) {
      for (const horizontal of [true, false]) {
        for (let line = 0; line < size; line++) {
          let sum = 0;
          const at = i => horizontal ? line * size + Math.min(size - 1, Math.max(0, i)) : Math.min(size - 1, Math.max(0, i)) * size + line;
          for (let i = -radius; i <= radius; i++) sum += soft[at(i)];
          for (let i = 0; i < size; i++) {
            scratch[horizontal ? line * size + i : i * size + line] = sum / (radius * 2 + 1);
            sum += soft[at(i + radius + 1)] - soft[at(i - radius)];
          }
        }
        [soft, scratch] = [scratch, soft];
      }
    }
    const texels = new Uint8Array(size * size * 2);
    for (let i = 0; i < sharp.length; i++) {
      texels[i * 2] = Math.round(sharp[i] * 255);
      texels[i * 2 + 1] = Math.round(soft[i] * 255);
    }
    return { size, texels };
  }

  /* ---------- GPU objects ---------- */
  let bandProgram, solidProgram, bandVao, solidVao, solidCount, indexCount, maskTexture;
  try {
    bandProgram = program(sources.band);
    solidProgram = program(sources.solid);

    const geometry = buildBand();
    indexCount = geometry.indices.length;
    bandVao = gl.createVertexArray();
    gl.bindVertexArray(bandVao);
    const bandBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bandBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, geometry.data, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 3, 9], [4, 1, 12]].forEach(([slot, size, offset]) => {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 13 * 4, offset * 4);
    });
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);

    const solid = buildSolid();
    solidCount = solid.length / 9;
    solidVao = gl.createVertexArray();
    gl.bindVertexArray(solidVao);
    const solidBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, solidBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, solid, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 1, 8]].forEach(([slot, size, offset]) => {
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 9 * 4, offset * 4);
    });
    gl.bindVertexArray(null);

    const mask = buildMask();
    maskTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, maskTexture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, mask.size, mask.size, 0, gl.RG, gl.UNSIGNED_BYTE, mask.texels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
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
    yaw.to = -.39 + smooth(turn) * (TAU + .82) + pointer.x * .2;
    pitch.to = .08 + Math.sin(turn * Math.PI * 1.4) * .22 + pointer.y * .14;
    roll.to = Math.sin(turn * TAU) * .12;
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
  function draw() {
    if (!layout || lost) return;
    // Render only the square around the mark. The orbit and copy are DOM layers.
    const side = Math.max(1, Math.min(1400, Math.round(layout.side * Math.min(2, Math.max(1.25, devicePixelRatio)) * quality)));
    if (canvas.width !== side) canvas.width = canvas.height = side;
    const e = clamp(unfold.x);
    const size = layout.base * grow.x * (.88 + .14 * smooth(e));
    const scale = side / layout.side;
    matrix();

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);

    const shared = ({ uniforms }) => {
      gl.uniform3fv(uniforms.uMetal, palette.now.metal);
      gl.uniform3fv(uniforms.uKey, palette.now.key);
      gl.uniform3fv(uniforms.uFill, palette.now.fill);
      gl.uniform3fv(uniforms.uRim, palette.now.rim);
      gl.uniform3fv(uniforms.uHorizon, palette.now.horizon);
      gl.uniformMatrix3fv(uniforms.uRot, false, rotation);
      gl.uniform1f(uniforms.uDist, DIST);
      gl.uniform1f(uniforms.uScale, size * scale);
      gl.uniform2f(uniforms.uCenter, side / 2, side / 2);
      gl.uniform2f(uniforms.uSize, canvas.width, canvas.height);
      gl.uniform1f(uniforms.uTime, yaw.x);
    };

    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.useProgram(bandProgram.handle);
    shared(bandProgram);
    gl.uniform1f(bandProgram.uniforms.uE, e);
    gl.uniform1f(bandProgram.uniforms.uWave, wave);
    gl.uniform1f(bandProgram.uniforms.uBandScale, 1);
    gl.uniform1f(bandProgram.uniforms.uTilt, 0);
    gl.bindVertexArray(bandVao);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    // A second, smaller ribbon turns inside the first one once the mark has unfolded.
    const inner = smooth(clamp((e - .35) / .5));
    if (inner > .01) {
      gl.uniform1f(bandProgram.uniforms.uBandScale, .5 + .3 * inner);
      gl.uniform1f(bandProgram.uniforms.uTilt, .62 + Math.sin(yaw.x) * .06);
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    }

    // The solid mark does not fade: it is drawn into the ribbon, shrinking to nothing as the band unfolds.
    const shrink = 1 - smooth(clamp(e / .32));
    if (shrink > .02) {
      gl.useProgram(solidProgram.handle);
      shared(solidProgram);
      gl.uniform1f(solidProgram.uniforms.uAlpha, 1);
      gl.uniform1f(solidProgram.uniforms.uShrink, shrink);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, maskTexture);
      gl.uniform1i(solidProgram.uniforms.uMask, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(solidVao);
      gl.drawArrays(gl.TRIANGLES, 0, solidCount);
    }
    gl.bindVertexArray(null);
  }

  function tick(time) {
    frame = 0;
    if (lost || !visible || document.hidden || gone) { last = 0; return; }
    const dt = last ? Math.min(.05, (time - last) / 1000) : 1 / 60;
    last = time;
    const steps = Math.ceil(dt * 120) || 1;
    for (let i = 0; i < steps; i++) step(dt / steps);
    draw();
    if (settled()) { last = 0; return; }
    // A GPU that cannot hold 40 fps gets a smaller canvas instead of a stuttering scene.
    slowFrames = dt < .025 ? Math.max(0, slowFrames - 1) : slowFrames + 1;
    if (layout.side > 410 && slowFrames > 24 && quality > .55) { quality = Math.max(.55, quality * .82); slowFrames = 0; }
    schedule();
  }

  function schedule() {
    if (!frame && !lost && motion.matches && visible && !document.hidden && !gone) frame = requestAnimationFrame(tick);
  }

  function jump() {
    // Without motion the mark simply follows the scroll position.
    aim();
    for (const channel of channels) { channel.x = channel.to; channel.v = 0; }
    wave = 0;
    pointer.x = pointer.tx; pointer.y = pointer.ty;
    draw();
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
