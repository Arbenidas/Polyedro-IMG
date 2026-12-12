/* Polyedro · "capas con calidad IA".
 * La IA pinta el plato de cada lámina (escena, objetos, luz, textura) sin texto y con una zona
 * despejada; aquí se montan encima las capas editables con la tipografía y los recursos de cada
 * estilo (cintas de papel, numerales, botones, pie). compose(styleId, i, data) → escena 1080×1350.
 * Medición de texto con canvas: llamar después de document.fonts.ready. */
(function () {
  const W = 1080, H = 1350, HANDLE = '@polyedro.studio';
  let uid = 0;
  const nid = p => `${p}-${(++uid).toString(36)}`;
  const T = (name, x, y, w, h, text, o = {}) => ({ id: nid('t'), type: 'text', name, x, y, width: w, height: h, text, ...o });
  const R = (name, x, y, w, h, o = {}) => ({ id: nid('r'), type: 'rect', name, x, y, width: w, height: h, ...o });
  const I = (name, x, y, w, h, src, o = {}) => ({ id: nid('i'), type: 'image', name, x, y, width: w, height: h, assetPath: src, imageFit: 'cover', ...o });
  const S = (name, x, y, w, h, svg, o = {}) => ({ id: nid('s'), type: 'svg', name, x, y, width: w, height: h, svg, ...o });

  /* ── medición ── */
  const ctx = document.createElement('canvas').getContext('2d');
  const measure = (text, font, size, weight = 400, style = 'normal', spacing = 0) => {
    ctx.font = `${style} ${weight} ${size}px "${font}"`;
    return ctx.measureText(text).width + spacing / 1000 * size * Math.max(0, Array.from(text).length - 1);
  };
  /** Parte en líneas que quepan en maxW con el tamaño dado. */
  function wrap(text, f, size, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && measure(t, f.font, size, f.weight, f.style, f.spacing) > maxW) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    return lines;
  }
  /** Mayor tamaño (entre min y max) con el que el texto cabe en maxLines líneas de maxW. */
  function fitLines(text, f, maxW, maxLines, max, min) {
    for (let s = max; s >= min; s -= 2) { const l = wrap(text, f, s, maxW); if (l.length <= maxLines && l.every(x => measure(x, f.font, s, f.weight, f.style, f.spacing) <= maxW)) return { size: s, lines: l }; }
    return { size: min, lines: wrap(text, f, min, maxW) };
  }
  /** Runs de color para la palabra clave (offsets sin contar saltos de línea). */
  function keyRuns(joined, key, style) {
    if (!key) return [];
    const flat = joined.replace(/\n/g, ''), k = key.replace(/\s+/g, ' ');
    // Buscar ignorando que los saltos de línea sustituyeron espacios.
    const norm = s => s.toLowerCase().replace(/\s+/g, '');
    const target = norm(k); let start = -1, count = 0;
    const chars = Array.from(flat);
    for (let i = 0; i < chars.length && start < 0; i++) {
      let j = i, m = 0;
      while (j < chars.length && m < target.length) { if (/\s/.test(chars[j])) { j++; continue; } if (chars[j].toLowerCase() !== target[m]) break; j++; m++; }
      if (m === target.length) { start = i; count = j - i; }
    }
    return start < 0 ? [] : [{ start, end: start + count, style }];
  }
  const ZONES = {
    top: { x: 80, y: 120, w: 920, h: 560 }, bottom: { x: 80, y: 690, w: 920, h: 540 },
    left: { x: 80, y: 150, w: 520, h: 1040 }, right: { x: 480, y: 150, w: 520, h: 1040 },
    center: { x: 120, y: 260, w: 840, h: 820 },
  };
  const svgBox = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const ARROW = c => svgBox(60, 24, `<path d="M2 12h50M42 3l10 9-10 9" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`);
  const STAR = c => svgBox(60, 60, `<path d="M30 4l7 19 20 1-16 12 6 20-17-12-17 12 6-20L3 24l20-1z" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/>`);

  /* ───────── kits por estilo ───────── */
  const KITS = {
    /* Cintas de papel recortadas sobre tapete verde. */
    'desk-collage': {
      footer: 'tag',
      compose(s, i, n, z, els) {
        const H1 = { font: 'Archivo Black', weight: 400, spacing: -20 };
        const strips = [['#6B442A', '#FFFFFF'], ['#F2DF3A', '#3A2412'], ['#FFFFFF', '#3A2412']];
        const rot = [-2.2, 1.6, -1.2, 1.8];
        let y = z.y;
        if (s.n) { const sz = 96, w = measure(s.n, H1.font, sz, 400) + 56; els.push(R('Numeral · papel', z.x, y, w, sz * 1.25, { fill: '#F5EFD9', rotation: -3, shadowPreset: 'sticky-note' }), T('Numeral', z.x, y, w, sz * 1.25, s.n, { fontFamily: H1.font, fontSize: sz, fill: '#1E1A14', textAlign: 'center', valign: 'middle', rotation: -3, noFit: true })); y += sz * 1.25 + 26; }
        if (s.kicker) { const sz = 30, w = measure(s.kicker, 'Inter Tight', sz, 800) + 44; els.push(R('Etiqueta · papel', z.x + 10, y, w, 58, { fill: '#F5EFD9', rotation: -3, shadowPreset: 'sticky-note' }), T('Etiqueta', z.x + 10, y, w, 58, s.kicker, { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: sz, fill: '#3A2412', textAlign: 'center', valign: 'middle', rotation: -3, noFit: true })); y += 82; }
        const fit = fitLines(s.title, H1, z.w - 70, s.kind === 'cover' ? 3 : 3, s.kind === 'cover' ? 118 : 104, 56);
        fit.lines.forEach((line, k) => {
          const isKey = s.key && line.toLowerCase().includes(s.key.toLowerCase().split(' ')[0]);
          const [bg, fg] = isKey ? strips[1] : strips[k % 2 === 0 ? 0 : 2];
          const w = measure(line, H1.font, fit.size, 400, 'normal', H1.spacing) + fit.size * 0.7, h = fit.size * 1.22;
          const x = z.x + (k % 2 ? 26 : 0), r = rot[k % rot.length];
          els.push(R(`Titular · cinta ${k + 1}`, x, y, w, h, { fill: bg, rotation: r, shadowPreset: 'sticky-note' }), T(`Titular · línea ${k + 1}`, x, y, w, h, line, { fontFamily: H1.font, fontSize: fit.size, charSpacing: H1.spacing, fill: fg, textAlign: 'center', valign: 'middle', rotation: r, noFit: true, lineHeight: 1 }));
          y += h + 6;
        });
        if (s.body) { const B = { font: 'Inter Tight', weight: 700 }, f = fitLines(s.body, B, z.w - 120, 3, 38, 28), w = Math.max(...f.lines.map(l => measure(l, B.font, f.size, 700))) + 56, h = f.lines.length * f.size * 1.25 + 40;
          els.push(R('Texto · papel', z.x + 16, y + 22, w, h, { fill: '#FFFFFF', rotation: 1, shadowPreset: 'sticky-note' }), T('Texto', z.x + 16 + 28, y + 22, w - 56, h, f.lines.join('\n'), { fontFamily: B.font, fontWeight: 700, fontSize: f.size, fill: '#2A1D12', valign: 'middle', rotation: 1, lineHeight: 1.25 })); y += h + 40; }
        if (s.button) { const sz = 34, w = measure(s.button, 'Inter Tight', sz, 800) + 120; els.push(R('Botón · papel', z.x + 30, y + 10, w, 80, { fill: '#F2DF3A', rotation: -2, shadowPreset: 'sticky-note' }), T('Botón', z.x + 30, y + 10, w - 50, 80, s.button, { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: sz, fill: '#3A2412', textAlign: 'center', valign: 'middle', rotation: -2, noFit: true }), S('Botón · flecha', z.x + 30 + w - 70, y + 38, 44, 22, ARROW('#3A2412'), { rotation: -2 })); y += 100; }
        return y;
      },
    },
    /* Suizo: grotesca monumental, una palabra en bermellón, retícula del plato. */
    'swiss-grid': {
      footer: 'rule', ink: '#141413', accent: '#E63B1F',
      compose(s, i, n, z, els, k) {
        const H1 = { font: 'Inter Tight', weight: 800, spacing: -55 };
        let y = z.y;
        if (s.kicker) { els.push(T('Etiqueta', z.x, y, z.w, 40, s.kicker, { fontFamily: 'Inter Tight', fontWeight: 700, fontSize: 28, fill: k.ink, noFit: true })); y += 60; }
        if (s.n) { els.push(T('Numeral', z.x - 8, y - 20, z.w, 260, s.n, { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: 250, charSpacing: -60, fill: k.accent, lineHeight: 1, noFit: true })); y += 240; }
        const fit = fitLines(s.title, H1, z.w, s.kind === 'cover' ? 4 : 4, s.kind === 'cover' ? 150 : 110, 60), joined = fit.lines.join('\n'), h = fit.lines.length * fit.size * 0.92 + 10;
        els.push(T('Titular', z.x, y, z.w + 40, h, joined, { fontFamily: H1.font, fontWeight: 800, fontSize: fit.size, charSpacing: H1.spacing, lineHeight: 0.92, fill: k.ink, textStyles: keyRuns(joined, s.key ?? s.title.split(' ').slice(-1)[0], { fill: k.accent }) }));
        y += h + 34;
        if (s.body) { const B = { font: 'Inter Tight', weight: 500 }, f = fitLines(s.body, B, Math.min(z.w, 620), 3, 36, 26); els.push(T('Texto', z.x, y, Math.min(z.w, 640), f.lines.length * f.size * 1.3 + 8, f.lines.join('\n'), { fontFamily: B.font, fontWeight: 500, fontSize: f.size, fill: k.ink, lineHeight: 1.3 })); y += f.lines.length * f.size * 1.3 + 40; }
        if (s.button) { const w = measure(s.button, 'Inter Tight', 34, 800) + 64; els.push(R('Botón', z.x, y, w, 76, { fill: k.accent }), T('Botón · texto', z.x, y, w, 76, s.button, { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: 34, fill: '#FFFFFF', textAlign: 'center', valign: 'middle', noFit: true })); }
        if (s.button) y += 90;
        if (s.kind === 'cover') els.push(T('Desliza', 80, 1160, 400, 50, 'Desliza →', { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: 34, fill: k.accent, noFit: true }));
        return y;
      },
    },
    /* Texto impreso en el papel: serif elegante, cursiva granate, garabatos. */
    'paper-folder': {
      footer: 'paper', ink: '#141413', accent: '#7A1F1F',
      area: [{ x: 150, y: 380, w: 700, h: 640 }, { x: 170, y: 250, w: 680, h: 820 }, { x: 140, y: 150, w: 780, h: 360 }, { x: 110, y: 330, w: 460, h: 560 }, { x: 170, y: 420, w: 720, h: 520 }],
      compose(s, i, n, z, els, k) {
        z = k.area[i] ?? z;
        const H1 = { font: 'Fraunces', weight: 600, spacing: -25 };
        let y = z.y;
        if (s.n) { els.push(T('Numeral', z.x, y, 200, 90, s.n, { fontFamily: 'Fraunces', fontWeight: 600, fontStyle: 'italic', fontSize: 72, fill: k.ink, noFit: true }), R('Numeral · subrayado', z.x + 4, y + 88, 86, 8, { fill: '#9DB7D5' })); y += 120; }
        const fit = fitLines(s.title, H1, z.w, s.kind === 'cover' ? 4 : 3, s.kind === 'cover' ? 116 : 96, 54), h = fit.lines.length * fit.size * 0.95 + 12;
        els.push(T('Titular', z.x, y, z.w + 30, h, fit.lines.join('\n'), { fontFamily: H1.font, fontWeight: 600, fontSize: fit.size, charSpacing: H1.spacing, lineHeight: 0.95, fill: k.ink }));
        y += h + 22;
        if (s.body) { const B = { font: 'Fraunces', weight: 500, style: 'italic' }, f = fitLines(s.body, B, z.w - 20, 3, 46, 30); els.push(T('Texto', z.x, y, z.w, f.lines.length * f.size * 1.18 + 8, f.lines.join('\n'), { fontFamily: B.font, fontWeight: 500, fontStyle: 'italic', fontSize: f.size, fill: k.accent, lineHeight: 1.18 })); y += f.lines.length * f.size * 1.18 + 34; }
        if (s.button) { els.push(T('Botón', z.x + z.w - 300, y, 240, 56, s.button, { fontFamily: 'Inter Tight', fontWeight: 700, fontSize: 32, fill: k.ink, textAlign: 'right', valign: 'middle', noFit: true }), S('Botón · flecha', z.x + z.w - 50, y + 16, 48, 24, ARROW(k.ink))); }
        if (s.button) y += 70;
        return y;
      },
    },
    /* Foto cenital con sol: lettering redondeado grande, líneas alternas amarillo pastel y
       blanco, palabra clave en script con subrayado ondulado; numeral y botón como stickers. */
    'sticker-desk': {
      footer: 'sticker', ink: '#3A2A1A', yellow: '#FFF3A6',
      compose(s, i, n, z, els, k) {
        const H1 = { font: 'Lilita One', weight: 400, spacing: -5 }, SH = '0 4px 0 rgba(58,42,26,.6), 0 10px 26px rgba(30,20,10,.45)';
        let y = z.y;
        if (s.kicker) { const w = measure(s.kicker, 'Fredoka', 32, 700) + 52; els.push(R('Etiqueta · sticker', z.x, y, w, 62, { fill: '#FFFFFF', radius: 31, rotation: -5, shadowPreset: 'sticky-note' }), T('Etiqueta', z.x, y, w, 62, s.kicker, { fontFamily: 'Fredoka', fontWeight: 700, fontSize: 32, fill: k.ink, textAlign: 'center', valign: 'middle', rotation: -5, noFit: true })); y += 80; }
        if (s.n) { els.push(R('Numeral · sticker', z.x, y, 128, 128, { fill: k.yellow, radius: 64, stroke: '#FFFFFF', strokeWidth: 9, rotation: -6, shadowPreset: 'sticky-note' }), T('Numeral', z.x, y, 128, 128, s.n, { fontFamily: 'Lilita One', fontSize: 66, fill: k.ink, textAlign: 'center', valign: 'middle', rotation: -6, noFit: true })); y += 140; }
        const key = s.key && s.title.toLowerCase().includes(s.key.toLowerCase()) ? s.key : null;
        const main = key ? s.title.slice(0, s.title.toLowerCase().indexOf(key.toLowerCase())).replace(/[,\s]+$/, m => m.includes(',') ? ',' : '') : s.title;
        const big = s.kind === 'closing' ? 190 : 150;
        const fit = fitLines(main, H1, z.w - 160, 4, big, 70), lh = fit.size * 0.98;
        fit.lines.forEach((line, j) => els.push(T(`Titular · línea ${j + 1}`, z.x, y + j * lh, z.w + 40, lh + 8, line, { fontFamily: H1.font, fontSize: fit.size, charSpacing: H1.spacing, lineHeight: 0.98, fill: j % 2 ? '#FFFFFF' : k.yellow, rotation: -2, textShadow: SH, noFit: true })));
        y += fit.lines.length * lh + 6;
        if (key) { const sz = Math.round(Math.min(fit.size * 1.05, 140)), w = Math.min(z.w - 40, measure(key, 'Caveat', sz, 700) + 20);
          els.push(T('Titular · script', z.x + 30, y - 18, w + 60, sz, key, { fontFamily: 'Caveat', fontWeight: 700, fontSize: sz, fill: '#FFFFFF', lineHeight: 1, rotation: -4, textShadow: SH, noFit: true }),
            S('Subrayado ondulado', z.x + 34, y + sz * 0.8, w, 28, svgBox(300, 28, '<path d="M4 18c25-14 45 10 70-2s45-12 70 0 45 12 70-2 45-10 82 0" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>'), { rotation: -4 }));
          y += sz * 1.05 + 16; }
        if (s.body) { const B = { font: 'Fredoka', weight: 600 }, f = fitLines(s.body, B, z.w - 120, 2, 38, 28), w = Math.max(...f.lines.map(l => measure(l, B.font, f.size, 600))) + 64, hh = f.lines.length * f.size * 1.22 + 36;
          els.push(R('Texto · sticker', z.x + 6, y + 8, w, hh, { fill: '#FFFFFF', radius: 26, rotation: 1.5, shadowPreset: 'sticky-note' }), T('Texto', z.x + 6 + 32, y + 8, w - 64, hh, f.lines.join('\n'), { fontFamily: B.font, fontWeight: 600, fontSize: f.size, fill: k.ink, valign: 'middle', rotation: 1.5, lineHeight: 1.22 })); y += hh + 30; }
        if (s.button) { const w = measure(s.button, 'Fredoka', 38, 700) + 130; els.push(R('Botón · sticker', z.x + 10, y, w, 90, { fill: k.yellow, radius: 45, stroke: '#FFFFFF', strokeWidth: 8, rotation: -2, shadowPreset: 'sticky-note' }), T('Botón', z.x + 10, y, w - 50, 90, s.button, { fontFamily: 'Fredoka', fontWeight: 700, fontSize: 38, fill: k.ink, textAlign: 'center', valign: 'middle', rotation: -2, noFit: true }), S('Botón · flecha', z.x + 10 + w - 76, y + 34, 44, 22, ARROW(k.ink), { rotation: -2 })); y += 104; }
        return y;
      },
    },
    /* Revista tipo Kinfolk: serif display blanco monumental centrado en el aire superior,
       palabra clave en cursiva con subrayado dorado, scrim suave. */
    'photo-editorial': {
      footer: 'light', accent: '#E8B04A',
      compose(s, i, n, z, els, k) {
        const H1 = { font: 'Fraunces', weight: 500, spacing: -30 }, SH = '0 2px 22px rgba(20,14,8,.38)', cx = 70, cw = 940;
        els.push(R('Scrim de lectura', 0, 0, W, 780, { fill: 'linear-gradient(180deg, rgba(25,18,12,.40) 0%, rgba(25,18,12,.16) 60%, rgba(25,18,12,0) 100%)', locked: true }));
        let y = z.y;
        if (s.n) { els.push(T('Numeral', cx, y, cw, 110, s.n, { fontFamily: 'Fraunces', fontWeight: 500, fontStyle: 'italic', fontSize: 100, fill: '#FFFFFF', textAlign: 'center', lineHeight: 1, textShadow: SH, noFit: true }), R('Numeral · filete', W / 2 - 40, y + 116, 80, 4, { fill: k.accent })); y += 146; }
        else if (s.kicker) { els.push(T('Etiqueta', cx, y, cw, 40, s.kicker, { fontFamily: 'Fraunces', fontWeight: 500, fontStyle: 'italic', fontSize: 34, fill: '#FFFFFF', textAlign: 'center', textShadow: SH, noFit: true }), R('Etiqueta · filete', W / 2 - 40, y + 52, 80, 3, { fill: k.accent })); y += 86; }
        const fit = fitLines(s.title, H1, 760, 3, s.kind === 'cover' ? 132 : 140, 70), joined = fit.lines.join('\n'), lh = fit.size * 0.98, h = fit.lines.length * lh + 10;
        els.push(T('Titular', cx, y, cw, h, joined, { fontFamily: H1.font, fontWeight: 500, fontSize: fit.size, charSpacing: H1.spacing, lineHeight: 0.98, fill: '#FFFFFF', textAlign: 'center', textShadow: SH,
          textStyles: keyRuns(joined, s.key ?? fit.lines[fit.lines.length - 1], { fontStyle: 'italic' }) }));
        const last = fit.lines[fit.lines.length - 1], lw = Math.min(cw, measure(last, H1.font, fit.size, 500, 'italic', H1.spacing));
        els.push(S('Subrayado dorado', (W - lw * 0.8) / 2, y + h - 4, lw * 0.8, 18, svgBox(400, 18, `<path d="M4 12C110 2 290 2 396 10" fill="none" stroke="${k.accent}" stroke-width="6" stroke-linecap="round"/>`)));
        y += h + 34;
        if (s.body) { const B = { font: 'Fraunces', weight: 500 }, f = fitLines(s.body, B, 720, 2, 38, 28); els.push(T('Texto', cx, y, cw, f.lines.length * f.size * 1.3 + 6, f.lines.join('\n'), { fontFamily: B.font, fontWeight: 500, fontSize: f.size, fill: '#FFFFFF', textAlign: 'center', lineHeight: 1.3, textShadow: SH })); y += f.lines.length * f.size * 1.3 + 36; }
        if (s.button) { const w = measure(s.button, 'Fraunces', 34, 500) + 100; els.push(R('Botón', (W - w) / 2, y, w, 76, { fill: 'rgba(255,255,255,.10)', stroke: '#FFFFFF', strokeWidth: 2, radius: 38 }), T('Botón · texto', (W - w) / 2, y, w, 76, s.button, { fontFamily: 'Fraunces', fontWeight: 500, fontSize: 34, fill: '#FFFFFF', textAlign: 'center', valign: 'middle', noFit: true })); y += 92; }
        if (s.kind === 'cover') { const w = measure('Desliza →', 'Inter Tight', 26, 600) + 60; els.push(R('Desliza', (W - w) / 2, 1130, w, 56, { fill: 'rgba(255,255,255,.12)', stroke: '#FFFFFF', strokeWidth: 2, radius: 28 }), T('Desliza · texto', (W - w) / 2, 1130, w, 56, 'Desliza →', { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 26, fill: '#FFFFFF', textAlign: 'center', valign: 'middle', noFit: true })); }
        return y;
      },
    },
    /* Revista en papel crema: grotesca condensada negra enorme, la línea clave sobre banda
       naranja, etiqueta y numeral como stickers amarillos rotados, texto en tarjeta blanca. */
    'editorial-paper': {
      footer: 'rule', ink: '#161514', accent: '#E85527', yellow: '#F7DF64',
      compose(s, i, n, z, els, k) {
        const H1 = { font: 'Anton', weight: 400, spacing: -10 };
        let y = z.y;
        const sticker = (name, txt, sz, font, x, yy, rot) => { const w = measure(txt, font, sz, font === 'Anton' ? 400 : 700) + sz * 0.9, h = sz * 1.45; els.push(R(name, x, yy, w, h, { fill: k.yellow, rotation: rot, shadowPreset: 'sticky-note' }), T(`${name} · texto`, x, yy, w, h, txt, { fontFamily: font, fontWeight: font === 'Anton' ? 400 : 700, fontSize: sz, fill: k.ink, textAlign: 'center', valign: 'middle', rotation: rot, noFit: true })); return h; };
        if (s.kicker) y += sticker('Etiqueta · sticker', s.kicker, 34, 'Inter Tight', z.x, y, -3) + 18;
        if (s.n) y += sticker('Numeral · sticker', s.n, 70, 'Anton', z.x + 10, y, -3) + 12;
        const big = s.kind === 'closing' ? 170 : s.kind === 'cover' ? 130 : 150;
        const fit = fitLines(s.title, H1, z.w - 20, 3, big, 80), lh = fit.size * 1.08;
        const keyLine = s.key ? fit.lines.findIndex(l => l.toLowerCase().includes(s.key.toLowerCase().split(' ')[0])) : fit.lines.length - 1;
        fit.lines.forEach((line, j) => {
          if (j === (keyLine < 0 ? fit.lines.length - 1 : keyLine)) { const w = measure(line, H1.font, fit.size, 400, 'normal', H1.spacing) + fit.size * 0.3; els.push(R(`Titular · banda`, z.x - 14, y + j * lh + fit.size * 0.06, w, fit.size * 1.04, { fill: k.accent, rotation: -1 })); }
          els.push(T(`Titular · línea ${j + 1}`, z.x, y + j * lh, z.w + 40, lh, line, { fontFamily: H1.font, fontSize: fit.size, charSpacing: H1.spacing, lineHeight: 1.08, fill: k.ink, noFit: true }));
        });
        y += fit.lines.length * lh + 26;
        if (s.body) { const B = { font: 'Inter Tight', weight: 600 }, f = fitLines(s.body, B, 560, 2, 36, 26), w = Math.max(...f.lines.map(l => measure(l, B.font, f.size, 600))) + 56, hh = f.lines.length * f.size * 1.25 + 34, bx = z.x + z.w - w - 10;
          els.push(R('Texto · tarjeta', bx, y, w, hh, { fill: '#FFFFFF', stroke: k.ink, strokeWidth: 2, rotation: -2, shadowPreset: 'sticky-note' }), T('Texto', bx + 28, y, w - 56, hh, f.lines.join('\n'), { fontFamily: B.font, fontWeight: 600, fontSize: f.size, fill: k.ink, valign: 'middle', rotation: -2, lineHeight: 1.25 })); y += hh + 26; }
        if (s.button) { const bw = measure(s.button, 'Inter Tight', 36, 800) + 120, bx = z.x + z.w - bw; els.push(R('Botón', bx, y, bw, 84, { fill: k.yellow, rotation: -3, shadowPreset: 'sticky-note' }), T('Botón · texto', bx, y, bw - 46, 84, s.button, { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: 36, fill: k.ink, textAlign: 'center', valign: 'middle', rotation: -3, noFit: true }), S('Botón · flecha', bx + bw - 72, y + 31, 42, 22, ARROW(k.ink), { rotation: -3 })); y += 100; }
        if (s.kind === 'cover') sticker('Desliza', 'Desliza →', 30, 'Inter Tight', 790, 1150, -3);
        return y;
      },
    },
  };

  function footer(kind, i, n, els, HANDLE) {
    const folio = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    if (kind === 'tag') {
      els.push(R('Pie · etiqueta', 70, 1232, 250, 48, { fill: '#F5EFD9', rotation: -1.5, shadowPreset: 'sticky-note' }), T('Pie · handle', 70, 1232, 250, 48, HANDLE, { fontFamily: 'Inter Tight', fontWeight: 700, fontSize: 22, fill: '#3A2412', textAlign: 'center', valign: 'middle', rotation: -1.5, noFit: true }),
        R('Pie · folio', 880, 1232, 130, 48, { fill: '#F5EFD9', rotation: 1.5, shadowPreset: 'sticky-note' }), T('Pie · folio · texto', 880, 1232, 130, 48, folio, { fontFamily: 'Inter Tight', fontWeight: 800, fontSize: 22, fill: '#3A2412', textAlign: 'center', valign: 'middle', rotation: 1.5, noFit: true }));
    } else if (kind === 'rule') {
      els.push(R('Pie · filete', 80, 1236, 920, 2, { fill: '#141413' }), T('Pie · handle', 80, 1246, 400, 34, HANDLE, { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 22, fill: '#141413', noFit: true }), T('Pie · folio', 800, 1246, 200, 34, folio, { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 22, fill: '#141413', textAlign: 'right', noFit: true }));
    } else if (kind === 'sticker') {
      els.push(R('Pie · handle', 70, 1228, measure(HANDLE, 'Fredoka', 24, 600) + 40, 50, { fill: '#FFFFFF', radius: 25, rotation: -2, shadowPreset: 'sticky-note' }), T('Pie · handle · texto', 70, 1228, measure(HANDLE, 'Fredoka', 24, 600) + 40, 50, HANDLE, { fontFamily: 'Fredoka', fontWeight: 600, fontSize: 24, fill: '#3A2A1A', textAlign: 'center', valign: 'middle', rotation: -2, noFit: true }),
        R('Pie · folio', 880, 1228, 130, 50, { fill: '#FFFFFF', radius: 25, rotation: 2, shadowPreset: 'sticky-note' }), T('Pie · folio · texto', 880, 1228, 130, 50, folio, { fontFamily: 'Fredoka', fontWeight: 700, fontSize: 24, fill: '#3A2A1A', textAlign: 'center', valign: 'middle', rotation: 2, noFit: true }));
    } else if (kind === 'light') {
      const SH = '0 1px 10px rgba(0,0,0,.45)';
      els.push(T('Pie · handle', 80, 1240, 400, 34, HANDLE, { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 22, charSpacing: 60, fill: '#FFFFFF', textShadow: SH, noFit: true }), T('Pie · folio', 800, 1240, 200, 34, folio, { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 22, fill: '#FFFFFF', textAlign: 'right', textShadow: SH, noFit: true }));
    } else {
      els.push(T('Pie · handle', 150, 1170, 400, 30, HANDLE, { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 20, fill: '#141413', noFit: true }), T('Pie · folio', 640, 1170, 230, 30, folio, { fontFamily: 'Inter Tight', fontWeight: 600, fontSize: 20, fill: '#141413', textAlign: 'right', noFit: true }));
    }
  }

  function compose(styleId, i, data) {
    const c = data[styleId], k = KITS[c.style ?? styleId], s = c.slides[i], n = c.slides.length;
    const els = [I('Plato IA (escena sin texto)', 0, 0, W, H, c.plates[i], { locked: true })];
    const z = (k.area && k.area[i]) || ZONES[c.zones[i]] || ZONES.center, from = els.length;
    const end = k.compose(s, i, n, z, els, k);
    // Si el bloque de texto se sale de su zona (o pisa el pie), se escala entero hacia su origen.
    const limit = Math.min(z.y + z.h, 1210);
    if (end > limit) {
      const f = (limit - z.y) / (end - z.y);
      for (const e of els.slice(from)) {
        e.x = z.x + (e.x - z.x) * f; e.y = z.y + (e.y - z.y) * f; e.width *= f; e.height *= f;
        if (e.fontSize) e.fontSize = Math.round(e.fontSize * f * 10) / 10;
      }
    }
    footer(k.footer, i, n, els, c.handle ?? HANDLE);
    return { version: 1, width: W, height: H, background: '#111', elements: els };
  }
  window.PolyCapasIA = { compose, kits: Object.keys(KITS) };
})();
