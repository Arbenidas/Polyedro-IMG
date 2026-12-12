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
  let gid = 0;
  /** Hace únicos los id/url(#id) de cada SVG: en una página conviven muchas láminas. */
  const uniq = body => { const k = `u${(++gid).toString(36)}`; return body.replace(/id="([\w-]+)"/g, `id="$1-${k}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${k})`); };
  const svgBox = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${uniq(body)}</svg>`;
  const money = v => '$' + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ','));
  const off = (p) => p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const textW = (s, size, k = 0.56) => Array.from(String(s)).length * size * k;

  /* ───────── logos del vendedor (SVG editable) ───────── */
  const LOGOS = {
    // Logo real del vendedor (raster): se incrusta tal cual, no se recolorea.
    zonaurbanas: { r: 1, tabH: 120, svg: () => `<defs><clipPath id="zuc"><circle cx="100" cy="100" r="88"/></clipPath></defs><circle cx="100" cy="100" r="99" fill="#131215"/><circle cx="100" cy="100" r="95" fill="none" stroke="#7B3FE4" stroke-width="5"/><image clip-path="url(#zuc)" x="-2" y="-2" width="204" height="204" preserveAspectRatio="none" href="data:image/webp;base64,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"/>`, w: 200, h: 200 },
    nativa: { r: 3.6, svg: c => `<g fill="${c}"><path d="M22 48C10 40 8 22 20 8c8 12 10 28 2 40z"/><path d="M22 48V20" stroke="${c === '#FFFFFF' ? '#B4532A' : '#F3EBDD'}" stroke-width="2" fill="none"/></g><text x="44" y="42" font-family="Fraunces" font-style="italic" font-weight="600" font-size="40" fill="${c}">nativa</text>`, w: 200, h: 56 },
    denimlab: { r: 4.4, svg: c => `<rect x="2" y="4" width="242" height="48" fill="none" stroke="${c}" stroke-width="3"/><text x="16" y="41" font-family="Oswald" font-weight="700" font-size="34" letter-spacing="3" fill="${c}">DENIM/LAB</text>`, w: 246, h: 56 },
    volta: { r: 3.4, svg: c => `<rect x="0" y="4" width="48" height="48" rx="12" fill="${c}"/><path d="M28 10 16 30h9l-3 16 13-22h-9z" fill="${c === '#C8F23A' || lum(c) > 0.5 ? '#111213' : '#C8F23A'}"/><text x="60" y="42" font-family="Space Grotesk" font-weight="700" font-size="38" fill="${c}">volta</text>`, w: 190, h: 56 },
    kora: { r: 3.9, svg: c => `<circle cx="20" cy="28" r="16" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="28" r="6" fill="${c}"/><text x="50" y="42" font-family="DM Serif Display" font-size="38" letter-spacing="4" fill="${c}">KÔRA</text>`, w: 218, h: 56 },
    norte: { r: 3.5, svg: c => `<circle cx="24" cy="28" r="22" fill="${c}"/><path d="M24 12l9 25-9-5-9 5z" fill="${lum(c) > 0.5 ? '#2350F0' : '#FFFFFF'}"/><text x="58" y="42" font-family="Sora" font-weight="700" font-size="38" fill="${c}">norte</text>`, w: 196, h: 56 },
    onda: { r: 3.4, svg: c => `<g fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"><path d="M6 28c6-10 12-10 18 0s12 10 18 0"/><path d="M6 40c6-10 12-10 18 0s12 10 18 0" opacity=".55"/></g><text x="56" y="42" font-family="Space Grotesk" font-weight="700" font-size="38" letter-spacing="-1" fill="${c}">onda</text>`, w: 156, h: 56 },
    lua: { r: 2.9, svg: c => `<path d="M30 8a20 20 0 1 0 14 34A16 16 0 1 1 30 8z" fill="${c}"/><text x="56" y="42" font-family="DM Serif Display" font-size="40" fill="${c}">lúa</text>`, w: 124, h: 56 },
    barro: { r: 4.8, svg: c => `<path d="M12 10h22l-3 6c6 4 9 10 9 17 0 10-7 17-17 17S6 43 6 33c0-7 3-13 9-17z" fill="none" stroke="${c}" stroke-width="3.4" stroke-linejoin="round"/><path d="M9 32h30" stroke="${c}" stroke-width="3" opacity=".6"/><text x="54" y="41" font-family="Sora" font-weight="700" font-size="32" letter-spacing="-.5" fill="${c}">Barro Taller</text>`, w: 268, h: 56 },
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
      dW: { 'Archivo Black': 400, 'Fraunces': 600, 'Oswald': 600, 'Space Grotesk': 700, 'DM Serif Display': 400, 'Sora': 700 }[b.fonts.display] ?? 700,
      dTrack: { 'Archivo Black': -10, 'Oswald': 10, 'Space Grotesk': -30, 'Sora': -30, 'Fraunces': -20, 'DM Serif Display': -10 }[b.fonts.display] ?? 0,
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
    const big = LOGOS[t.b.logo].tabH, els = [logo(t.b, M, big ? 40 : 62, big ? 96 : 50, onPhoto ? '#FFFFFF' : (t.dark ? t.prim : t.ink))];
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
  /** Llamada a la acción sobria: bloque plano (sin sombra ni degradado), texto a la izquierda
   *  con línea secundaria opcional y un módulo cuadrado con el icono a la derecha. */
  function cta(t, x, y, w, label, o = {}) {
    if (label && typeof label === 'object') o = { ...label, ...o }, label = label.label;
    label = String(label).replace(/\s*→\s*$/, '');
    const fill = o.fill ?? t.ink, fg = on(fill), h = o.h ?? 96, rad = t.b.logo === 'denimlab' ? 0 : Math.min(14, h / 4);
    const acc = o.accent ?? (t.dark ? t.prim : t.b.colors.primary), mod = h - 16;
    const r = R('Botón', x, y, w, h, { fill, radius: rad });
    const els = [r];
    const tx = x + 32, tw = w - mod - 64;
    if (o.sub) els.push(
      T('Botón · texto', tx, y + h * 0.17, tw, h * 0.4, label, { fontFamily: t.body, fontWeight: 700, fontSize: o.size ?? 30, valign: 'middle', fill: fg, anchor: r.id, charSpacing: -5 }),
      T('Botón · detalle', tx, y + h * 0.56, tw, h * 0.28, o.sub, { fontFamily: t.body, fontWeight: 500, fontSize: Math.round((o.size ?? 30) * 0.66), valign: 'middle', fill: rgba(fg, 0.66), anchor: r.id, charSpacing: 20 }));
    else els.push(T('Botón · texto', tx, y, tw, h, label, { fontFamily: t.body, fontWeight: 700, fontSize: o.size ?? 30, valign: 'middle', fill: fg, anchor: r.id, charSpacing: -5 }));
    const m = R('Botón · módulo', x + w - mod - 8, y + 8, mod, mod, { fill: acc, radius: Math.max(0, rad - 4), anchor: r.id });
    const ic = Math.round(mod * 0.46), body = o.icon ? null : '<path d="M9 24h28M27 14l10 10-10 10"/>';
    els.push(m, S('Botón · icono', x + w - 8 - mod / 2 - ic / 2, y + 8 + mod / 2 - ic / 2, ic, ic, body ? svgBox(48, 48, `<g fill="none" stroke="${on(acc)}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`) : iconSvg(o.icon, on(acc), 3), { anchor: m.id }));
    return els;
  }
  /** Indicador editorial de deslizar: texto espaciado + filete + flecha, sin botón. */
  function swipe(t, x, y, w, label, color) {
    const c = color ?? t.ink;
    return [T('Desliza · texto', x, y, w - 120, 40, label, { fontFamily: t.body, fontWeight: 600, fontSize: 21, upper: true, charSpacing: 160, valign: 'middle', fill: c, textAlign: 'right' }),
      S('Desliza · flecha', x + w - 104, y, 104, 40, svgBox(104, 40, `<g fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h96M86 9l12 11-12 11"/></g>`))];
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
    if (piece.__casual) return coverCasual(t, piece, img);
    // (portada con foto de campaña)
    const els = backdrop(t), photoH = piece.coverImage ? 860 : 790;
    els.push(I('Foto de campaña (IA)', 0, 0, W, photoH, img, { imageFit: 'cover', imagePosition: '50% 30%' }), scrim(0, 260, 'top', 0.45));
    els.push(...header(t, piece.kicker ?? 'Nueva colección', { onPhoto: true }));
    const panel = R('Panel de marca', 0, photoH, W, H - photoH, { fill: t.dark ? t.bg : t.bg });
    if (!piece.coverImage) piece.products.forEach((id, k) => {
      const cs = 176, x = M + k * (cs + 16), y = photoH - 112;
      const card = R(`Portada · producto ${k + 1} · tarjeta`, x, y, cs, cs, { fill: t.dark ? t.soft : '#FFFFFF', radius: t.b.logo === 'denimlab' ? 0 : 22, shadowPreset: 'soft-card' });
      els.__thumbs ??= []; els.__thumbs.push(card, I(`Portada · producto ${k + 1} (recorte IA)`, x + 12, y + 12, cs - 24, cs - 24, piece.__cuts[k], { anchor: card.id }));
    });
    els.push(panel);
    const key = piece.key ?? piece.title.split(/[·\s]/).filter(w => w.length > 3).pop();
    if (els.__thumbs) els.push(...els.__thumbs);
    const ty = photoH + (piece.coverImage ? 52 : 100), tsz = piece.coverImage ? (t.upper ? 116 : 100) : (t.upper ? 96 : 84);
    els.push(headline(t, 'Titular', M, ty, CW - 40, tsz * 2.1, piece.coverTitle ?? piece.title, tsz, { key }));
    const by = ty + tsz * 2.2 + 6;
    els.push(T('Bajada', M, by, CW, 50, piece.subtitle, { fontFamily: t.body, fontSize: 30, lineHeight: 1.3, fill: t.muted }));
    els.push(R('Desliza · filete', M, H - 168, CW, 2, { fill: t.line }), ...swipe(t, M, H - 150, CW, piece.swipe ?? 'Desliza', t.ink));
    els.push(...footer(t, null));
    return els;
  }

  /** Portada con foto casual del vendedor (misma modelo, mismo cuarto, otra pose) a sangre
   *  completa; titular y miniaturas en una tarjeta lisa compacta abajo, sin degradados. */
  function coverCasual(t, piece, img) {
    const els = [R('Fondo', 0, 0, W, H, { fill: t.bg, locked: true })];
    els.push(I('Foto del vendedor (pose casual, fondo real)', 0, 0, W, H, img, { imageFit: 'cover', imagePosition: '50% 30%' }));
    els.push(...logoTab(t));
    const ch = 392, cy = H - 36 - ch, X = 76, IW = W - 152;
    els.push(card(t, cy, ch));
    els.push(T('Etiqueta', X, cy + 32, 500, 26, piece.kicker ?? 'Nueva colección', { fontFamily: t.body, fontWeight: 700, fontSize: 18, charSpacing: 140, upper: true, fill: t.muted }));
    const key = piece.key ?? piece.title.split(/[·\s]/).filter(w => w.length > 3).pop(), tsz = t.upper ? 76 : 66;
    els.push(headline(t, 'Titular', X, cy + 66, 520, tsz * 2.15, piece.coverTitle ?? piece.title, tsz, { key, valign: 'top' }));
    els.push(T('Bajada', X, cy + 70 + tsz * 2.2, 520, 34, piece.subtitle, { fontFamily: t.body, fontSize: 22, fill: t.muted }));
    const cs = 118, gx = X + IW - (2 * cs + 12);
    piece.products.forEach((id, k) => {
      const x = gx + (k % 2) * (cs + 12), y = cy + 32 + Math.floor(k / 2) * (cs + 12);
      const c = R(`Portada · producto ${k + 1} · tarjeta`, x, y, cs, cs, { fill: t.dark ? t.soft : '#FFFFFF', radius: t.b.logo === 'denimlab' ? 0 : 14, stroke: t.line, strokeWidth: 1 });
      els.push(c, I(`Portada · producto ${k + 1} (recorte IA)`, x + 8, y + 8, cs - 16, cs - 16, piece.__cuts[k], { anchor: c.id }));
    });
    els.push(R('Filete', X, cy + ch - 84, IW, 2, { fill: t.line }));
    els.push(...swipe(t, X, cy + ch - 66, IW, piece.swipe ?? 'Desliza', t.ink));
    els.push(T('Pie · contacto', X, cy + ch - 66, 420, 40, t.b.handle, { fontFamily: t.body, fontWeight: 600, fontSize: 21, valign: 'middle', fill: t.muted }));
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

  /** Logo sobre una pestaña lisa (legible sobre cualquier foto, sin velos). */
  function logoTab(t, x = 36, y = 36) {
    if (LOGOS[t.b.logo].tabH) return [logo(t.b, x, y, LOGOS[t.b.logo].tabH + 24, t.ink)]; // logo redondo propio: sin pestaña
    const L = LOGOS[t.b.logo], lh = L.tabH ?? 40, lw = lh * L.w / L.h, tab = R('Logo · pestaña', x, y, lw + 52, lh + 40, { fill: t.bg, radius: t.b.logo === 'denimlab' ? 0 : 14 });
    return [tab, logo(t.b, x + 26, y + 20, lh, t.dark ? t.prim : t.ink, { anchor: tab.id })];
  }
  /** Tarjeta de ficha compacta, lisa y opaca, flotando sobre la foto abajo. */
  const card = (t, y, h) => R('Ficha · tarjeta', 36, y, W - 72, h, { fill: t.bg, radius: t.b.logo === 'denimlab' ? 0 : 26 });

  /** Producto protagonista: la foto del vendedor (retocada por IA, con su fondo real) a sangre
   *  completa, sin degradados ni velos. Logo en pestaña lisa, descuento en insignia y la ficha
   *  en una tarjeta compacta abajo (≈ 22 % del alto): la foto manda. */
  function productPhoto(t, p, im, folio, label, o = {}) {
    const els = [R('Fondo', 0, 0, W, H, { fill: t.bg, locked: true })];
    els.push(I('Foto del vendedor (retocada IA, fondo real)', 0, 0, W, H, im.natural ?? im.clean, { imageFit: 'cover', imagePosition: o.focus ?? '50% 35%' }));
    els.push(...logoTab(t));
    if (p.oldPrice) els.push(...badge(t, W - 36 - 160, 36, 160, `-${off(p)}%`, 'Oferta', { fill: t.b.colors.accent === t.b.colors.primary ? t.ink : t.dark ? t.prim : t.b.colors.accent, rot: -8 }));
    const ch = o.cta ? 360 : 262, cy = H - 36 - ch, X = 36 + 40, IW = W - 72 - 80;
    els.push(card(t, cy, ch));
    let y = cy + 30;
    const lab = [label, p.fit && `Fit ${p.fit}`].filter(Boolean).join('  ·  ');
    if (lab) els.push(T('Etiqueta', X, y, 560, 26, lab, { fontFamily: t.body, fontWeight: 700, fontSize: 18, charSpacing: 140, upper: true, fill: t.muted }));
    // Precio a la derecha, nombre a la izquierda.
    const pc = t.dark ? t.prim : t.b.colors.primary;
    els.push(T('Precio', X + IW - 330, y - 4, 330, 74, money(p.price), { fontFamily: t.display, fontWeight: t.dW === 400 ? 400 : 700, fontSize: 70, lineHeight: 1, charSpacing: -20, fill: pc, textAlign: 'right' }));
    if (p.oldPrice || p.cuotas) els.push(T('Precio · nota', X + IW - 330, y + 74, 330, 28, p.oldPrice ? `Antes ${money(p.oldPrice)}` : `o ${p.cuotas}`, { fontFamily: t.body, fontWeight: 500, fontSize: 21, fill: t.muted, textAlign: 'right', textDecoration: p.oldPrice ? 'line-through' : undefined }));
    y += 32;
    els.push(headline(t, 'Nombre del producto', X, y, IW - 360, 64, p.name, 54)); y += 68;
    els.push(T('Descripción', X, y, IW - 340, 34, p.desc.split('. ')[0].replace(/\.$/, '') + '.', { fontFamily: t.body, fontSize: 22, lineHeight: 1.3, fill: t.muted })); y += 48;
    // Variantes en una fila: tallas, colores o specs.
    let cx = X;
    if (p.tallas) for (const it of p.tallas) { const w = Math.max(48, textW(it, 21, 0.6) + 28); const r = R(`Talla · ${it}`, cx, y, w, 44, { fill: 'transparent', stroke: rgba(t.ink, t.dark ? 0.5 : 0.35), strokeWidth: 2, radius: 22 });
      els.push(r, T(`Talla · ${it} · texto`, cx, y, w, 44, it, { fontFamily: t.body, fontWeight: 600, fontSize: 21, textAlign: 'center', valign: 'middle', fill: t.ink, anchor: r.id, noFit: true })); cx += w + 10; }
    if (p.colores) { cx += p.tallas ? 26 : 0; for (const [n, c] of p.colores.slice(0, 3)) { els.push(C(`Color · ${n}`, cx, y + 4, 36, { fill: c, stroke: rgba(t.dark ? '#FFFFFF' : '#000000', 0.18), strokeWidth: 2 })); cx += 46; } }
    if (p.specs && !p.tallas) for (const [k, v] of p.specs.slice(0, 3)) { const w = textW(v, 22, 0.6) + 36; const r = R(`Spec · ${k}`, cx, y, w, 44, { fill: t.dark ? t.soft : t.b.colors.soft, radius: 22 });
      els.push(r, T(`Spec · ${k} · valor`, cx, y, w, 44, v, { fontFamily: t.mono, fontWeight: 700, fontSize: 22, textAlign: 'center', valign: 'middle', fill: t.ink, anchor: r.id, noFit: true })); cx += w + 10; }
    if (folio) els.push(T('Folio', X + IW - 150, y + 6, 150, 32, folio, { fontFamily: t.mono, fontWeight: 600, fontSize: 21, textAlign: 'right', fill: t.muted, charSpacing: 60 }));
    if (o.cta) els.push(...cta(t, X, cy + ch - 30 - 84, IW, o.cta, { h: 84, size: 27 }));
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
    { const sv = money(Math.round((piece.bundle.before - piece.bundle.price) * 100) / 100), tg = R('Kit · ahorro', W - M - 300, by + 70, 300, 104, { fill: t.prim, radius: 6 });
      els.push(tg, T('Kit · ahorro · etiqueta', W - M - 300, by + 80, 300, 34, 'Ahorras', { fontFamily: t.body, fontWeight: 600, fontSize: 20, upper: true, charSpacing: 180, textAlign: 'center', fill: rgba(t.onPrim, 0.75), anchor: tg.id }),
        T('Kit · ahorro · cifra', W - M - 300, by + 112, 300, 54, sv, { fontFamily: t.display, fontWeight: 700, fontSize: 48, textAlign: 'center', fill: t.onPrim, anchor: tg.id, charSpacing: -20 })); }
    els.push(...footer(t, folio));
    return els;
  }

  function closing(t, piece, folio, cutImg, prods, imgsOf) {
    const els = backdrop(t);
    els.push(...header(t, null));
    els.push(headline(t, 'Titular', M, 150, CW, 200, piece.closing ?? '¿Cuál te llevas?', 84, { key: piece.closingKey ?? 'llevas' }));
    const gap = 16, gw = (CW - gap) / 2, gh = 330, y0 = 370;
    (prods ?? []).slice(0, 4).forEach((p, k) => {
      const x = M + (k % 2) * (gw + gap), y = y0 + Math.floor(k / 2) * (gh + gap);
      const im = I(`Mosaico · ${p.name} (foto del vendedor)`, x, y, gw, gh, (imgsOf(p).pose2 ?? imgsOf(p).natural ?? imgsOf(p).clean), { imageFit: 'cover', imagePosition: /wearing/.test(p.foto) ? '50% 18%' : '50% 45%', radius: t.b.logo === 'denimlab' ? 0 : 22 });
      const pw = textW(money(p.price), 28, 0.6) + 36;
      const pill = R(`Mosaico · ${p.name} · precio`, x + 16, y + gh - 62, pw, 46, { fill: t.prim, radius: t.b.logo === 'denimlab' ? 0 : 23 });
      els.push(im, pill, T(`Mosaico · ${p.name} · precio · texto`, x + 16, y + gh - 62, pw, 46, money(p.price), { fontFamily: t.body, fontWeight: 800, fontSize: 26, textAlign: 'center', valign: 'middle', fill: t.onPrim, anchor: pill.id, noFit: true }));
    });
    els.push(...cta(t, M, y0 + 2 * gh + gap + 34, CW, piece.cta ?? { label: 'Escríbenos por WhatsApp', icon: 'chat' }, { h: 100 }));
    els.push(...footer(t, folio));
    return els;
  }

  /* ── lanzamiento (un producto en 5 láminas) ── */
  function launch(t, piece, p, im, i, n) {
    if (im.life) return launchNatural(t, piece, p, im, i, n);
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
      els.push(...cta(t, M, 1110, CW, piece.cta ?? 'Resérvalo hoy', { h: 100 }));
    }
    els.push(...footer(t, folio));
    return els;
  }

  /** Lanzamiento con fotos naturales del teléfono (escritorio, estante, mantel, café, mostrador),
   *  encuadradas con aire a un lado; el texto en tarjetas blancas lisas apiladas, precio en una
   *  etiqueta de color y el pie en su propia tarjeta. Sin halos ni degradados. */
  function launchNatural(t, piece, p, im, i, n) {
    const els = [R('Fondo', 0, 0, W, H, { fill: t.bg, locked: true })], folio = folioOf(i, n);
    const pos = ['50% 45%', '50% 45%', '50% 75%', '50% 0%', '50% 0%'][i];
    els.push(I('Foto natural del teléfono', 0, 0, W, H, im.life[i], { imageFit: 'cover', imagePosition: pos }));
    els.push(...logoTab(t));
    const pc = t.b.colors.primary, ac = t.b.colors.accent, wc = '#FFFFFF';
    const box = (name, x, y, w, h, fill = wc, r = 18) => R(name, x, y, w, h, { fill, radius: r });
    const pill = txt => { const w = textW(txt, 24, 0.6) + 48, r = box('Etiqueta · pastilla', W - 36 - w, 50, w, 60, pc, 10);
      return [r, T('Etiqueta · texto', r.x, 50, w, 60, txt, { fontFamily: t.body, fontWeight: 700, fontSize: 24, textAlign: 'center', valign: 'middle', fill: on(pc), anchor: r.id, noFit: true })]; };
    const foot = () => { const r = box('Pie · tarjeta', 36, H - 36 - 72, W - 72, 72, wc, 16), fp = box('Pie · folio', W - 36 - 12 - 120, H - 36 - 60, 120, 48, t.b.colors.soft, 12);
      return [r, T('Pie · contacto', 64, r.y, W - 300, 72, `${t.b.handle}  ·  ${t.b.contacto}`, { fontFamily: t.body, fontWeight: 500, fontSize: 21, valign: 'middle', fill: t.ink, anchor: r.id }),
        fp, T('Pie · folio · texto', fp.x, fp.y, 120, 48, folio, { fontFamily: t.mono, fontWeight: 600, fontSize: 21, textAlign: 'center', valign: 'middle', fill: t.ink, anchor: fp.id, charSpacing: 40 })]; };
    const priceTag = (x, y, w, h, size, small) => { const r = box('Precio · etiqueta', x, y, w, h, ac, 14), o = [r];
      if (small) o.push(T('Precio · desde', x + 28, y + 18, w - 56, 30, small, { fontFamily: t.body, fontWeight: 600, fontSize: 24, fill: '#FFFFFF', anchor: r.id }));
      o.push(T('Precio', x + 24, y + (small ? 44 : 0), w - 48, h - (small ? 52 : 0), money(p.price), { fontFamily: t.display, fontWeight: 700, fontSize: size, valign: 'middle', charSpacing: -30, fill: '#FFFFFF', anchor: r.id }));
      return o; };
    const iconBox = (name, x, y, d, k, fill = pc) => { const r = box(name, x, y, d, d, fill, 12); return [r, S(name + ' · símbolo', x + d * 0.22, y + d * 0.22, d * 0.56, d * 0.56, iconSvg(k, on(fill)), { anchor: r.id })]; };
    if (i === 0) {
      els.push(...pill(piece.subtitle));
      const c = box('Ficha · tarjeta', 36, 190, 470, 440); els.push(c);
      els.push(headline(t, 'Titular', 72, 226, 410, 210, 'Norte\nPhone 5', 96, { key: '5', valign: 'top' }));
      els.push(T('Bajada', 72, 460, 410, 140, p.desc, { fontFamily: t.body, fontSize: 27, lineHeight: 1.34, fill: t.ink }));
      els.push(...priceTag(36, 660, 380, 200, 112, 'Desde'));
    } else if (i === 1) {
      const c = box('Titular · tarjeta', 36, 180, 470, 270); els.push(c, headline(t, 'Titular', 70, 206, 410, 220, 'Todo lo que\nnecesitas,\nsin extras', 64, { key: 'sin extras', valign: 'top' }));
      p.specs.forEach(([k, v], j) => { const y = 480 + j * 140, r = box(`Spec · ${k} · tarjeta`, 36, y, 420, 120);
        els.push(r, T(`Spec · ${k}`, 66, y + 22, 260, 40, k, { fontFamily: t.body, fontWeight: 700, fontSize: 32, fill: t.ink, anchor: r.id }),
          T(`Spec · ${k} · valor`, 66, y + 64, 260, 32, v, { fontFamily: t.body, fontWeight: 500, fontSize: 23, fill: t.muted, anchor: r.id }), ...iconBox(`Spec · ${k} · icono`, 36 + 420 - 24 - 76, y + 22, 76, specIcon(k))); });
    } else if (i === 2) {
      const c = box('Titular · tarjeta', 36, 170, 560, 130); els.push(c, headline(t, 'Titular', 68, 186, 520, 100, 'Elige tu color', 80, { key: 'color', valign: 'middle' }));
      const gw = (W - 72 - 40) / 3, y = H - 36 - 72 - 20 - 270;
      p.variantes.forEach(([name, col], k) => { const x = 36 + k * (gw + 20), r = box(`Color ${name} · tarjeta`, x, y, gw, 270);
        els.push(r, C(`Color ${name} · muestra`, x + 24, y + 30, 40, { fill: col, stroke: rgba('#000000', 0.12), strokeWidth: 2 }),
          T(`Color ${name} · nombre`, x + 76, y + 28, gw - 90, 44, name, { fontFamily: t.body, fontWeight: 700, fontSize: 28, valign: 'middle', fill: t.ink, anchor: r.id }),
          ...priceTag(x + 18, y + 96, gw - 36, 156, 70, 'Desde')); });
    } else if (i === 3) {
      els.push(...pill('En tu día'));
      const ch = 300, y = H - 36 - 72 - 20 - ch, c = box('Ficha · tarjeta', 36, y, W - 72, ch); els.push(c);
      els.push(headline(t, 'Titular', 72, y + 34, W - 300, 160, 'Dos días de batería.\nCero ansiedad.', 68, { key: 'Cero ansiedad.', valign: 'top' }));
      els.push(T('Bajada', 72, y + 200, W - 260, 70, '5.000 mAh y carga rápida de 0 a 50 % en 25 minutos.', { fontFamily: t.body, fontSize: 27, lineHeight: 1.3, fill: t.ink }));
      els.push(...iconBox('Batería · icono', W - 36 - 36 - 110, y + 40, 110, 'battery', t.b.colors.soft));
    } else {
      const c = box('Titular · tarjeta', 36, 180, 480, 300); els.push(c, headline(t, 'Titular', 70, 210, 420, 250, 'Norte\nPhone 5\nya es tuyo', 74, { key: 'tuyo', valign: 'top' }));
      els.push(...priceTag(36, 510, 440, 160, 120));
      const cu = box('Cuotas · tarjeta', 36, 684, 440, 56); els.push(cu, T('Cuotas', 60, 684, 400, 56, `o ${p.cuotas} sin interés`, { fontFamily: t.body, fontWeight: 600, fontSize: 22, valign: 'middle', fill: t.ink, anchor: cu.id }));
      [['card', 'Hasta 12 cuotas sin interés'], ['pin', 'Retiro en tienda']].forEach(([k, txt], j) => { const y = 770 + j * 110, r = box(`Beneficio ${j + 1}`, 36, y, 440, 94);
        els.push(r, ...iconBox(`Beneficio ${j + 1} · icono`, 56, y + 15, 64, k, t.b.colors.soft), T(`Beneficio ${j + 1} · texto`, 140, y, 320, 94, txt, { fontFamily: t.body, fontWeight: 600, fontSize: 26, valign: 'middle', fill: t.ink, anchor: r.id })); });
      els.push(...cta(t, 36, H - 36 - 72 - 20 - 110, W - 72, piece.cta ?? 'Resérvalo hoy', { h: 110, size: 34, fill: pc, accent: '#FFFFFF' }));
    }
    els.push(...foot());
    return els;
  }

  /* ── Zona Urbanas 03: receta propia, estética streetwear (no la tarjeta genérica) ──
     Foto a sangre, logo circular grande, folio pixel, precio en sticker morado girado, nombre
     en cintas negras pegadas sobre la foto y una banda morada inferior con el nombre de la tienda. */
  const ZK = '#0F0E12', ZW = '#FFFFFF';
  const zuPx = (name, x, y, w, h, txt, o = {}) => T(name, x, y, w, h, txt, { fontFamily: 'Silkscreen', fontWeight: 400, fontSize: o.size ?? 24, upper: true, charSpacing: o.sp ?? 60, textAlign: o.align ?? 'center', valign: 'middle', fill: o.fill ?? ZW, noFit: true, ...o.extra });
  function zuTape(t, name, x, y, txt, size, fill, color = ZW, maxW = W - 80, body = false) {
    let sz = size; const font = body ? t.body : fill === t.b.colors.primary && size < 40 ? 'Silkscreen' : t.display;
    const ratio = body ? 0.5 : font === 'Silkscreen' ? 0.82 : 0.74;
    while (textW(txt.toUpperCase(), sz, ratio) + sz * 0.7 > maxW && sz > 30) sz -= 2;
    const tx = body ? txt : txt.toUpperCase(); while (textW(tx, sz, ratio) + sz * 0.7 > maxW && sz > 18) sz -= 1; const w = textW(tx, sz, ratio) + sz * 1.1, h = Math.round(sz * (body ? 1.7 : 1.18));
    const r = R(name + ' · cinta', x, y, w, h, { fill });
    return { els: [r, T(name, x, y, w, h, txt, { fontFamily: font, fontWeight: body ? 600 : font === 'Silkscreen' ? 400 : t.dW, fontSize: sz, upper: !body, charSpacing: body ? 0 : font === 'Silkscreen' ? 40 : -10, textAlign: 'center', valign: 'middle', fill: color, anchor: r.id, noFit: true, lineHeight: 1 })], h, w };
  }
  function zuTicker(t) {
    const r = R('Banda · tienda', 0, H - 72, W, 72, { fill: t.b.colors.primary });
    return [r, zuPx('Banda · texto', 0, H - 72, W, 72, 'Zona Urbanas 03  ✦  Streetwear  ✦  Pedidos por WhatsApp', { size: 24, sp: 40, extra: { anchor: r.id } })];
  }
  function zuFolio(t, txt) { const w = textW(txt, 24, 0.82) + 40, r = R('Folio · caja', W - 40 - w, 64, w, 56, { fill: ZK }); return [r, zuPx('Folio', r.x, 64, w, 56, txt, { extra: { anchor: r.id } })]; }
  const zuLogo = t => logo(t.b, 36, 30, 156, t.ink);

  function zuProduct(t, p, im, folio) {
    const els = [R('Fondo', 0, 0, W, H, { fill: ZK, locked: true }), I('Foto del vendedor (retocada IA, fondo real)', 0, 0, W, H, im.natural ?? im.clean, { imageFit: 'cover', imagePosition: '50% 35%' })];
    els.push(zuLogo(t), ...zuFolio(t, folio));
    // Sticker de precio.
    const d = 220, sx = W - 40 - d, sy = 150, st = C('Precio · sticker', sx, sy, d, { fill: t.b.colors.primary, rotation: -10 });
    els.push(st, zuPx('Precio · etiqueta', sx, sy + 46, d, 30, 'Precio', { size: 20, extra: { anchor: st.id, rotation: -10 } }),
      T('Precio', sx, sy + 70, d, 90, money(p.price), { fontFamily: t.display, fontWeight: t.dW, fontSize: 78, textAlign: 'center', valign: 'middle', fill: ZW, anchor: st.id, rotation: -10, charSpacing: -20, noFit: true }));
    // Pila inferior: categoría, nombre, descripción, tallas, sobre la banda.
    const title = p.short ?? p.name, tag = p.tag ?? 'Zona Urbanas';
    let y = H - 72 - 34 - (p.tallas ? 60 : 0);
    const sizesY = y;
    const desc = zuTape(t, 'Descripción', 40, 0, p.desc.replace(/\.$/, ''), 28, ZW, ZK, W - 80, true);
    y -= (p.tallas ? 18 : 0) + desc.h; desc.els.forEach(e => e.y = y);
    const nm = zuTape(t, 'Nombre del producto', 40, 0, title, 92, ZK); y -= 10 + nm.h; nm.els.forEach(e => e.y = y);
    const cat = zuTape(t, 'Categoría', 40, 0, tag, 30, t.b.colors.primary); y -= cat.h; cat.els.forEach(e => e.y = y);
    els.push(...cat.els, ...nm.els, ...desc.els);
    if (p.tallas) { let cx = 40; const lab = R('Tallas · fondo', cx, sizesY, 140, 56, { fill: ZK });
      els.push(lab, zuPx('Tallas · etiqueta', cx, sizesY, 140, 56, 'Tallas', { size: 20, extra: { anchor: lab.id } })); cx += 152;
      for (const z of p.tallas) { const w = Math.max(64, textW(z, 24, 0.82) + 32), r = R(`Talla · ${z}`, cx, sizesY, w, 56, { fill: ZW }); els.push(r, zuPx(`Talla · ${z} · texto`, cx, sizesY, w, 56, z, { fill: ZK, extra: { anchor: r.id } })); cx += w + 10; } }
    els.push(...zuTicker(t));
    return els;
  }

  function zuCover(t, piece, img) {
    const els = [R('Fondo', 0, 0, W, H, { fill: ZK, locked: true }), I('Foto del vendedor (pose casual, fondo real)', 0, 0, W, H, img, { imageFit: 'cover', imagePosition: '50% 30%' })];
    els.push(zuLogo(t), ...zuFolio(t, 'Nuevo drop'));
    const lines = (piece.coverTitle ?? piece.title).split('\n'), key = (piece.key ?? '').toLowerCase();
    let y = 222; lines.forEach((l, k) => { const tp = zuTape(t, `Titular · línea ${k + 1}`, 40, y, l, 110, l.toLowerCase().includes(key) ? t.b.colors.primary : ZK); els.push(...tp.els); y += tp.h + 8; });
    const sub = zuTape(t, 'Bajada', 40, y + 6, piece.subtitle, 28, ZW, ZK, W - 80, true); els.push(...sub.els);
    const cs = 150, ty = H - 72 - 30 - cs;
    piece.products.forEach((id, k) => { const x = 40 + k * (cs + 12), c = R(`Portada · producto ${k + 1} · caja`, x, ty, cs, cs, { fill: ZK, stroke: t.b.colors.primary, strokeWidth: 3 });
      els.push(c, I(`Portada · producto ${k + 1} (recorte IA)`, x + 10, ty + 10, cs - 20, cs - 20, piece.__cuts[k], { anchor: c.id })); });
    const sw = 300, sr = R('Desliza · caja', W - 40 - sw, ty + cs - 64, sw, 64, { fill: ZW });
    els.push(sr, zuPx('Desliza', sr.x, sr.y, sw, 64, 'Desliza  →', { size: 24, fill: ZK, extra: { anchor: sr.id } }));
    els.push(...zuTicker(t));
    return els;
  }

  function zuClosing(t, piece, folio, prods, imgsOf) {
    const els = [R('Fondo', 0, 0, W, H, { fill: ZK, locked: true })];
    els.push(logo(t.b, 36, 30, 130, t.ink), ...zuFolio(t, folio));
    const lines = (piece.closing ?? '¿Cuál te\nllevas?').split('\n'), key = (piece.closingKey ?? '').toLowerCase();
    let y = 190; lines.forEach((l, k) => { const tp = zuTape(t, `Titular · línea ${k + 1}`, 40, y, l, 96, l.toLowerCase().includes(key) ? t.b.colors.primary : ZW, l.toLowerCase().includes(key) ? ZW : ZK); els.push(...tp.els); y += tp.h + 8; });
    const gap = 12, gw = (W - 80 - gap) / 2, gh = 300, y0 = y + 24;
    prods.slice(0, 4).forEach((p, k) => { const x = 40 + (k % 2) * (gw + gap), yy = y0 + Math.floor(k / 2) * (gh + gap);
      const im = imgsOf(p); els.push(I(`Mosaico · ${p.name}`, x, yy, gw, gh, im.pose2 ?? im.natural ?? im.clean, { imageFit: 'cover', imagePosition: '50% 45%' }));
      const pw = textW(money(p.price), 26, 0.82) + 36, pr = R(`Mosaico · ${p.name} · precio`, x + 14, yy + gh - 62, pw, 48, { fill: t.b.colors.primary });
      els.push(pr, zuPx(`Mosaico · ${p.name} · precio · texto`, pr.x, pr.y, pw, 48, money(p.price), { size: 24, extra: { anchor: pr.id } })); });
    els.push(...cta(t, 40, y0 + 2 * gh + gap + 26, W - 80, piece.cta ?? 'Escríbenos por WhatsApp', { h: 100, fill: ZW, accent: t.b.colors.primary }));
    els.push(...zuTicker(t));
    return els;
  }

  /* ── individuales ── */
  function single(t, piece, p, im) {
    const els = backdrop(t), L = piece.layout;
    if (L === 'oferta') return productPhoto(t, p, im, null, 'Oferta de la semana', { cta: piece.cta ?? 'Comprar ahora' });
    if (L === 'oferta-escena') {
      els.push(...header(t, 'Oferta de la semana'));
      els.push(R('Bloque de color', M, 150, CW, 720, { fill: t.dark ? t.soft : t.b.colors.soft, radius: t.b.logo === 'denimlab' ? 0 : 36 }));
      els.push(I('Foto de campaña (IA)', M, 150, CW, 720, im.scene, { imageFit: 'cover', imagePosition: '50% 35%', radius: 36 }));
      els.push(...badge(t, W - M - 250, 100, 260, `-${off(p)}%`, 'Solo esta semana', { fill: t.dark ? t.prim : t.b.colors.accent === '#4E5A52' ? t.b.colors.primary : t.b.colors.accent, shadow: true }));
      els.push(headline(t, 'Nombre del producto', M, 905, 580, 80, p.name, 66));
      els.push(T('Descripción', M, 990, 580, 120, p.desc, { fontFamily: t.body, fontSize: 27, lineHeight: 1.34, fill: t.muted }));
      els.push(...priceBlock(t, p, W - M - 360, 900, { size: 104, align: 'right', w: 360, color: t.dark ? t.prim : t.b.colors.primary }));
      els.push(...cta(t, M, 1130, CW, piece.cta ?? 'Comprar ahora', { h: 96 }));
    } else if (L === 'minimal') {
      if (im.natural) return productPhoto(t, p, im, null, 'Nuevo');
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
      const ins = R('Producto · tarjeta', W - M - 280, H - 830, 280, 320, { fill: '#FFFFFF', radius: 28, shadowPreset: 'float', rotation: 3 });
      els.push(ins, I('Producto · foto del vendedor (retocada IA)', W - M - 268, H - 818, 256, 296, im.natural ?? im.clean, { imageFit: 'cover', imagePosition: '50% 45%', radius: 20, anchor: ins.id, rotation: 3 }));
      let cx = M; for (const [k, v] of p.specs.slice(0, 3)) { const w = textW(v, 24, 0.6) + 40; const r = R(`Spec · ${k}`, cx, H - 222, w, 56, { fill: 'rgba(255,255,255,.16)', radius: 28, stroke: 'rgba(255,255,255,.4)', strokeWidth: 1.5 });
        els.push(r, T(`Spec · ${k} · valor`, cx, H - 222, w, 56, v, { fontFamily: t.body, fontWeight: 600, fontSize: 24, textAlign: 'center', valign: 'middle', fill: '#FFFFFF', anchor: r.id, noFit: true })); cx += w + 12; }
      els.push(...footer(t, null, { onPhoto: true }));
      return els;
    } else if (L === 'specs') {
      els.push(...header(t, 'Ficha técnica'));
      els.push(im.natural ? I('Foto del vendedor (retocada IA, fondo real)', M, 130, CW, 550, im.natural, { imageFit: 'cover', imagePosition: '50% 55%', radius: 28 }) : I('Recorte del producto (IA)', 140, 140, W - 280, 560, im.cut, { shadowPreset: 'studio-cutout' }));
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
      els.push(...cta(t, W - M - 470, 1094, 470, piece.cta ?? 'Comprar', { h: 96, size: 28 }));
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
      if (t.b.logo === 'zonaurbanas') {
        piece.__cuts = prods.map(x => imgs(x).cut);
        if (i === 0) { const ci = imgs(P(piece.cover ?? piece.products[0])); els = zuCover(t, piece, ci.pose3 ?? ci.natural); }
        else if (i <= prods.length) els = zuProduct(t, prods[i - 1], imgs(prods[i - 1]), folioOf(i, n));
        else els = zuClosing(t, piece, folioOf(i, n), prods, imgs);
      } else if (i === 0) { piece.__cuts = prods.map(x => imgs(x).cut); const ci = imgs(P(piece.cover ?? piece.products[0])); piece.__casual = !piece.coverImage && !!ci.pose3; els = coverCollection(t, piece, piece.coverImage ?? ci.pose3 ?? ci.scene); }
      else if (i <= prods.length) els = productPhoto(t, prods[i - 1], imgs(prods[i - 1]), folioOf(i, n), piece.title);
      else if (piece.bundle && i === prods.length + 1) els = bundleSlide(t, piece, prods, imgs, folioOf(i, n));
      else els = closing(t, piece, folioOf(i, n), null, prods, imgs);
    } else if (piece.kind === 'lanzamiento') {
      const p = P(piece.products[0]); els = launch(t, piece, p, imgs(p), i, 5);
    } else {
      const p = P(piece.products[0]); els = single(t, piece, p, imgs(p));
    }
    return { version: 1, width: W, height: H, background: t.bg, elements: els };
  }

  window.PolyCatalog = { compose, slides, theme, LOGOS, logoSvg: (b, color) => svgBox(LOGOS[b.logo].w, LOGOS[b.logo].h, LOGOS[b.logo].svg(color)), money };
})();
