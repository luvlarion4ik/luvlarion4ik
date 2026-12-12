/* An orthographic table of copper sections. Scroll owns the camera; only the
   entrance and a change of chapter need intermediate frames. */
(() => {
  const canvas = document.querySelector('canvas[data-kinetic]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const kind = canvas.dataset.kinetic;
  const process = kind === 'process';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const { PI, sin, cos } = Math;
  const tau = 2 * PI;
  const clamp = x => Math.max(0, Math.min(1, x));
  const palettes = {
    copper: ['#451d17', '#b3633c', '#ffc791', '#fff4d9', '#d48559', '#6b301f', '#351919', '#9c4c30', '#ffbc80'],
    blue: ['#112037', '#326187', '#88bded', '#effcfe', '#749acc', '#1d395f', '#101426', '#466796', '#95d8ff'],
    gold: ['#2d1f1b', '#816033', '#f0d195', '#fffbed', '#c09455', '#5d4426', '#1c1916', '#614533', '#fbd89b'],
  };
  const colors = ['voice', 'plane', 'iris'].includes(kind) ? palettes.blue :
    ['globe', 'pages'].includes(kind) ? palettes.gold : palettes.copper;
  function metal(x, y, w, h, palette = colors) {
    const gradient = ctx.createLinearGradient(x, y, x + w, y + h);
    palette.forEach((value, i) => gradient.addColorStop(i / (palette.length - 1), value));
    return gradient;
  }
  function paperPlane(angle, open) {
    ctx.translate(0, 40 * sin(angle) + 60 * (1 - open));
    ctx.rotate(-.07 + angle * .28);
    // Folds share the nose. The trailing edge turns independently around the crease.
    const tip = [184, -111];
    const spine = [-55, 39];
    const fold = [-44, 133 - 14 * sin(angle)];
    const wing = [89 + 22 * cos(angle), 118];
    const roll = 42 * sin(angle);
    const joint = [38, -40 - roll * .15];
    const face = (points, shades) => {
      ctx.beginPath();
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.closePath();
      ctx.fillStyle = metal(-110, 75, 238, -135, shades);
      ctx.fill();
      ctx.strokeStyle = '#d8f8ff66';
      ctx.lineWidth = .85;
      ctx.stroke();
    };
    face([[-195, 4 - roll], tip, spine], ['#4465a4','#80ade9','#f6fbff','#6ea6ef']);
    face([spine, tip, fold], ['#0e203b','#194580','#507db2']);
    face([fold, joint, tip, [16, 76]], ['#365889','#143457','#7bbdff']);
    face([[-20, 54], tip, wing], ['#527bb7','#c7e4ff','#669ee7','#ecf6ff']);
  }
  // Project the sections of a twisted ring onto the image plane. Sort them
  // by camera depth before drawing to keep the weave intact as it turns.
  function orbit(angle, open, phase) {
    const rotation = -.48 + angle * .58;
    const slant = .66 + .22 * sin(angle + .62);
    const count = 124;
    const parts = [];
    for (let i = 0; i < count; i++) {
      const t = i / count * tau;
      const twist = t * 2 + phase * .94;
      const r = 126 + 16 * sin(twist * 1.5 + angle) + (1 - open) * 55;
      const x = r * cos(t);
      const y = r * sin(t);
      const z = 41 * sin(twist + angle);
      parts.push({
        x, y: y * slant + z * .68, depth: y * .68 - z * slant,
        tilt: t - .3 + .72 * sin(twist),
        width: 49 + 21 * sin(t * 3 + angle),
        height: 13 + 19 * (.5 + .5 * cos(twist + phase)) + 6 * (1 - open),
      });
    }
    ctx.rotate(rotation);
    parts.sort((a, b) => a.depth - b.depth);
    for (const part of parts) {
      const { x, y, depth, width, height, tilt } = part;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, width, height, 0, 0, tau);
      ctx.fillStyle = metal(-width, -17, width * 2, 30);
      ctx.fill();
      ctx.fillStyle = `rgba(10,4,8,${.56 - depth * .0024})`;
      ctx.fill();
      ctx.lineWidth = 1.55;
      ctx.strokeStyle = metal(-width, 5, width * 2, -15);
      ctx.stroke();
      ctx.restore();
    }
  }

  function sculpture(angle, open) {
    const N = kind === 'pages' ? 22 : 78;
    const spread = 1 + .26 * (1 - open);
    const twist = 1.15;
    const tilt = kind === 'voice' ? .4 : kind === 'stack' ? .54 : .65 + .16 * sin(angle);
    ctx.rotate((kind === 'voice' ? -1.32 : kind === 'pages' ? .21 : -.44) + .27 * sin(angle));
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), z = 2 * t - 1;
      const spin = tau * t * twist + angle * 1.65;
      let radius = 111 + 28 * cos(spin);
      let offset = 13 * sin(spin);
      let rise = z * 106 * spread;
      let turn = .02 * sin(spin);
      let square = false;
      switch (kind) {
        case 'voice':
          rise *= 1.62;
          radius = 12 + 96 * (.5 + .5 * cos(4.5 * PI * t - angle)) * (1 - z * z) + 17 * sin(t * PI);
          offset = 15 * cos(3 * z + angle);
          break;
        case 'globe':
          radius = 145 * Math.sqrt(1 - .99 * z * z);
          rise *= 1.14;
          offset = 0;
          break;
        case 'pages':
        case 'stack':
          square = true;
          radius = kind === 'pages' ? 115 : 99;
          turn = t * (kind === 'pages' ? .82 : 1.38) + angle - .9;
          offset = 0;
          rise *= kind === 'pages' ? .75 : 1;
          break;
        case 'iris':
          radius = 114 + 23 * cos(6 * PI * t + angle);
          rise *= .72;
          offset = 0;
          break;
        case 'weave':
          radius = 104 + 24 * sin(spin * 2);
          turn = spin * .55;
          offset *= 1.9;
          break;
      }
      const light = .5 + .5 * sin(spin + t);
      ctx.save();
      ctx.translate(offset, -rise);
      ctx.scale(1, tilt);
      ctx.rotate(turn);
      ctx.beginPath();
      if (square && ctx.roundRect) {
        ctx.roundRect(-radius, -radius * .82, 2 * radius, 1.64 * radius, kind === 'pages' ? 8 : 26);
      } else {
        const oval = kind === 'weave';
        ctx.ellipse(0, 0, radius, radius * (oval ? .64 : 1), 0, 0, tau);
      }
      ctx.fillStyle = metal(-radius, -28, radius * 2, 45 + light * 12);
      ctx.fill();
      ctx.fillStyle = `rgba(5, 6, 13, ${.57 - .28 * light})`;
      ctx.fill();
      ctx.strokeStyle = metal(-radius, 40, radius * 1.9, -80);
      ctx.lineWidth = 2;
      ctx.stroke();
      if (i === N - 1 && !square && kind !== 'globe' && kind !== 'voice') {
        const bore = radius * .55;
        ctx.beginPath();
        ctx.ellipse(0, 0, bore, bore * (kind === 'weave' ? .64 : 1), 0, 0, tau);
        ctx.fillStyle = metal(-bore, -30, bore * 2, 70, ['#121018', '#080a11', colors[0], colors[1]]);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  let visible = false, frame = 0, entered = 0, step = 0, pose = 0, last = 0;
  let scrollAngle = 0, pointer = 0, aim = 0;
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || !canvas.width) return;
    if (!entered) entered = now;
    const open = reduce.matches ? 1 : 1 - (1 - clamp((now - entered) / 1150)) ** 4;
    const approach = reduce.matches ? 1 : 1 - Math.exp(-Math.min((now - last) || 16, 55) / 98);
    pose += (step - pose) * approach;
    pointer += (aim - pointer) * approach;
    last = now;
    const angle = reduce.matches ? .15 : scrollAngle + pointer + (open - 1) * 1.3 + .8 * pose;
    const { width, height } = canvas;
    const unit = Math.min(width / 465, height / (process ? 473 : 440));
    ctx.setTransform(unit, 0, 0, unit, width / 2, height / 2);
    ctx.clearRect(-width / unit, -height / unit, 2 * width / unit, 2 * height / unit);
    if (kind === 'plane') paperPlane(angle, open);
    else if (process) orbit(angle, open, pose);
    else sculpture(angle, open);
    if (open < 1 || Math.abs(step - pose) + Math.abs(aim - pointer) > .001) schedule();
  }
  function schedule() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function scroll() {
    if (!visible || reduce.matches) return;
    const box = canvas.getBoundingClientRect();
    scrollAngle = (innerHeight * .5 - box.top - box.height * .5) / innerHeight * 1.6;
    schedule();
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    scroll();
    schedule();
  }
  function enter(active) {
    visible = active;
    if (active) resize();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => enter(entry.isIntersecting)).observe(canvas);
  } else enter(true);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);
  window.addEventListener('scroll', scroll, { passive: true });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !reduce.matches) {
      aim = (e.offsetX / canvas.clientWidth - .5) * .75;
      schedule();
    }
  });
  canvas.addEventListener('pointerleave', () => { aim = 0; schedule(); });
  canvas.addEventListener('chapter', e => { step = e.detail; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener('change', () => { aim = 0; scroll(); schedule(); });
})();
