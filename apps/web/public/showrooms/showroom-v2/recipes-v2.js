// Polyedro · Recetas v2 + pieles.
// renderSlide(recipeId, content, images, index, skin) → HTML de una lámina 1080×1350.
// Receta = composición del contenido. Piel = escenario: fondo, textura, cabecera, pie,
// decoración y voz tipográfica del titular (ver design-lab/showroom-v2/REGLAS-COMPOSICION.md).
(function () {
  const W = 1080, H = 1350, M = 88, T = 96, CW = W - 2 * M;

  // ───────────────────────── color ─────────────────────────
  const rgb = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = h => rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
  const alpha = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  function ensure(fg, bg, min) {
    if (contrast(fg, bg) >= min) return fg;
    const target = lum(bg) > 0.18 ? '#000000' : '#FFFFFF';
    for (let t = 0.04; t <= 1; t += 0.04) { const c = mix(fg, target, t); if (contrast(c, bg) >= min) return c; }
    return target;
  }
  function surface(color, candidates, min = 4.5) {
    let bg = color;
    for (let i = 0; i < 20; i++) {
      const best = candidates.map(c => [c, contrast(c, bg)]).sort((a, b) => b[1] - a[1])[0];
      if (best[1] >= min) return { bg, fg: best[0] };
      bg = mix(bg, lum(best[0]) > 0.5 ? '#000000' : '#FFFFFF', 0.06);
    }
    return { bg, fg: lum(bg) > 0.18 ? '#111111' : '#FFFFFF' };
  }

  // ───────────────────────── pieles ─────────────────────────
  const FONTSETS = {
    editorial: { disp: "'Fraunces', serif", dw: 600, dt: '-0.025em', text: "'Manrope', sans-serif", lh: 0.98 },
    grotesk: { disp: "'Inter Tight', sans-serif", dw: 800, dt: '-0.045em', text: "'Inter Tight', sans-serif", lh: 0.95 },
    rounded: { disp: "'Bricolage Grotesque', sans-serif", dw: 800, dt: '-0.035em', text: "'Manrope', sans-serif", lh: 0.96 },
    condensed: { disp: "'Anton', sans-serif", dw: 400, dt: '0em', text: "'Manrope', sans-serif", lh: 1.0, upper: true },
  };
  const SKINS = [
    { id: 'editorial', label: 'Editorial' },
    { id: 'soft', label: 'Soft tech' },
    { id: 'bold', label: 'Bold lowercase' },
    { id: 'poster', label: 'Póster plano' },
    { id: 'swiss', label: 'Suizo principio' },
  ];

  /** Colores crudos de cada piel a partir de la paleta del tema. */
  function rawColors(p, skin, n) {
    const light = lum(p.background) > 0.5;
    switch (skin) {
      case 'soft': return { bg: mix(p.accent, '#F5F4F1', 0.93), ink: lum(p.ink) < 0.1 ? p.ink : '#17161C', muted: '#5E5B66', accent: p.accent, accent2: p.accent2 || p.accent, panel: '#FFFFFF' };
      case 'bold': {
        const cream = light ? p.background : '#F8F4EC', dark = lum(p.ink) < 0.06 ? p.ink : '#22211F';
        return n % 2 === 0
          ? { bg: dark, ink: cream, muted: mix(cream, dark, 0.35), accent: p.accent, accent2: p.accent2 || p.accent, panel: mix(dark, cream, 0.08) }
          : { bg: cream, ink: dark, muted: mix(dark, cream, 0.38), accent: p.accent, accent2: p.accent2 || p.accent, panel: mix(cream, dark, 0.06) };
      }
      case 'poster': {
        const s = surface(p.accent, ['#141414', '#FFFFFF'], 7);
        return { bg: s.bg, ink: s.fg, muted: mix(s.fg, s.bg, 0.22), accent: lum(s.fg) < 0.5 ? '#FFFFFF' : '#141414', accent2: p.accent2 || '#FFFFFF', panel: mix(s.bg, '#FFFFFF', 0.86) };
      }
      case 'swiss': return { bg: '#FAFAF8', ink: '#111111', muted: '#575757', accent: p.accent, accent2: mix(p.accent, '#FFFFFF', 0.82), panel: '#F0EFEC' };
      default: return { bg: p.background, ink: p.ink, muted: p.muted, accent: p.accent, accent2: p.accent2 || p.accent, panel: p.panel };
    }
  }

  function fontsFor(skin, c) {
    switch (skin) {
      case 'soft': return { disp: "'Plus Jakarta Sans', sans-serif", dw: 800, dt: '-0.035em', text: "'Plus Jakarta Sans', sans-serif", lh: 1.0, alt: "'Italiana', serif" };
      case 'bold': return { disp: "'Inter Tight', sans-serif", dw: 700, dt: '-0.062em', text: "'Inter Tight', sans-serif", lh: 0.86, lower: true };
      case 'poster': return { disp: "'Archivo Black', sans-serif", dw: 400, dt: '-0.02em', text: "'Manrope', sans-serif", lh: 0.92, upper: true };
      case 'swiss': return { disp: "'Oswald', sans-serif", dw: 600, dt: '-0.005em', text: "'Inter Tight', sans-serif", lh: 0.98, upper: true };
      default: {
        const k = (c.fuentes || '').split(' ')[0];
        return { ...(FONTSETS[k] || FONTSETS.editorial), italicKey: !FONTSETS[k] || k === 'editorial' };
      }
    }
  }

  function theme(c, skin = 'editorial', n = 1) {
    const r = rawColors(c.paleta, skin, n);
    const bg = r.bg, dark = lum(bg) < 0.18;
    const ink = ensure(r.ink, bg, 7);
    const muted = ensure(r.muted, bg, 4.6);
    const accentText = ensure(r.accent, bg, 4.6), accentBig = ensure(r.accent, bg, 3.1);
    const panel = contrast(r.panel, bg) < 1.06 ? mix(bg, ink, 0.06) : r.panel;
    const acc = surface(skin === 'poster' ? '#141414' : r.accent, [ink, bg, '#FFFFFF', '#111111']);
    const acc2 = surface(r.accent2, [ink, bg, '#FFFFFF', '#111111']);
    const invBg = skin === 'poster' ? '#141414' : ink;
    const inv = { bg: invBg, fg: ensure(bg, invBg, 7) };
    inv.muted = ensure(mix(inv.fg, inv.bg, 0.32), inv.bg, 4.6);
    inv.accent = ensure(skin === 'poster' ? bg : (contrast(r.accent2, invBg) > contrast(r.accent, invBg) ? r.accent2 : r.accent), invBg, 3.2);
    return { skin, n, bg, dark, ink, muted, accentText, accentBig, panel, panelInk: ensure(ink, panel, 7), panelMuted: ensure(muted, panel, 4.6),
      acc, acc2, inv, line: alpha(ink, 0.16), f: fontsFor(skin, c), brandAccent: c.paleta.accent,
      mono: "'Space Mono', monospace", hand: "'Caveat', cursive", quote: "'Instrument Serif', serif" };
  }
  /** Variante del tema para un bloque de fondo distinto (invertido, foto, acento). */
  const over = (t, o) => ({ ...t, ...o, dark: lum(o.bg || t.bg) < 0.18 });

  // ───────────────────────── texto ─────────────────────────
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nb = s => s.replace(/(\d) (%|°C|g|h|min|km|m|€|años|días)\b/g, '$1 $2');
  const lastWord = s => (String(s).replace(/[¿?¡!.,:;«»]/g, '').trim().split(/\s+/).filter(w => w.length > 3).pop() || '');

  const box = (x, y, w, h, style, html, z = 2) =>
    `<div data-fit${/valign:(\w+);/.test(style) ? ` data-valign="${style.match(/valign:(\w+);/)[1]}"` : ''} style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;z-index:${z};overflow:hidden;${style}">${html}</div>`;
  const disp = (t, size, color, extra = '') =>
    `font-family:${t.f.disp};font-weight:${t.f.dw};font-size:${size}px;line-height:${t.f.lh};letter-spacing:${t.f.dt};color:${color};${t.f.upper ? 'text-transform:uppercase;' : ''}${t.f.lower ? 'text-transform:lowercase;' : ''}text-wrap:balance;${extra}`;
  const body = (t, size, color, w = 400, extra = '') => `font-family:${t.f.text};font-weight:${w};font-size:${size}px;line-height:1.36;color:${color};text-wrap:pretty;${extra}`;
  const monoS = (t, size, color, extra = '') => `font-family:${t.mono};font-weight:700;font-size:${size}px;line-height:1.2;letter-spacing:.14em;text-transform:uppercase;color:${color};${extra}`;

  /** Envuelve la palabra clave con la "segunda voz" de la piel; en bold/poster/swiss el punto final va en acento. */
  function voice(text, word, t, color) {
    let safe = nb(esc(text));
    const ac = color || t.accentBig;
    if (t.skin === 'bold' || t.skin === 'poster' || t.skin === 'swiss') {
      if (/[.]$/.test(safe)) safe = safe.slice(0, -1) + `<span style="color:${ac}">.</span>`;
      else if (t.skin === 'bold' && !/[?!…:»]$/.test(safe)) safe += `<span style="color:${ac}">.</span>`;
    }
    if (!word) return safe;
    const w0 = nb(esc(word)), i = safe.toLowerCase().indexOf(w0.toLowerCase());
    if (i < 0) return safe;
    const w = safe.slice(i, i + w0.length);
    let span;
    switch (t.skin) {
      case 'soft': span = `<span style="font-family:${t.f.alt};font-weight:400;letter-spacing:0;font-size:1.14em;color:${ac}">${w}</span>`; break;
      case 'bold': case 'swiss': case 'poster': span = `<span style="color:${ac}">${w}</span>`; break;
      default:
        span = t.f.italicKey
          ? `<em style="font-style:italic;color:${ac};font-weight:${Math.max(400, t.f.dw - 100)}">${w}</em>`
          : contrast(t.ink, t.acc2.bg) >= 4.5
            ? `<span style="background:linear-gradient(transparent 58%, ${t.acc2.bg} 58%, ${t.acc2.bg} 92%, transparent 92%);padding:0 .06em">${w}</span>`
            : `<span style="background:linear-gradient(transparent 86%, ${t.acc2.bg} 86%, ${t.acc2.bg} 98%, transparent 98%);padding:0 .02em">${w}</span>`;
    }
    return safe.slice(0, i) + span + safe.slice(i + w0.length);
  }
  /** Titular con la voz de la piel. En pieles de "dos voces" la clave es automática (última palabra fuerte). */
  function title(t, x, y, w, h, size, text, word, opts = {}) {
    const auto = t.skin === 'editorial' ? word : (word || lastWord(text));
    const scale = { bold: 1.12, poster: 0.9, swiss: 1.12 }[t.skin] || 1;
    return box(x, y, w, h, (opts.valign ? `valign:${opts.valign};` : '') + disp(t, Math.round(size * scale), opts.color || t.ink, opts.align ? `text-align:${opts.align};` : ''), voice(text, auto, t, opts.accent), opts.z || 2);
  }
  const secTitle = (t, text, h = 200, size = 80, y = 150) => title(t, M, y, CW, h, size, text);

  function kicker(t, txt, x = M, y = T, color) {
    const c = color || t.accentText;
    switch (t.skin) {
      case 'soft': return `<div style="position:absolute;left:${x}px;top:${y - 6}px;padding:9px 18px;border-radius:999px;border:2px solid ${alpha(c, 0.5)};z-index:3;font:700 20px/1 ${t.f.text};letter-spacing:.06em;text-transform:uppercase;color:${c}">${esc(txt)}</div>`;
      case 'bold': return `<div style="position:absolute;left:${x}px;top:${y - 18}px;z-index:3;display:flex;align-items:center;gap:22px;font:italic 400 46px/1 ${t.quote};color:${c}">${esc(String(txt).toLowerCase())}<span style="display:inline-flex;gap:8px">${[0, 1, 2].map(i => `<i style="width:12px;height:12px;border-radius:50%;background:${i === 1 ? t.accentBig : t.ink};display:inline-block"></i>`).join('')}</span></div>`;
      case 'poster': return `<div style="position:absolute;left:${x}px;top:${y - 8}px;z-index:3;font:400 34px/1 'Archivo Black',sans-serif;text-transform:uppercase;letter-spacing:.01em;color:${t.accentBig}">${esc(txt)}</div>`;
      case 'swiss': { const parts = String(txt).toUpperCase().split(' '); const last = parts.pop(); return `<div style="position:absolute;left:${x}px;top:${y}px;z-index:3;font:600 22px/1 'Inter Tight',sans-serif;letter-spacing:.32em;color:${t.ink}">${esc(parts.join(' '))} <span style="color:${c}">${esc(last)}</span></div>`; }
      default: return `<div style="position:absolute;left:${x}px;top:${y}px;display:flex;align-items:center;gap:14px;z-index:3;${monoS(t, 22, c)}"><span style="width:14px;height:14px;background:${color || t.accentBig};display:inline-block"></span>${esc(txt)}</div>`;
    }
  }

  // ───────────────────────── escenario ─────────────────────────
  const noise = (freq, a) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${a} 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`)}")`;
  const GRAIN = noise(0.85, 0.55), FIBER = noise(0.012, 0.35);
  const sparkle = (x, y, s, c, rot = 0, z = 3) => `<svg style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;transform:rotate(${rot}deg);z-index:${z}" viewBox="0 0 40 40"><path d="M20 0 C21.5 13 27 18.5 40 20 C27 21.5 21.5 27 20 40 C18.5 27 13 21.5 0 20 C13 18.5 18.5 13 20 0Z" fill="${c}"/></svg>`;
  const petal = (x, y, w, h, rot, c, a) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:0 100% 0 100%;background:${alpha(c, a)};transform:rotate(${rot}deg);z-index:0"></div>`;
  const BRAND = (c, s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><polygon points="12 2 21 7 21 17 12 22 3 17 3 7"/><path d="M12 2v20M3 7l9 5 9-5"/></svg>`;

  /** Fondo + texturas + decoración de esquina de cada piel. */
  function backdrop(t, o) {
    const n = t.n;
    switch (t.skin) {
      case 'soft': {
        const corner = n % 3;
        const petals = corner === 0 ? petal(860, -120, 320, 420, 20, t.brandAccent, 0.13) + petal(980, 140, 200, 300, 60, t.brandAccent, 0.09)
          : corner === 1 ? petal(-140, -60, 360, 300, -30, t.brandAccent, 0.12) + petal(-60, 220, 240, 200, 10, t.brandAccent, 0.08)
          : petal(880, 1080, 320, 380, 40, t.brandAccent, 0.12) + petal(-120, 880, 220, 300, -20, t.brandAccent, 0.08);
        return `<div style="position:absolute;inset:0;background:radial-gradient(1200px 900px at 50% 40%, rgba(255,255,255,.7), transparent 70%);z-index:0"></div>
          <div style="position:absolute;inset:0;background-image:radial-gradient(${alpha(t.ink, 0.14)} 1.6px, transparent 2px);background-size:38px 38px;z-index:0"></div>${o.bare ? '' : petals}`;
      }
      case 'bold': {
        const blob = `<div style="position:absolute;left:${n % 2 ? 420 : -260}px;top:${n % 2 ? 380 : 620}px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle, ${alpha(t.brandAccent, t.dark ? 0.16 : 0.1)}, transparent 65%);z-index:0"></div>`;
        const spk = o.bare ? '' : sparkle(n % 2 ? 940 : 960, n % 2 ? 300 : 250, 46, t.accentBig, 0, 3) + sparkle(n % 2 ? 990 : 70, n % 2 ? 1110 : 1120, 26, t.dark ? t.ink : t.accentBig, 15, 3);
        const doodle = t.dark && !o.bare ? `<svg style="position:absolute;left:-40px;top:1020px;width:1160px;height:360px;z-index:0;opacity:.16" viewBox="0 0 1160 360" fill="none" stroke="${t.ink}" stroke-width="3"><path d="M0 300 C200 120 360 360 560 200 S900 40 1160 180"/><circle cx="880" cy="250" r="70"/><path d="M180 330 l40 -60 l40 60 z"/></svg>` : '';
        return blob + spk + doodle;
      }
      case 'poster':
        return `<div style="position:absolute;right:-80px;bottom:-80px;width:620px;height:620px;background-image:radial-gradient(${alpha(t.ink, 0.22)} 3px, transparent 3.6px);background-size:22px 22px;-webkit-mask-image:radial-gradient(circle at 100% 100%, #000 10%, transparent 70%);mask-image:radial-gradient(circle at 100% 100%, #000 10%, transparent 70%);z-index:0"></div>
          <div style="position:absolute;inset:0;background-image:${FIBER};opacity:.35;mix-blend-mode:multiply;z-index:0"></div>`;
      case 'swiss': return t.dark ? '' : `<div style="position:absolute;inset:0;background:linear-gradient(180deg,#FFFFFF, ${t.bg});z-index:0"></div>`;
      default: return '';
    }
  }

  function header(t, c) {
    switch (t.skin) {
      case 'soft': return `<div style="position:absolute;left:0;right:0;top:34px;display:flex;justify-content:center;align-items:center;gap:18px;z-index:6">
          ${BRAND(ensure(t.brandAccent, t.bg, 3), 38)}<span style="font:800 30px/1 ${t.f.text};letter-spacing:-.02em;color:${t.ink}">Polyedro</span>
          <span style="width:2px;height:44px;background:${alpha(t.ink, 0.5)}"></span>
          <span style="font:500 17px/1.2 ${t.f.text};color:${t.muted}">Ideas claras.<br>Diseño con intención.</span></div>`;
      case 'bold': return `<div style="position:absolute;left:${M}px;top:36px;display:flex;align-items:center;gap:14px;z-index:6">
          <span style="width:46px;height:46px;border-radius:50%;background:${t.acc.bg};display:grid;place-items:center;box-shadow:0 0 0 3px ${t.bg},0 0 0 5px ${t.accentBig}">${BRAND(t.acc.fg, 26)}</span>
          <span style="display:grid;gap:4px"><b style="font:700 25px/1 'Inter Tight',sans-serif;color:${t.ink};letter-spacing:-.01em">Polyedro Studio</b><span style="font:600 14px/1 'Inter Tight',sans-serif;color:${t.muted}">${esc(c.kicker.toLowerCase())}</span></span></div>`;
      case 'poster': return `<div style="position:absolute;left:${M}px;right:${M}px;top:40px;display:flex;justify-content:space-between;align-items:center;z-index:6;color:${t.ink}">
          ${BRAND(t.ink, 40)}<span style="font:600 22px/1 'Manrope',sans-serif;letter-spacing:.02em">@polyedro_studio</span>
          <svg width="44" height="36" viewBox="0 0 44 36" fill="${t.ink}"><path d="M0 36 L14 0 h7 L7 36z M16 36 L30 0 h7 L23 36z M32 36 L42 10 v26z"/></svg></div>`;
      case 'swiss': return `<div style="position:absolute;left:44px;right:44px;top:28px;height:62px;display:flex;justify-content:space-between;align-items:center;z-index:6;border-bottom:2px solid ${t.ink}">
          <span style="display:flex;align-items:center;gap:12px;font:600 34px/1 'Fraunces',serif;color:${t.ink}">${BRAND(t.accentText, 34)}Polyedro</span>
          <span style="position:relative;height:62px;display:flex;align-items:center;font:600 20px/1 'Inter Tight',sans-serif;letter-spacing:.24em;color:${t.ink}">${esc(c.kicker.split(' ')[0].toUpperCase())}<span style="color:${t.accentText};margin-left:12px">#${String(t.n).padStart(2, '0')}</span>
          <i style="position:absolute;left:0;right:0;bottom:-2px;height:4px;background:${t.accentText}"></i></span></div>`;
      default: return '';
    }
  }

  function footer(t, cat, o) {
    const fc = o.footColor;
    switch (t.skin) {
      case 'soft': return `<div style="position:absolute;left:${M - 20}px;right:${M - 20}px;bottom:46px;display:flex;justify-content:space-between;align-items:center;z-index:6">
          <span style="font:italic 500 30px/1 ${t.f.text};color:${fc || t.ink}">@polyedro.studio</span>
          <span style="width:62px;height:62px;border-radius:12px;background:${alpha(fc || t.ink, 0.16)};display:grid;place-items:center"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="${fc || t.ink}" stroke-width="2.4" stroke-linecap="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></span></div>`;
      case 'bold': return `<div style="position:absolute;left:${M}px;bottom:52px;z-index:6;font:600 30px/1 'Inter Tight',sans-serif;color:${fc || t.ink}"><span style="color:${o.footAccent || t.accentBig}">${String(t.n).padStart(2, '0')}</span> / 20</div>`;
      case 'poster': return `<div style="position:absolute;left:${M}px;right:${M}px;bottom:46px;display:flex;justify-content:space-between;align-items:center;z-index:6;color:${fc || t.ink}">
          <span style="display:flex;gap:16px"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v11H9l-5 4z"/></svg><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4l7 7-7 7v-4c-6 0-9 2-11 6 1-7 4-11 11-12z"/></svg></span>
          <span style="display:flex;align-items:center;gap:16px;font:600 28px/1 'Manrope',sans-serif">Guárdalo para después <svg width="30" height="38" viewBox="0 0 24 30" fill="currentColor"><path d="M2 0h20v30l-10-7-10 7z"/></svg></span></div>`;
      case 'swiss': return `<div style="position:absolute;left:44px;right:44px;bottom:40px;height:56px;border-top:2px solid ${fc || t.ink};display:flex;justify-content:space-between;align-items:flex-end;z-index:6;font:600 20px/1 'Inter Tight',sans-serif;letter-spacing:.24em;color:${fc || t.ink}">
          <span>@POLYEDRO</span><span><span style="color:${o.footAccent || t.accentText}">${String(t.n).padStart(2, '0')}</span> / 20</span></div>`;
      default: return `<div style="position:absolute;left:${M}px;right:${M}px;bottom:52px;display:flex;justify-content:space-between;align-items:center;z-index:6;${monoS(t, 20, fc || t.muted, 'letter-spacing:.12em;')}"><span>@polyedro</span><span>${String(t.n).padStart(2, '0')} / 20</span></div>`;
    }
  }

  function frame(t, c, cat, inner, opts = {}) {
    const bg = opts.bg || t.bg;
    const darkBg = lum(bg) < 0.18;
    const grain = t.skin === 'poster' ? 0.3 : darkBg ? 0.22 : 0.15;
    return `<div class="slide" style="position:relative;width:${W}px;height:${H}px;background:${bg};color:${t.ink};overflow:hidden;font-family:${t.f.text};">
      ${opts.noBackdrop ? '' : backdrop(t, opts)}
      ${inner}
      ${header(opts.headT || t, c)}
      ${footer(opts.footT || t, cat, opts)}
      <div style="position:absolute;inset:0;background-image:${GRAIN};opacity:${grain};mix-blend-mode:${darkBg ? 'soft-light' : 'multiply'};pointer-events:none;z-index:20"></div>
    </div>`;
  }

  const img = (src, style, z = 1) => src
    ? `<img src="${src}" alt="" style="position:absolute;z-index:${z};${style}">`
    : `<div style="position:absolute;z-index:${z};${style};background:repeating-linear-gradient(45deg,#0001 0 14px,#0000 14px 28px)"></div>`;
  const cutout = (src, x, y, w, rot = 0, z = 4, shadow = 0.28, h = w, pos = 'center bottom') =>
    img(src, `left:${x}px;top:${y}px;width:${w}px;height:${h}px;object-fit:contain;object-position:${pos};transform:rotate(${rot}deg);filter:drop-shadow(0 28px 34px rgba(0,0,0,${shadow})) drop-shadow(0 6px 8px rgba(0,0,0,${shadow * 0.6}));`, z);
  const tape = (x, y, w = 150, rot = -3) =>
    `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:40px;background:rgba(240,232,205,.82);transform:rotate(${rot}deg);box-shadow:0 2px 4px rgba(0,0,0,.08);z-index:7"></div>`;
  const checkSvg = c => `<svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10c12-2 28-2 39 0 1 12 1 26-1 37-11 1-25 1-37-1-2-11-2-24-1-36z" stroke-width="3" opacity=".55"/><path d="M15 29l9 9 20-25"/></svg>`;
  /** Marcas de pincel ✓ / ✗ (comparativas). */
  const brushCheck = (c, s = 120) => `<svg width="${s}" height="${s * 0.55}" viewBox="0 0 120 66"><path d="M6 36 C14 38 22 46 34 60 C50 32 78 12 116 4 C84 18 58 36 36 64 C26 52 16 44 6 36Z" fill="${c}"/><path d="M14 40 C22 44 28 50 34 56 M40 52 C60 30 84 16 110 8" stroke="${c}" stroke-width="2" opacity=".5" fill="none"/></svg>`;
  const brushCross = (c, s = 90) => `<svg width="${s}" height="${s}" viewBox="0 0 90 90"><path d="M10 14 C34 30 58 56 82 80 L76 86 C52 62 28 38 4 22Z" fill="${c}"/><path d="M80 8 C60 34 40 58 16 84 L8 78 C32 52 52 28 72 4Z" fill="${c}"/></svg>`;
  const swoosh = (c, d, z = 1, wdt = 110) => `<svg style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;z-index:${z}" viewBox="0 0 ${W} ${H}" fill="none"><path d="${d}" stroke="${c}" stroke-width="${wdt}" stroke-linecap="round"/></svg>`;
  /** Lo que va detrás del recorte según la piel: círculo, cinta, tarjetas, aro o sombra de contacto. */
  function stage(t, x, y, s) {
    switch (t.skin) {
      case 'bold': return swoosh(t.acc.bg, `M${W + 90} ${y - 40} C ${Math.max(x + s * 0.15, 560)} ${y + s * 0.02}, ${Math.max(x + s * 0.2, 560)} ${y + s * 0.78}, ${W + 90} ${y + s * 0.92}`, 1, 120);
      case 'soft': return `<div style="position:absolute;left:${x + s * 0.08}px;top:${y + s * 0.08}px;width:${s * 0.84}px;height:${s * 0.84}px;border-radius:44px;background:#FFFFFF;box-shadow:0 30px 60px ${alpha(t.ink, 0.1)};transform:rotate(-4deg);z-index:1"></div><div style="position:absolute;left:${x + s * 0.2}px;top:${y + s * 0.2}px;width:${s * 0.84}px;height:${s * 0.84}px;border-radius:44px;background:${alpha(t.brandAccent, 0.16)};transform:rotate(5deg);z-index:0"></div>`;
      case 'poster': return `<div style="position:absolute;left:${x + s * 0.1}px;top:${y + s * 0.1}px;width:${s * 0.8}px;height:${s * 0.8}px;border-radius:50%;border:5px solid ${t.ink};z-index:1"></div><div style="position:absolute;left:${x + s * 0.18}px;top:${y + s * 0.18}px;width:${s * 0.8}px;height:${s * 0.8}px;border-radius:50%;background:${alpha('#141414', 0.9)};z-index:0"></div>`;
      case 'swiss': return `<div style="position:absolute;left:${x + s * 0.16}px;top:${y + s * 0.9}px;width:${s * 0.68}px;height:${s * 0.08}px;border-radius:50%;background:radial-gradient(ellipse, rgba(0,0,0,.3), transparent 70%);z-index:1"></div>`;
      default: return `<div style="position:absolute;left:${x + s * 0.03}px;top:${y + s * 0.03}px;width:${s * 1.15}px;height:${s * 1.15}px;border-radius:50%;background:${t.acc2.bg};z-index:1"></div>`;
    }
  }
  const ed = t => t.skin === 'editorial';

  // ───────────────────────── recetas ─────────────────────────
  const R = {};

  R['cover-editorial'] = (c, t, im) => {
    const bold = t.skin === 'bold';
    const ox = bold ? 470 : 450, oy = bold ? 600 : 640, os = bold ? 700 : 600;
    return frame(t, c, 'portada', `
      ${kicker(t, c.kicker, M, ed(t) ? T : 150)}
      ${stage(t, ox, oy, os)}
      ${title(t, M, ed(t) ? 150 : 215, CW, 470, 124, c.portada.titulo, c.portada.palabra_clave)}
      ${cutout(im.objeto, ox, oy, os, t.skin === 'swiss' ? 0 : -4, 4)}
      ${ed(t) ? `<div style="position:absolute;left:${M}px;top:1000px;width:60px;height:4px;background:${t.ink};z-index:3"></div>` : ''}
      ${box(M, 1030, 400, 180, body(t, 32, t.muted, 500), esc(c.portada.subtitulo))}
    `);
  };

  R['cover-poster'] = (c, t, im) => {
    const L = c.poster.lineas.slice(0, 3);
    const big = t.f.upper ? 230 : 210;
    const y0 = ed(t) ? 190 : 200;
    const invert = ed(t) || t.skin === 'soft';
    const tt = invert ? over(t, { bg: t.inv.bg, ink: t.inv.fg, muted: t.inv.muted, accentBig: t.inv.accent, accentText: t.inv.accent }) : t;
    const fg = tt.ink, acc = tt.accentBig;
    return frame(tt, c, 'portada', `
      ${ed(t) ? `<div style="position:absolute;left:${M}px;top:${T}px;right:${M}px;display:flex;justify-content:space-between;z-index:3;${monoS(t, 22, t.inv.muted)}"><span>${esc(c.kicker)}</span><span>Nº ${String(t.n).padStart(2, '0')}</span></div>` : ''}
      ${L.map((l, i) => box(M - 6, y0 + i * (big * 0.98), CW + 12, big * 1.02,
        disp(t, big, i === 1 ? 'transparent' : (i === 2 ? acc : fg), `white-space:nowrap;${i === 1 ? `-webkit-text-stroke:3px ${fg};` : ''}`), esc(l), 3)).join('')}
      <div style="position:absolute;left:70px;top:${y0 + 3 * big * 0.98 + 50}px;max-width:720px;padding:30px 40px;background:${t.acc2.bg};color:${t.acc2.fg};transform:rotate(-3deg);box-shadow:0 18px 30px rgba(0,0,0,.35);z-index:5;${disp(t, 56, t.acc2.fg, 'line-height:1.05;text-transform:none;')}">${esc(c.poster.tira)}</div>
      ${tape(110, y0 + 3 * big * 0.98 + 30, 140, -8)}
      ${cutout(im.objeto, 660, 860, 380, 10, 5, 0.45, 360)}
    `, { bg: tt.bg });
  };

  R['cover-split-frame'] = (c, t, im) => {
    const tt = over(t, { bg: t.acc.bg, ink: t.acc.fg, muted: t.acc.fg, accentBig: ed(t) ? t.acc.fg : (contrast(t.acc2.bg, t.acc.bg) >= 3 ? t.acc2.bg : t.acc.fg), accentText: t.acc.fg });
    return frame(t, c, 'portada', `
      <div style="position:absolute;left:0;top:0;width:600px;height:${H}px;background:${t.acc.bg};z-index:1"></div>
      ${img(im.hero, `left:600px;top:0;width:480px;height:${H}px;object-fit:cover;`)}
      ${t.skin === 'bold' ? sparkle(540, 420, 120, t.acc.bg, 0, 4) : ''}
      ${kicker(tt, c.kicker, M, 170, t.acc.fg)}
      ${title(tt, M, 240, 450, 600, 92, c.portada.titulo, '')}
      ${box(M, 880, 420, 180, body(t, 32, t.acc.fg, 500, 'opacity:.92'), esc(c.portada.subtitulo))}
      <div style="position:absolute;left:${M}px;top:1110px;display:flex;align-items:center;gap:18px;z-index:3;${monoS(t, 22, t.acc.fg)}">Desliza <span style="display:inline-block;width:90px;height:3px;background:${t.acc.fg}"></span>→</div>
    `, { bare: true, headT: tt, footT: tt, footColor: t.acc.fg, footAccent: t.acc.fg });
  };

  R['cover-badge-stack'] = (c, t, im) => frame(t, c, 'portada', `
    ${kicker(t, 'En este carrusel', M, 150)}
    ${title(t, M, 215, CW, 310, 100, c.portada.titulo, c.portada.palabra_clave)}
    <div style="position:absolute;left:${M}px;top:560px;width:590px;border-top:3px solid ${t.ink};z-index:3">
      ${c.pasos.items.map((s, i) => `
        <div style="display:flex;align-items:baseline;gap:26px;padding:24px 0;border-bottom:1.5px solid ${t.line}">
          <span style="${disp(t, 56, t.accentBig, 'line-height:1;width:80px;flex:none;')}">${String(i + 1).padStart(2, '0')}</span>
          <span style="${body(t, 34, t.ink, 700, 'line-height:1.2')}">${esc(s.t)}</span>
        </div>`).join('')}
    </div>
    ${stage(t, 640, 720, 420)}
    ${cutout(im.objeto, 640, 720, 420, 6, 4)}
    ${box(M, 1050, 520, 120, body(t, 28, t.muted, 500), esc(c.portada.subtitulo))}
  `);

  R['steps-list'] = (c, t, im) => frame(t, c, 'contenido', `
    ${kicker(t, 'Paso a paso', M, ed(t) ? T : 130)}
    ${secTitle(t, c.pasos.titulo, 180, 80, ed(t) ? 150 : 185)}
    ${c.pasos.items.map((s, i) => `
      <div style="position:absolute;left:${M}px;top:${400 + i * 262}px;width:${CW}px;height:240px;border-top:1.5px solid ${t.line};z-index:2">
        <div style="position:absolute;left:-6px;top:10px;${disp(t, 190, 'transparent', `-webkit-text-stroke:3px ${t.accentBig};line-height:1;letter-spacing:-0.04em;`)}">${i + 1}</div>
        ${box(220, 36, CW - 220, 70, body(t, 46, t.ink, 800, 'line-height:1.1;letter-spacing:-0.01em'), esc(s.t))}
        ${box(220, 110, CW - 240, 116, body(t, 32, t.muted, 500), esc(s.d))}
      </div>`).join('')}
  `);

  R['compare-split'] = (c, t, im) => {
    if (t.skin === 'soft' || t.skin === 'swiss' || t.skin === 'bold') {
      // Dos tarjetas con marcas de pincel ✗ / ✓ (regla de las referencias).
      const cardBg = t.skin === 'bold' && t.dark ? t.panel : '#FFFFFF';
      const cInk = ensure(t.skin === 'bold' && t.dark ? t.ink : '#141414', cardBg, 7), cMut = ensure('#4a4744', cardBg, 4.6);
      const card = (x, label, items, good) => `
        <div style="position:absolute;left:${x}px;top:480px;width:430px;height:690px;background:${cardBg};border-radius:${t.skin === 'swiss' ? 0 : 30}px;${t.skin === 'swiss' ? `border:2px solid ${good ? t.accentText : t.ink};` : `box-shadow:0 24px 50px rgba(0,0,0,.1);`}z-index:2;padding:44px 38px">
          <div data-fit style="height:130px;overflow:hidden;${disp(t, 54, cInk, 'line-height:1.02;')}">${esc(label)}</div>
          <div style="margin-top:30px;display:grid;gap:26px">${items.map(it => `<div style="${body(t, 29, cMut, 600, 'line-height:1.3;padding-left:22px;border-left:4px solid ' + (good ? ensure(t.brandAccent, cardBg, 3) : alpha('#000', 0.18)))}">${esc(it)}</div>`).join('')}</div>
        </div>`;
      return frame(t, c, 'contenido', `
        ${kicker(t, 'Comparativa', M, 130)}
        ${secTitle(t, c.comparativa.titulo, 150, 80, 185)}
        <div style="position:absolute;left:${M + 168}px;top:360px;z-index:3">${brushCross(t.ink, 96)}</div>
        <div style="position:absolute;left:${M + 600}px;top:376px;z-index:3">${brushCheck(t.accentBig, 140)}</div>
        ${card(M, c.comparativa.a, c.comparativa.a_items, false)}
        ${card(M + 474, c.comparativa.b, c.comparativa.b_items, true)}
        ${t.skin === 'swiss' ? `<div style="position:absolute;left:${W / 2 - 46}px;top:780px;width:92px;height:92px;border-radius:50%;background:${t.accentText};color:#fff;display:grid;place-items:center;z-index:5;font:600 36px/1 'Oswald',sans-serif">VS</div>` : ''}
      `);
    }
    const col = (x, w, bg, fg, mut, label, items, mark, markC) => `
      <div style="position:absolute;left:${x}px;top:400px;width:${w}px;height:950px;background:${bg};z-index:1"></div>
      ${box(x + 56, 470, w - 112, 90, disp(t, 64, fg), esc(label))}
      <div style="position:absolute;left:${x + 56}px;top:600px;width:${w - 112}px;z-index:2;display:grid;gap:34px">
        ${items.map(it => `<div style="display:flex;gap:18px;${body(t, 32, mut, 600, 'line-height:1.28')}"><span style="color:${markC};font-weight:800;flex:none">${mark}</span><span>${esc(it)}</span></div>`).join('')}
      </div>`;
    const invT = over(t, { bg: t.inv.bg, ink: t.inv.fg, muted: t.inv.muted, accentBig: t.inv.accent, accentText: t.inv.accent });
    return frame(t, c, 'contenido', `
      ${kicker(t, 'Comparativa', M, ed(t) ? T : 130)}
      ${secTitle(t, c.comparativa.titulo, 200, 80, ed(t) ? 150 : 185)}
      ${col(0, 540, t.panel, t.panelInk, t.panelMuted, c.comparativa.a, c.comparativa.a_items, '✕', t.panelMuted)}
      ${col(540, 540, t.inv.bg, t.inv.fg, t.inv.fg, c.comparativa.b, c.comparativa.b_items, '✓', t.inv.accent)}
      <div style="position:absolute;left:478px;top:338px;width:124px;height:124px;border-radius:50%;background:${t.acc.bg};color:${t.acc.fg};display:grid;place-items:center;z-index:5;box-shadow:0 10px 24px rgba(0,0,0,.2);${disp(t, 46, t.acc.fg, 'letter-spacing:0;')}">vs</div>
    `, { footT: invT, footColor: t.inv.muted, bare: true });
  };

  R['checklist-card'] = (c, t, im) => {
    const paper = mix(t.dark ? '#F4F0E6' : '#FFFFFF', t.bg, 0.12);
    const pInk = ensure('#1d1a17', paper, 7), pMut = ensure('#5b5650', paper, 4.6), pAcc = ensure(t.brandAccent, paper, 3.2);
    return frame(t, c, 'contenido', `
      ${kicker(t, 'Checklist', M, ed(t) ? T : 130)}
      ${secTitle(t, c.checklist.titulo, 170, 80, ed(t) ? 150 : 185)}
      <div style="position:absolute;left:${M + 6}px;top:400px;width:${CW - 12}px;height:780px;background:${paper};transform:rotate(-1.2deg);box-shadow:0 26px 50px rgba(0,0,0,.18),0 2px 6px rgba(0,0,0,.08);z-index:2;
        background-image:linear-gradient(90deg,transparent 104px,${alpha(pAcc, 0.5)} 104px,${alpha(pAcc, 0.5)} 106px,transparent 106px),repeating-linear-gradient(transparent 0 59px,${alpha(pInk, 0.07)} 59px 60px);">
        <div style="position:absolute;left:136px;right:56px;top:56px;display:grid;gap:34px">
          ${c.checklist.items.map(it => `
            <div style="position:relative">
              <div style="position:absolute;left:-104px;top:-4px">${checkSvg(pAcc)}</div>
              <div style="${body(t, 38, pInk, 800, 'line-height:1.15;margin-bottom:8px')}">${esc(it.t)}</div>
              <div style="${body(t, 28, pMut, 500, 'line-height:1.32')}">${esc(it.d)}</div>
            </div>`).join('')}
        </div>
      </div>
      ${tape(470, 380, 160, 2)}
    `, { bare: true });
  };

  R['timeline-vertical'] = (c, t, im) => frame(t, c, 'contenido', `
    ${kicker(t, 'Cronología', M, ed(t) ? T : 130)}
    ${secTitle(t, c.timeline.titulo, 170, 80, ed(t) ? 150 : 185)}
    <div style="position:absolute;left:350px;top:420px;width:0;height:740px;border-left:3px dotted ${alpha(t.ink, 0.35)};z-index:1"></div>
    ${c.timeline.items.map((s, i) => `
      <div style="position:absolute;left:${M}px;top:${410 + i * 258}px;width:${CW}px;height:240px;z-index:2">
        ${box(0, 0, 230, 110, disp(t, 72, i === 0 ? t.accentBig : t.ink, 'line-height:1;white-space:nowrap;text-align:right'), esc(s.tag))}
        <div style="position:absolute;left:250px;top:18px;width:30px;height:30px;border-radius:50%;background:${i === 0 ? t.accentBig : t.bg};border:3px solid ${i === 0 ? t.accentBig : t.ink}"></div>
        ${box(320, 6, CW - 320, 64, body(t, 42, t.ink, 800, 'line-height:1.12'), esc(s.t))}
        ${box(320, 76, CW - 330, 140, body(t, 30, t.muted, 500), esc(s.d))}
      </div>`).join('')}
  `);

  R['bento-grid'] = (c, t, im) => {
    const [a, b, d, e] = c.bento.items;
    const r = t.skin === 'swiss' ? 0 : 28;
    const tile = (x, y, w, h, bg, fg, mut, it, num) => `
      <div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};border-radius:${r}px;z-index:2;overflow:hidden;${t.skin === 'soft' ? 'box-shadow:0 18px 40px rgba(0,0,0,.08);' : ''}">
        <div style="position:absolute;left:32px;top:28px;${monoS(t, 20, mut)}">${num}</div>
        ${box(32, 70, w - 64, 56, body(t, 36, fg, 800, 'line-height:1.1'), esc(it.t))}
        ${box(32, 132, w - 64, h - 160, body(t, 26, mut, 500, 'line-height:1.3'), esc(it.d))}
      </div>`;
    const card = t.skin === 'soft' ? '#FFFFFF' : t.panel;
    return frame(t, c, 'contenido', `
      ${kicker(t, c.kicker, M, ed(t) ? T : 130)}
      ${secTitle(t, c.bento.titulo, 130, 72, ed(t) ? 150 : 185)}
      <div style="position:absolute;left:${M}px;top:330px;width:540px;height:580px;border-radius:${r}px;overflow:hidden;z-index:2">
        ${img(im.hero, 'left:0;top:0;width:100%;height:100%;object-fit:cover;')}
        <div style="position:absolute;inset:0;background:linear-gradient(transparent 38%,rgba(0,0,0,.82));z-index:2"></div>
        <div style="position:absolute;left:32px;top:28px;z-index:3;${monoS(t, 20, '#FFFFFF')}">01</div>
        ${box(32, 380, 476, 56, body(t, 40, '#FFFFFF', 800, 'line-height:1.1'), esc(a.t), 3)}
        ${box(32, 442, 476, 116, body(t, 27, 'rgba(255,255,255,.9)', 500, 'line-height:1.3'), esc(a.d), 3)}
      </div>
      ${tile(652, 330, 340, 278, t.acc.bg, t.acc.fg, t.acc.fg, b, '02')}
      ${tile(652, 632, 340, 278, card, ensure(t.ink, card, 7), ensure(t.muted, card, 4.6), d, '03')}
      <div style="position:absolute;left:${M}px;top:934px;width:${CW}px;height:250px;background:${t.inv.bg};border-radius:${r}px;z-index:2;overflow:hidden">
        <div style="position:absolute;left:36px;top:30px;${monoS(t, 20, t.inv.muted)}">04</div>
        ${box(36, 72, 560, 56, body(t, 38, t.inv.fg, 800, 'line-height:1.1'), esc(e.t))}
        ${box(36, 132, 560, 104, body(t, 27, t.inv.muted, 500, 'line-height:1.3'), esc(e.d))}
      </div>
      ${cutout(im.objeto, 710, 870, 320, 8, 5, 0.4)}
    `, { bare: true });
  };

  R['myth-reality'] = (c, t, im) => {
    const invT = over(t, { bg: t.inv.bg, ink: t.inv.fg, muted: t.inv.muted, accentBig: t.inv.accent, accentText: t.inv.accent });
    return frame(t, c, 'contenido', `
      <div style="position:absolute;left:${M}px;top:140px;display:flex;align-items:center;gap:18px;z-index:3">${brushCross(t.accentBig, 54)}<span style="${monoS(t, 22, t.muted)}">Mito</span></div>
      ${box(M, 220, CW, 340, 'valign:end;' + (t.f.italicKey ? disp(t, 100, t.muted, 'font-style:italic;font-weight:400;') : disp(t, 92, t.muted)) + `text-decoration:line-through;text-decoration-color:${t.accentBig};text-decoration-thickness:.07em;`, '«' + esc(c.mito.mito) + '»')}
      <div style="position:absolute;left:0;top:640px;width:${W}px;height:${H - 640}px;background:${t.inv.bg};z-index:1"></div>
      <div style="position:absolute;left:${M}px;top:590px;padding:14px 26px;border:4px solid ${t.inv.accent};background:${t.inv.bg};transform:rotate(-4deg);z-index:3;${monoS(t, 30, t.inv.accent, 'letter-spacing:.18em;')}">✓ Realidad</div>
      ${title(invT, M, 730, CW, 420, t.skin === 'swiss' ? 60 : 70, c.mito.realidad, '', { z: 3 })}
    `, { footT: invT, footColor: t.inv.muted, bare: true });
  };

  R['big-stat'] = (c, t, im) => {
    const tt = over(t, { bg: t.inv.bg, ink: t.inv.fg, muted: t.inv.muted, accentBig: t.inv.accent, accentText: t.inv.accent });
    return frame(tt, c, 'datos', `
      ${kicker(tt, c.dato.etiqueta, M, 150, t.inv.accent)}
      ${box(M - 10, 210, CW + 20, 380, disp(t, 380, t.inv.accent, 'white-space:nowrap;line-height:.9;letter-spacing:-0.05em;text-transform:none;'), nb(esc(c.dato.valor)))}
      ${ed(t) ? '' : sparkle(940, 196, 64, t.inv.accent, 0, 4)}
      <div style="position:absolute;left:${M}px;top:620px;width:${CW}px;height:2px;background:${alpha(t.inv.fg, 0.3)};z-index:2"></div>
      ${title(tt, M, 660, CW, 220, 84, c.dato.titulo, '')}
      ${box(M, 900, 760, 190, body(t, 34, t.inv.muted, 500), esc(c.dato.cuerpo))}
      <div style="position:absolute;left:${M}px;top:1125px;z-index:3;${monoS(t, 18, t.inv.muted, 'letter-spacing:.1em;')}">Fuente · ${esc(c.dato.fuente)}</div>
    `, { bg: tt.bg });
  };

  R['kpi-trio'] = (c, t, im) => frame(t, c, 'datos', `
    ${kicker(t, 'En cifras', M, ed(t) ? T : 130)}
    ${secTitle(t, c.kpis.titulo, 170, 80, ed(t) ? 150 : 185)}
    <div style="position:absolute;left:${M}px;top:410px;width:${CW}px;height:380px;border-top:4px solid ${t.ink};border-bottom:1.5px solid ${t.line};display:grid;grid-template-columns:repeat(3,1fr);z-index:2">
      ${c.kpis.items.map((k, i) => `
        <div style="position:relative;padding:44px ${i === 2 ? 0 : 28}px 0 ${i === 0 ? 0 : 28}px;${i ? `border-left:1.5px solid ${t.line};` : ''}">
          <div data-fit style="height:150px;overflow:hidden;${disp(t, 104, i === 0 ? t.accentBig : t.ink, 'line-height:1;white-space:nowrap;text-transform:none;')}">${nb(esc(k.v))}</div>
          <div style="margin-top:16px;${body(t, 28, t.muted, 600, 'line-height:1.25')}">${esc(k.l)}</div>
        </div>`).join('')}
    </div>
    <div style="position:absolute;left:${M}px;top:860px;width:8px;height:200px;background:${t.accentBig};z-index:2"></div>
    ${box(M + 40, 856, CW - 40, 220, body(t, 38, t.ink, 600, 'line-height:1.32'), esc(c.kpis.lectura))}
    <div style="position:absolute;left:${M}px;top:1110px;width:${CW}px;z-index:3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${monoS(t, 18, t.muted, 'letter-spacing:.08em;')}">Fuente · ${esc(c.kpis.fuente)}</div>
  `);

  R['bar-comparison'] = (c, t, im) => {
    const items = c.barras.items.slice(0, 3);
    const max = Math.max(...items.map(i => Number(i.v) || 0), 1);
    const pctUnit = /%/.test(c.barras.unidad || '');
    const first = String(c.barras.unidad || '').split(/\s+/)[0] || '';
    const short = first.length <= 4 ? first : '';
    const top = items.reduce((a, b, i) => (Number(b.v) > Number(items[a].v) ? i : a), 0);
    const track = mix(t.bg, t.ink, 0.08);
    const r = t.skin === 'swiss' || t.skin === 'poster' ? 0 : 10;
    return frame(t, c, 'datos', `
      ${kicker(t, 'Comparativa', M, ed(t) ? T : 130)}
      ${secTitle(t, c.barras.titulo, 170, 80, ed(t) ? 150 : 185)}
      ${items.map((it, i) => {
        const v = Number(it.v) || 0, w = Math.max(22, (pctUnit ? Math.min(v, 100) / 100 : v / max) * 100);
        const hi = i === top, fill = hi ? t.acc.bg : mix(t.bg, t.ink, 0.22), fg = hi ? t.acc.fg : ensure(t.ink, fill, 4.6);
        return `
        <div style="position:absolute;left:${M}px;top:${410 + i * 226}px;width:${CW}px;z-index:2">
          <div style="${body(t, 32, t.ink, 700, 'margin-bottom:16px;line-height:1.2')}">${esc(it.l)}</div>
          <div style="position:relative;height:108px;background:${track};border-radius:${r}px;overflow:hidden">
            <div style="position:absolute;left:0;top:0;bottom:0;width:${w}%;background:${fill};border-radius:${r}px;display:flex;align-items:center;justify-content:flex-end;padding-right:26px;${disp(t, 60, fg, 'line-height:1;letter-spacing:-0.02em;white-space:nowrap;text-transform:none')}">${esc(String(it.v))}${pctUnit ? '<span style="font-size:.6em;margin-left:4px">%</span>' : (short ? `<span style="font-size:.5em;margin-left:8px">${esc(short)}</span>` : '')}</div>
          </div>
        </div>`;
      }).join('')}
      <div style="position:absolute;left:${M}px;top:1110px;width:${CW}px;z-index:3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${monoS(t, 18, t.muted, 'letter-spacing:.08em;')}">${pctUnit ? '' : esc(c.barras.unidad) + ' · '}Fuente · ${esc(c.barras.fuente)}</div>
    `);
  };

  R['formula-equation'] = (c, t, im) => {
    const r = 240, cy = 640;
    return frame(t, c, 'datos', `
      ${kicker(t, 'La fórmula', M, ed(t) ? T : 130)}
      ${secTitle(t, c.formula.titulo, 170, 80, ed(t) ? 150 : 185)}
      <div style="position:absolute;left:${370 - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;background:${t.acc2.bg};z-index:1"></div>
      <div style="position:absolute;left:${710 - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px;border-radius:50%;border:5px solid ${t.ink};z-index:2"></div>
      ${box(150, cy - 70, 260, 140, body(t, 38, t.acc2.fg, 800, 'line-height:1.12;display:grid;place-items:center;text-align:center'), esc(c.formula.a), 3)}
      ${box(670, cy - 70, 260, 140, body(t, 38, t.ink, 800, 'line-height:1.12;display:grid;place-items:center;text-align:center'), esc(c.formula.b), 3)}
      <div style="position:absolute;left:500px;top:${cy - 50}px;width:80px;text-align:center;z-index:3;${disp(t, 96, t.ink, 'line-height:1')}">+</div>
      <div style="position:absolute;left:0;top:${cy + r + 4}px;width:${W}px;text-align:center;z-index:3;${disp(t, 90, t.accentBig, 'line-height:1')}">=</div>
      ${title(t, M, cy + r + 96, CW, 180, 84, c.formula.resultado, lastWord(c.formula.resultado), { align: 'center' })}
    `);
  };

  R['sticky-board'] = (c, t, im) => {
    const notes = [mix(t.acc2.bg, '#FFFFFF', 0.25), mix(t.brandAccent, '#FFFFFF', 0.62), mix(t.dark ? '#F4F0E6' : t.bg, '#FFFFFF', 0.7)];
    const pos = [[M + 10, 400, -4], [560, 450, 3], [250, 800, -1.5]];
    return frame(t, c, 'visual', `
      ${t.skin === 'soft' ? '' : `<div style="position:absolute;inset:0;background-image:radial-gradient(${alpha(t.ink, 0.16)} 2px, transparent 2.5px);background-size:40px 40px;z-index:0"></div>`}
      ${kicker(t, 'Apuntes', M, ed(t) ? T : 130)}
      ${secTitle(t, c.notas.titulo, 170, 80, ed(t) ? 150 : 185)}
      ${c.notas.items.slice(0, 3).map((txt, i) => {
        const [x, y, rot] = pos[i], bg = notes[i], fg = ensure('#1d1a17', bg, 7);
        return `<div style="position:absolute;left:${x}px;top:${y}px;width:430px;height:370px;background:${bg};transform:rotate(${rot}deg);box-shadow:0 22px 34px rgba(0,0,0,.22),0 2px 4px rgba(0,0,0,.1);z-index:${3 + i};padding:60px 40px 36px">
          <div style="position:absolute;top:-14px;left:195px;width:34px;height:34px;border-radius:50%;background:${t.accentBig};box-shadow:0 6px 8px rgba(0,0,0,.3), inset -4px -4px 0 rgba(0,0,0,.18)"></div>
          <div data-fit style="height:270px;overflow:hidden;font-family:${t.hand};font-weight:700;font-size:54px;line-height:1.05;color:${fg}">${esc(txt)}</div>
        </div>`;
      }).join('')}
    `, { bare: true });
  };

  R['photo-frame'] = (c, t, im) => {
    const tt = over(t, { bg: '#111111', ink: '#FFFFFF', muted: 'rgba(255,255,255,.8)', accentText: '#FFFFFF', accentBig: contrast(t.brandAccent, '#111111') > 3.5 ? t.brandAccent : '#FFFFFF' });
    return frame(tt, c, 'visual', `
      ${img(im.hero, `left:0;top:0;width:${W}px;height:${H}px;object-fit:cover;`)}
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.5) 0%,transparent 22%,transparent 42%,rgba(0,0,0,.88) 80%);z-index:2"></div>
      ${kicker(tt, c.kicker, M, 150, '#FFFFFF')}
      ${title(tt, M, 750, CW, 280, 92, c.foto.titulo, '', { z: 3 })}
      ${box(M, 1050, 800, 120, body(t, 32, 'rgba(255,255,255,.9)', 500), esc(c.foto.cuerpo), 3)}
    `, { bare: true, noBackdrop: true, footColor: 'rgba(255,255,255,.85)', footAccent: '#FFFFFF' });
  };

  R['pull-quote'] = (c, t, im) => frame(t, c, 'visual', `
    <div style="position:absolute;left:${M - 20}px;top:${ed(t) ? 20 : 110}px;z-index:1;font-family:${t.quote};font-size:520px;line-height:1;color:${t.acc2.bg}">“</div>
    ${box(M, 350, CW, 610, 'valign:center;' + (t.f.italicKey ? disp(t, 96, t.ink, 'font-style:italic;font-weight:400;line-height:1.04;') : disp(t, t.skin === 'swiss' ? 110 : 88, t.ink, 'line-height:1.04;')), voice(c.cita.texto, ed(t) ? '' : lastWord(c.cita.texto), t))}
    <div style="position:absolute;left:${M}px;top:1000px;width:90px;height:4px;background:${t.accentBig};z-index:2"></div>
    ${box(M, 1030, CW, 90, monoS(t, 22, t.muted, 'line-height:1.5;'), esc(c.cita.autor))}
  `);

  R['editorial-collage'] = (c, t, im) => {
    const noteBg = mix(t.acc2.bg, '#FFFFFF', 0.2);
    return frame(t, c, 'visual', `
      <div style="position:absolute;left:120px;top:240px;width:640px;height:770px;background:#FBFAF7;padding:26px 26px 110px;transform:rotate(-3deg);box-shadow:0 30px 50px rgba(0,0,0,.25);z-index:2">
        <div style="position:relative;width:100%;height:100%;overflow:hidden">${img(im.hero, 'left:0;top:0;width:100%;height:100%;object-fit:cover;')}</div>
        <div style="position:absolute;left:30px;bottom:30px;font-family:${t.hand};font-size:44px;color:#3a332c">${esc(c.kicker.toLowerCase())}</div>
      </div>
      <div style="position:absolute;left:60px;top:150px;padding:24px 36px;background:${t.acc.bg};transform:rotate(2deg);box-shadow:0 14px 24px rgba(0,0,0,.25);z-index:5;max-width:760px;${disp(t, 60, t.acc.fg, 'line-height:1.05;')}">${esc(c.collage.tira)}</div>
      ${cutout(im.objeto, 600, 750, 430, 9, 6, 0.38)}
      <div style="position:absolute;left:680px;top:330px;width:330px;height:300px;background:${noteBg};transform:rotate(4deg);box-shadow:0 18px 28px rgba(0,0,0,.22);z-index:4;padding:56px 30px 24px">
        <div data-fit style="height:220px;overflow:hidden;font-family:${t.hand};font-weight:700;font-size:48px;line-height:1.05;color:${ensure('#1d1a17', noteBg, 7)}">${esc(c.collage.nota)}</div>
      </div>
      ${tape(780, 316, 130, -6)}
      ${box(M, 1070, 500, 100, body(t, 28, t.muted, 500), esc(c.collage.pie))}
    `, { bare: true });
  };

  R['closing-cta'] = (c, t, im) => frame(t, c, 'cierre', `
    ${stage(t, 330, 140, 420)}
    ${cutout(im.objeto, 310, 130, 460, -5, 3, 0.28, 450, 'center center')}
    ${title(t, M, 620, CW, 250, 92, c.cierre.titulo, lastWord(c.cierre.titulo), { align: 'center' })}
    ${box(140, 880, 800, 110, body(t, 32, t.muted, 500, 'text-align:center'), esc(c.cierre.cuerpo))}
    <div style="position:absolute;left:50%;top:1020px;transform:translateX(-50%);padding:30px 56px;border-radius:${t.skin === 'swiss' || t.skin === 'poster' ? 0 : 999}px;background:${t.acc.bg};color:${t.acc.fg};display:flex;align-items:center;gap:20px;z-index:3;box-shadow:0 14px 28px ${alpha(t.acc.bg, 0.35)};${body(t, 36, t.acc.fg, 800, 'line-height:1;white-space:nowrap')}">
      <svg width="30" height="38" viewBox="0 0 24 30" fill="none" stroke="${t.acc.fg}" stroke-width="3" stroke-linejoin="round"><path d="M3 3h18v24l-9-6-9 6z"/></svg>${esc(c.cierre.boton)}
    </div>
  `);

  R['summary-takeaways'] = (c, t, im) => {
    const invT = over(t, { bg: t.inv.bg, ink: t.inv.fg, muted: t.inv.muted, accentBig: t.inv.accent, accentText: t.inv.accent });
    return frame(t, c, 'cierre', `
      ${kicker(t, 'En resumen', M, ed(t) ? T : 130)}
      ${secTitle(t, c.resumen.titulo, 160, 84, ed(t) ? 150 : 185)}
      ${c.resumen.items.slice(0, 3).map((s, i) => `
        <div style="position:absolute;left:${M}px;top:${380 + i * 186}px;width:${CW}px;height:170px;border-top:1.5px solid ${t.line};z-index:2">
          <div style="position:absolute;left:0;top:24px;${disp(t, 96, t.accentBig, 'line-height:1')}">${i + 1}</div>
          ${box(130, 30, CW - 130, 128, body(t, 36, t.ink, 600, 'line-height:1.25'), esc(s))}
        </div>`).join('')}
      <div style="position:absolute;left:0;top:950px;width:${W}px;height:400px;background:${t.inv.bg};z-index:1"></div>
      ${title(invT, M, 990, CW, 150, 60, c.resumen.pregunta, '', { z: 3 })}
    `, { footT: invT, footColor: t.inv.muted });
  };

  const RECIPES = [
    ['cover-editorial', 'Portada editorial', 'portada'], ['cover-poster', 'Póster tipográfico', 'portada'],
    ['cover-split-frame', 'Portada partida', 'portada'], ['cover-badge-stack', 'Portada índice', 'portada'],
    ['steps-list', '3 pasos', 'contenido'], ['compare-split', 'A vs B', 'contenido'], ['checklist-card', 'Checklist', 'contenido'],
    ['timeline-vertical', 'Cronología', 'contenido'], ['bento-grid', 'Bento', 'contenido'], ['myth-reality', 'Mito vs realidad', 'contenido'],
    ['big-stat', 'Cifra protagonista', 'datos'], ['kpi-trio', 'Trío de métricas', 'datos'], ['bar-comparison', 'Barras', 'datos'],
    ['formula-equation', 'Fórmula', 'datos'], ['sticky-board', 'Post-its', 'visual'], ['photo-frame', 'Foto a sangre', 'visual'],
    ['pull-quote', 'Cita', 'visual'], ['editorial-collage', 'Collage', 'visual'], ['closing-cta', 'Cierre / CTA', 'cierre'],
    ['summary-takeaways', 'Resumen', 'cierre'],
  ].map(([id, label, cat], i) => ({ id, label, cat, code: String(i + 1).padStart(2, '0') }));

  function renderSlide(id, content, images, index, skin = 'editorial') {
    return R[id](content, theme(content, skin, index), images || {});
  }

  /** Encoge cada [data-fit] hasta que quepa y aplica el alineado vertical pedido. */
  function fitAll(root) {
    root.querySelectorAll('[data-fit]').forEach(el => {
      if (el.dataset.valign) el.style.paddingTop = '0px';
      let size = parseFloat(getComputedStyle(el).fontSize);
      const min = size * 0.45;
      const overflow = () => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
      let guard = 0;
      while (overflow() && size > min && guard++ < 60) { size *= 0.95; el.style.fontSize = size + 'px'; }
      const v = el.dataset.valign;
      if (v) {
        el.style.paddingTop = '0px';
        const box = el.clientHeight, h = el.style.height;
        el.style.height = 'auto'; const used = el.scrollHeight; el.style.height = h;
        const free = Math.max(0, box - used - 4);
        el.style.paddingTop = (v === 'end' ? free : free / 2) + 'px';
      }
    });
  }

  function audit(content, skin = 'editorial') {
    const t = theme(content, skin, 1), p = content.paleta, e = skin === 'editorial';
    return [
      ['Tinta / fondo', contrast(t.ink, t.bg), 7, e ? contrast(p.ink, p.background) : null],
      ['Secundario / fondo', contrast(t.muted, t.bg), 4.5, e ? contrast(p.muted, p.background) : null],
      ['Acento texto / fondo', contrast(t.accentText, t.bg), 4.5, e ? contrast(p.accent, p.background) : null],
      ['Texto sobre acento', contrast(t.acc.fg, t.acc.bg), 4.5, null],
    ].map(([label, now, min, before]) => ({ label, now: +now.toFixed(2), min, before: before == null ? null : +before.toFixed(2) }));
  }

  window.PolyedroV2 = { RECIPES, SKINS, renderSlide, fitAll, audit, theme };
})();
