const WIDTH = 960;
const HEIGHT = 640;
const COMPACT_WIDTH = 640;
const START_ANGLE = 27 * Math.PI / 180;
const RADIANS_PER_POSE = Math.PI / 120;
const SOURCE_STEP = 4;
const LAST_POSE = 239;

const project = `
vec3 rotate(vec3 point, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec3(c * point.x - s * point.y, s * point.x + c * point.y, point.z);
}
vec4 project(vec3 position, float angle) {
  return eye * vec4(rotate(position, angle) + vec3(0, 0, lift), 1.0);
}`;

const shaders = {
  depth: [
    `#version 300 es
layout(location=0) in vec3 position;
uniform mat4 eye;
uniform float angle;
uniform float lift;
${project}
void main() { gl_Position = project(position, angle); }`,
    `#version 300 es
precision highp float;
out vec4 outColor;
void main() { outColor = vec4(0.0); }`,
  ],
  object: [
    `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform mat4 eye;
uniform float angle;
uniform float angleA;
uniform float angleB;
uniform float lift;
uniform bool compact;
out vec4 clipA;
out vec4 clipB;
out vec3 worldNormal;
${project}
void main() {
  vec4 live = project(position, angle);
  if (compact) live.x = 1.5 * live.x - .5 * live.w;
  gl_Position = live;
  clipA = project(position, angleA);
  clipB = project(position, angleB);
  worldNormal = rotate(normal, angle);
}`,
    `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray colors;
uniform sampler2D depthA;
uniform sampler2D depthB;
uniform vec2 planes;
uniform vec4 cropA;
uniform vec4 cropB;
uniform float layerA;
uniform float layerB;
uniform float weight;
in vec4 clipA;
in vec4 clipB;
in vec3 worldNormal;
out vec4 outColor;

vec4 surface(vec4 clip, vec4 crop, float layer, sampler2D depths) {
  vec2 tex = clip.xy / clip.w * .5 + .5;
  float depth = texture(depths, tex).r;
  float physical = (planes.x * planes.y) / (planes.y - depth * (planes.y - planes.x));
  float visibility = 1.0 - smoothstep(.009, .032, abs(physical - clip.w));
  vec2 source = (vec2(tex.x, 1.0 - tex.y) - crop.xy) / crop.zw;
  vec3 color = texture(colors, vec3(source, layer)).rgb;
  return vec4(color, visibility);
}

// Recover colored pixels on faces neither source camera saw directly.

vec4 neighboringMetal(vec4 clip, vec4 crop, float layer) {
  vec2 tex = clip.xy / clip.w * .5 + .5;
  vec2 center = (vec2(tex.x, 1.0 - tex.y) - crop.xy) / crop.zw;
  vec2 pixel = 1.0 / vec2(textureSize(colors, 0).xy);
  vec3 best = vec3(0);
  float quality = 0.0;
  for (int x = -1; x <= 1; ++x) {
    for (int y = -1; y <= 1; ++y) {
      vec2 offset = vec2(float(x), float(y));
      vec3 color = texture(colors, vec3(center + 2.5 * pixel * offset, layer)).rgb;
      float warm = color.r - color.b - .015 * length(offset);
      if (warm > quality) { quality = warm; best = color; }
    }
  }
  return vec4(best, quality);
}
void main() {
  vec4 a = surface(clipA, cropA, layerA, depthA);
  vec4 b = surface(clipB, cropB, layerB, depthB);
  vec2 valid = max(vec2(a.a, b.a) - .08, 0.0);
  vec2 use = valid * vec2(1.0 - weight, weight);
  if (use.x + use.y < .0001) use = valid;
  if (use.x + use.y > .0001) {
    outColor = vec4((a.rgb * use.x + b.rgb * use.y) / (use.x + use.y), 1.0);
    return;
  }

  vec4 nearA = neighboringMetal(clipA, cropA, layerA);
  vec4 nearB = neighboringMetal(clipB, cropB, layerB);
  vec2 factors = step(vec2(.025), vec2(nearA.a, nearB.a)) * mix(vec2(.9, .1), vec2(.1, .9), weight);
  if (factors.x + factors.y > .0001) {
    outColor = vec4((nearA.rgb * factors.x + nearB.rgb * factors.y) / (factors.x + factors.y), 1.0);
    return;
  }
  vec3 normal = normalize(worldNormal);
  float warm = max(0.0, dot(normal, normalize(vec3(-.6, -.66, .32))));
  float broad = .08 + .6 * pow(warm, 1.8);
  outColor = vec4(vec3(.24, .12, .072) + broad * vec3(.55, .34, .23), 1.0);
}`,
  ],
  background: [
    `#version 300 es
out vec2 uv;
void main() {
  vec2 position = gl_VertexID == 0 ? vec2(-1, -1) : gl_VertexID == 1 ? vec2(3, -1) : vec2(-1, 3);
  uv = position * .5 + .5;
  gl_Position = vec4(position, 0.0, 1.0);
}`,
    `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2D plate;
uniform sampler2DArray floors;
uniform vec4 reflectionRect;
uniform float layerA;
uniform float layerB;
uniform float weight;
uniform bool compact;
in vec2 uv;
out vec4 outColor;
void main() {
  vec2 topUV = vec2(compact ? (uv.x * 2.0 + 1.0) / 3.0 : uv.x, 1.0 - uv.y);
  vec3 base = texture(plate, topUV).rgb;
  vec2 local = (topUV - reflectionRect.xy) / reflectionRect.zw;
  if (local.x < 0.0 || local.y < 0.0) {
    outColor = vec4(base, 1);
    return;
  }
  vec3 refA = texture(floors, vec3(local, layerA)).rgb;
  vec3 refB = texture(floors, vec3(local, layerB)).rgb;
  float edge = smoothstep(0.0, .08, min(local.x, local.y));
  outColor = vec4(mix(base, mix(refA, refB, weight), edge), 1);
}`,
  ],
};

