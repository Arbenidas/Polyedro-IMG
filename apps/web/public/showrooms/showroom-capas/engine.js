/* Polyedro · motor de capas editables (showroom).
 * Pinta una SocialCanvasScene (mismo contrato que el editor: packages/contracts/src/workspace.ts)
 * como DOM absoluto 1080×1350 y la hace editable: seleccionar, arrastrar, editar texto
 * (doble clic), ocultar/bloquear desde el panel de capas. Las flechas (`connector`) se
 * recalculan al mover sus nodos y las capas con `anchor` acompañan a su ancla. */
(function () {
  const W = 1080, H = 1350;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /** Texto con runs de estilo. Offsets por grafema SIN contar saltos de línea (como Fabric). */
  function richText(el) {
    const text = String(el.text ?? '');
    const runs = el.textStyles ?? [];
    if (!runs.length) return esc(text).replace(/\n/g, '<br>');
    let out = '', idx = 0, open = null;
    const styleAt = i => runs.find(r => i >= r.start && i < r.end);
    const css = st => [st.fill && `color:${st.fill}`, st.fontFamily && `font-family:${st.fontFamily}`, st.fontWeight && `font-weight:${st.fontWeight}`,
      st.fontStyle && `font-style:${st.fontStyle}`, st.fontSize && `font-size:${st.fontSize}px`, st.underline && 'text-decoration:underline',
      st.textBackgroundColor && `background:${st.textBackgroundColor};box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:0 .08em`].filter(Boolean).join(';');
    for (const ch of Array.from(text)) {
      if (ch === '\n') { if (open) { out += '</span>'; open = null; } out += '<br>'; continue; }
      const st = styleAt(idx);
      if (st !== open) { if (open) out += '</span>'; if (st) out += `<span style="${css(st.style)}">`; open = st; }
      out += esc(ch); idx++;
    }
    if (open) out += '</span>';
    return out;
  }

  const SHADOWS = {
    'soft-card': '0 18px 44px rgba(20,18,14,.14), 0 3px 8px rgba(20,18,14,.06)',
    'studio-cutout': 'drop-shadow(0 26px 30px rgba(20,18,14,.24))',
    'sticky-note': '0 14px 22px rgba(20,18,14,.18)',
    'hard-offset': '8px 8px 0 #141414',
    'float': '0 30px 60px rgba(10,12,20,.22), 0 6px 14px rgba(10,12,20,.10)',
  };

  function boxStyle(el) {
    const s = [`left:${el.x}px`, `top:${el.y}px`, `width:${el.width}px`, `height:${el.height}px`];
    if (el.rotation) s.push(`transform:rotate(${el.rotation}deg)`);
    if (el.opacity !== undefined) s.push(`opacity:${el.opacity}`);
    if (el.blendMode && el.blendMode !== 'normal') s.push(`mix-blend-mode:${el.blendMode}`);
    if (el.hidden) s.push('display:none');
    return s;
  }

  function renderEl(el) {
    const s = boxStyle(el);
    let inner = '';
    const shadow = el.shadow ? `${el.shadow.offsetX}px ${el.shadow.offsetY}px ${el.shadow.blur}px ${el.shadow.color}` : null;
    switch (el.type) {
      case 'rect': case 'circle': case 'ellipse':
        s.push(`background:${el.fill ?? 'transparent'}`);
        if (el.stroke) s.push(`border:${el.strokeWidth ?? 2}px ${el.dash ? 'dashed' : 'solid'} ${el.stroke}`);
        s.push(`border-radius:${el.type === 'rect' ? (el.radius ?? 0) + 'px' : '50%'}`);
        if (shadow || SHADOWS[el.shadowPreset]) s.push(`box-shadow:${shadow ?? SHADOWS[el.shadowPreset]}`);
        break;
      case 'text': {
        s.push(`color:${el.fill ?? '#111'}`, `font-family:${el.fontFamily ?? 'Inter Tight'}`, `font-size:${el.fontSize ?? 32}px`, `font-weight:${el.fontWeight ?? 400}`,
          `line-height:${el.lineHeight ?? 1.15}`, `letter-spacing:${(el.charSpacing ?? 0) / 1000}em`, `text-align:${el.textAlign ?? 'left'}`);
        if (el.fontStyle) s.push(`font-style:${el.fontStyle}`);
        if (el.textDecoration) s.push(`text-decoration:${el.textDecoration}`, `text-decoration-thickness:${Math.max(2, (el.fontSize ?? 32) * 0.07)}px`);
        if (el.upper) s.push('text-transform:uppercase');
        if (el.textShadow) s.push(`text-shadow:${el.textShadow}`);
        if (el.valign) s.push('display:flex', 'flex-direction:column', `justify-content:${el.valign === 'middle' ? 'center' : el.valign === 'bottom' ? 'flex-end' : 'flex-start'}`);
        if (el.pre) s.push('white-space:pre', 'font-variant-ligatures:none');
        inner = el.valign ? `<div>${richText(el)}</div>` : richText(el);
        break;
      }
      case 'image':
        if (el.radius) s.push(`border-radius:${el.radius}px`, 'overflow:hidden');
        if (el.shadowPreset === 'soft-card') s.push(`box-shadow:${SHADOWS['soft-card']}`);
        inner = `<img src="${esc(el.dataUrl ?? el.assetPath)}" alt="" draggable="false" style="width:100%;height:100%;object-fit:${el.imageFit ?? 'contain'};object-position:${el.imagePosition ?? '50% 50%'};${el.shadowPreset === 'studio-cutout' ? `filter:${SHADOWS['studio-cutout']}` : ''}">`;
        break;
      case 'svg': case 'line':
        inner = el.svg ?? '';
        break;
    }
    return `<div class="ly ly-${el.type}${el.locked ? ' locked' : ''}" data-id="${esc(el.id)}" style="${s.join(';')}">${inner}</div>`;
  }

  /** Flechas: segmento entre los bordes de dos cajas, con punta y etiqueta. */
  function edgePoint(b, tx, ty) {
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2, dx = tx - cx, dy = ty - cy;
    if (!dx && !dy) return [cx, cy];
    const sx = dx ? (b.width / 2) / Math.abs(dx) : Infinity, sy = dy ? (b.height / 2) / Math.abs(dy) : Infinity, k = Math.min(sx, sy);
    return [cx + dx * k, cy + dy * k];
  }
  function connectorSvg(scene, el) {
    const a = scene.elements.find(e => e.id === el.connector.from), b = scene.elements.find(e => e.id === el.connector.to);
    if (!a || !b || a.hidden || b.hidden) return '';
    const c0 = el.stroke ?? '#111', w0 = el.strokeWidth ?? 3;
    if (el.route === 'side') {
      // Retorno por el lateral: sale por la derecha de A, sube/baja por fuera y entra por la derecha de B.
      const xr = Math.max(a.x + a.width, b.x + b.width) + (el.sideGap ?? 46), ya = a.y + a.height / 2, yb = b.y + b.height / 2, x1 = a.x + a.width + 8, x2 = b.x + b.width + 10, hd = 12 + w0 * 2;
      return `<path d="M${x1} ${ya} H${xr - 14} Q${xr} ${ya} ${xr} ${ya + Math.sign(yb - ya) * 14} V${yb - Math.sign(yb - ya) * 14} Q${xr} ${yb} ${xr - 14} ${yb} H${x2 + hd}" fill="none" stroke="${c0}" stroke-width="${w0}" stroke-linecap="round" ${el.dash ? `stroke-dasharray="${el.dash}"` : ''}/>
        <path d="M${x2} ${yb} L${x2 + hd} ${yb - hd * 0.55} L${x2 + hd} ${yb + hd * 0.55} Z" fill="${c0}"/>`;
    }
    const ac = [a.x + a.width / 2, a.y + a.height / 2], bc = [b.x + b.width / 2, b.y + b.height / 2];
    let [x1, y1] = edgePoint(a, bc[0], bc[1]), [x2, y2] = edgePoint(b, ac[0], ac[1]);
    const gap = el.gap ?? 10, len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    // Flechas de ida y vuelta: se desplazan en paralelo para no pisarse.
    if (el.offset) { x1 += -uy * el.offset; y1 += ux * el.offset; x2 += -uy * el.offset; y2 += ux * el.offset; }
    x1 += ux * gap; y1 += uy * gap; x2 -= ux * gap; y2 -= uy * gap;
    const c = el.stroke ?? '#111', w = el.strokeWidth ?? 3, head = 12 + w * 2;
    const bx = x2 - ux * head, by = y2 - uy * head, px = -uy * head * 0.55, py = ux * head * 0.55;
    let path;
    if (el.curve) { const mx = (x1 + x2) / 2 - uy * el.curve, my = (y1 + y2) / 2 + ux * el.curve; path = `M${x1} ${y1} Q${mx} ${my} ${bx} ${by}`; }
    else path = `M${x1} ${y1} L${bx} ${by}`;
    return `<path d="${path}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${el.dash ? `stroke-dasharray="${el.dash}"` : ''}/>
      <path d="M${x2} ${y2} L${bx + px} ${by + py} L${bx - px} ${by - py} Z" fill="${c}"/>`;
  }

  function render(scene, root, opts = {}) {
    root.classList.add('ly-root');
    root.style.cssText += `;position:relative;width:${W}px;height:${H}px;overflow:hidden;background:${scene.background}`;
    root.innerHTML = scene.elements.filter(e => !e.connector).map(renderEl).join('') + `<svg class="ly-wires" viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0;width:${W}px;height:${H}px;pointer-events:none;overflow:visible"></svg>`;
    // Las flechas van en su capa SVG, respetando el orden z entre ellas.
    wires(scene, root);
    root.__scene = scene;
    if (opts.fit !== false) fit(scene, root);
  }
  function wires(scene, root) {
    const svg = root.querySelector('.ly-wires'); if (!svg) return;
    svg.innerHTML = scene.elements.filter(e => e.connector && !e.hidden).map(e => `<g data-id="${esc(e.id)}">${connectorSvg(scene, e)}</g>`).join('');
    // Mantiene las flechas por encima de los fondos pero por debajo de lo que pidió estar encima.
    svg.style.zIndex = 1;
  }

  /** Reduce el cuerpo de los textos que no caben y lo escribe en la escena (no destructivo). */
  function fit(scene, root) {
    for (const el of scene.elements) {
      if (el.type !== 'text' || el.noFit) continue;
      const node = root.querySelector(`[data-id="${CSS.escape(el.id)}"]`); if (!node) continue;
      el.__base ??= el.fontSize;
      let size = el.__base; node.style.fontSize = size + 'px';
      const min = el.__base * 0.5;
      const inner = el.valign ? node.firstElementChild : null;
      const contentH = () => { if (inner) return inner.offsetHeight; const h = node.style.height; node.style.height = 'auto'; const v = node.offsetHeight; node.style.height = h; return v; };
      const over = () => contentH() > node.clientHeight + size * 0.12 || node.scrollWidth > node.clientWidth + 2;
      while (over() && size > min) { size = Math.max(min, size * 0.95); node.style.fontSize = size + 'px'; }
      el.fontSize = Math.round(size * 10) / 10;
    }
  }

  /* ───────────── Edición ───────────── */
  function makeEditable(root, onChange) {
    let sel = null, drag = null;
    const scene = () => root.__scene;
    const byId = id => scene().elements.find(e => e.id === id);
    const scale = () => root.getBoundingClientRect().width / W;
    const select = id => {
      root.querySelectorAll('.ly.sel').forEach(n => n.classList.remove('sel'));
      sel = id; const n = id && root.querySelector(`.ly[data-id="${CSS.escape(id)}"]`);
      if (n) n.classList.add('sel');
      onChange?.({ type: 'select', id });
    };
    root.addEventListener('pointerdown', e => {
      const n = e.target.closest('.ly'); if (!n || n.isContentEditable) return;
      const el = byId(n.dataset.id); if (!el || el.locked) { select(null); return; }
      select(el.id);
      const followers = scene().elements.filter(f => f.anchor === el.id);
      drag = { el, followers, x: e.clientX, y: e.clientY, ox: el.x, oy: el.y, fo: followers.map(f => [f.x, f.y]) };
      root.setPointerCapture(e.pointerId); e.preventDefault();
    });
    root.addEventListener('pointermove', e => {
      if (!drag) return;
      const k = scale(), dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k;
      const move = (el, x, y) => { el.x = Math.round(x); el.y = Math.round(y); el.edited = true; const n = root.querySelector(`.ly[data-id="${CSS.escape(el.id)}"]`); if (n) { n.style.left = el.x + 'px'; n.style.top = el.y + 'px'; } };
      move(drag.el, drag.ox + dx, drag.oy + dy);
      drag.followers.forEach((f, i) => move(f, drag.fo[i][0] + dx, drag.fo[i][1] + dy));
      wires(scene(), root);
    });
    root.addEventListener('pointerup', () => { if (drag) onChange?.({ type: 'move', id: drag.el.id }); drag = null; });
    root.addEventListener('dblclick', e => {
      const n = e.target.closest('.ly-text'); if (!n) return;
      const el = byId(n.dataset.id); if (!el || el.locked) return;
      n.contentEditable = 'true'; n.focus();
      document.getSelection()?.selectAllChildren(n);
      n.addEventListener('blur', () => {
        n.contentEditable = 'false';
        const text = n.innerText.replace(/\n$/, '');
        if (text !== el.text) {
          // Conserva los runs dentro del nuevo largo (el editor real hace lo mismo con Fabric).
          const len = Array.from(text.replace(/\n/g, '')).length;
          el.textStyles = (el.textStyles ?? []).filter(r => r.start < len).map(r => ({ ...r, end: Math.min(r.end, len) }));
          el.text = text; el.edited = true;
        }
        n.outerHTML = renderEl(el); fit({ elements: [el] }, root); onChange?.({ type: 'text', id: el.id });
      }, { once: true });
    });
    return { select, refresh: () => { render(scene(), root); select(sel); } };
  }

  window.PolyLayers = { W, H, render, fit, wires, makeEditable, richText };
})();
