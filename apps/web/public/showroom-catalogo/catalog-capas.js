/* Polyedro · recetas de CATÁLOGO por capas editables.
 * El kit de marca del vendedor (logo, colores, tipografías) define el escenario; su foto
 * se convierte con IA en escena de campaña y recorte, y todo lo demás —nombre, precio,
 * precio anterior, descuento, tallas, colores, specs, cuotas, contacto— son capas reales
 * que el vendedor puede corregir. compose(piece, i, data) → SocialCanvasScene 1080×1350. */
(function () {
  const W = 1080, H = 1350, M = 72, CW = W - 2 * M;

  /* ───────── color ───────── */
  const hex = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); };
  const toHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  const lum = h => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const ensure = (fg, bg, min = 4.5) => { if (contrast(fg, bg) >= min) return fg; const to = lum(bg) > 0.4 ? '#000000' : '#FFFFFF'; for (let t = 0.05; t <= 1; t += 0.05) { const c = mix(fg, to, t); if (contrast(c, bg) >= min) return c; } return to; };
  const on = bg => contrast('#FFFFFF', bg) >= contrast('#111111', bg) ? '#FFFFFF' : '#111111';
  const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;

  /* ───────── capas ───────── */
  let uid = 0;
  const nid = p => `${p}-${(++uid).toString(36)}`;
  const T = (name, x, y, w, h, text, o = {}) => ({ id: nid('t'), type: 'text', name, x, y, width: w, height: h, text, ...o });
  const R = (name, x, y, w, h, o = {}) => ({ id: nid('r'), type: 'rect', name, x, y, width: w, height: h, ...o });
  const C = (name, x, y, d, o = {}) => ({ id: nid('c'), type: 'circle', name, x, y, width: d, height: d, ...o });
  const S = (name, x, y, w, h, svg, o = {}) => ({ id: nid('s'), type: 'svg', name, x, y, width: w, height: h, svg, ...o });
  const I = (name, x, y, w, h, src, o = {}) => ({ id: nid('i'), type: 'image', name, x, y, width: w, height: h, assetPath: src, imageFit: 'contain', ...o });
  const svgBox = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const money = v => '$' + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ','));
  const off = (p) => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const textW = (s, size, k = 0.56) => Array.from(String(s)).length * size * k;

  /* ───────── logos del vendedor (SVG editable) ───────── */
  const LOGOS = {
    nativa: { r: 3.6, svg: c => `<g fill="${c}"><path d="M22 48C10 40 8 22 20 8c8 12 10 28 2 40z"/><path d="M22 48V20" stroke="${c === '#FFFFFF' ? '#B4532A' : '#F3EBDD'}" stroke-width="2" fill="none"/></g><text x="44" y="42" font-family="Fraunces" font-style="italic" font-weight="600" font-size="40" fill="${c}">nativa</text>`, w: 200, h: 56 },
    denimlab: { r: 4.4, svg: c => `<rect x="2" y="4" width="242" height="48" fill="none" stroke="${c}" stroke-width="3"/><text x="16" y="41" font-family="Oswald" font-weight="700" font-size="34" letter-spacing="3" fill="${c}">DENIM/LAB</text>`, w: 246, h: 56 },
    volta: { r: 3.4, svg: c => `<rect x="0" y="4" width="48" height="48" rx="12" fill="${c}"/><path d="M28 10 16 30h9l-3 16 13-22h-9z" fill="${c === '#C8F23A' || lum(c) > 0.5 ? '#111213' : '#C8F23A'}"/><text x="60" y="42" font-family="Space Grotesk" font-weight="700" font-size="38" fill="${c}">volta</text>`, w: 190, h: 56 },
    kora: { r: 3.9, svg: c => `<circle cx="20" cy="28" r="16" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="28" r="6" fill="${c}"/><text x="50" y="42" font-family="DM Serif Display" font-size="38" letter-spacing="4" fill="${c}">KÔRA</text>`, w: 218, h: 56 },
    norte: { r: 3.5, svg: c => `<circle cx="24" cy="28" r="22" fill="${c}"/><path d="M24 12l9 25-9-5-9 5z" fill="${lum(c) > 0.5 ? '#2350F0' : '#FFFFFF'}"/><text x="58" y="42" font-family="Sora" font-weight="700" font-size="38" fill="${c}">norte</text>`, w: 196, h: 56 },
  };
  const logo = (b, x, y, h, color, o = {}) => { const L = LOGOS[b.logo]; const w = h * L.w / L.h; return S('Logo · ' + b.name, x, y, w, h, svgBox(L.w, L.h, L.svg(color)), o); };

  /* ───────── iconos ───────── */
  const ICON = {
    truck: '<path d="M4 12h24v18H4zM28 18h9l7 7v5h-16z"/><circle cx="12" cy="34" r="4"/><circle cx="36" cy="34" r="4"/>',
    refresh: '<path d="M38 18a15 15 0 0 0-27-4M10 30a15 15 0 0 0 27 4"/><path d="M10 6v8h8M38 42v-8h-8"/>',
    card: '<rect x="4" y="11" width="40" height="26" rx="4"/><path d="M4 19h40M11 30h9"/>',
    shield: '<path d="M24 4 40 10v12c0 10-7 18-16 22C15 40 8 32 8 22V10z"/><path d="m16 24 6 6 11-12"/>',
    chat: '<path d="M8 8h32v24H20l-9 8v-8H8z"/><path d="M16 18h16M16 24h10"/>',
    bolt: '<path d="M27 4 10 27h12l-3 17 18-24H25z"/>',
    battery: '<rect x="4" y="14" width="34" height="20" rx="4"/><path d="M42 21v6M10 20v8M16 20v8M22 20v8"/>',
    screen: '<rect x="12" y="4" width="24" height="40" rx="5"/><path d="M21 38h6"/>',
    camera: '<rect x="4" y="13" width="40" height="27" rx="5"/><circle cx="24" cy="26" r="8"/><path d="M16 13l3-6h10l3 6"/>',
    chip: '<rect x="12" y="12" width="24" height="24" rx="3"/><path d="M18 4v8M24 4v8M30 4v8M18 36v8M24 36v8M30 36v8M4 18h8M4 24h8M4 30h8M36 18h8M36 24h8M36 30h8"/>',
    drop: '<path d="M24 5c8 11 13 18 13 25a13 13 0 0 1-26 0c0-7 5-14 13-25z"/>',
    pin: '<path d="M24 44s14-13 14-24a14 14 0 0 0-28 0c0 11 14 24 14 24z"/><circle cx="24" cy="20" r="5"/>',
    weight: '<path d="M10 16h28l5 26H5z"/><circle cx="24" cy="10" r="5"/>',
    sound: '<path d="M6 18h8l10-9v30l-10-9H6z"/><path d="M32 16a11 11 0 0 1 0 16M37 10a19 19 0 0 1 0 28"/>',
    ruler: '<path d="M6 30 30 6l12 12-24 24z"/><path d="m14 22 4 4M20 16l4 4M26 10l4 4"/>',
    port: '<rect x="6" y="16" width="36" height="16" rx="8"/><path d="M14 24h20"/>',
    pen: '<path d="M8 40l4-12L32 8l8 8-20 20z"/><path d="M28 12l8 8"/>',
    heart: '<path d="M24 41S6 30 6 17a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 13-18 24-18 24z"/>',
    gps: '<circle cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="4"/><path d="M24 2v8M24 38v8M2 24h8M38 24h8"/>',
    keyboard: '<rect x="3" y="12" width="42" height="24" rx="4"/><path d="M10 19h2M17 19h2M24 19h2M31 19h2M38 19h1M10 25h2M17 25h2M24 25h2M31 25h2M14 30h20"/>',
  };
  const iconSvg = (k, color, sw = 2.6) => svgBox(48, 48, `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICON[k] ?? ICON.chip}</g>`);
  const SPEC_ICON = [[/bater|carga\b|cargas/i, 'battery'], [/pantalla/i, 'screen'], [/cámara/i, 'camera'], [/ram|ssd|memoria|chip/i, 'chip'], [/agua/i, 'drop'], [/gps/i, 'gps'], [/peso|tamaño/i, 'weight'],
    [/sonido|anc/i, 'sound'], [/largo|formato/i, 'ruler'], [/puertos|hdmi|salida/i, 'port'], [/lápiz/i, 'pen'], [/potencia/i, 'bolt'], [/switch/i, 'keyboard'], [/dobleces|capacidad/i, 'shield']];
  const specIcon = k => SPEC_ICON.find(([re]) => re.test(k))?.[1] ?? 'chip';

  /* ───────── tema desde el kit de marca ───────── */
  function theme(b) {
    const c = b.colors, dark = lum(c.bg) < 0.2;
    const ink = ensure(c.ink, c.bg, 7), muted = ensure(mix(ink, c.bg, 0.38), c.bg, 4.5);
    const prim = ensure(c.primary, c.bg, 3);
    return {
      b, dark, bg: c.bg, ink, muted, prim, onPrim: on(prim), acc: c.accent, soft: dark ? mix(c.bg, '#FFFFFF', 0.07) : c.soft,
      card: dark ? mix(c.bg, '#FFFFFF', 0.06) : mix(c.bg, '#FFFFFF', 0.55),
      line: dark ? rgba('#FFFFFF', 0.14) : rgba(ink, 0.14),
      display: b.fonts.display, body: b.fonts.body, mono: b.fonts.mono ?? b.fonts.body,
      dW: { 'Fraunces': 600, 'Oswald': 600, 'Space Grotesk': 700, 'DM Serif Display': 400, 'Sora': 700 }[b.fonts.display] ?? 700,
      dTrack: { 'Oswald': 10, 'Space Grotesk': -30, 'Sora': -30, 'Fraunces': -20, 'DM Serif Display': -10 }[b.fonts.display] ?? 0,
      upper: b.fonts.display === 'Oswald', italicKey: b.fonts.display === 'Fraunces' || b.fonts.display === 'DM Serif Display',
    };
  }

  /* Textura de fondo por marca (bloqueada). */
  function backdrop(t) {
    const els = [R('Fondo', 0, 0, W, H, { fill: t.bg, locked: true })];
    const k = t.b.logo;
    if (k === 'nativa') els.push(S('Textura · lino', 0, 0, W, H, svgBox(W, H, `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .32  0 0 0 0 .2  0 0 0 .09 0"/></filter><rect width="${W}" height="${H}" filter="url(#g)"/>`), { locked: true }));
    if (k === 'denimlab') els.push(S('Textura · sarga', 0, 0, W, H, svgBox(W, H, `<defs><pattern id="d" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-60)"><path d="M0 5h10" stroke="${rgba(t.b.colors.primary, 0.07)}" stroke-width="3"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#d)"/>`), { locked: true }));
    if (k === 'volta') els.push(S('Textura · retícula', 0, 0, W, H, svgBox(W, H, `<defs><pattern id="v" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="${rgba('#FFFFFF', 0.10)}"/></pattern><radialGradient id="glow" cx=".85" cy=".1" r=".7"><stop offset="0" stop-color="${rgba(t.b.colors.primary, 0.16)}"/><stop offset="1" stop-color="${rgba(t.b.colors.primary, 0)}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#v)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>`), { locked: true }));
    if (k === 'kora') els.push(S('Textura · papel cálido', 0, 0, W, H, svgBox(W, H, `<defs><radialGradient id="k" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="${rgba('#FFFFFF', 0.45)}"/><stop offset="1" stop-color="${rgba('#FFFFFF', 0)}"/></radialGradient><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .15  0 0 0 .07 0"/></filter></defs><rect width="${W}" height="${H}" fill="url(#k)"/><rect width="${W}" height="${H}" filter="url(#g)"/>`), { locked: true }));
    if (k === 'norte') els.push(S('Textura · halo', 0, 0, W, H, svgBox(W, H, `<defs><radialGradient id="n1" cx=".9" cy=".05" r=".6"><stop offset="0" stop-color="${rgba(t.b.colors.primary, 0.14)}"/><stop offset="1" stop-color="${rgba(t.b.colors.primary, 0)}"/></radialGradient><radialGradient id="n2" cx=".05" cy=".95" r=".5"><stop offset="0" stop-color="${rgba(t.b.colors.accent, 0.10)}"/><stop offset="1" stop-color="${rgba(t.b.colors.accent, 0)}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#n1)"/><rect width="${W}" height="${H}" fill="url(#n2)"/>`), { locked: true }));
    return els;
  }

  /* ───────── piezas reutilizables ───────── */
  function header(t, label, { onPhoto = false } = {}) {
    const c = onPhoto ? '#FFFFFF' : t.ink;
    const els = [logo(t.b, M, 62, 50, onPhoto ? '#FFFFFF' : (t.dark ? t.prim : t.ink))];
    if (label) els.push(T('Cabecera · etiqueta', W - M - 460, 70, 460, 34, label, { fontFamily: t.body, fontWeight: 600, fontSize: 21, charSpacing: 140, upper: true, textAlign: 'right', fill: onPhoto ? '#FFFFFF' : t.muted, noFit: false }));
    return els;
  }
  function footer(t, folio, { onPhoto = false } = {}) {
    const c = onPhoto ? 'rgba(255,255,255,.86)' : t.muted;
    const els = [R('Pie · filete', M, H - 104, CW, 2, { fill: onPhoto ? 'rgba(255,255,255,.35)' : t.line }),
      T('Pie · contacto', M, H - 84, CW - 160, 34, `${t.b.handle}  ·  ${t.b.contacto}`, { fontFamily: t.body, fontWeight: 500, fontSize: 21, fill: c })];
    if (folio) els.push(T('Pie · folio', W - M - 150, H - 84, 150, 34, folio, { fontFamily: t.mono, fontWeight: 600, fontSize: 22, textAlign: 'right', fill: c, charSpacing: 60 }));
    return els;
  }
  /** Titular con la palabra clave de acento (run). */
  function headline(t, name, x, y, w, h, text, size, o = {}) {
    const key = o.key, color = o.color ?? t.ink, accent = o.accent ?? t.prim;
    const flat = text.replace(/\n/g, ''); let runs = [];
    if (key) { const i = flat.toLowerCase().indexOf(key.toLowerCase()); if (i >= 0) { const s = Array.from(flat.slice(0, i)).length; runs = [{ start: s, end: s + Array.from(key).length, style: { fill: accent, ...(t.italicKey ? { fontStyle: 'italic' } : {}) } }]; } }
    return T(name, x, y, w, h, text, { fontFamily: t.display, fontWeight: t.dW, fontSize: size, lineHeight: t.upper ? 1.0 : 1.04, charSpacing: t.dTrack, upper: t.upper, fill: color, textStyles: runs, valign: o.valign, textAlign: o.align });
  }
  function priceBlock(t, p, x, y, { size = 96, color, align = 'left', w = 520, onDark } = {}) {
    const els = [], col = color ?? t.ink;
    els.push(T('Precio', x, y, w, size * 1.08, money(p.price), { fontFamily: t.display, fontWeight: t.dW === 400 ? 400 : 700, fontSize: size, lineHeight: 1, charSpacing: -20, fill: col, textAlign: align }));
    if (p.oldPrice) els.push(T('Precio anterior', x, y + size * 1.1, w, size * 0.42, `Antes ${money(p.oldPrice)}`, { fontFamily: t.body, fontWeight: 500, fontSize: Math.round(size * 0.32), fill: onDark ? 'rgba(255,255,255,.78)' : t.muted, textDecoration: 'line-through', textAlign: align }));
    else if (p.cuotas) els.push(T('Cuotas', x, y + size * 1.1, w, size * 0.42, `o ${p.cuotas} sin interés`, { fontFamily: t.body, fontWeight: 600, fontSize: Math.round(size * 0.3), fill: onDark ? 'rgba(255,255,255,.86)' : t.muted, textAlign: align }));
    return els;
  }
  function badge(t, x, y, d, big, small, o = {}) {
    const fill = o.fill ?? t.prim, fg = on(fill);
    const b = C('Insignia · descuento', x, y, d, { fill, shadowPreset: o.shadow ? 'soft-card' : undefined, rotation: o.rot ?? -8 });
    return [b, T('Insignia · cifra', x + d * 0.08, y + d * 0.2, d * 0.84, d * 0.42, big, { fontFamily: t.display, fontWeight: 700, fontSize: d * 0.32 * Math.min(1, 4.2 / Array.from(big).length), valign: 'middle', textAlign: 'center', fill: fg, lineHeight: 1, anchor: b.id, rotation: o.rot ?? -8, charSpacing: -20 }),
      T('Insignia · texto', x, y + d * 0.6, d, d * 0.2, small, { fontFamily: t.body, fontWeight: 700, fontSize: d * 0.105, textAlign: 'center', fill: fg, upper: true, charSpacing: 120, anchor: b.id, rotation: o.rot ?? -8 })];
  }
  function chips(t, x, y, label, items, o = {}) {
    const els = [T(`Etiqueta · ${label}`, x, y, 300, 30, label, { fontFamily: t.body, fontWeight: 700, fontSize: 19, charSpacing: 140, upper: true, fill: o.labelColor ?? t.muted })];
    let cx = x; const size = o.size ?? 26, h = size * 2;
    for (const it of items) {
      const w = Math.max(h, textW(it, size, 0.6) + size * 1.3);
      const r = R(`Chip · ${it}`, cx, y + 40, w, h, { fill: 'transparent', stroke: o.stroke ?? rgba(t.ink, t.dark ? 0.5 : 0.35), strokeWidth: 2, radius: h / 2 });
      els.push(r, T(`Chip · ${it} · texto`, cx, y + 40, w, h, it, { fontFamily: t.body, fontWeight: 600, fontSize: size, textAlign: 'center', valign: 'middle', fill: o.color ?? t.ink, anchor: r.id, noFit: true }));
      cx += w + 12;
    }
    return els;
  }
  function swatches(t, x, y, colores, o = {}) {
    const els = [T('Etiqueta · colores', x, y, 300, 30, 'Colores', { fontFamily: t.body, fontWeight: 700, fontSize: 19, charSpacing: 140, upper: true, fill: o.labelColor ?? t.muted })];
    let cx = x;
    for (const [name, c] of colores) {
      const d = 46, s = C(`Color · ${name}`, cx, y + 42, d, { fill: c, stroke: rgba(t.dark ? '#FFFFFF' : '#000000', 0.18), strokeWidth: 2 });
      const w = textW(name, 22, 0.58) + d + 22;
      els.push(s, T(`Color · ${name} · nombre`, cx + d + 10, y + 42, w - d - 10, d, name, { fontFamily: t.body, fontWeight: 500, fontSize: 22, valign: 'middle', fill: o.color ?? t.ink, anchor: s.id, noFit: true }));
      cx += w + 14;
    }
    return els;
  }
  function cta(t, x, y, w, label, o = {}) {
    const fill = o.fill ?? t.prim, fg = on(fill), h = o.h ?? 84;
    const r = R('Botón', x, y, w, h, { fill, radius: o.radius ?? (t.b.logo === 'denimlab' ? 0 : h / 2), shadowPreset: o.flat ? undefined : 'soft-card' });
    return [r, T('Botón · texto', x, y, w, h, label, { fontFamily: t.body, fontWeight: 700, fontSize: o.size ?? 28, textAlign: 'center', valign: 'middle', fill: fg, anchor: r.id })];
  }
  function specRows(t, x, y, w, specs, o = {}) {
    const els = [], rh = o.rh ?? 112;
    specs.forEach(([k, v], i) => {
      const yy = y + i * rh;
      const box = R(`Spec · ${k} · icono`, x, yy + 10, 72, 72, { fill: o.iconBg ?? t.soft, radius: 20 });
      els.push(box, S(`Spec · ${k} · símbolo`, x + 16, yy + 26, 40, 40, iconSvg(specIcon(k), o.iconColor ?? (t.dark ? t.prim : t.b.colors.primary)), { anchor: box.id }),
        T(`Spec · ${k}`, x + 96, yy + 8, w - 96, 30, k, { fontFamily: t.body, fontWeight: 600, fontSize: 21, upper: true, charSpacing: 120, fill: t.muted, anchor: box.id }),
        T(`Spec · ${k} · valor`, x + 96, yy + 38, w - 96, 56, v, { fontFamily: t.display, fontWeight: t.dW, fontSize: 42, charSpacing: t.dTrack, fill: t.ink, anchor: box.id, lineHeight: 1.05 }));
      if (i < specs.length - 1) els.push(R(`Spec · ${k} · filete`, x + 96, yy + rh - 4, w - 96, 2, { fill: t.line }));
    });
    return els;
  }
  function benefits(t, x, y, w) {
    const rows = String(t.b.contacto).split('·').map(s => s.trim()).filter(Boolean);
    const icons = rows.map(r => /envío|retiro|24 h/i.test(r) ? 'truck' : /cambio|prueba|devol/i.test(r) ? 'refresh' : /cuota|pago/i.test(r) ? 'card' : /garant/i.test(r) ? 'shield' : /whats|pide/i.test(r) ? 'chat' : 'pin');
    return rows.flatMap((r, i) => {
      const yy = y + i * 96, box = C(`Beneficio ${i + 1} · icono`, x, yy, 72, { fill: t.soft });
      return [box, S(`Beneficio ${i + 1} · símbolo`, x + 16, yy + 16, 40, 40, iconSvg(icons[i], t.dark ? t.prim : t.b.colors.primary), { anchor: box.id }),
        T(`Beneficio ${i + 1}`, x + 96, yy, w - 96, 72, r, { fontFamily: t.body, fontWeight: 600, fontSize: 32, valign: 'middle', fill: t.ink, anchor: box.id })];
    });
  }
  /** Degradado de lectura sobre foto (bloqueado). */
  const scrim = (y, h, dir = 'bottom', a = 0.72) => S('Degradado de lectura', 0, y, W, h, svgBox(W, h, `<defs><linearGradient id="sg${y}" x1="0" y1="${dir === 'bottom' ? 0 : 1}" x2="0" y2="${dir === 'bottom' ? 1 : 0}"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${a}"/></linearGradient></defs><rect width="${W}" height="${h}" fill="url(#sg${y})"/>`), { locked: true });

  /* ───────── recetas ───────── */
  const folioOf = (i, n) => `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;

  function coverCollection(t, piece, img) {
    const els = backdrop(t), photoH = 860;
    els.push(I('Foto de campaña (IA)', 0, 0, W, photoH, img, { imageFit: 'cover', imagePosition: '50% 30%' }), scrim(0, 260, 'top', 0.45));
    els.push(...header(t, piece.kicker ?? 'Nueva colección', { onPhoto: true }));
    const panel = R('Panel de marca', 0, photoH, W, H - photoH, { fill: t.dark ? t.bg : t.bg });
    els.push(panel);
    const key = piece.key ?? piece.title.split(/[·\s]/).filter(w => w.length > 3).pop();
    els.push(headline(t, 'Titular', M, photoH + 52, CW - 40, 210, piece.coverTitle ?? piece.title, t.upper ? 116 : 100, { key }));
    els.push(T('Bajada', M, photoH + 270, CW - 260, 80, piece.subtitle, { fontFamily: t.body, fontSize: 32, lineHeight: 1.3, fill: t.muted }));
    const arrow = R('Desliza', W - M - 200, photoH + 276, 200, 70, { fill: t.prim, radius: t.b.logo === 'denimlab' ? 0 : 35 });
    els.push(arrow, T('Desliza · texto', W - M - 200, photoH + 276, 200, 70, 'Desliza  →', { fontFamily: t.body, fontWeight: 700, fontSize: 24, textAlign: 'center', valign: 'middle', fill: t.onPrim, anchor: arrow.id }));
    els.push(...footer(t, null));
    return els;
  }

  /** Producto dentro de un carrusel: A = foto de campaña en tarjeta, B = recorte sobre bloque de color. */
  function productCard(t, p, imgs, variant, folio, label) {
    const els = backdrop(t);
    els.push(...header(t, label));
    if (variant === 'A') {
      const ph = 760;
      els.push(I('Foto de campaña (IA)', M, 150, CW, ph, imgs.scene, { imageFit: 'cover', imagePosition: '50% 28%', radius: t.b.logo === 'denimlab' ? 0 : 28, shadowPreset: 'soft-card' }));
      if (p.oldPrice) els.push(...badge(t, W - M - 196, 120, 200, `-${off(p)}%`, 'Oferta', { fill: t.b.colors.accent }));
      if (p.fit) { const f = R('Fit · cinta', M + 28, 178, textW(`Fit ${p.fit}`, 24, 0.62) + 40, 52, { fill: t.prim }); els.push(f, T('Fit · texto', M + 28, 178, f.width, 52, `Fit ${p.fit}`, { fontFamily: t.body, fontWeight: 700, fontSize: 24, upper: true, charSpacing: 80, textAlign: 'center', valign: 'middle', fill: t.onPrim, anchor: f.id })); }
      els.push(headline(t, 'Nombre del producto', M, 945, 560, 74, p.name, 58));
      els.push(T('Descripción', M, 1024, 560, 100, p.desc, { fontFamily: t.body, fontSize: 25, lineHeight: 1.32, fill: t.muted }));
      els.push(...priceBlock(t, p, W - M - 340, 940, { size: 84, align: 'right', w: 340, color: t.dark ? t.prim : t.b.colors.primary }));
      if (p.tallas) els.push(...chips(t, M, 1126, 'Tallas', p.tallas, { size: 22 }));
      if (p.colores) els.push(...swatches(t, W - M - 400, 1126, p.colores.slice(0, 2)));
      else if (p.specs) els.push(T('Dato clave', W - M - 400, 1150, 400, 60, `${p.specs[0][1]} · ${p.specs[1][1]}`, { fontFamily: t.mono, fontWeight: 600, fontSize: 26, textAlign: 'right', fill: t.ink }));
    } else {
      const block = R('Bloque de color', 0, 150, W, 760, { fill: t.dark ? t.soft : t.b.colors.soft, radius: 0 });
      els.push(block);
      els.push(C('Halo', W / 2 - 300, 230, 600, { fill: t.dark ? rgba(t.prim, 0.12) : rgba('#FFFFFF', 0.55), locked: true }));
      els.push(I('Recorte del producto (IA)', 170, 190, W - 340, 690, imgs.cut, { shadowPreset: 'studio-cutout' }));
      if (p.oldPrice) els.push(...badge(t, W - M - 210, 190, 210, `-${off(p)}%`, 'Oferta', { fill: t.b.colors.accent }));
      const tag = R('Etiqueta de precio', M, 770, 300, 104, { fill: t.prim, radius: t.b.logo === 'denimlab' ? 0 : 18, rotation: -3, shadowPreset: 'soft-card' });
      els.push(tag, T('Etiqueta de precio · cifra', M, 770, 300, 104, money(p.price), { fontFamily: t.display, fontWeight: 700, fontSize: 64, textAlign: 'center', valign: 'middle', fill: t.onPrim, anchor: tag.id, rotation: -3, charSpacing: -20 }));
      els.push(headline(t, 'Nombre del producto', M, 945, CW, 74, p.name, 62));
      els.push(T('Descripción', M, 1026, CW - 40, 80, p.desc, { fontFamily: t.body, fontSize: 26, lineHeight: 1.32, fill: t.muted }));
      if (p.tallas) els.push(...chips(t, M, 1118, 'Tallas', p.tallas, { size: 22 }));
      if (p.colores) els.push(...swatches(t, W - M - 420, 1118, p.colores.slice(0, 2)));
      if (p.specs && !p.tallas) {
        let cx = M; for (const [k, v] of p.specs) { const w = Math.max(220, textW(v, 30, 0.6) + 48); const r = R(`Spec · ${k}`, cx, 1126, w, 104, { fill: t.card, radius: 18, stroke: t.line, strokeWidth: 1 });
          els.push(r, T(`Spec · ${k} · nombre`, cx + 22, 1140, w - 40, 26, k, { fontFamily: t.body, fontWeight: 600, fontSize: 18, upper: true, charSpacing: 120, fill: t.muted, anchor: r.id }),
            T(`Spec · ${k} · valor`, cx + 22, 1168, w - 40, 44, v, { fontFamily: t.mono, fontWeight: 700, fontSize: 30, fill: t.dark ? t.prim : t.ink, anchor: r.id })); cx += w + 14; }
      }
    }
    els.push(...footer(t, folio));
    return els;
  }

  function bundleSlide(t, piece, prods, imgsOf, folio) {
    const els = backdrop(t);
    els.push(...header(t, 'Kit completo'));
    els.push(headline(t, 'Titular', M, 140, CW, 130, 'Llévate los 4\ny ahorra', 64, { key: 'ahorra' }));
    const gw = (CW - 24) / 2, gh = 300;
    prods.forEach((p, i) => {
      const x = M + (i % 2) * (gw + 24), y = 300 + Math.floor(i / 2) * (gh + 24);
      const card = R(`Kit · ${p.name} · tarjeta`, x, y, gw, gh, { fill: t.card, radius: 24, stroke: t.line, strokeWidth: 1 });
      els.push(card, I(`Kit · ${p.name} · recorte (IA)`, x + 20, y + 20, gw * 0.5, gh - 40, imgsOf(p).cut, { anchor: card.id, shadowPreset: 'studio-cutout' }),
        T(`Kit · ${p.name} · nombre`, x + gw * 0.54, y + 40, gw * 0.42, 120, p.name, { fontFamily: t.body, fontWeight: 700, fontSize: 28, lineHeight: 1.15, fill: t.ink, anchor: card.id }),
        T(`Kit · ${p.name} · precio`, x + gw * 0.54, y + gh - 84, gw * 0.42, 50, money(p.price), { fontFamily: t.mono, fontWeight: 600, fontSize: 30, fill: t.muted, anchor: card.id }));
    });
    const by = 300 + 2 * (gh + 24) + 16;
    els.push(T('Kit · suma', M, by, CW, 44, `Por separado ${money(piece.bundle.before)}`, { fontFamily: t.body, fontWeight: 500, fontSize: 30, fill: t.muted, textDecoration: 'line-through' }));
    els.push(T('Kit · precio', M, by + 50, 560, 130, money(piece.bundle.price), { fontFamily: t.display, fontWeight: 700, fontSize: 130, lineHeight: 1, charSpacing: -30, fill: t.prim }));
    els.push(...badge(t, W - M - 220, by - 10, 220, `-${money(Math.round((piece.bundle.before - piece.bundle.price) * 100) / 100)}`, 'Ahorras', { fill: t.prim, rot: 6 }));
    els.push(...footer(t, folio));
    return els;
  }

  function closing(t, piece, folio, cutImg) {
    const els = backdrop(t);
    if (cutImg) els.push(I('Recorte del producto (IA)', W - 470, 120, 420, 420, cutImg, { shadowPreset: 'studio-cutout', rotation: 6 }));
    els.push(logo(t.b, M, 150, 92, t.dark ? t.prim : t.ink));
    els.push(headline(t, 'Titular', M, 300, cutImg ? 560 : CW, 220, piece.closing ?? '¿Cuál te llevas?', 92, { key: piece.closingKey ?? 'llevas' }));
    els.push(T('Bajada', M, 540, CW - 100, 90, t.b.tagline, { fontFamily: t.body, fontSize: 34, lineHeight: 1.3, fill: t.muted }));
    const rows = String(t.b.contacto).split('·').length;
    els.push(...benefits(t, M, 690, CW));
    els.push(...cta(t, M, 690 + rows * 96 + 70, CW, 'Escríbenos por WhatsApp  →', { h: 100, size: 32 }));
    els.push(...footer(t, folio));
    return els;
  }

  /* ── lanzamiento (un producto en 5 láminas) ── */
  function launch(t, piece, p, im, i, n) {
    const els = backdrop(t), folio = folioOf(i, n);
    if (i === 0) {
      els.push(...header(t, piece.subtitle));
      els.push(C('Halo', 150, 240, 780, { fill: rgba(t.b.colors.primary, 0.10), locked: true }));
      els.push(I('Recorte del producto (IA)', 190, 200, 700, 760, im.cut, { shadowPreset: 'studio-cutout', rotation: -8 }));
      els.push(headline(t, 'Titular', M, 980, CW, 120, p.name, 112, { key: p.name.split(' ').pop() }));
      els.push(T('Bajada', M, 1100, 640, 80, p.desc, { fontFamily: t.body, fontSize: 28, lineHeight: 1.3, fill: t.muted }));
      els.push(T('Desde', W - M - 300, 1104, 300, 30, 'Desde', { fontFamily: t.body, fontWeight: 600, fontSize: 22, upper: true, charSpacing: 140, textAlign: 'right', fill: t.muted }),
        T('Precio', W - M - 300, 1132, 300, 80, money(p.price), { fontFamily: t.display, fontWeight: 700, fontSize: 72, textAlign: 'right', fill: t.b.colors.primary, charSpacing: -20 }));
    } else if (i === 1) {
      els.push(...header(t, 'Ficha técnica'));
      els.push(headline(t, 'Titular', M, 150, CW, 140, 'Todo lo que\nnecesitas, sin extras', 66, { key: 'sin extras' }));
      els.push(R('Panel', W - 470, 330, 400, 760, { fill: t.b.colors.soft, radius: 40 }));
      els.push(I('Recorte del producto (IA)', W - 480, 340, 420, 740, im.cut, { shadowPreset: 'studio-cutout' }));
      els.push(...specRows(t, M, 350, 540, p.specs, { rh: 176 }));
    } else if (i === 2) {
      els.push(...header(t, 'Colores'));
      els.push(headline(t, 'Titular', M, 150, CW, 140, 'Elige tu color', 84, { key: 'color' }));
      const vs = [[p.variantes[0], im.cut], [p.variantes[1], im.variants?.[0]], [p.variantes[2], im.variants?.[1]]];
      vs.forEach(([[name, c], src], k) => {
        const x = M + k * (CW / 3), w = CW / 3;
        els.push(R(`Color ${name} · fondo`, x + 10, 330, w - 20, 700, { fill: mix(c, t.bg, 0.86), radius: 32 }));
        if (src) els.push(I(`Color ${name} · recorte (IA)`, x + 20, 360, w - 40, 560, src, { shadowPreset: 'studio-cutout' }));
        const d = C(`Color ${name} · muestra`, x + w / 2 - 24, 940, 48, { fill: c, stroke: '#FFFFFF', strokeWidth: 4 });
        els.push(d, T(`Color ${name} · nombre`, x, 1050, w, 44, name, { fontFamily: t.body, fontWeight: 700, fontSize: 30, textAlign: 'center', fill: t.ink }));
      });
    } else if (i === 3) {
      els.push(I('Foto de campaña (IA)', 0, 0, W, H, im.scene, { imageFit: 'cover', imagePosition: '50% 40%' }), scrim(0, 300, 'top', 0.4), scrim(H - 640, 640, 'bottom', 0.78));
      els.push(...header(t, 'En tu día', { onPhoto: true }));
      els.push(headline(t, 'Titular', M, H - 470, CW, 220, 'Dos días de batería.\nCero ansiedad.', 80, { color: '#FFFFFF', accent: '#9DB4FF', key: 'Cero ansiedad.' }));
      els.push(T('Bajada', M, H - 236, CW - 100, 80, '5.000 mAh y carga rápida de 0 a 50 % en 25 minutos.', { fontFamily: t.body, fontSize: 30, lineHeight: 1.3, fill: 'rgba(255,255,255,.9)' }));
      els.push(...footer(t, folio, { onPhoto: true }));
      return els;
    } else {
      els.push(...header(t, 'Precio de lanzamiento'));
      els.push(I('Recorte del producto (IA)', W - 520, 170, 460, 520, im.cut, { shadowPreset: 'studio-cutout', rotation: 8 }));
      els.push(headline(t, 'Titular', M, 200, 520, 300, `${p.name}\nya es tuyo`, 84, { key: 'tuyo' }));
      els.push(...priceBlock(t, p, M, 560, { size: 150, color: t.b.colors.primary, w: 560 }));
      els.push(...benefits(t, M, 790, CW));
      els.push(...cta(t, M, 1110, CW, 'Resérvalo hoy  →', { h: 96, size: 32 }));
    }
    els.push(...footer(t, folio));
    return els;
  }

  /* ── individuales ── */
  function single(t, piece, p, im) {
    const els = backdrop(t), L = piece.layout;
    if (L === 'oferta') {
      els.push(...header(t, 'Oferta de la semana'));
      els.push(R('Bloque de color', M, 150, CW, 720, { fill: t.dark ? t.soft : t.b.colors.soft, radius: t.b.logo === 'denimlab' ? 0 : 36 }));
      els.push(I('Foto de campaña (IA)', M, 150, CW, 720, im.scene, { imageFit: 'cover', imagePosition: '50% 35%', radius: 36 }));
      els.push(...badge(t, W - M - 250, 100, 260, `-${off(p)}%`, 'Solo esta semana', { fill: t.dark ? t.prim : t.b.colors.accent === '#4E5A52' ? t.b.colors.primary : t.b.colors.accent, shadow: true }));
      els.push(headline(t, 'Nombre del producto', M, 905, 580, 80, p.name, 66));
      els.push(T('Descripción', M, 990, 580, 120, p.desc, { fontFamily: t.body, fontSize: 27, lineHeight: 1.34, fill: t.muted }));
      els.push(...priceBlock(t, p, W - M - 360, 900, { size: 104, align: 'right', w: 360, color: t.dark ? t.prim : t.b.colors.primary }));
      els.push(...cta(t, M, 1130, CW, 'Lo quiero  →', { h: 90, size: 30 }));
    } else if (L === 'minimal') {
      els.push(...header(t, 'Nuevo'));
      els.push(C('Halo', W / 2 - 360, 200, 720, { fill: rgba('#FFFFFF', 0.5), locked: true }));
      els.push(I('Recorte del producto (IA)', 150, 170, W - 300, 760, im.cut, { shadowPreset: 'studio-cutout' }));
      els.push(headline(t, 'Nombre del producto', M, 940, CW, 120, p.name, 112, { align: 'center', key: p.name.split(' ').pop() }));
      els.push(T('Descripción', M + 80, 1070, CW - 160, 80, p.desc, { fontFamily: t.body, fontSize: 28, lineHeight: 1.32, fill: t.muted, textAlign: 'center' }));
      const pill = R('Precio · pastilla', W / 2 - 150, 1160, 300, 76, { fill: t.ink, radius: 38 });
      els.push(pill, T('Precio', W / 2 - 150, 1160, 300, 76, money(p.price), { fontFamily: t.body, fontWeight: 700, fontSize: 36, textAlign: 'center', valign: 'middle', fill: on(t.ink), anchor: pill.id }));
      return [...els];
    } else if (L === 'lifestyle') {
      els.push(I('Foto de campaña (IA)', 0, 0, W, H, im.scene, { imageFit: 'cover', imagePosition: '50% 45%' }), scrim(0, 280, 'top', 0.45), scrim(H - 620, 620, 'bottom', 0.8));
      els.push(...header(t, t.b.tagline, { onPhoto: true }));
      els.push(headline(t, 'Nombre del producto', M, H - 500, CW, 120, p.name, 104, { color: '#FFFFFF', accent: mix(t.b.colors.primary, '#FFFFFF', 0.45), key: p.name.split(' ').pop() }));
      els.push(T('Descripción', M, H - 370, CW - 300, 110, p.desc, { fontFamily: t.body, fontSize: 30, lineHeight: 1.32, fill: 'rgba(255,255,255,.9)' }));
      const pill = R('Precio · pastilla', W - M - 260, H - 360, 260, 92, { fill: t.prim, radius: 46 });
      els.push(pill, T('Precio', W - M - 260, H - 360, 260, 92, money(p.price), { fontFamily: t.body, fontWeight: 800, fontSize: 42, textAlign: 'center', valign: 'middle', fill: t.onPrim, anchor: pill.id }));
      let cx = M; for (const [k, v] of p.specs.slice(0, 3)) { const w = textW(v, 24, 0.6) + 40; const r = R(`Spec · ${k}`, cx, H - 222, w, 56, { fill: 'rgba(255,255,255,.16)', radius: 28, stroke: 'rgba(255,255,255,.4)', strokeWidth: 1.5 });
        els.push(r, T(`Spec · ${k} · valor`, cx, H - 222, w, 56, v, { fontFamily: t.body, fontWeight: 600, fontSize: 24, textAlign: 'center', valign: 'middle', fill: '#FFFFFF', anchor: r.id, noFit: true })); cx += w + 12; }
      els.push(...footer(t, null, { onPhoto: true }));
      return els;
    } else if (L === 'specs') {
      els.push(...header(t, 'Ficha técnica'));
      els.push(I('Recorte del producto (IA)', 140, 140, W - 280, 560, im.cut, { shadowPreset: 'studio-cutout' }));
      els.push(headline(t, 'Nombre del producto', M, 700, CW, 100, p.name, 88, { key: p.name.split(' ').pop() }));
      els.push(T('Descripción', M, 800, CW, 60, p.desc, { fontFamily: t.body, fontSize: 26, lineHeight: 1.3, fill: t.muted }));
      const gw = (CW - 3 * 16) / 4;
      p.specs.forEach(([k, v], i) => {
        const x = M + i * (gw + 16), card = R(`Spec · ${k}`, x, 890, gw, 170, { fill: t.card, radius: 22, stroke: t.line, strokeWidth: 1 });
        els.push(card, S(`Spec · ${k} · símbolo`, x + 22, 912, 40, 40, iconSvg(specIcon(k), t.b.colors.primary), { anchor: card.id }),
          T(`Spec · ${k} · valor`, x + 22, 964, gw - 40, 50, v, { fontFamily: t.display, fontWeight: 700, fontSize: 40, fill: t.ink, anchor: card.id, charSpacing: -20 }),
          T(`Spec · ${k} · nombre`, x + 22, 1016, gw - 40, 28, k, { fontFamily: t.body, fontWeight: 600, fontSize: 18, upper: true, charSpacing: 120, fill: t.muted, anchor: card.id }));
      });
      els.push(...priceBlock(t, p, M, 1090, { size: 76, color: t.b.colors.primary, w: 460 }));
      els.push(...cta(t, W - M - 420, 1100, 420, 'Comprar  →', { h: 84 }));
      return els;
    }
    els.push(...footer(t, null));
    return els;
  }

  /* ───────── API ───────── */
  function slides(piece) {
    if (piece.kind === 'carrusel') return 2 + piece.products.length + (piece.bundle ? 1 : 0);
    if (piece.kind === 'lanzamiento') return 5;
    return 1;
  }
  function compose(piece, i, data) {
    uid = 0;
    const b = data.brands[piece.brand ?? data.products[piece.products[0]].brand], t = theme(b);
    const P = id => data.products[id], imgs = p => data.images[p.id];
    let els;
    if (piece.kind === 'carrusel') {
      const n = slides(piece), prods = piece.products.map(P);
      if (i === 0) els = coverCollection(t, piece, piece.coverImage ?? imgs(P(piece.cover ?? piece.products[0])).scene);
      else if (i <= prods.length) els = productCard(t, prods[i - 1], imgs(prods[i - 1]), (i % 2 ? 'A' : 'B'), folioOf(i, n), piece.title);
      else if (piece.bundle && i === prods.length + 1) els = bundleSlide(t, piece, prods, imgs, folioOf(i, n));
      else els = closing(t, piece, folioOf(i, n), piece.closingCut ? imgs(P(piece.closingCut)).cut : null);
    } else if (piece.kind === 'lanzamiento') {
      const p = P(piece.products[0]); els = launch(t, piece, p, imgs(p), i, 5);
    } else {
      const p = P(piece.products[0]); els = single(t, piece, p, imgs(p));
    }
    return { version: 1, width: W, height: H, background: t.bg, elements: els };
  }

  window.PolyCatalog = { compose, slides, theme, LOGOS, logoSvg: (b, color) => svgBox(LOGOS[b.logo].w, LOGOS[b.logo].h, LOGOS[b.logo].svg(color)), money };
})();