function unpackPack(buffer) {
  const descriptorSize = new DataView(buffer).getUint32(0, true);
  if (!descriptorSize || descriptorSize >= buffer.byteLength - 4) throw Error('Invalid ribbon scene pack');
  const descriptor = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, descriptorSize)));
  const base = 4 + descriptorSize;
  return {
    scene: descriptor.scene,
    asset(name, type) {
      const [offset, size] = descriptor.files[name];
      return new Blob([new Uint8Array(buffer, base + offset, size)], { type });
    },
  };
}

async function decodeImage(blob, signal) {
  signal?.throwIfAborted();
  const url = URL.createObjectURL(blob);
  const image = new Image();
  const cancel = () => image.removeAttribute('src');
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    image.src = url;
    await image.decode();
    signal?.throwIfAborted();
    return image;
  } finally {
    signal?.removeEventListener('abort', cancel);
    URL.revokeObjectURL(url);
  }
}

function unpackGeometry(data) {
  const view = new DataView(data);
  const count = view.getUint32(0, true);
  const indexCount = view.getUint32(4, true);
  const vertices = new Float32Array(count * 6);
  const indices = new Uint16Array(indexCount);
  let byte = 8;
  const previous = [0, 0, 0];
  for (let vertex = 0; vertex < count; ++vertex) {
    for (let component = 0; component < 3; ++component) {
      previous[component] += view.getInt16(byte, true);
      vertices[vertex * 6 + component] = previous[component] / 8192;
      byte += 2;
    }
  }
  for (let vertex = 0; vertex < count; ++vertex) {
    for (let component = 0; component < 3; ++component) {
      vertices[vertex * 6 + component + 3] = view.getInt8(byte++) / 127;
    }
  }
  let index = 0;
  for (let item = 0; item < indexCount; ++item) {
    index += view.getInt16(byte, true);
    indices[item] = index;
    byte += 2;
  }
  return { vertices, indices };
}

/**
 * The canvas must be dedicated to this renderer. Wait for readiness before
 * exposing it, and display the static poster if setup or the context fails.
 */
