(() => {
  'use strict';

  const gm = window.DevlarionGM;
  const pale = '#f5efe6';
  const colors = ['#8aaec2', '#9fa0cf', '#bf95b8', '#d99a85', '#dcb273', '#b9b77a', '#86bb9f', '#86b9bd'];
  const linkStyles = {
    flow: { color: '#d99a85', dash: [] },
    loop: { color: '#86bb9f', dash: [7, 10] },
    data: { color: '#86b9bd', dash: [6, 5] },
  };
  const margin = 25;

  function readPalette(stage) {
    const css = getComputedStyle(stage?.isConnected ? stage : document.documentElement);
    const color = (name, fallback) => css.getPropertyValue('--' + name).trim() || fallback;
    return {
      paper: color('paper', '#faf4ea'), surface: color('surface', '#f1e7d8'), night: color('night', '#192027'),
      ink: color('ink', '#231e19'), muted: color('sub', '#635b52'), copper: color('accent', '#964c32'),
      rule: color('rule', '#c9bfb1'), dark: css.colorScheme === 'dark',
    };
  }

  function font(ctx, size, weight = 400, family = 'Sans') {
    ctx.font = weight + ' ' + size + 'px "Bureau ' + family + '", ' + (family === 'Serif' ? 'serif' : family === 'Mono' ? 'monospace' : 'sans-serif');
  }

  function write(ctx, value, x, y, width) {
    ctx.fillText(String(value ?? ''), x, y, width);
  }

  function linesFor(ctx, value, width) {
    const lines = [];
    let line = '';
    for (const word of String(value ?? '').trim().split(/[ \t\r\n]+/)) {
      const candidate = line ? line + ' ' + word : word;
      if (line && ctx.measureText(candidate).width > width) {
        lines.push(line);
        line = '';
      }
      if (ctx.measureText(word).width > width) {
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > width) {
            lines.push(line);
            line = '';
          }
          line += char;
        }
      } else {
        line = line ? line + ' ' + word : word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function label(ctx, value, x, y, width, leading, maxLines = 2) {
    const lines = linesFor(ctx, value, width);
    const kept = lines.slice(0, maxLines);
    if (kept.length < lines.length) {
      let last = kept.at(-1);
      while (last.length && ctx.measureText(last + '…').width > width) last = last.slice(0, -1);
      kept[kept.length - 1] = last.trimEnd() + '…';
    }
    kept.forEach((line, index) => write(ctx, line, x, y + index * leading, width));
    return kept.length;
  }

  function roundBox(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function tint(color, alpha) {
    return /^#[a-f\d]{6}$/i.test(color) ? color + alpha : color;
  }

  function blend(base, accent, fraction) {
    if (![base, accent].every(color => /^#[a-f\d]{6}$/i.test(color))) return base;
    const components = [1, 3, 5].map(index => {
      const start = parseInt(base.slice(index, index + 2), 16);
      const end = parseInt(accent.slice(index, index + 2), 16);
      return Math.round(start + (end - start) * fraction).toString(16).padStart(2, '0');
    });
    return '#' + components.join('');
  }

  function readMap(stage, variant, catalog, lang, t) {
    const nodeElements = new Map(Array.from(stage?.querySelectorAll('.gm-node[data-node]') ?? [],
      el => [el.dataset.node, el]));
    const paths = new Map(Array.from(stage?.querySelectorAll('.gm-edges [data-edge]') ?? [],
      el => [el.dataset.edge, el]));
    const laneElements = new Map(Array.from(stage?.querySelectorAll('.gm-lane[data-stage]') ?? [],
      el => [el.dataset.stage, el]));
    const shades = Object.fromEntries(catalog.stages.map((lane, index) => [lane.id, lane.color || colors[index]]));
    const nodes = new Map(variant.nodes.flatMap(node => {
      const block = catalog.byId[node.block];
      if (!block) return [];
      const el = nodeElements.get(node.id);
      const caption = name => el?.querySelector('.gm-node-' + name);
      const effect = caption('effect');
      return [[node.id, {
        x: parseFloat(el?.style.left) || node.x || 0,
        y: parseFloat(el?.style.top) || node.y || 0,
        w: 216,
        h: parseFloat(el?.style.height) || 72,
        icon: block.icon,
        color: shades[block.stage] || colors[0],
        title: caption('title')?.textContent || block.title[lang],
        subtitle: caption('subtitle')?.textContent || node.note || block.benefit[lang],
        effect: effect?.hidden ? '' : effect?.textContent,
        orphan: el?.classList.contains('is-orphan'),
      }]];
    }));
    const lanes = catalog.stages.flatMap(lane => {
      const el = laneElements.get(lane.id);
      if (!el || el.hidden) return [];
      return [{
        x: parseFloat(el.style.left),
        y: parseFloat(el.style.top),
        w: parseFloat(el.style.width) || 248,
        h: parseFloat(el.style.height),
        color: shades[lane.id],
        icon: lane.icon,
        title: el.querySelector('.gm-lane-heading span')?.textContent || t(lane.id),
        caption: el.querySelector('.gm-lane-caption')?.textContent || lane.description?.[lang],
      }];
    }).filter(lane => Number.isFinite(lane.x) && Number.isFinite(lane.y) && Number.isFinite(lane.h));
    const edges = variant.edges.flatMap(edge => {
      const from = nodes.get(edge.from), to = nodes.get(edge.to);
      if (!from || !to) return [];
      const el = paths.get(edge.id);
      const main = el?.querySelector('.gm-edge-main');
      const path = main?.getAttribute('d');
      return [{ kind: edge.kind, from, to, path, width: parseFloat(el?.style.getPropertyValue('--gm-edge-width')) || 3 }];
    });
    const guides = Array.from(stage?.querySelectorAll('.gm-loop-guide path') ?? [], path => path.getAttribute('d'));
    const markers = Array.from(stage?.querySelectorAll('.gm-leak,.gm-loop-guide text') ?? [], el => {
      const loop = el.tagName === 'text';
      const message = loop ? el : el.querySelector('text');
      const [tx, ty] = el.getAttribute('transform')?.match(/-?[\d.]+/g)?.map(Number) ?? [0, 0];
      return {
        loop, tx, ty,
        x: tx + Number(message?.getAttribute('x')),
        y: ty + Number(message?.getAttribute('y')),
        value: message?.textContent,
        centered: loop || message?.getAttribute('text-anchor') === 'middle',
      };
    }).filter(marker => marker.value);
    return { nodes, lanes, edges, guides, markers };
  }

  function mapLegend(ctx, x, y, lang, t) {
    const items = [
      ['flow', t('legend.flow')],
      ['loop', t('legend.loop')],
      ['data', lang === 'ru' ? 'Связь для аналитики' : 'Analytics connection'],
    ];
    font(ctx, 7.5, 550);
    for (const [kind, title] of items) {
      const { color, dash } = linkStyles[kind];
      ctx.strokeStyle = color;
      ctx.setLineDash(dash.map(value => value / 3));
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y - 2);
      ctx.lineTo(x + 17, y - 2);
      ctx.stroke();
      ctx.fillStyle = pale;
      write(ctx, title, x + 22, y);
      x += 33 + ctx.measureText(title).width;
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
  }

  function mapNode(ctx, node, icon, scale, night) {
    const { x, y, w, h, color } = node;
    if (node.orphan) ctx.setLineDash([5, 4]);
    roundBox(ctx, x, y + 5, w, h, 14, tint(color, '4c'));
    roundBox(ctx, x, y, w, h, 14, blend(night, '#f3dfc8', .12), node.orphan ? '#ffffff85' : '#ffffff30');
    ctx.setLineDash([]);
    const glyphY = y + (h - 40) / 2;
    const glyph = ctx.createLinearGradient(x + 10, glyphY, x + 50, glyphY + 40);
    glyph.addColorStop(0, tint(color, 'ad'));
    glyph.addColorStop(1, tint(color, '54'));
    roundBox(ctx, x + 10, glyphY, 40, 40, 9, glyph, '#ffffff36');
    if (icon) ctx.drawImage(icon, x + 18, glyphY + 8, 24, 24);
    const titleSize = Math.min(22, Math.max(14, 5.5 / scale));
    font(ctx, titleSize, 600);
    ctx.fillStyle = '#f2f0ea';
    if (scale < .39) {
      label(ctx, node.title, x + 59, y + h / 2 - 2, w - 69, titleSize + 1);
    } else {
      label(ctx, node.title, x + 59, y + 24, w - 69, titleSize, 1);
      font(ctx, 12);
      ctx.fillStyle = '#d2ccc2';
      label(ctx, node.subtitle, x + 59, y + 41, w - 69, 12, 1);
      if (node.effect && h > 56) {
        font(ctx, 10, 600);
        ctx.fillStyle = color;
        label(ctx, node.effect, x + 59, y + 57, w - 69, 10, 1);
      }
    }
  }

  function drawMap(ctx, report, area) {
    const { x, y, w, h } = area;
    const { map, icons, lang, t } = report;
    const { night, copper } = report.palette;
    const board = ctx.createRadialGradient(x + w / 2, y, 0, x + w / 2, y, Math.max(w, h));
    board.addColorStop(0, blend(night, copper, .12));
    board.addColorStop(1, night);
    roundBox(ctx, x, y, w, h, 10, board);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#ffffff20';
    for (let row = y + 7; row < y + h; row += 7) {
      for (let col = x + 7; col < x + w; col += 7) ctx.fillRect(col, row, .55, .55);
    }
    const nodes = [...map.nodes.values()];
    if (!nodes.length) {
      ctx.fillStyle = pale;
      font(ctx, 11);
      write(ctx, t('canvas.empty'), x + 13, y + 24, w - 26);
      ctx.restore();
      return;
    }

    const boxes = [...nodes, ...map.lanes];
    const minX = Math.min(...boxes.map(box => box.x));
    const maxX = Math.max(...boxes.map(box => box.x + box.w));
    const minY = Math.min(...boxes.map(box => box.y));
    const loop = map.edges.some(edge => edge.kind === 'loop') || map.guides.length;
    const maxY = Math.max(...boxes.map(box => box.y + box.h), ...map.markers.map(marker => marker.y + 17)) + (loop ? 20 : 8);
    const scale = Math.min(1, (w - 20) / (maxX - minX), (h - 37) / (maxY - minY));

    ctx.save();
    ctx.translate(x + (w - (maxX - minX) * scale) / 2, y + (h - 20 - (maxY - minY) * scale) / 2);
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);
    ctx.lineWidth = Math.max(1, .5 / scale);
    for (const lane of map.lanes) {
      const background = ctx.createLinearGradient(lane.x, lane.y, lane.x, lane.y + lane.h);
      background.addColorStop(0, tint(lane.color, '19'));
      background.addColorStop(1, '#ffffff03');
      roundBox(ctx, lane.x, lane.y, lane.w, lane.h, 12, background, tint(lane.color, '36'));
      const icon = icons.get(lane.icon);
      if (icon) ctx.drawImage(icon, lane.x + 14, lane.y + 10, 17, 17);
      ctx.fillStyle = lane.color;
      const titleSize = Math.min(23, Math.max(11, 5.2 / scale));
      font(ctx, titleSize, 700, 'Mono');
      write(ctx, lane.title.toLocaleUpperCase(lang), lane.x + (icon ? 36 : 14), lane.y + 24, lane.w - 48);
      if (scale > .39) {
        font(ctx, 12);
        ctx.fillStyle = '#c6bfb4';
        label(ctx, lane.caption, lane.x + 14, lane.y + 42, lane.w - 28, 13, 1);
      }
    }

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#86bb9f4d';
    ctx.setLineDash([7, 10]);
    for (const guide of map.guides) ctx.stroke(new Path2D(guide));
    for (const edge of map.edges) {
      const { kind, from, to } = edge;
      const { color, dash } = linkStyles[kind] || linkStyles.flow;
      const startX = from.x + from.w;
      const startY = from.y + from.h / 2;
      const endX = to.x;
      const endY = to.y + to.h / 2;
      const middle = (startX + endX) / 2;
      const path = edge.path || ('M' + startX + ' ' + startY + ' C' + middle + ' ' + startY + ' ' +
        middle + ' ' + endY + ' ' + endX + ' ' + endY);
      const gradient = kind === 'data' ? color : ctx.createLinearGradient(startX, startY, endX, endY);
      if (kind !== 'data') {
        gradient.addColorStop(0, from.color);
        gradient.addColorStop(1, to.color);
      }
      ctx.strokeStyle = gradient;
      ctx.setLineDash(dash);
      ctx.lineWidth = Math.max(kind === 'flow' ? edge.width : 2.4, .72 / scale);
      ctx.stroke(new Path2D(path));
    }
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(1, .5 / scale);
    for (const node of nodes) mapNode(ctx, node, icons.get(node.icon), scale, night);
    for (const marker of map.markers) {
      if (!marker.loop) {
        ctx.save();
        ctx.translate(marker.tx, marker.ty);
        ctx.fillStyle = '#e57d74';
        ctx.fill(new Path2D('M0 -8C2 -4 7 0 7 4A7 7 0 1 1 -7 4C-7 0 -2 -4 0 -8Z'));
        ctx.restore();
      }
      ctx.fillStyle = marker.loop ? '#a9c9ac' : '#f5b5aa';
      ctx.textAlign = marker.centered ? 'center' : 'left';
      font(ctx, Math.min(21, Math.max(13, 5 / scale)), 650);
      write(ctx, marker.value, marker.x, marker.y);
    }
    ctx.restore();
    if (w >= 250) mapLegend(ctx, x + 12, y + h - 10, lang, t);
    ctx.restore();
  }

  function priceOf(row, money, t) {
    if (row.key === 'now') return '—';
    if (row.price.quote) return t('cmp.quote');
    const min = money(row.price.min);
    return row.price.min === row.price.max ? min : min + ' – ' + money(row.price.max).replace(/^≈\s*/, '');
  }

  function comparison(ctx, report, { x, y, w, portrait, baselineReference = false }) {
    const { rows, variant, t, money, integers, percentages, decimals, lang, locationSummary } = report;
    const { ink, muted, surface, paper, rule, copper, dark } = report.palette;
    const base = rows[0];
    ctx.fillStyle = ink;
    font(ctx, 17, 600, 'Serif');
    write(ctx, t('pdf.comparison'), x, y + 14, w);

    const barY = y + 23;
    const summaryY = barY + rows.length * 17 + 1;
    const max = Math.max(1, ...rows.map(row => row.revenue));
    for (const [index, row] of rows.entries()) {
      const top = barY + index * 17;
      const selected = variant?.key === row.key;
      const trackX = x + (portrait ? 107 : 73);
      const trackW = w - (portrait ? 209 : 145);
      ctx.fillStyle = selected ? ink : muted;
      font(ctx, 8.6, selected ? 700 : 500);
      const reference = row.key === 'now' && baselineReference ? (lang === 'ru' ? ' · база' : ' · baseline') : '';
      write(ctx, t('v.' + row.key) + reference, x, top + 9, trackX - x - 7);
      roundBox(ctx, trackX, top + 3, trackW, 6, 3, blend(paper, rule, .54));
      const barColor = row.key === 'now' ? '#bd514b' : row.key === 'boost' ? copper : blend(ink, paper, .53);
      roundBox(ctx, trackX, top + 3, Math.max(3, trackW * row.revenue / max), 6, 3, barColor);
      ctx.fillStyle = ink;
      ctx.textAlign = 'right';
      write(ctx, money(row.revenue), x + w, top + 9, portrait ? 95 : 64);
      ctx.textAlign = 'left';
    }
    roundBox(ctx, x, summaryY, w, 20, 3, surface);
    ctx.fillStyle = '#bd514b';
    ctx.fillRect(x, summaryY, 2, 20);
    ctx.fillStyle = ink;
    font(ctx, 8.1, 550);
    const measured = locationSummary?.complete?.revenue;
    const locationBaseline = lang === 'ru' ? (measured ? 'Выручка точек за месяц: ' : 'Оценка выручки за месяц: ')
      : (measured ? 'Monthly location revenue: ' : 'Estimated monthly revenue: ');
    const baseline = locationSummary?.locations?.length
      ? locationBaseline + money(base.revenue)
      : t('cmp.now', { money: money(base.revenue), leads: integers.format(Math.round(base.projectedLostLeads)) });
    write(ctx, baseline, x + 7, summaryY + 13, w - 14);

    const choices = rows.filter(row => row.key !== 'now');
    const cardW = portrait ? (w - 8 * (choices.length - 1)) / choices.length : w;
    const cardH = portrait ? 101 : 88;
    for (const [index, row] of choices.entries()) {
      const left = x + (portrait ? index * (cardW + 8) : 0);
      const top = summaryY + 27 + (portrait ? 0 : index * (cardH + 6));
      roundBox(ctx, left, top, cardW, cardH, 7, surface, row.key === variant?.key ? copper : rule);
      ctx.fillStyle = ink;
      font(ctx, 10.7, 700);
      write(ctx, t('v.' + row.key), left + 9, top + 16, cardW * .55);
      const growth = (row.growth > 0 ? '+' : '') + percentages.format(row.growth || 0);
      ctx.textAlign = 'right';
      ctx.fillStyle = dark ? '#93d8a3' : '#2d6638';
      font(ctx, 9, 700);
      write(ctx, growth, left + cardW - 9, top + 16, 44);
      ctx.textAlign = 'left';
      ctx.fillStyle = ink;
      font(ctx, 15, 600, 'Serif');
      write(ctx, money(row.revenue), left + 9, top + 34, cardW - 18);
      ctx.fillStyle = muted;
      font(ctx, 7.4, 550);
      write(ctx, t('cmp.perMonth'), left + 9, top + 44, cardW - 18);
      const details = [
        [t('cmp.price'), priceOf(row, money, t)],
        [t('cmp.payback'), row.payback && !row.price.quote ? t('cmp.months', { n: decimals.format(row.payback) }) : '—'],
        [lang === 'ru' ? 'Доп. прибыль за год' : 'Extra profit per year', money(row.yearProfit)],
        [t('cmp.launch'), row.weeks?.length ? t('cmp.weeks', { from: row.weeks[0], to: row.weeks[1] }) : '—'],
      ];
      const cell = (cardW - 24) / 2;
      for (const [number, [title, value]] of details.entries()) {
        const leftCell = left + 9 + (number % 2) * (cell + 6);
        const topCell = top + (portrait ? 58 : 55) + Math.floor(number / 2) * (portrait ? 20 : 16);
        ctx.fillStyle = muted;
        font(ctx, 7.2, 500);
        write(ctx, title, leftCell, topCell, cell);
        ctx.fillStyle = ink;
        font(ctx, 8.3, 650);
        write(ctx, value, leftCell, topCell + 9, cell);
      }
    }
    return choices.length ? summaryY + 27 + (portrait ? cardH : choices.length * (cardH + 6) - 6) : summaryY + 20;
  }

  function newPage(report) {
    const { width, height } = report;
    const resolution = report.pages.length ? 2 : 3;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * resolution);
    canvas.height = Math.round(height * resolution);
    const ctx = canvas.getContext('2d');
    ctx.scale(resolution, resolution);
    ctx.fillStyle = report.palette.paper;
    ctx.fillRect(0, 0, width, height);
    const page = { canvas, ctx };
    report.pages.push(page);
    return page;
  }

  function header(ctx, report, heading, subtitle) {
    const { mark, width, bodyWidth, date, lang, example, t } = report;
    const { ink, muted } = report.palette;
    ctx.drawImage(mark, margin, 20, 104, 104 * mark.naturalHeight / mark.naturalWidth);
    ctx.fillStyle = muted;
    font(ctx, 8.5);
    ctx.textAlign = 'right';
    write(ctx, new Intl.DateTimeFormat(lang).format(date) + (example ? ' · ' + t('pdf.demo') : ''),
      width - margin, 33, bodyWidth / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    font(ctx, 24, 600, 'Serif');
    write(ctx, heading, margin, 64, bodyWidth);
    ctx.fillStyle = muted;
    font(ctx, 9.8, 550);
    label(ctx, subtitle, margin, 81, bodyWidth, 11, 1);
  }

  function footer(ctx, report, pageNumber) {
    const { width, height, bodyWidth, date, t, pages } = report;
    const { rule, copper } = report.palette;
    ctx.fillStyle = rule;
    ctx.fillRect(margin, height - 28, bodyWidth, .6);
    ctx.fillStyle = copper;
    font(ctx, 8, 550);
    write(ctx, t('pdf.copyright', { year: date.getFullYear() }) + ' · devlarion.ru', margin, height - 15, bodyWidth - 34);
    if (pageNumber) {
      ctx.textAlign = 'right';
      write(ctx, pageNumber + ' / ' + pages.length, width - margin, height - 15);
      ctx.textAlign = 'left';
    }
  }

  function lossSummary(ctx, report, { x, y, w }) {
    const { t, rows, money, explanations } = report;
    const { night, copper } = report.palette;
    const card = ctx.createLinearGradient(x, y + 37, x + w, y);
    card.addColorStop(0, night);
    card.addColorStop(1, blend(night, copper, .52));
    roundBox(ctx, x, y, w, 41, 8, card);
    ctx.fillStyle = '#f5c894';
    font(ctx, 7.5, 700, 'Mono');
    write(ctx, t('pdf.loss').toLocaleUpperCase(report.lang), x + 10, y + 13, w - 20);
    ctx.fillStyle = '#fff6ea';
    font(ctx, 11.2, 650);
    label(ctx, explanations?.headline || money(rows[0].leaking), x + 10, y + 29, w - 20, 11, 1);
  }

  function firstPage(report) {
    const { portrait, width, height, bodyWidth, name, t, variant } = report;
    const { muted } = report.palette;
    const { ctx } = newPage(report);
    const caption = t('pdf.variant', { name: t('v.' + variant.key) });
    header(ctx, report, t('intro.eyebrow'), name ? name + ' · ' + caption : caption);
    const leftW = portrait ? bodyWidth : width - 2 * margin - 205;
    const cardY = 93;
    lossSummary(ctx, report, { x: margin, y: cardY, w: leftW });
    const boardY = 142;
    const boardH = portrait ? height - boardY - 279 : height - boardY - 53;
    drawMap(ctx, report, { x: margin, y: boardY, w: leftW, h: boardH });
    comparison(ctx, report, portrait
      ? { x: margin, y: boardY + boardH + 11, w: bodyWidth, portrait }
      : { x: margin + leftW + 11, y: cardY + 2, w: bodyWidth - leftW - 11, portrait });
    ctx.fillStyle = muted;
    font(ctx, 8);
    label(ctx, t('eco.footnote'), margin, height - 38, bodyWidth, 9, 1);
  }

  function explanationFlow(report, ctx, { subtitle, x = margin, y = 97, w = report.bodyWidth }) {
    const { lang, bodyWidth, height } = report;
    const { ink, copper } = report.palette;
    const ru = lang === 'ru';
    let locationName = '';

    function ensure(space) {
      if (y + space <= height - 37) return;
      ({ ctx } = newPage(report));
      header(ctx, report, ru ? 'Разбор карты · продолжение' : 'Growth map analysis · continued', subtitle);
      x = margin;
      y = 97;
      w = bodyWidth;
      if (locationName) {
        ctx.fillStyle = copper;
        font(ctx, 11.6, 650, 'Serif');
        label(ctx, locationName + (ru ? ' · продолжение' : ' · continued'), margin, y + 12, bodyWidth, 14, 1);
        y += 20;
      }
    }

    function paragraph(content, size = 9.9, indent = 0) {
      if (!content) return;
      font(ctx, size, 400);
      const leading = size + 3.5;
      const lines = linesFor(ctx, content, w - indent);
      ensure(Math.min(lines.length, 6) * leading);
      for (const line of lines) {
        ensure(leading);
        ctx.fillStyle = ink;
        font(ctx, size, 400);
        write(ctx, line, x + indent, y + size, w - indent);
        y += leading;
      }
      y += report.portrait ? 3 : 2;
    }

    function heading(title, headingSize = 14) {
      font(ctx, headingSize, 650, 'Serif');
      const leading = headingSize + 2;
      const spacing = report.portrait ? 5 : 4;
      const lines = Math.min(2, Math.max(1, linesFor(ctx, title, w).length));
      ensure(lines * leading + spacing + 15);
      ctx.fillStyle = copper;
      font(ctx, headingSize, 650, 'Serif');
      label(ctx, title, x, y + headingSize, w, leading);
      y += lines * leading + spacing;
    }

    return { heading, paragraph, gap: amount => { y += amount; }, location: name => { locationName = name; } };
  }

  function scenarioExplanation(report, { heading, paragraph }, combined = false) {
    const { lang, t, baseline, variant, money, rows } = report;
    const ru = lang === 'ru';
    const current = rows[0];
    const selected = rows.find(row => row.key === variant.key) || current;
    const existing = new Set(baseline?.nodes.map(node => node.block) || []);
    const newBlocks = new Set(variant.nodes.map(node => node.block).filter(block => !existing.has(block)));
    const upgrades = report.comparison?.differences || [];
    const recommended = upgrades.find(item => item.to === variant.key)?.top?.map(item => item.block) || [];
    const suggested = [...new Set([...recommended.filter(block => newBlocks.has(block)), ...newBlocks])]
      .map(id => report.catalog.byId[id]).filter(Boolean).slice(0, 3);
    const recommendations = report.explanations?.reasons?.filter(Boolean) || [];
    const comparable = selected.key !== 'now';
    const picked = t('v.' + selected.key);

    heading(ru ? 'Что сделать' : 'What to do');
    if (comparable && suggested.length) {
      if (combined) {
        paragraph(ru ? 'Начните с одного из новых блоков в этом варианте.' : 'Start with one of the new blocks in this scenario.');
      } else {
        paragraph(ru ? 'На первой странице выбран вариант «' + picked + '». Начните с одного из его новых блоков.' :
          'Page one shows the “' + picked + '” scenario. Start with one of its new blocks.');
      }
      for (const block of suggested) paragraph('• ' + block.title[lang] + ' — ' + block.benefit[lang], 9.4, 7);
    } else {
      paragraph(ru ? 'Проследите путь клиента от первого контакта до покупки. Отметьте, где люди останавливаются, и обсудите одну причину с командой.' :
        'Follow the customer journey from first contact to purchase. Note where people stop and discuss one possible reason with your team.');
    }
    heading(ru ? 'Зачем это нужно' : 'Why it matters');
    if (comparable) {
      paragraph(ru ? 'Расчётная выручка в месяц меняется с ' + money(current.revenue) + ' до ' + money(selected.revenue) +
        '. Проверьте по фактическим данным, даст ли этот порядок изменений ожидаемый результат.' :
        'Estimated monthly revenue moves from ' + money(current.revenue) + ' to ' + money(selected.revenue) +
        '. Check against actual results to see whether this sequence of changes delivers the expected result.');
    } else {
      paragraph(ru ? 'Карта показывает, где можно проверить оценку потерь ' + money(current.leaking) +
        ' в месяц. Сравните варианты на первой странице перед выбором первого шага.' :
        'The map shows where to check the estimated monthly loss of ' + money(current.leaking) +
        '. Compare the scenarios on page one before choosing a first step.');
    }
    if (selected.key === 'boost' && recommendations.length) {
      for (const reason of recommendations) paragraph('• ' + reason, 9.4, 7);
    }
    heading(ru ? 'Как начать' : 'How to get started');
    paragraph(report.locationSummary?.locations?.length
      ? ru ? 'Выберите одну точку и зафиксируйте за одинаковый период посещения, покупки и средний чек. Для одного рекламного размещения заведите отдельную ссылку, промокод или отметку в кассе. Сравните обращения и покупки с расходами после изменения.'
        : 'Choose one location and record visits, sales and average order value for the same period. Track one campaign using a dedicated link, discount code or POS tag. Compare enquiries and sales with campaign spend after the change.'
      : ru ? 'Возьмите цифры за один месяц из кассы, CRM или аналитики. Внесите одно изменение и сравните тот же показатель за сопоставимые периоды до и после.'
        : 'Collect one month of figures from your till, CRM or analytics. Make one change, then compare the same measure across similar periods before and after.');

  }

  function differencesExplanation(report, { heading, paragraph }) {
    const { t, money, comparison, explanations } = report;
    const differences = (comparison?.differences || []).map((difference, index) => ({
      ...difference, ...explanations?.differences?.[index],
    }));
    const meaningful = differences.filter(item => item?.title && item?.text);
    if (meaningful.length) {
      heading(t('cmp.differences'));
      for (const difference of meaningful) {
        const added = typeof difference.money === 'number' ?
          ' · ' + t('cmp.growth.month', { money: money(difference.money) }) : '';
        heading(difference.title + added, 11.4);
        paragraph(difference.text, 9.5, 5);
      }
    }

  }

  function locationsExplanation(report, flow, standalone = false) {
    const { lang, t, money, integers, percentages, locationSummary: details } = report;
    const { heading, paragraph } = flow;
    const ru = lang === 'ru';
    if (details?.locations?.length) {
      if (!standalone) heading(t('locations.title') || (ru ? 'Точки и реклама' : 'Locations and campaigns'));
      paragraph(ru ? 'Показаны данные, которые вы внесли по точкам и рекламным размещениям за месяц. Пустое поле означает, что показатель не указан. Охваты разных размещений могут пересекаться.'
        : 'These are the monthly figures you entered for locations and campaigns. A blank field means the figure was left open. The audiences of separate campaigns may overlap.', 9.4);
      const show = (value, formatter) => value == null ? '—' : formatter(value);
      const counts = value => integers.format(value);
      const metrics = (source, fields) => fields.map(([key, formatter]) =>
        t('locations.' + key) + ' ' + show(source[key], formatter)).join('  ·  ');
      if (details.coverage.revenue < details.locations.length) {
        paragraph(t('locations.coverage', { count: details.coverage.revenue, total: details.locations.length }), 9.3);
      }
      for (const [index, location] of details.locations.entries()) {
        const point = location.name || t('locations.point', { n: index + 1 });
        flow.location('');
        heading(point, 11.6);
        flow.location(point);
        paragraph(metrics(location, [['visits', counts], ['sales', counts], ['averageCheck', money],
          ['conversion', value => percentages.format(value)], ['revenue', money]]), 9.5, 5);
        if (location.campaigns.length) {
          if (location.campaigns.length > 1) paragraph(metrics(location, [['spend', money], ['reach', counts], ['leads', counts]]), 9.5, 5);
          for (const [campaignIndex, campaign] of location.campaigns.entries()) {
            const channel = t('locations.channel.' + campaign.channel) || campaign.channel || t('locations.campaign', { n: campaignIndex + 1 });
            const campaignName = campaign.name ? channel + ' · ' + campaign.name : channel;
            const fields = [['spend', money], ['reach', counts], ['leads', counts]];
            if (campaign.costPerLead != null) fields.push(['cpl', money]);
            if (campaign.costPerThousand != null) fields.push(['cpm', money]);
            const figures = metrics({ ...campaign, cpl: campaign.costPerLead, cpm: campaign.costPerThousand }, fields);
            paragraph('• ' + campaignName + ' / ' + figures, 9.5, 5);
          }
        }
        flow.gap(2);
      }
    }
  }

  function explanationPages(report) {
    const { lang, t, name, variant } = report;
    const subtitle = name || t('pdf.variant', { name: t('v.' + variant.key) });
    const { ctx } = newPage(report);
    header(ctx, report, lang === 'ru' ? 'Что менять и зачем' : 'What to change and why', subtitle);
    const flow = explanationFlow(report, ctx, { subtitle });
    scenarioExplanation(report, flow);
    differencesExplanation(report, flow);
    locationsExplanation(report, flow);
  }

  function combinedOverview(report, scenarios, contents) {
    const { t, lang, name, bodyWidth, height, integers } = report;
    const { ink, muted, rule } = report.palette;
    const { ctx } = newPage(report);
    const names = scenarios.map(({ variant }) => t('v.' + variant.key));
    const subtitle = [name, names.join(' / ')].filter(Boolean).join(' · ');
    header(ctx, report, t('intro.eyebrow'), subtitle);
    lossSummary(ctx, report, { x: margin, y: 93, w: bodyWidth });
    const comparisonBottom = comparison(ctx, { ...report, variant: null }, {
      x: margin, y: 148, w: bodyWidth, portrait: true,
      baselineReference: scenarios.every(({ variant }) => variant.key !== 'now'),
    });
    const headingY = comparisonBottom + 26;
    const contentsW = Math.min(370, bodyWidth);
    ctx.fillStyle = ink;
    font(ctx, 14, 600, 'Serif');
    write(ctx, lang === 'ru' ? 'Содержание' : 'Contents', margin, headingY, contentsW);
    for (const [index, item] of contents.entries()) {
      const y = headingY + 18 + index * 17;
      ctx.fillStyle = rule;
      ctx.fillRect(margin, y + 5, contentsW, .5);
      ctx.fillStyle = ink;
      font(ctx, 9.7, 550);
      write(ctx, item.title, margin, y, contentsW - 29);
      ctx.textAlign = 'right';
      write(ctx, integers.format(item.page), margin + contentsW, y, 25);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = muted;
    font(ctx, 9.2);
    label(ctx, t('eco.footnote'), margin, height - 43, bodyWidth, 12, 2);
  }

  function combinedScenarioPage(report) {
    const { t, name, variant, portrait, bodyWidth, height } = report;
    const title = t('v.' + variant.key);
    const subtitle = [name, t('intro.eyebrow')].filter(Boolean).join(' · ');
    const { ctx } = newPage(report);
    header(ctx, report, title, subtitle);
    const boardW = portrait ? bodyWidth : bodyWidth - 236;
    const boardH = portrait ? 357 : height - 137;
    drawMap(ctx, report, { x: margin, y: 93, w: boardW, h: boardH });
    const explanation = portrait ? { y: 465 } : { x: margin + boardW + 15, w: bodyWidth - boardW - 15 };
    scenarioExplanation(report, explanationFlow(report, ctx, { subtitle: [name, title].filter(Boolean).join(' · '), ...explanation }), true);
  }

  function combinedLocationPages(report) {
    const { lang, t, name } = report;
    const title = t('locations.title') || (lang === 'ru' ? 'Точки и реклама' : 'Locations and campaigns');
    const { ctx } = newPage(report);
    header(ctx, report, title, name || t('intro.eyebrow'));
    locationsExplanation(report, explanationFlow(report, ctx, { subtitle: name || title }), true);
    return title;
  }

  function makePdf(images, width, height, numbersColor) {
    const encoder = new TextEncoder();
    const chunks = [], offsets = [0];
    let bytes = 0;
    const push = part => {
      const data = typeof part === 'string' ? encoder.encode(part) : part;
      chunks.push(data);
      bytes += data.size ?? data.byteLength;
    };
    const object = (id, ...parts) => {
      offsets[id] = bytes;
      push(id + ' 0 obj\n');
      parts.forEach(push);
      push('\nendobj\n');
    };
    const ids = images.map((_, index) => 3 + index * 3);
    const info = 3 + images.length * 3;
    const numberFont = numbersColor ? info + 1 : null;
    const fontResource = numberFont ? ' /Font << /PageNumber ' + numberFont + ' 0 R >>' : '';
    const rgb = numberFont ? (/^#[a-f\d]{6}$/i.test(numbersColor) ? numbersColor : '#964c32').slice(1).match(/../g)
      .map(value => (parseInt(value, 16) / 255).toFixed(3)).join(' ') : '';
    push('%PDF-1.4\n');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, '<< /Type /Pages /Count ' + images.length + ' /Kids [' + ids.map(id => id + ' 0 R').join(' ') + '] >>');
    for (const [index, { jpeg, pixels }] of images.entries()) {
      const page = ids[index], image = page + 1, contents = page + 2;
      object(page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + width + ' ' + height +
        '] /Resources << /XObject << /Report ' + image + ' 0 R >>' + fontResource + ' >> /Contents ' + contents + ' 0 R >>');
      object(image, '<< /Type /XObject /Subtype /Image /Width ' + pixels.width + ' /Height ' + pixels.height +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.size + ' >>\nstream\n', jpeg, '\nendstream');
      let draw = 'q\n' + width + ' 0 0 ' + height + ' 0 0 cm\n/Report Do\nQ\n';
      if (numberFont) {
        const number = (index + 1) + ' / ' + images.length;
        const x = (width - margin - 8 * ((number.length - 3) * .556 + 3 * .278)).toFixed(2);
        draw += 'BT\n/PageNumber 8 Tf\n' + rgb + ' rg\n' + x + ' 15 Td\n(' + number + ') Tj\nET\n';
      }
      object(contents, '<< /Length ' + draw.length + ' >>\nstream\n' + draw + 'endstream');
    }
    object(info, '<< /Title (Devlarion Growth Map) /Author (Ilia Larionov) /Creator (Devlarion) >>');
    if (numberFont) object(numberFont, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    const xref = bytes;
    const objects = offsets.length;
    push('xref\n0 ' + objects + '\n0000000000 65535 f \n');
    for (const offset of offsets.slice(1)) push(String(offset).padStart(10, '0') + ' 00000 n \n');
    push('trailer\n<< /Size ' + objects + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Devlarion PDF image did not load'));
      image.src = url;
    });
  }

  function encode({ canvas }) {
    const pixels = { width: canvas.width, height: canvas.height };
    return new Promise((resolve, reject) => canvas.toBlob(jpeg => {
      canvas.width = 0;
      canvas.height = 0;
      if (jpeg) resolve({ pixels, jpeg });
      else reject(new Error('PDF image could not be encoded'));
    }, 'image/jpeg', .94));
  }

  async function loadReport(options) {
    const { stage, portrait, lang, logo, brief } = options;
    const [width, height] = portrait ? [595.28, 841.89] : [841.89, 595.28];
    const palette = readPalette(stage);
    const [mark] = await Promise.all([
      palette.dark ? loadImage(new URL('logo-horizontal-copper-light.svg', new URL(logo, document.baseURI))).catch(() => loadImage(logo)) : loadImage(logo),
      document.fonts.ready,
    ]);
    return {
      ...options, width, height, bodyWidth: width - 2 * margin, mark, palette, date: new Date(),
      icons: new Map(), pages: [],
      locationSummary: options.locationSummary || gm.engine?.locationSummary?.(brief?.locations),
      integers: new Intl.NumberFormat(lang),
      decimals: new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }),
      percentages: new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 1 }),
    };
  }

  async function loadMapIcons(report) {
    const { map, icons } = report;
    const names = new Set([...map.nodes.values(), ...map.lanes].map(item => item.icon).filter(Boolean));
    await Promise.all([...names].filter(name => !icons.has(name)).map(async name => {
      const svg = gm.icon(name).replaceAll('currentColor', '#fffaf3');
      icons.set(name, await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)).catch(() => null));
    }));
  }

  gm.createGrowthMapPdf = async options => {
    const { stage, variant, catalog, lang, t } = options;
    const map = readMap(stage, variant, catalog, lang, t);
    const report = await loadReport({ ...options, map });
    await loadMapIcons(report);
    firstPage(report);
    explanationPages(report);
    report.pages.forEach(({ ctx }, index) => footer(ctx, report, index + 1));
    return makePdf(await Promise.all(report.pages.map(encode)), report.width, report.height);
  };

  gm.createGrowthMapCombinedPdf = async (options, scenarios) => {
    const { catalog, lang, t, signal } = options;
    const rows = new Set(scenarios.map(({ variant }) => variant.key));
    if (!scenarios.length || scenarios.length !== rows.size) throw new Error('Expected distinct PDF scenarios');
    signal?.throwIfAborted();
    const report = await loadReport({ ...options, rows: options.rows.filter(row => row.key === 'now' || rows.has(row.key)) });
    const images = [];
    const contents = [];

    async function encodeSection() {
      const pages = report.pages.splice(0);
      const section = [];
      try {
        for (const page of pages) {
          signal?.throwIfAborted();
          footer(page.ctx, report);
          section.push(await encode(page));
          signal?.throwIfAborted();
        }
      } finally {
        for (const { canvas } of pages) {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      return section;
    }

    for (const { variant, stage } of scenarios) {
      signal?.throwIfAborted();
      report.variant = variant;
      report.map = readMap(typeof stage === 'function' ? stage() : stage, variant, catalog, lang, t);
      await loadMapIcons(report);
      signal?.throwIfAborted();
      contents.push({ title: t('v.' + variant.key), page: images.length + 2 });
      combinedScenarioPage(report);
      images.push(...await encodeSection());
    }
    if (report.locationSummary?.locations?.length) {
      contents.push({ title: combinedLocationPages(report), page: images.length + 2 });
      images.push(...await encodeSection());
    }
    signal?.throwIfAborted();
    combinedOverview(report, scenarios, contents);
    const cover = await encodeSection();
    return makePdf([...cover, ...images], report.width, report.height, report.palette.copper);
  };

  function zipChecksumTable() {
    return Uint32Array.from({ length: 256 }, (_, byte) => {
      let crc = byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      return crc;
    });
  }

  function zipHeader(length, signature) {
    const header = new DataView(new ArrayBuffer(length));
    header.setUint32(0, signature, true);
    return header;
  }

  gm.createGrowthMapArchive = async entries => {
    if (!entries.length || entries.length > 0xffff) throw new Error('Invalid number of ZIP files');
    const encoder = new TextEncoder();
    const table = zipChecksumTable();
    const stamp = new Date();
    const year = Math.min(2107, Math.max(1980, stamp.getFullYear()));
    const date = ((year - 1980) << 9) | ((stamp.getMonth() + 1) << 5) | stamp.getDate();
    const time = (stamp.getHours() << 11) | (stamp.getMinutes() << 5) | (stamp.getSeconds() >> 1);
    const files = [], directory = [], names = new Set();
    let offset = 0, directorySize = 0;
    for (const { name, blob } of entries) {
      if (typeof name !== 'string' || !name || name === '.' || name === '..' || /[\\/\x00-\x1f]/.test(name) || names.has(name)) {
        throw new Error('Invalid ZIP filename');
      }
      names.add(name);
      const filename = encoder.encode(name);
      const size = blob.size;
      const nextOffset = offset + 30 + filename.length + size;
      if (filename.length > 0xffff || nextOffset > 0xffffffff) throw new Error('ZIP size limit exceeded');
      let crc = 0xffffffff;
      for (const byte of new Uint8Array(await blob.arrayBuffer())) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];

      // DCT-encoded PDF pages are already compressed, so use ZIP's stored method.
      const local = zipHeader(30, 0x04034b50);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc ^ 0xffffffff, true);
      local.setUint32(18, size, true);
      local.setUint32(22, size, true);
      local.setUint16(26, filename.length, true);
      files.push(local.buffer, filename, blob);

      const central = zipHeader(46, 0x02014b50);
      central.setUint16(4, 20, true);
      // Both record types carry the same metadata after their version fields.
      new Uint8Array(central.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
      central.setUint32(42, offset, true);
      directory.push(central.buffer, filename);
      directorySize += central.byteLength + filename.length;
      offset = nextOffset;
    }
    if (offset + directorySize + 22 > 0xffffffff) throw new Error('ZIP size limit exceeded');
    const footer = zipHeader(22, 0x06054b50);
    footer.setUint16(8, entries.length, true);
    footer.setUint16(10, entries.length, true);
    footer.setUint32(12, directorySize, true);
    footer.setUint32(16, offset, true);
    return new Blob([...files, ...directory, footer.buffer], { type: 'application/zip' });
  };
})();
