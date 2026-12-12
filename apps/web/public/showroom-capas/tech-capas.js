/* Polyedro · recetas TECH por capas editables.
 * compose(content, slideIndex, images) → SocialCanvasScene (1080×1350) con capas nombradas:
 * fondo/textura (bloqueadas), cabecera y pie de serie, titular a dos voces (run de acento),
 * ventanas de código con resaltado sintáctico por runs, nodos + conectores de diagrama,
 * árboles de carpetas, comparativas, chuletas, cifras y recortes IA como capa `image`.
 * Las pieles (ide, blueprint, whiteboard, swiss, clay, archive) solo cambian el escenario. */
(function () {
  const W = 1080, H = 1350, M = 88, CW = W - 2 * M;

  /* ───────── color ───────── */
  const hex = h => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); };
  const toHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));
  const lum = h => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const ensure = (fg, bg, min = 4.5) => { if (contrast(fg, bg) >= min) return fg; const to = lum(bg) > 0.4 ? '#000000' : '#FFFFFF'; for (let t = 0.05; t <= 1; t += 0.05) { const c = mix(fg, to, t); if (contrast(c, bg) >= min) return c; } return to; };
  const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;

  /* ───────── fábrica de capas ───────── */
  let uid = 0;
  const id = p => `${p}-${(++uid).toString(36)}`;
  const T = (name, x, y, w, h, text, o = {}) => ({ id: o.id ?? id('t'), type: 'text', name, x, y, width: w, height: h, text, ...o });
  const R = (name, x, y, w, h, o = {}) => ({ id: o.id ?? id('r'), type: 'rect', name, x, y, width: w, height: h, ...o });
  const S = (name, x, y, w, h, svg, o = {}) => ({ id: o.id ?? id('s'), type: 'svg', name, x, y, width: w, height: h, svg, ...o });
  const I = (name, x, y, w, h, src, o = {}) => ({ id: o.id ?? id('i'), type: 'image', name, x, y, width: w, height: h, assetPath: src, imageFit: 'contain', ...o });
  const svgBox = (w, h, body, extra = '') => `<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" ${extra} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  /** Run de acento sobre la palabra clave (offsets sin saltos de línea, como el editor). */
  function keyRun(text, key, style) {
    if (!key) return [];
    const flat = text.replace(/\n/g, ''); const i = flat.toLowerCase().indexOf(String(key).toLowerCase());
    if (i < 0) return [];
    const start = Array.from(flat.slice(0, i)).length;
    return [{ start, end: start + Array.from(key).length, style }];
  }

  /* ───────── iconos (trazo 2, 48×48) ───────── */
  const ICONS = {
    user: '<circle cx="24" cy="16" r="8"/><path d="M8 42c2-9 9-13 16-13s14 4 16 13"/>',
    db: '<ellipse cx="24" cy="11" rx="15" ry="5"/><path d="M9 11v26c0 3 7 5 15 5s15-2 15-5V11M9 24c0 3 7 5 15 5s15-2 15-5"/>',
    server: '<rect x="8" y="8" width="32" height="13" rx="3"/><rect x="8" y="27" width="32" height="13" rx="3"/><path d="M14 14.5h2M14 33.5h2"/>',
    code: '<path d="M17 14 7 24l10 10M31 14l10 10-10 10M27 10l-6 28"/>',
    gear: '<circle cx="24" cy="24" r="6"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4"/>',
    globe: '<circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c-6 6-6 28 0 34M24 7c6 6 6 28 0 34"/>',
    lock: '<rect x="10" y="21" width="28" height="20" rx="3"/><path d="M16 21v-6a8 8 0 0 1 16 0v6"/>',
    doc: '<path d="M13 6h15l9 9v27H13z"/><path d="M28 6v9h9M18 25h14M18 32h14"/>',
    layers: '<path d="m24 7 17 9-17 9-17-9z"/><path d="m7 24 17 9 17-9M7 32l17 9 17-9"/>',
    chat: '<path d="M8 10h32v22H20l-8 7v-7H8z"/><path d="M16 21h16"/>',
    screen: '<rect x="6" y="9" width="36" height="24" rx="3"/><path d="M18 40h12M24 33v7"/>',
    bolt: '<path d="M27 5 11 27h12l-3 16 17-23H25z"/>',
    branch: '<circle cx="14" cy="10" r="4"/><circle cx="14" cy="38" r="4"/><circle cx="34" cy="18" r="4"/><path d="M14 14v20M34 22c0 8-20 6-20 12"/>',
    tag: '<path d="M8 8h16l16 16-16 16L8 24z"/><circle cx="16" cy="16" r="3"/>',
    check: '<path d="m10 25 9 9 19-20"/>',
    clock: '<circle cx="24" cy="24" r="17"/><path d="M24 13v11l7 5"/>',
    box: '<path d="m24 6 17 9v18l-17 9-17-9V15z"/><path d="m7 15 17 9 17-9M24 24v18"/>',
    search: '<circle cx="21" cy="21" r="12"/><path d="m30 30 11 11"/>',
    api: '<path d="M14 16h20M14 24h20M14 32h12"/><rect x="7" y="8" width="34" height="32" rx="4"/>',
  };
  const ICON_RULES = [
    [/usuario|user|cliente|navegador|persona|pregunta/i, 'user'], [/base|vector|db|datos|sql|repositor/i, 'db'], [/servidor|server|api|servicio|backend/i, 'server'],
    [/dns|internet|url|red|http|quic|tcp/i, 'globe'], [/tls|seguro|cifrad|auth/i, 'lock'], [/document|fragment|archivo|html|contexto/i, 'doc'],
    [/capa|layer|domain|dominio|data\b|presentation|embedding/i, 'layers'], [/modelo|llm|respuesta|chat|agente/i, 'chat'], [/widget|ui|vista|pantalla|dom|plantilla/i, 'screen'],
    [/signal|evento|cambio|estado|provider/i, 'bolt'], [/main|feature|rama|branch|merge/i, 'branch'], [/tag|release|versión/i, 'tag'], [/review|aprob|check|valid/i, 'check'],
    [/espera|hilo|thread|tiempo|loop/i, 'clock'], [/caso de uso|use ?case|herramienta|tool|aplicación/i, 'gear'], [/build|vite|rolldown|bundle|imagen|contenedor/i, 'box'], [/búsqueda|buscar|rag/i, 'search'],
  ];
  const iconFor = label => ICON_RULES.find(([re]) => re.test(label))?.[1] ?? 'box';
  const icon = (k, color, sw = 2.4) => svgBox(48, 48, `<g fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] ?? ICONS.box}</g>`);

  /* ───────── resaltado sintáctico → runs ───────── */
  const KW = new Set(('import from export class const let var function return new if else for while async await typedef final package func public static void throws try catch interface extends implements default this super readonly true false null undefined of in as type enum record var yield '
    + 'SELECT FROM WHERE ORDER BY LIMIT PREPARE AS AND OR NOT INSERT UPDATE JOIN ON RUN COPY ENTRYPOINT WORKDIR CMD ENV ARG EXPOSE').split(' '));
  function syntax(lines, lang, c) {
    const text = lines.join('\n'); const runs = []; let off = 0;
    const isHash = /docker|python|yaml|bash|shell|sh/i.test(lang ?? '');
    for (const line of lines) {
      const re = /(\/\/.*$|--\s.*$|#(?!\[).*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`[^`]*`)|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g;
      let m;
      while ((m = re.exec(line))) {
        const start = off + Array.from(line.slice(0, m.index)).length, end = start + Array.from(m[0]).length;
        if (m[1]) { if (m[1].startsWith('#') && !isHash) continue; runs.push({ start, end, style: { fill: c.com, fontStyle: 'italic' } }); break; }
        else if (m[2]) runs.push({ start, end, style: { fill: c.str } });
        else if (m[3]) runs.push({ start, end, style: { fill: c.num } });
        else if (m[4]) runs.push({ start, end, style: { fill: KW.has(m[4]) ? c.kw : c.fn } });
        else if (m[5] && KW.has(m[5])) runs.push({ start, end, style: { fill: c.kw, fontWeight: 600 } });
        else if (m[5] && /^[A-Z][a-z]/.test(m[5])) runs.push({ start, end, style: { fill: c.type } });
      }
      off += Array.from(line).length;
    }
    return { text, runs };
  }

  /* ───────── tema por piel ───────── */
  const FONTS = {
    grotesk: "'Inter Tight', sans-serif", mono: "'JetBrains Mono', monospace", serif: "'Fraunces', serif", hand: "'Caveat', cursive",
    round: "'Plus Jakarta Sans', sans-serif", type: "'Special Elite', monospace", cond: "'Oswald', sans-serif",
  };
  function theme(p, skin) {
    const base = { skin, f: FONTS };
    let t;
    switch (skin) {
      case 'blueprint': {
        const bg = lum(p.background) < 0.15 ? p.background : mix(p.codeBg && lum(p.codeBg) < 0.15 ? p.codeBg : '#16395E', '#0E2A47', 0.3);
        t = { bg, ink: '#F3F7FB', muted: '#BBD0E4', line: rgba('#FFFFFF', 0.85), grid: rgba('#FFFFFF', 0.09), panel: rgba('#FFFFFF', 0.06), dark: true,
          accent: ensure(mix(p.accent2 || p.accent, '#FFFFFF', 0.25), bg, 4.5), display: FONTS.grotesk, body: FONTS.grotesk, label: FONTS.mono }; break;
      }
      case 'whiteboard': t = { bg: '#FBFAF5', ink: '#1E1E21', muted: '#55555C', line: '#1E1E21', grid: '#D9D6CC', panel: '#FFFFFF', accent: ensure(p.accent, '#FBFAF5', 4.5), sticky: '#F6E27A', display: FONTS.grotesk, body: FONTS.grotesk, label: FONTS.hand }; break;
      case 'swiss': t = { bg: '#FFFFFF', ink: '#111111', muted: '#55555A', line: '#111111', grid: '#EDEDED', panel: '#FFFFFF', accent: ensure(p.accent, '#FFFFFF', 4.5), display: FONTS.grotesk, body: FONTS.grotesk, label: FONTS.mono }; break;
      case 'clay': { const bg = lum(p.background) > 0.6 ? p.background : '#F4EFE7'; t = { bg, ink: ensure(p.ink, bg, 7), muted: ensure(p.muted || p.ink, bg, 4.6), line: ensure(p.ink, bg, 7), panel: mix(p.panel || '#FFFFFF', bg, 0.2), accent: ensure(p.accent, bg, 4.5), accent2: p.accent2, display: FONTS.round, body: FONTS.round, label: FONTS.round }; break; }
      case 'archive': t = { bg: '#F2EADB', ink: '#29221D', muted: '#5E544B', line: '#29221D', panel: '#FBF6EC', accent: ensure(p.accent, '#F2EADB', 4.5), display: FONTS.serif, body: FONTS.grotesk, label: FONTS.type }; break;
      default: { const bg = lum(p.background) > 0.6 ? p.background : '#F6F3EE'; t = { bg, ink: ensure(p.ink, bg, 7), muted: ensure(p.muted || p.ink, bg, 4.6), line: rgba(p.ink, 0.16), panel: '#FFFFFF', accent: ensure(p.accent, bg, 4.5), display: FONTS.grotesk, body: FONTS.grotesk, label: FONTS.mono }; }
    }
    // Ventana de código: siempre oscura, colores derivados de la paleta y con contraste ≥4.5.
    const codeBg = p.codeBg && lum(p.codeBg) < 0.08 ? p.codeBg : (skin === 'blueprint' ? mix(t.bg, '#000000', 0.35) : '#1C1B22');
    t.code = { bg: codeBg, fg: '#ECE9E4', gutter: '#7C7A85', kw: ensure(mix(p.accent, '#FFFFFF', 0.35), codeBg, 4.5), str: ensure(mix(p.accent2 || '#9FD39A', '#FFFFFF', 0.3), codeBg, 4.5),
      com: ensure('#8C8A96', codeBg, 4.5), num: ensure('#F0C674', codeBg, 4.5), fn: ensure('#8EC6F5', codeBg, 4.5), type: ensure('#C7A6F2', codeBg, 4.5), band: rgba(p.accent, 0.3), bar: mix(p.accent, '#FFFFFF', 0.2) };
    t.onAccent = contrast('#FFFFFF', t.accent) >= 4.5 ? '#FFFFFF' : '#111111';
    t.accentSoft = skin === 'blueprint' ? rgba(t.accent, 0.16) : mix(t.accent, t.bg, 0.88);
    return Object.assign(base, t);
  }

  /* ───────── piel: fondo, cabecera, pie, nodo, flecha ───────── */
  const GRAIN = `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0"/></filter><rect width="100%" height="100%" filter="url(#g)"/>`;
  function backdrop(t, c, n) {
    const L = { locked: true };
    const out = [];
    if (t.skin === 'blueprint') {
      out.push(S('Fondo · retícula blueprint', 0, 0, W, H, svgBox(W, H, `<defs><pattern id="sg" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M27 0H0V27" fill="none" stroke="${t.grid}" stroke-width="1"/></pattern><pattern id="bg" width="135" height="135" patternUnits="userSpaceOnUse"><path d="M135 0H0V135" fill="none" stroke="${rgba('#FFFFFF', 0.16)}" stroke-width="1.4"/></pattern></defs><rect width="100%" height="100%" fill="url(#sg)"/><rect width="100%" height="100%" fill="url(#bg)"/>`), L));
      out.push(S('Textura · fibra de papel', 0, 0, W, H, svgBox(W, H, GRAIN), { ...L, opacity: 0.18, blendMode: 'screen' }));
    } else if (t.skin === 'whiteboard') {
      out.push(S('Fondo · cuadrícula de puntos', 0, 0, W, H, svgBox(W, H, `<defs><pattern id="d" width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="18" cy="18" r="2.1" fill="${t.grid}"/></pattern></defs><rect width="100%" height="100%" fill="url(#d)"/>`), L));
    } else if (t.skin === 'swiss') {
      out.push(S('Fondo · columnas', 0, 0, W, H, svgBox(W, H, Array.from({ length: 13 }, (_, i) => `<line x1="${M + i * CW / 12}" y1="0" x2="${M + i * CW / 12}" y2="${H}" stroke="${t.grid}" stroke-width="1"/>`).join('')), { ...L, opacity: 0.7 }));
    } else if (t.skin === 'clay') {
      out.push(S('Fondo · luz de estudio', 0, 0, W, H, svgBox(W, H, `<defs><radialGradient id="l" cx="${n % 2 ? 0.2 : 0.8}" cy="0.15" r="0.9"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".7"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#l)"/><circle cx="${n % 2 ? 980 : 120}" cy="1210" r="260" fill="${t.accent2 || t.accent}" opacity=".12"/>`), L));
      out.push(S('Textura · grano', 0, 0, W, H, svgBox(W, H, GRAIN), { ...L, opacity: 0.06, blendMode: 'multiply' }));
    } else if (t.skin === 'archive') {
      out.push(S('Textura · papel envejecido', 0, 0, W, H, svgBox(W, H, `<defs><radialGradient id="a" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#C9B48F" stop-opacity=".35"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#a)"/>${GRAIN}`), { ...L, opacity: 0.55, blendMode: 'multiply' }));
    } else {
      out.push(S('Textura · papel', 0, 0, W, H, svgBox(W, H, GRAIN), { ...L, opacity: 0.07, blendMode: 'multiply' }));
      out.push(S('Fondo · puntos de esquina', W - 300, 120, 240, 200, svgBox(240, 200, `<defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="2" fill="${t.ink}" opacity=".18"/></pattern></defs><rect width="240" height="200" fill="url(#p)"/>`), L));
    }
    return out;
  }
  function header(t, c) {
    const tag = String(c.kicker || '').toUpperCase();
    switch (t.skin) {
      case 'blueprint': return [
        R('Cabecera · filete', M, 128, CW, 2, { fill: t.line, locked: true }),
        T('Cabecera · etiqueta', M, 80, 640, 34, tag, { fill: t.ink, fontFamily: t.label, fontSize: 21, fontWeight: 700, charSpacing: 140 }),
        S('Cabecera · marcas', W - M - 40, 78, 40, 40, svgBox(40, 40, `<path d="M20 0v40M0 20h40" stroke="${t.ink}" stroke-width="1.5"/><circle cx="20" cy="20" r="9" fill="none" stroke="${t.ink}" stroke-width="1.5"/>`), { locked: true })];
      case 'whiteboard': return [
        T('Cabecera · marca', M, 74, 420, 44, 'Polyedro · Dev', { fill: t.ink, fontFamily: t.display, fontSize: 32, fontWeight: 800 }),
        S('Cabecera · subrayado', M, 118, 200, 16, svgBox(200, 16, `<path d="M3 10 C60 3, 140 4, 196 9" fill="none" stroke="${t.accent}" stroke-width="5" stroke-linecap="round"/>`)),
        T('Cabecera · tema', W - M - 420, 78, 420, 40, tag.toLowerCase(), { fill: t.muted, fontFamily: t.label, fontSize: 34, textAlign: 'right' })];
      case 'swiss': return [
        T('Cabecera · marca', M, 74, 300, 40, 'Polyedro', { fill: t.ink, fontFamily: FONTS.serif, fontSize: 32, fontWeight: 700 }),
        T('Cabecera · tema', W - M - 560, 82, 560, 30, tag, { fill: t.ink, fontFamily: t.body, fontSize: 18, fontWeight: 600, charSpacing: 300, textAlign: 'right' }),
        R('Cabecera · filete', M, 128, CW, 2, { fill: t.ink, locked: true }), R('Cabecera · tramo de acento', W - M - 140, 124, 140, 8, { fill: t.accent })];
      case 'clay': return [
        R('Cabecera · píldora', M, 70, 290, 58, { fill: t.ink, radius: 29 }),
        S('Cabecera · logo', M + 18, 84, 30, 30, icon('box', t.bg, 3), { anchor: '' }),
        T('Cabecera · marca', M + 60, 82, 220, 36, 'Polyedro · Dev', { fill: t.bg, fontFamily: t.display, fontSize: 24, fontWeight: 800 }),
        T('Cabecera · tema', W - M - 480, 86, 480, 30, tag, { fill: t.muted, fontFamily: t.display, fontSize: 19, fontWeight: 700, charSpacing: 80, textAlign: 'right' })];
      case 'archive': return [
        T('Cabecera · sección', M, 78, 500, 36, 'Polyedro · Historia', { fill: t.ink, fontFamily: t.display, fontSize: 28, fontWeight: 600 }),
        R('Cabecera · filete', M + 330, 98, CW - 330 - 150, 1.5, { fill: t.ink, locked: true }),
        T('Cabecera · catálogo', W - M - 140, 80, 140, 34, 'N.º 0042', { fill: t.ink, fontFamily: t.label, fontSize: 24, textAlign: 'right' })];
      default: return [
        T('Cabecera · marca', M, 74, 400, 40, 'Polyedro · Dev', { fill: t.ink, fontFamily: t.display, fontSize: 30, fontWeight: 800, textStyles: [{ start: 9, end: 10, style: { fill: t.accent } }] }),
        R('Cabecera · píldora tema', W - M - 300, 72, 300, 46, { fill: t.accentSoft, radius: 23 }),
        T('Cabecera · tema', W - M - 300, 72, 300, 46, tag, { fill: t.accent, fontFamily: t.label, fontSize: 17, fontWeight: 700, textAlign: 'center', valign: 'middle', charSpacing: 60 }),
        R('Cabecera · filete', M, 140, CW, 2, { fill: t.line, locked: true })];
    }
  }
  function footer(t, n, total) {
    const folio = total > 1 ? `${String(n + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}` : '';
    const runs = folio ? [{ start: 0, end: 2, style: { fill: t.accent, fontWeight: 700 } }] : [];
    if (t.skin === 'blueprint') return [
      R('Pie · cajetín', W - M - 360, 1196, 360, 64, { stroke: t.line, strokeWidth: 2 }),
      R('Pie · divisor cajetín', W - M - 130, 1196, 2, 64, { fill: t.line }),
      T('Pie · marca', W - M - 350, 1196, 210, 64, 'POLYEDRO · DEV', { fill: t.ink, fontFamily: t.label, fontSize: 18, fontWeight: 700, valign: 'middle', charSpacing: 80 }),
      ...(folio ? [T('Pie · folio', W - M - 128, 1196, 128, 64, folio, { fill: t.ink, fontFamily: t.label, fontSize: 20, fontWeight: 700, textAlign: 'center', valign: 'middle', textStyles: runs })] : [])];
    const color = t.skin === 'whiteboard' ? t.ink : t.muted;
    return [
      R('Pie · filete', M, 1200, CW, t.skin === 'swiss' ? 2 : 1.5, { fill: t.skin === 'swiss' ? t.ink : t.line, locked: true }),
      T('Pie · usuario', M, 1218, 500, 40, t.skin === 'swiss' ? '@POLYEDRO.DEV' : '@polyedro.dev', { fill: color, fontFamily: t.skin === 'archive' ? t.label : FONTS.mono, fontSize: 21, fontWeight: 600, charSpacing: t.skin === 'swiss' ? 120 : 0 }),
      ...(folio ? [T('Pie · folio', W - M - 200, 1218, 200, 40, folio, { fill: t.ink, fontFamily: FONTS.mono, fontSize: 21, fontWeight: 600, textAlign: 'right', textStyles: runs })] : [])];
  }

  /** Nodo de diagrama: caja + icono + número + etiqueta + detalle (todo anclado a la caja). */
  function node(t, o) {
    const { x, y, w, h, label, detail, num, hi } = o;
    const box = id('n'), els = [];
    const fill = hi ? (t.skin === 'blueprint' ? rgba(t.accent, 0.18) : t.skin === 'swiss' ? t.accent : t.accentSoft) : t.skin === 'blueprint' ? t.panel : t.skin === 'whiteboard' ? '#FFFFFF' : t.panel;
    const stroke = hi ? t.accent : t.skin === 'blueprint' ? t.line : t.skin === 'whiteboard' || t.skin === 'swiss' || t.skin === 'archive' ? t.ink : t.line;
    const ink = hi && t.skin === 'swiss' ? t.onAccent : t.ink, mut = hi && t.skin === 'swiss' ? t.onAccent : t.muted;
    const base = { stroke, strokeWidth: t.skin === 'whiteboard' ? 3.5 : t.skin === 'clay' ? 0 : 2, radius: { clay: 28, swiss: 0, blueprint: 4, whiteboard: 12, archive: 6 }[t.skin] ?? 18, fill };
    if (t.skin === 'clay') Object.assign(base, { shadow: { color: 'rgba(40,30,20,.16)', blur: 0, offsetX: 0, offsetY: 10 } }, { fill: hi ? t.accent : t.panel });
    else if (t.skin === 'default' || t.skin === 'ide') Object.assign(base, { shadowPreset: 'soft-card' });
    els.push(R(`Nodo · ${label}`, x, y, w, h, { id: box, ...base, rotation: t.skin === 'whiteboard' ? ((num ?? 1) % 2 ? -0.6 : 0.5) : 0 }));
    const clayInk = t.skin === 'clay' && hi ? t.onAccent : ink, clayMut = t.skin === 'clay' && hi ? t.onAccent : mut;
    const compact = h < 110, pad = h < 90 ? 14 : 24, isz = compact ? 44 : 56;
    let tx = x + pad;
    if (num !== undefined) {
      els.push(R(`Número ${num}`, x - 16, y - 16, 44, 44, { anchor: box, fill: hi ? t.accent : (t.skin === 'blueprint' ? t.bg : t.ink), radius: 22, stroke: t.skin === 'blueprint' ? t.line : undefined, strokeWidth: 2 }));
      els.push(T(`Número ${num} · texto`, x - 16, y - 16, 44, 44, String(num), { anchor: box, fill: hi ? t.onAccent : (t.skin === 'blueprint' ? t.ink : t.bg), fontFamily: FONTS.mono, fontSize: 21, fontWeight: 700, textAlign: 'center', valign: 'middle', noFit: true }));
    }
    if (w > 230) { els.push(S(`Icono · ${label}`, tx, y + (h - isz) / 2, isz, isz, icon(iconFor(label + ' ' + (detail ?? '')), hi && t.skin !== 'blueprint' && t.skin !== 'whiteboard' ? (t.skin === 'swiss' || t.skin === 'clay' ? t.onAccent : t.accent) : (t.skin === 'blueprint' ? t.ink : t.ink)), { anchor: box })); tx += isz + 18; }
    const tw = x + w - pad - tx, lf = t.skin === 'whiteboard' ? FONTS.hand : t.display;
    const ls = t.skin === 'whiteboard' ? (compact ? 38 : 44) : (compact ? 29 : 34);
    if (detail && h >= 76) {
      els.push(T(`Etiqueta · ${label}`, tx, y + pad - 4, tw, h * 0.46, label, { anchor: box, fill: clayInk, fontFamily: lf, fontSize: ls, fontWeight: 800, lineHeight: 1.05, valign: 'bottom' }));
      els.push(T(`Detalle · ${label}`, tx, y + h * 0.46 + pad - 4, tw, h * 0.54 - pad * 1.4, detail, { anchor: box, fill: clayMut, fontFamily: t.skin === 'whiteboard' ? FONTS.hand : t.body, fontSize: t.skin === 'whiteboard' ? ls * 0.74 : ls * 0.7, lineHeight: 1.15 }));
    } else els.push(T(`Etiqueta · ${label}`, tx, y, tw, h, label, { anchor: box, fill: clayInk, fontFamily: lf, fontSize: ls, fontWeight: 800, lineHeight: 1.05, valign: 'middle' }));
    return { box, els };
  }
  function arrow(t, from, to, hi, label, pos) {
    const color = hi ? t.accent : t.skin === 'blueprint' ? t.ink : t.ink;
    const out = [{ id: id('c'), type: 'line', name: `Flecha · ${label || 'conexión'}`, x: 0, y: 0, width: 0, height: 0, connector: { from, to }, stroke: color,
      strokeWidth: t.skin === 'clay' ? 6 : t.skin === 'whiteboard' ? 3.5 : 2.6, curve: t.skin === 'whiteboard' ? 16 : 0, dash: t.skin === 'blueprint' && !hi ? '7 6' : undefined, gap: 12 }];
    if (label && pos) {
      const w = Math.min(230, 26 + label.length * 13);
      if (t.skin === 'clay' || t.skin === 'ide' || t.skin === 'default') out.push(R(`Etiqueta flecha · fondo`, pos[0] - w / 2, pos[1] - 19, w, 38, { fill: t.skin === 'clay' ? t.ink : t.bg, radius: 19, stroke: t.skin === 'clay' ? undefined : t.line, strokeWidth: 1.5 }));
      out.push(T(`Etiqueta flecha · ${label}`, pos[0] - w / 2, pos[1] - 19, w, 38, label, { fill: t.skin === 'clay' ? t.bg : hi ? t.accent : t.muted, fontFamily: t.skin === 'whiteboard' ? FONTS.hand : t.body, fontSize: t.skin === 'whiteboard' ? 27 : 18, fontWeight: 700, textAlign: 'center', valign: 'middle',
        ...(t.skin === 'blueprint' || t.skin === 'swiss' || t.skin === 'archive' ? { fill: hi ? t.accent : t.ink, textBackgroundColor: undefined } : {}) }));
    }
    return out;
  }

  /* ───────── bloques comunes ───────── */
  function titleBlock(t, l, y = 168, size = 84, h = 196) {
    const display = t.skin === 'archive' ? { fontFamily: FONTS.serif, fontWeight: 600, charSpacing: -10 } : t.skin === 'clay' ? { fontFamily: FONTS.round, fontWeight: 800, charSpacing: -25 } : { fontFamily: FONTS.grotesk, fontWeight: 800, charSpacing: -38 };
    const keyStyle = t.skin === 'archive' ? { fill: t.accent, fontStyle: 'italic' } : t.skin === 'whiteboard' ? { fill: t.ink, textBackgroundColor: rgba(t.sticky, 0.95) } : { fill: t.accent };
    const els = [T('Titular', M, y, CW, h, l.titulo ?? '', { ...display, fill: t.ink, fontSize: size, lineHeight: 0.98, valign: 'bottom', textStyles: keyRun(l.titulo ?? '', l.palabra_clave, keyStyle) })];
    let bottom = y + h;
    if (l.subtitulo) { els.push(T('Subtítulo', M, bottom + 18, CW * 0.92, 84, l.subtitulo, { fill: t.muted, fontFamily: t.body, fontSize: 30, lineHeight: 1.28 })); bottom += 18 + 84; }
    return { els, bottom };
  }
  function kicker(t, text, y = 168) {
    if (t.skin === 'whiteboard') return [T('Antetítulo', M, y, CW, 44, text, { fill: t.accent, fontFamily: FONTS.hand, fontSize: 38, fontWeight: 700 })];
    if (t.skin === 'archive') return [T('Antetítulo', M, y, CW, 36, text.toUpperCase(), { fill: t.accent, fontFamily: t.label, fontSize: 22, charSpacing: 120 })];
    return [R('Antetítulo · marca', M, y + 9, 16, 16, { fill: t.accent, radius: t.skin === 'clay' ? 8 : 0 }),
      T('Antetítulo', M + 30, y, CW - 30, 34, text.toUpperCase(), { fill: t.skin === 'blueprint' ? t.accent : t.ink, fontFamily: FONTS.mono, fontSize: 21, fontWeight: 700, charSpacing: 160 })];
  }
  /** Ventana de editor con código real resaltado por runs + banda de líneas clave. */
  function codeWindow(t, x, y, w, code, maxH, logoSrc) {
    const lines = code.lineas ?? [], L = Math.max(...lines.map(s => s.length), 20);
    const fs = Math.min(30, (w - 116) / (L * 0.61), (maxH - 110) / (lines.length * 1.55));
    const lh = fs * 1.55, bodyH = lines.length * lh + 44, h = 64 + bodyH;
    const win = id('code'), c = t.code;
    const els = [R(`Código · ventana ${code.archivo ?? ''}`, x, y, w, h, { id: win, fill: c.bg, radius: 22, shadow: { color: 'rgba(10,10,20,.28)', blur: 50, offsetX: 0, offsetY: 24 } })];
    els.push(S('Código · botones', x + 26, y + 24, 64, 16, svgBox(64, 16, ['#FF5F57', '#FEBC2E', '#28C840'].map((k, i) => `<circle cx="${8 + i * 24}" cy="8" r="7" fill="${k}"/>`).join('')), { anchor: win }));
    els.push(R('Código · pestaña', x + 112, y + 12, Math.min(420, 60 + (code.archivo ?? '').length * 13), 52, { anchor: win, fill: mix(c.bg, '#FFFFFF', 0.08), radius: 10 }));
    els.push(T('Código · archivo', x + 132, y + 12, 400, 52, code.archivo ?? '', { anchor: win, fill: c.fg, fontFamily: FONTS.mono, fontSize: 20, valign: 'middle', noFit: true }));
    els.push(T('Código · lenguaje', x + w - 200, y + 12, 176, 52, code.lenguaje ?? '', { anchor: win, fill: c.gutter, fontFamily: FONTS.mono, fontSize: 17, textAlign: 'right', valign: 'middle', noFit: true }));
    if (logoSrc) els.push(I('Código · logo del lenguaje', x + w - 200 - 44 + 176 - Math.min(176, (code.lenguaje ?? '').length * 10.5) - 4, y + 20, 34, 34, logoSrc, { anchor: win }));
    const top = y + 64 + 22;
    for (const ln of code.resalta ?? []) if (ln >= 1 && ln <= lines.length)
      els.push(R(`Código · línea ${ln} resaltada`, x + 10, top + (ln - 1) * lh - 2, w - 20, lh + 2, { anchor: win, fill: c.band, radius: 6 }),
        R(`Código · marca línea ${ln}`, x + 10, top + (ln - 1) * lh - 2, 5, lh + 2, { anchor: win, fill: c.bar }));
    els.push(T('Código · números', x + 18, top, 46, lines.length * lh, lines.map((_, i) => i + 1).join('\n'), { anchor: win, fill: c.gutter, fontFamily: FONTS.mono, fontSize: fs, lineHeight: 1.55, textAlign: 'right', pre: true, noFit: true }));
    const { text, runs } = syntax(lines, code.lenguaje, c);
    els.push(T(`Código · ${code.lenguaje ?? ''}`, x + 84, top, w - 104, lines.length * lh + 4, text, { anchor: win, fill: c.fg, fontFamily: FONTS.mono, fontSize: fs, lineHeight: 1.55, pre: true, textStyles: runs, noFit: true }));
    const first = (code.resalta ?? [])[0];
    return { els, h, win, hiY: first ? top + (first - 1) * lh + lh / 2 : null };
  }
  function note(t, x, y, w, h, text, rot = -2) {
    if (t.skin === 'whiteboard' || t.skin === 'clay' || t.skin === 'archive') {
      const n = id('note'), col = t.skin === 'whiteboard' ? t.sticky : t.skin === 'archive' ? '#FBF3DC' : '#FFF3C4';
      return [R('Nota · papel', x, y, w, h, { id: n, fill: col, rotation: rot, shadowPreset: 'sticky-note' }),
        S('Nota · cinta', x + w / 2 - 50, y - 16, 100, 34, svgBox(100, 34, `<rect width="100" height="34" fill="#E9DDBE" opacity=".85"/>`), { anchor: n, rotation: rot + 3 }),
        T('Nota · texto', x + 24, y + 22, w - 48, h - 44, text, { anchor: n, rotation: rot, fill: '#2A2622', fontFamily: FONTS.hand, fontSize: 36, lineHeight: 1.1, valign: 'middle' })];
    }
    const n = id('note');
    return [R('Nota · tarjeta', x, y, w, h, { id: n, fill: t.skin === 'blueprint' ? 'transparent' : t.panel, stroke: t.skin === 'blueprint' ? t.line : t.accent, strokeWidth: 2.5, radius: t.skin === 'swiss' ? 0 : 18, ...(t.skin === 'blueprint' ? {} : { shadowPreset: 'soft-card' }) }),
      T('Nota · texto', x + 28, y + 18, w - 56, h - 36, text, { anchor: n, fill: t.ink, fontFamily: t.body, fontSize: 30, fontWeight: 600, lineHeight: 1.22, valign: 'middle' })];
  }
  /** Escenario detrás del recorte IA, distinto por piel. */
  function stage(t, x, y, s) {
    switch (t.skin) {
      case 'clay': return [R('Escenario · disco', x + s * 0.08, y + s * 0.62, s * 0.84, s * 0.3, { fill: mix(t.accent2 || t.accent, t.bg, 0.55), type: 'ellipse', locked: false })].map(e => ({ ...e, type: 'ellipse' }));
      case 'whiteboard': return [S('Escenario · círculo a mano', x - 20, y, s + 40, s, svgBox(s + 40, s, `<path d="M${s * 0.5} ${s * 0.08} C${s * 0.95} ${s * 0.02}, ${s + 30} ${s * 0.6}, ${s * 0.62} ${s * 0.93} C${s * 0.2} ${s * 1.05}, -10 ${s * 0.55}, ${s * 0.25} ${s * 0.2}" fill="none" stroke="${t.accent}" stroke-width="5" stroke-linecap="round"/>`))];
      case 'swiss': return [R('Escenario · bloque de acento', x + s * 0.18, y + s * 0.12, s * 0.82, s * 0.82, { fill: t.accent })];
      case 'archive': return [R('Escenario · ficha', x, y + s * 0.04, s * 0.96, s * 0.9, { fill: t.panel, rotation: 3, shadowPreset: 'sticky-note' })];
      case 'blueprint': return [];
      default: return [{ ...R('Escenario · círculo', x + s * 0.1, y + s * 0.1, s * 0.86, s * 0.86, { fill: mix(t.accent, t.bg, 0.8) }), type: 'circle' }];
    }
  }
  /** Ilustración técnica a línea (blueprint) cuando no hay recorte IA. */
  function lineArt(t, x, y, s, k) {
    return S(`Ilustración · ${k}`, x, y, s, s, svgBox(48, 48, `<g fill="none" stroke="${t.ink}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] ?? ICONS.globe}</g><circle cx="24" cy="24" r="22.5" fill="none" stroke="${t.accent}" stroke-width=".5" stroke-dasharray="1.5 1.5"/>`));
  }

  /** Logos oficiales (SVG de la marca) sobre tarjeta para que se lean en cualquier piel. */
  function officialLogos(t, x, y, s, list, o = {}) {
    if (!list?.length) return [];
    const dark = lum(t.bg) < 0.3, n = list.length, gap = s * 0.08;
    const cs = n === 1 ? s : (s - gap * (n - 1)) / n;
    return list.flatMap((src, k) => {
      const name = src.split('/').pop().replace(/-(original|plain).*$/, '');
      const cx = o.row === false ? x : x + k * (cs + gap), cy = o.row === false ? y + k * (cs + gap) : y;
      const card = R(`Logo oficial · ${name} · tarjeta`, cx, cy, cs, cs, { fill: dark || o.card ? '#FFFFFF' : mix(t.bg, '#FFFFFF', 0.6), radius: t.skin === 'swiss' ? 0 : cs * 0.18, shadowPreset: 'soft-card', rotation: o.rot ? (k % 2 ? -o.rot : o.rot) : 0 });
      return [card, I(`Logo oficial · ${name}`, cx + cs * 0.17, cy + cs * 0.17, cs * 0.66, cs * 0.66, src, { anchor: card.id, rotation: card.rotation })];
    });
  }
  /** Logo de la lámina: si el título nombra una de las marcas de la pieza, solo esa. */
  const logosFor = (c, l) => { const all = c._logos ?? []; const hit = all.filter(src => new RegExp(`\\b${src.split('/').pop().replace(/js-.*|-(original|plain).*$/, '')}\\b`, 'i').test(l.titulo ?? '')); return hit.length ? hit : all; };

  /* ───────── recetas por tipo ───────── */
  function layoutGraph(l, area, t) {
    const nodes = l.nodos ?? [], edges = (l.flechas ?? []).filter(f => nodes.some(n => n.id === f.de) && nodes.some(n => n.id === f.a));
    const n = nodes.length; if (!n) return [];
    // Nivel = distancia BFS desde las raíces (sin re-asignar: aguanta ciclos).
    const lvl = {}, indeg = Object.fromEntries(nodes.map(x => [x.id, 0]));
    edges.forEach(e => indeg[e.a]++);
    const roots = nodes.filter(x => !indeg[x.id]); const q = (roots.length ? roots : [nodes[0]]).map(x => (lvl[x.id] = 0, x.id));
    while (q.length) { const u = q.shift(); for (const e of edges.filter(e => e.de === u)) if (lvl[e.a] === undefined) { lvl[e.a] = lvl[u] + 1; q.push(e.a); } }
    nodes.forEach((x, i) => lvl[x.id] ??= i);
    let rows = []; nodes.forEach(x => (rows[lvl[x.id]] ??= []).push(x)); rows = rows.filter(Boolean);
    const linear = rows.every(r => r.length === 1);
    if (linear && n > 5) rows = Array.from({ length: Math.ceil(n / 2) }, (_, r) => { const pair = nodes.slice(r * 2, r * 2 + 2); return r % 2 ? pair.reverse() : pair; });
    else if (rows.some(r => r.length > 3)) rows = rows.flatMap(r => Array.from({ length: Math.ceil(r.length / 3) }, (_, i) => r.slice(i * 3, i * 3 + 3)));
    const conns = edges.length ? edges : nodes.slice(1).map((x, k) => ({ de: nodes[k].id, a: x.id }));
    const rowOf = Object.fromEntries(rows.flatMap((r, ri) => r.map(x => [x.id, ri])));
    // Con flechas que saltan filas por el lateral, los nodos dejan sitio a la derecha.
    const sideSkips = conns.some(e => Math.abs(rowOf[e.de] - rowOf[e.a]) >= 2 && rows[rowOf[e.de]]?.length === 1 && rows[rowOf[e.a]]?.length === 1);
    const dense = conns.length >= nodes.length + (nodes.length > 5 ? 1 : 0) && !conns.every(e => !conns.some(f => f.de === e.a && f.a === e.de)) || conns.length > nodes.length + 1;
    const busy = nodes.some(x => conns.filter(e => e.de === x.id || e.a === x.id).length >= 4);
    const hLabels = !(dense || busy) && conns.some(e => e.label && rowOf[e.de] === rowOf[e.a]);
    const hasBack = conns.some(e => conns.some(f => f.de === e.a && f.a === e.de));
    const gapY = hasBack ? 76 : rows.length > 4 ? 40 : 64, gapX = hLabels ? 150 : 56;
    const rh = Math.min(rows.length > 4 ? 140 : 180, (area.h - gapY * (rows.length - 1)) / rows.length);
    const degree = Object.fromEntries(nodes.map(x => [x.id, conns.filter(e => e.de === x.id || e.a === x.id).length]));
    const hiId = [...nodes].sort((a, b) => degree[b.id] - degree[a.id])[0].id;
    const boxes = {}, els = [];
    const totalH = rows.length * rh + (rows.length - 1) * gapY, y0 = area.y + Math.max(0, (area.h - totalH) / 2);
    rows.forEach((r, ri) => {
      const cols = r.length, nw = linear && n <= 5 ? Math.min(area.w * (sideSkips ? 0.66 : 0.78), 720) : (area.w - gapX * (cols - 1)) / cols;
      const x0 = area.x + (area.w - (nw * cols + gapX * (cols - 1))) / 2 - (sideSkips && cols === 1 ? 70 : 0);
      r.forEach((nd, ci) => {
        const o = node(t, { x: x0 + ci * (nw + gapX), y: y0 + ri * (rh + gapY), w: nw, h: rh, label: nd.label, detail: nd.detalle, num: l.tipo === 'flujo' ? nodes.indexOf(nd) + 1 : undefined, hi: nd.id === hiId });
        boxes[nd.id] = o.els[0]; els.push(...o.els);
      });
    });
    const inN = id => conns.filter(e => e.a === id).length, outN = id => conns.filter(e => e.de === id).length;
    for (const e of conns) {
      const a = boxes[e.de], b = boxes[e.a]; if (!a || !b) continue;
      const back = conns.some(f => f.de === e.a && f.a === e.de), off = back ? 16 : 0;
      const ac = [a.x + a.width / 2, a.y + a.height / 2], bc = [b.x + b.width / 2, b.y + b.height / 2];
      const k = inN(e.a) > 1 ? 0.35 : outN(e.de) > 1 ? 0.65 : 0.5;
      let pos = null;
      if (e.label && !dense && !busy) {
        const dx = bc[0] - ac[0], dy = bc[1] - ac[1], len = Math.hypot(dx, dy) || 1, px = -dy / len, py = dx / len;
        const sameRow = Math.abs(dy) < 4, vertical = Math.abs(dx) < 4;
        pos = sameRow ? [ac[0] + dx / 2, ac[1] - 34 + (back ? (dx > 0 ? -18 : 52) : 0)]
          : vertical ? [ac[0] + dx * k + (back ? (dy > 0 ? 150 : -150) : 150), ac[1] + dy / 2]
          : [ac[0] + dx / 2 + (outN(e.de) > 1 ? 1 : -1) * Math.sign(dx) * Math.min(110, Math.abs(dx) / 2.4), ac[1] + dy / 2];
      }
      const skip = Math.abs((rowOf[e.de] ?? 0) - (rowOf[e.a] ?? 0)) >= 2 && Math.abs(ac[0] - bc[0]) < 4;
      if (skip && pos) pos = [Math.min(W - M - 70, Math.max(a.x + a.width, b.x + b.width) + 46 + 84), (ac[1] + bc[1]) / 2];
      els.push(...arrow(t, a.id, b.id, e.de === hiId || e.a === hiId, e.label, pos).map(x => x.connector ? { ...x, offset: skip ? 0 : off, ...(skip ? { route: 'side' } : {}) } : x));
    }
    return els;
  }

  function compose(c, i, img) {
    uid = 0;
    const single = c._formato === 'individual', total = single ? 1 : c.laminas.length;
    const l = c.laminas[i], skin = c._skin, t = theme(c.paleta, skin);
    const els = [...backdrop(t, c, i), ...header(t, c)];
    const top = 168, bottom = 1168;
    switch (l.tipo) {
      case 'portada': {
        els.push(...kicker(t, c.kicker, 196));
        const tb = titleBlock(t, l, 250, 112, 340); els.push(...tb.els);
        const s = 560, x = W - M - s + 40, y = bottom - s + 40;
        const lg = c._logos ?? [];
        if (lg.length === 1) { const ls = 420, lx = W - M - ls, ly = bottom - ls - 40; els.push(...stage(t, lx - 40, ly - 40, ls + 80), ...officialLogos(t, lx, ly, ls, lg, { rot: 4 })); }
        else if (lg.length) { const ls = Math.min(CW - 40, lg.length * 250 + (lg.length - 1) * 24), cs = (ls - ls * 0.08 * (lg.length - 1)) / lg.length; els.push(...officialLogos(t, W - M - ls, bottom - cs - 60, ls, lg, { rot: 4 })); }
        else if (img) els.push(...stage(t, x, y, s), I('Recorte IA · objeto', x, y, s, s, img, { shadowPreset: 'studio-cutout', rotation: t.skin === 'archive' ? 3 : 0 }));
        else els.push(lineArt(t, x + 60, y + 20, s - 120, iconFor(c.tema)));
        if (t.skin === 'whiteboard') els.push(...note(t, M, 900, 330, 190, c.kicker, -3));
        break;
      }
      case 'codigo': {
        const tb = titleBlock(t, l, top, 80, 190); els.push(...tb.els);
        const noteH = l.codigo?.nota ? 150 : 0, y = tb.bottom + 40;
        const lang = (l.codigo?.lenguaje ?? '').toLowerCase(), cl = (c._logos ?? []).find(src => lang && src.includes(lang.split(/[\s·]/)[0])) ?? logosFor(c, l)[0];
        const cw = codeWindow(t, M - 8, y, CW + 16, l.codigo ?? {}, bottom - y - noteH - 40, (c._logos ?? []).length ? cl : null); els.push(...cw.els);
        if (l.codigo?.nota) {
          const ny = y + cw.h + 44, nw = t.skin === 'whiteboard' ? 560 : CW * 0.82, nx = t.skin === 'whiteboard' ? W - M - nw : M + 40;
          els.push(...note(t, nx, ny, nw, Math.min(noteH, bottom - ny + 30), l.codigo.nota, t.skin === 'whiteboard' ? 2 : 0));
          if (cw.hiY) els.push(S('Nota · conector', M + 60, y + cw.h - 4, 4, 48, svgBox(4, 48, `<line x1="2" y1="0" x2="2" y2="48" stroke="${t.accent}" stroke-width="4"/>`)));
        }
        break;
      }
      case 'arquitectura': case 'flujo': {
        const tb = titleBlock(t, l, top, 80, 190); els.push(...tb.els);
        els.push(...layoutGraph(l, { x: M + 10, y: tb.bottom + 50, w: CW - 20, h: bottom - tb.bottom - 70 }, t));
        break;
      }
      case 'estructura': {
        const tb = titleBlock(t, l, top, 80, 190); els.push(...tb.els);
        const lines = l.arbol ?? [], y = tb.bottom + 40, fs = Math.min(30, (bottom - y - 80) / (lines.length * 1.6));
        const cardW = l.items?.length ? CW * 0.62 : CW, card = id('tree');
        els.push(R('Árbol · tarjeta', M, y, cardW, lines.length * fs * 1.6 + 70, { id: card, fill: t.code.bg, radius: 22, shadow: { color: 'rgba(10,10,20,.25)', blur: 44, offsetX: 0, offsetY: 20 } }));
        const text = lines.map(s => { const d = s.match(/^\s*/)[0].length / 2, name = s.trim(); return `${'  '.repeat(d)}${name.endsWith('/') ? '▸ ' : '· '}${name}`; }).join('\n');
        const runs = []; let off = 0;
        for (const s of text.split('\n')) { const a = Array.from(s); const k = a.findIndex(ch => ch === '▸' || ch === '·'); if (k >= 0) runs.push({ start: off + k, end: off + a.length, style: { fill: a[k] === '▸' ? t.code.kw : t.code.fg, fontWeight: a[k] === '▸' ? 700 : 400 } }); off += a.length; }
        els.push(T('Árbol · carpetas', M + 34, y + 35, cardW - 60, lines.length * fs * 1.6, text, { anchor: card, fill: t.code.fg, fontFamily: FONTS.mono, fontSize: fs, lineHeight: 1.6, pre: true, textStyles: runs, noFit: true }));
        (l.items ?? []).slice(0, 3).forEach((it, k) => els.push(...note(t, M + cardW + 30, y + k * 200, CW - cardW - 30, 170, `${it.t}: ${it.d}`, k % 2 ? 2 : -2)));
        break;
      }
      case 'comparativa': {
        const tb = titleBlock(t, l, top, 80, 190); els.push(...tb.els);
        const y = tb.bottom + 50, cw = (CW - 50) / 2, rows = Math.max(l.a_items?.length ?? 0, l.b_items?.length ?? 0), ch = Math.min(bottom - y, 190 + rows * 120);
        [['A', l.a, l.a_items], ['B', l.b, l.b_items]].forEach(([k, title, items], j) => {
          const x = M + j * (cw + 50), hi = j === 1, card = id('col');
          els.push(R(`Columna ${k} · tarjeta`, x, y, cw, ch, { id: card, fill: hi ? t.accentSoft : t.panel, stroke: hi ? t.accent : (t.skin === 'blueprint' || t.skin === 'swiss' ? t.ink : t.line), strokeWidth: hi ? 3 : 2, radius: t.skin === 'swiss' ? 0 : 24, ...(t.skin === 'ide' || t.skin === 'clay' ? { shadowPreset: 'soft-card' } : {}) }));
          els.push(T(`Columna ${k} · letra`, x + 30, y + 22, 80, 96, k, { anchor: card, fill: hi ? t.accent : t.ink, fontFamily: t.display, fontSize: 84, fontWeight: 800, noFit: true }));
          els.push(T(`Columna ${k} · título`, x + 30, y + 120, cw - 60, 76, title ?? '', { anchor: card, fill: hi ? t.accent : t.ink, fontFamily: t.skin === 'whiteboard' ? FONTS.hand : t.display, fontSize: t.skin === 'whiteboard' ? 44 : 36, fontWeight: 800, lineHeight: 1.02 }));
          (items ?? []).forEach((it, r) => {
            const ry = y + 210 + r * 120;
            els.push(R(`Columna ${k} · separador ${r + 1}`, x + 30, ry - 14, cw - 60, 1.5, { anchor: card, fill: hi ? rgba(t.accent, 0.45) : (t.skin === 'blueprint' ? rgba('#FFFFFF', 0.3) : t.line) }));
            els.push(T(`Columna ${k} · fila ${r + 1}`, x + 30, ry, cw - 60, 92, it, { anchor: card, fill: t.ink, fontFamily: t.skin === 'whiteboard' ? FONTS.hand : t.body, fontSize: t.skin === 'whiteboard' ? 40 : 32, lineHeight: 1.18 }));
          });
        });
        els.push({ ...R('Insignia vs', W / 2 - 38, y + ch / 2 - 38, 76, 76, { fill: t.accent }), type: 'circle' }, T('Insignia vs · texto', W / 2 - 38, y + ch / 2 - 38, 76, 76, 'vs', { fill: t.onAccent, fontFamily: t.display, fontSize: 28, fontWeight: 800, textAlign: 'center', valign: 'middle', noFit: true }));
        break;
      }
      case 'dato': {
        els.push(T('Dato · etiqueta', M, top + 30, CW, 50, l.etiqueta ?? '', { fill: t.muted, fontFamily: t.body, fontSize: 32, fontWeight: 600 }));
        els.push(T('Dato · cifra', M - 8, top + 90, CW + 16, 300, l.valor ?? '', { fill: t.accent, fontFamily: t.skin === 'archive' ? FONTS.serif : FONTS.grotesk, fontSize: 240, fontWeight: 800, charSpacing: -50, lineHeight: 1, valign: 'middle' }));
        els.push(R('Dato · divisor', M, top + 420, CW * 0.6, 3, { fill: t.ink }));
        const tb = titleBlock(t, { ...l, subtitulo: null }, top + 450, 70, 170); els.push(...tb.els);
        if (img) tb.els[0].width = CW - 400;
        els.push(T('Dato · fuente', M, tb.bottom + 20, CW * 0.6, 40, `Fuente · ${l.fuente ?? ''}`, { fill: t.muted, fontFamily: FONTS.mono, fontSize: 19 }));
        const dl = logosFor(c, l);
        if (c._logos?.length) els.push(...officialLogos(t, W - M - 300, bottom - 320, 300, dl.slice(0, 1), { rot: 5 }));
        else if (img) { const s = 430; els.push(...stage(t, W - M - s + 30, bottom - s + 20, s), I('Recorte IA · objeto', W - M - s + 30, bottom - s + 20, s, s, img, { shadowPreset: 'studio-cutout' })); }
        break;
      }
      case 'chuleta': {
        const tb = titleBlock(t, l, top, single ? 86 : 80, 190); els.push(...tb.els);
        if ((img || c._logos?.length) && single) tb.els[0].width = CW - 270;
        const items = l.items ?? [], cols = 2, rows = Math.ceil(items.length / cols), y = tb.bottom + 44, gap = 22;
        const cw = (CW - gap) / cols, ch = Math.min(300, (bottom - y - gap * (rows - 1)) / rows), hiK = items.length > 4 ? 5 : 1;
        items.forEach((it, k) => {
          const x = M + (k % cols) * (cw + gap), yy = y + Math.floor(k / cols) * (ch + gap), hi = k === hiK, cell = id('cell');
          els.push(R(`Celda · ${it.t}`, x, yy, cw, ch, { id: cell, fill: hi ? t.accent : (t.skin === 'blueprint' ? t.panel : t.skin === 'archive' ? t.panel : mix(t.accent, t.bg, k % 2 ? 0.94 : 0.9)), stroke: t.skin === 'blueprint' || t.skin === 'swiss' ? (hi ? t.accent : t.ink) : undefined, strokeWidth: 2, radius: t.skin === 'swiss' ? 0 : 18 }));
          els.push(T(`Celda · ${it.t} · término`, x + 26, yy + 18, cw - 52, ch * 0.42, it.t, { anchor: cell, fill: hi ? t.onAccent : t.ink, fontFamily: t.skin === 'archive' ? FONTS.serif : t.display, fontSize: 42, fontWeight: 800, lineHeight: 1.02, valign: 'bottom' }));
          els.push(T(`Celda · ${it.t} · significado`, x + 26, yy + ch * 0.42 + 26, cw - 52, ch * 0.58 - 40, it.d, { anchor: cell, fill: hi ? t.onAccent : t.muted, fontFamily: t.skin === 'archive' ? FONTS.type : t.body, fontSize: 28, lineHeight: 1.22 }));
        });
        if (single && c._logos?.length) els.push(...officialLogos(t, W - M - 210, 150, 210, c._logos.slice(0, 1), { rot: 5 }));
        else if (img && single) els.push(I('Recorte IA · objeto', W - M - 250, 150, 250, 250, img, { shadowPreset: 'studio-cutout', rotation: 6 }));
        break;
      }
      case 'cierre': {
        if (c._logos?.length) { const lg = c._logos, ls = lg.length === 1 ? 300 : 380 + (lg.length - 2) * 120; els.push(...officialLogos(t, W / 2 - ls / 2, top + 40 + (lg.length > 1 ? 300 - ls / lg.length : 0) / 2, ls, lg, { rot: 4 })); }
        else if (img) { const s = 380; els.push(...stage(t, W / 2 - s / 2, top + 20, s), I('Recorte IA · objeto', W / 2 - s / 2, top + 20, s, s, img, { shadowPreset: 'studio-cutout' })); }
        else els.push(lineArt(t, W / 2 - 150, top + 40, 300, iconFor(c.tema)));
        els.push(T('Titular', M, top + 430, CW, 230, l.titulo ?? '', { fill: t.ink, fontFamily: t.skin === 'clay' ? FONTS.round : t.skin === 'archive' ? FONTS.serif : FONTS.grotesk, fontSize: 92, fontWeight: 800, charSpacing: -35, lineHeight: 0.98, textAlign: 'center', valign: 'bottom', textStyles: keyRun(l.titulo ?? '', l.palabra_clave, { fill: t.accent }) }));
        if (l.subtitulo) els.push(T('Subtítulo', M + 40, top + 685, CW - 80, 96, l.subtitulo, { fill: t.muted, fontFamily: t.body, fontSize: 29, lineHeight: 1.28, textAlign: 'center' }));
        const bw = 420, by = top + 820, btn = id('btn');
        els.push(R('Botón · fondo', W / 2 - bw / 2, by, bw, 92, { id: btn, fill: t.accent, radius: 46, ...(t.skin === 'swiss' ? { radius: 0 } : {}) }));
        els.push(S('Botón · icono', W / 2 - bw / 2 + 44, by + 27, 38, 38, icon('tag', t.onAccent, 3.2), { anchor: btn }));
        els.push(T('Botón · texto', W / 2 - bw / 2 + 96, by, bw - 130, 92, l.boton || 'Guárdalo', { anchor: btn, fill: t.onAccent, fontFamily: t.body, fontSize: 32, fontWeight: 800, valign: 'middle', textAlign: 'center' }));
        break;
      }
    }
    els.push(...footer(t, i, total));
    return { version: 1, width: W, height: H, background: t.bg, elements: els.filter(Boolean), meta: { skin, tipo: l.tipo, theme: t } };
  }

  window.PolyTech = { compose, theme, syntax, SKINS: ['ide', 'blueprint', 'whiteboard', 'swiss', 'clay', 'archive'] };
})();