export async function createRibbonRenderer(canvas, url, signal) {
  signal?.throwIfAborted();
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) throw Error('WebGL 2 is unavailable');
  const resources = [];
  let disposed = false;

  function own(kind) {
    const resource = gl['create' + kind]();
    if (!resource) throw Error('Could not allocate ribbon ' + kind);
    resources.push(() => gl['delete' + kind](resource));
    return resource;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort', dispose);
    canvas.removeEventListener('webglcontextlost', dispose);
    for (const destroy of resources.reverse()) destroy();
    resources.length = 0;
  }

  function program(pair, names) {
    const p = own('Program');
    const compiled = [];
    try {
      [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => {
        const shader = gl.createShader(type);
        if (!shader) throw Error('Could not allocate ribbon shader');
        compiled.push(shader);
        gl.shaderSource(shader, pair[i]);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p, shader);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      return { p, u: Object.fromEntries(names.map(name => [name, gl.getUniformLocation(p, name)])) };
    } finally {
      for (const shader of compiled) gl.deleteShader(shader);
    }
  }

  function configureTexture(target, filter) {
    const texture = own('Texture');
    gl.bindTexture(target, texture);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }

  function depthTarget() {
    const texture = configureTexture(gl.TEXTURE_2D, gl.NEAREST);
    const framebuffer = own('Framebuffer');
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, WIDTH, HEIGHT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, texture, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('Ribbon depth texture is unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, framebuffer, layer: -1 };
  }

  function makeGeometry(bytes) {
    const { vertices, indices } = unpackGeometry(bytes);
    const array = own('VertexArray');
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, own('Buffer'));
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, own('Buffer'));
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { array, count: indices.length };
  }

  signal?.addEventListener('abort', dispose, { once: true });
  canvas.addEventListener('webglcontextlost', dispose, { once: true });
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw Error('Ribbon asset request did not succeed');
    const pack = unpackPack(await response.arrayBuffer());
    const camera = pack.scene;
    const geometryPromise = new Response(pack.asset('mesh', 'application/gzip').stream()
      .pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const [geometryBytes, plateImage] = await Promise.all([
      geometryPromise, decodeImage(pack.asset('background.webp', 'image/webp'), signal),
    ]);
    signal?.throwIfAborted();
    const geometry = makeGeometry(geometryBytes);
    const depth = [depthTarget(), depthTarget()];
    const projection = new Float32Array(camera.viewProjection);
    const poses = camera.frames;
    const projectionData = ['eye', 'angle', 'lift'];
    const layers = ['layerA', 'layerB', 'weight', 'compact'];
    const drawDepth = program(shaders.depth, projectionData);
    const drawObject = program(shaders.object, [
      ...projectionData, ...layers, 'angleA', 'angleB', 'planes', 'colors', 'depthA', 'depthB', 'cropA', 'cropB',
    ]);
    const drawBackground = program(shaders.background, [...layers, 'plate', 'floors', 'reflectionRect']);

    const plate = configureTexture(gl.TEXTURE_2D, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, plateImage);

    const imageSet = (size, prefix) => {
      const texture = configureTexture(gl.TEXTURE_2D_ARRAY, gl.LINEAR);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGB8, ...size, poses.length);
      return { texture, size, prefix };
    };
    const colors = imageSet(camera.colorSize, 'pose-');
    const floors = imageSet(camera.reflectionSize, 'floor-');
    const upload = async (target, layer) => {
      const name = target.prefix + String(poses[layer]).padStart(3, '0') + '.webp';
      const image = await decodeImage(pack.asset(name, 'image/webp'), signal);
      signal?.throwIfAborted();
      if (disposed || gl.isContextLost()) throw Error('Ribbon graphics context was lost');
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, target.texture);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, ...target.size, 1, gl.RGB, gl.UNSIGNED_BYTE, image);
    };
    for (let i = 0; i < poses.length; i += 4) {
      const batch = [];
      for (let j = i; j < Math.min(i + 4, poses.length); ++j) batch.push(upload(colors, j), upload(floors, j));
      await Promise.all(batch);
    }
    signal?.throwIfAborted();
    if (gl.getError() !== gl.NO_ERROR) throw Error('Ribbon textures could not be uploaded');

    const uploadFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!uploadFence) throw Error('Ribbon texture readiness could not be verified');
    gl.flush();
    try {
      for (;;) {
        signal?.throwIfAborted();
        const status = gl.clientWaitSync(uploadFence, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) break;
        if (status === gl.WAIT_FAILED) throw Error('Ribbon texture upload was interrupted');
        await new Promise(resolve => setTimeout(resolve, 4));
      }
    } finally {
      gl.deleteSync(uploadFence);
    }

    function bind(unit, target, texture) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texture);
    }

    function drawShape() {
      gl.bindVertexArray(geometry.array);
      gl.drawElements(gl.TRIANGLES, geometry.count, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
    }

    function writeDepth(layer, target) {
      if (target.layer === layer) return;
      const { p, u } = drawDepth;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.viewport(0, 0, WIDTH, HEIGHT);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(p);
      gl.uniformMatrix4fv(u.eye, false, projection);
      gl.uniform1f(u.lift, camera.lift);
      gl.uniform1f(u.angle, START_ANGLE + layer * SOURCE_STEP * RADIANS_PER_POSE);
      drawShape();
      target.layer = layer;
    }

    function draw(pose, compact = false) {
      if (disposed || gl.isContextLost() || !Number.isFinite(pose)) return false;
      const frame = Math.min(LAST_POSE, Math.max(0, pose));
      const layerA = Math.floor(frame / SOURCE_STEP);
      const layerB = layerA + 1;
      const weight = frame / SOURCE_STEP - layerA;
      if (depth[1].layer === layerA || depth[0].layer === layerB) depth.reverse();
      writeDepth(layerA, depth[0]);
      writeDepth(layerB, depth[1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      const width = compact ? COMPACT_WIDTH : WIDTH;
      if (canvas.width !== width || canvas.height !== HEIGHT) {
        canvas.width = width;
        canvas.height = HEIGHT;
      }
      gl.viewport(0, 0, width, HEIGHT);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(drawBackground.p);
      bind(0, gl.TEXTURE_2D, plate);
      bind(1, gl.TEXTURE_2D_ARRAY, floors.texture);
      const bg = drawBackground.u;
      gl.uniform1i(bg.plate, 0);
      gl.uniform1i(bg.floors, 1);
      gl.uniform1i(bg.compact, compact);
      gl.uniform1f(bg.layerA, layerA);
      gl.uniform1f(bg.layerB, layerB);
      gl.uniform1f(bg.weight, weight);
      gl.uniform4fv(bg.reflectionRect, camera.reflectionRect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(drawObject.p);
      bind(0, gl.TEXTURE_2D_ARRAY, colors.texture);
      bind(1, gl.TEXTURE_2D, depth[0].texture);
      bind(2, gl.TEXTURE_2D, depth[1].texture);
      const obj = drawObject.u;
      gl.uniform1i(obj.colors, 0);
      gl.uniform1i(obj.depthA, 1);
      gl.uniform1i(obj.depthB, 2);
      gl.uniform1i(obj.compact, compact);
      gl.uniform1f(obj.layerA, layerA);
      gl.uniform1f(obj.layerB, layerB);
      gl.uniform1f(obj.weight, weight);
      gl.uniform4fv(obj.cropA, camera.crops[layerA]);
      gl.uniform4fv(obj.cropB, camera.crops[layerB]);
      gl.uniformMatrix4fv(obj.eye, false, projection);
      gl.uniform1f(obj.lift, camera.lift);
      gl.uniform1f(obj.angle, START_ANGLE + frame * RADIANS_PER_POSE);
      gl.uniform1f(obj.angleA, START_ANGLE + layerA * SOURCE_STEP * RADIANS_PER_POSE);
      gl.uniform1f(obj.angleB, START_ANGLE + layerB * SOURCE_STEP * RADIANS_PER_POSE);
      gl.uniform2fv(obj.planes, camera.clip);
      drawShape();
      return true;
    }

    return { draw, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
