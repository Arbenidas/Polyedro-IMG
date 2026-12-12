// Capa común de los showrooms: barra con el avance (anterior / siguiente) y visor de láminas a pantalla completa.
(() => {
  const qs = new URLSearchParams(location.search);
  if (qs.get('solo') || qs.get('sheet')) return; // modos de captura: sin añadidos

  const base = new URL('./', document.currentScript.src).href; // .../showrooms/
  const list = window.SHOWROOMS || [];
  const rel = location.href.split('?')[0].split('#')[0].replace(base, '');
  const here = list.findIndex(([dir]) => dir.endsWith('.html') ? rel === dir : rel === dir + '/' || rel === dir + '/index.html');
  const href = dir => base + (dir.endsWith('.html') ? dir : dir + '/');

  /* ---------- Barra superior y pie ---------- */
  if (here >= 0) {
    const [, day, , title] = list[here], prev = list[here - 1], next = list[here + 1];
    const bar = document.createElement('nav');
    bar.className = 'srbar';
    bar.setAttribute('aria-label', 'Showrooms');
    bar.innerHTML = `<a class="back" href="${base}">‹ Todos</a>
      <span class="where"><b>${title}</b><small>${String(here + 1).padStart(2, '0')} de ${list.length} · ${day}</small></span>
      <span class="step"><a href="${prev ? href(prev[0]) : '#'}" aria-label="Showroom anterior" aria-disabled="${!prev}">‹</a><a href="${next ? href(next[0]) : '#'}" aria-label="Showroom siguiente" aria-disabled="${!next}">›</a></span>`;
    document.body.prepend(bar);
    const foot = document.createElement('nav');
    foot.className = 'srnext';
    foot.setAttribute('aria-label', 'Seguir viendo');
    foot.innerHTML = (prev ? `<a class="prev" href="${href(prev[0])}"><small>‹ Anterior</small>${prev[3]}</a>` : '<span class="empty"></span>')
      + (next ? `<a class="next" href="${href(next[0])}"><small>Siguiente ›</small>${next[3]}</a>` : `<a class="next" href="${base}"><small>Fin del recorrido</small>Volver a todos</a>`);
    document.body.append(foot);
  }

  /* ---------- Visor ---------- */
  // Abre en grande las láminas (imagen o compuestas por capas) de una serie: se desliza entre ellas,
  // se amplía con dos dedos o doble toque, y el botón «atrás» del celular lo cierra.
  if (document.documentElement.dataset.viewer === 'off') return;
  const GROUP = '.row, .grid, .strip';
  const SKIP = '.head, .up, .ups, .seller, .thumb, .stage, .scaler, .srview, .srbar';
  const isImg = el => el instanceof HTMLImageElement && el.closest(GROUP) && !el.closest(SKIP + ', .cell, .ly, .ly-root') && el.getBoundingClientRect().width > 40 && el.naturalWidth > 0;
  // Tamaño real de la escena de una lámina por capas: su raíz va escalada con transform: scale(k).
  const sceneSize = cell => {
    const root = cell.firstElementChild; if (!root) return null;
    const k = parseFloat((root.style.transform.match(/scale\(([\d.]+)/) || [])[1]);
    if (!k || !cell.clientWidth) return null;
    return { w: Math.round(cell.clientWidth / k), h: Math.round(cell.clientHeight / k) };
  };
  const isCell = el => el?.classList?.contains('cell') && el.closest(GROUP) && !!sceneSize(el);
  const isSlide = el => isImg(el) || isCell(el);
  const slideOf = target => {
    const cell = target.closest?.('.cell');
    if (cell && isCell(cell)) return cell;
    const img = target.closest?.('img');
    return img && isImg(img) ? img : null;
  };

  let view = null, pushed = false, lastFocus = null, hinted = false;
  const removeView = () => {
    if (!view) return;
    view.remove(); view = null;
    document.documentElement.classList.remove('srlock');
    removeEventListener('keydown', onKey);
    removeEventListener('resize', fitAll);
    lastFocus?.focus?.({ preventScroll: true });
  };
  const close = () => { if (pushed) { pushed = false; history.back(); } removeView(); };
  addEventListener('popstate', () => { if (view) { pushed = false; removeView(); } });
  const onKey = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') go(e.key === 'ArrowRight' ? 1 : -1);
  };
  const go = d => { const t = view?.querySelector('.track'); if (t) t.scrollBy({ left: d * t.clientWidth, behavior: 'smooth' }); };

  const sectionTitle = el => {
    const sec = el.closest('section, .topic, .piece, article') || el.parentElement;
    const h = sec?.querySelector('h2, h3, .head b, .brief h2, b');
    return (h?.textContent || document.title.replace(/^Polyedro\s*·\s*/, '')).trim();
  };

  // Lámina compuesta por capas: se clona su escena y se escala para llenar la pantalla.
  const fitClone = fig => {
    const box = fig.querySelector('.sv-scene'); if (!box) return;
    const root = box.firstElementChild, W = +box.dataset.w, H = +box.dataset.h;
    const k = Math.min((fig.clientWidth - 20) / W, fig.clientHeight / H);
    box.style.width = `${W * k}px`; box.style.height = `${H * k}px`;
    root.style.transform = `scale(${k})`;
  };
  const fitAll = () => view?.querySelectorAll('figure').forEach(fitClone);

  const open = start => {
    const group = start.closest(GROUP);
    const items = [...group.querySelectorAll('img, .cell')].filter(isSlide);
    const first = Math.max(0, items.indexOf(start));
    lastFocus = document.activeElement;
    view = document.createElement('div');
    view.className = 'srview';
    view.setAttribute('role', 'dialog');
    view.setAttribute('aria-modal', 'true');
    view.setAttribute('aria-label', 'Láminas a pantalla completa');
    view.innerHTML = `<header><span class="n">${first + 1} / ${items.length}</span><span class="t"></span><button type="button" class="x" aria-label="Cerrar">✕</button></header>
      <div class="track"></div>
      <footer>${items.length > 1 ? items.map((_, k) => `<i${k === first ? ' class="on"' : ''}></i>`).join('') : ''}</footer>
      ${items.length > 1 ? '<button type="button" class="nav prev" aria-label="Anterior">‹</button><button type="button" class="nav next" aria-label="Siguiente">›</button>' : ''}
      ${hinted ? '' : '<p class="hint">Pellizca o toca dos veces para ampliar</p>'}`;
    hinted = true;
    view.querySelector('.t').textContent = sectionTitle(start);
    const track = view.querySelector('.track');
    for (const it of items) {
      const fig = document.createElement('figure'), zw = document.createElement('div');
      zw.className = 'zw';
      if (it.tagName === 'IMG') {
        const img = document.createElement('img');
        img.src = it.currentSrc || it.src; img.alt = it.alt || ''; img.draggable = false;
        zw.append(img);
      } else {
        const src = it.firstElementChild, box = document.createElement('div'), root = src.cloneNode(true);
        const size = sceneSize(it); box.className = 'sv-scene'; box.dataset.w = size.w; box.dataset.h = size.h;
        root.style.position = 'absolute'; root.style.left = '0'; root.style.top = '0'; root.style.transformOrigin = '0 0';
        box.append(root); zw.append(box);
      }
      fig.append(zw); track.append(fig);
    }
    document.body.append(view);
    document.documentElement.classList.add('srlock');
    fitAll();
    track.scrollLeft = first * track.clientWidth;
    history.pushState({ srview: true }, ''); pushed = true;

    const dots = [...view.querySelectorAll('footer i')], num = view.querySelector('.n');
    let cur = first;
    track.addEventListener('scroll', () => {
      const k = Math.round(track.scrollLeft / track.clientWidth);
      if (k !== cur) { reset(track.children[cur]); cur = k; }
      num.textContent = `${k + 1} / ${items.length}`;
      dots.forEach((d, j) => d.classList.toggle('on', j === k));
    }, { passive: true });
    view.querySelector('.x').addEventListener('click', close);
    view.querySelector('.prev')?.addEventListener('click', () => go(-1));
    view.querySelector('.next')?.addEventListener('click', () => go(1));
    addEventListener('keydown', onKey);
    addEventListener('resize', fitAll);
    zoomable(track);
    view.querySelector('.x').focus({ preventScroll: true });
  };

  /* Zoom: dos dedos amplían alrededor del punto medio, un dedo mueve la lámina ampliada,
     doble toque alterna entre 1× y 2,5×. Sin ampliar, el carrusel se desliza de forma nativa. */
  const Z = new WeakMap();
  const state = fig => { let z = Z.get(fig); if (!z) Z.set(fig, z = { z: 1, x: 0, y: 0 }); return z; };
  const apply = (fig, animate) => {
    const s = state(fig), zw = fig.firstElementChild;
    const maxX = Math.max(0, (zw.offsetWidth * s.z - fig.clientWidth) / 2 + 20);
    const maxY = Math.max(0, (zw.offsetHeight * s.z - fig.clientHeight) / 2 + 20);
    s.x = Math.max(-maxX, Math.min(maxX, s.x)); s.y = Math.max(-maxY, Math.min(maxY, s.y));
    zw.style.transition = animate ? 'transform .22s ease-out' : 'none';
    zw.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.z})`;
    const zoomed = s.z > 1.01;
    fig.closest('.track')?.classList.toggle('zoomed', zoomed);
    fig.closest('.srview')?.classList.toggle('zooming', zoomed);
  };
  const reset = fig => { if (!fig) return; Object.assign(state(fig), { z: 1, x: 0, y: 0 }); apply(fig, true); };
  const zoomable = track => {
    const pts = new Map(); let start = null, lastTap = 0, moved = false;
    const rel = (fig, p) => { const r = fig.getBoundingClientRect(); return { x: p.x - (r.left + r.width / 2), y: p.y - (r.top + r.height / 2) }; };
    track.addEventListener('pointerdown', e => {
      const fig = e.target.closest('figure'); if (!fig) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false;
      const s = state(fig), list = [...pts.values()];
      if (list.length === 2) {
        const m = { x: (list[0].x + list[1].x) / 2, y: (list[0].y + list[1].y) / 2 };
        start = { fig, z: s.z, x: s.x, y: s.y, d: Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y), m: rel(fig, m) };
      } else if (list.length === 1 && s.z > 1.01) {
        start = { fig, pan: true, x: s.x, y: s.y, px: e.clientX, py: e.clientY };
        try { track.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ }
      } else start = null;
    });
    track.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!start) return;
      const s = state(start.fig), list = [...pts.values()];
      if (list.length >= 2 && start.d) {
        const d = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        const m = rel(start.fig, { x: (list[0].x + list[1].x) / 2, y: (list[0].y + list[1].y) / 2 });
        s.z = Math.max(1, Math.min(5, start.z * d / start.d));
        s.x = m.x - (start.m.x - start.x) * (s.z / start.z);
        s.y = m.y - (start.m.y - start.y) * (s.z / start.z);
        moved = true; apply(start.fig);
      } else if (start.pan) {
        s.x = start.x + e.clientX - start.px; s.y = start.y + e.clientY - start.py;
        if (Math.abs(e.clientX - start.px) + Math.abs(e.clientY - start.py) > 6) moved = true;
        apply(start.fig);
      }
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      const fig = e.target.closest?.('figure') || start?.fig;
      if (start?.fig && state(start.fig).z <= 1.03) reset(start.fig);
      if (pts.size === 0) {
        if (!moved && fig && e.type === 'pointerup') {
          const now = Date.now();
          if (now - lastTap < 300) {
            const s = state(fig);
            if (s.z > 1.01) reset(fig);
            else { const p = rel(fig, { x: e.clientX, y: e.clientY }); Object.assign(s, { z: 2.5, x: -p.x * 1.5, y: -p.y * 1.5 }); apply(fig, true); }
            lastTap = 0;
          } else lastTap = now;
        }
        start = null;
      } else if (pts.size === 1 && start?.fig && state(start.fig).z > 1.01) {
        const [p] = [...pts.values()], s = state(start.fig);
        start = { fig: start.fig, pan: true, x: s.x, y: s.y, px: p.x, py: p.y };
      }
    };
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
    // Rueda + Ctrl (o el gesto de pellizco del trackpad) amplía en escritorio.
    track.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const fig = e.target.closest('figure'); if (!fig) return;
      const s = state(fig), z0 = s.z, p = rel(fig, { x: e.clientX, y: e.clientY });
      s.z = Math.max(1, Math.min(5, s.z * Math.exp(-e.deltaY / 200)));
      s.x = p.x - (p.x - s.x) * (s.z / z0); s.y = p.y - (p.y - s.y) * (s.z / z0);
      if (s.z <= 1.01) reset(fig); else apply(fig);
    }, { passive: false });
  };

  // En fase de captura: el visor sustituye al zoom propio de cada página para estas láminas.
  document.addEventListener('click', e => {
    if (view) return;
    const slide = slideOf(e.target);
    if (!slide) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    open(slide);
  }, true);

  // Las páginas por capas reescalan al cambiar el tamaño: se avisa una vez cargada la capa móvil.
  addEventListener('load', () => dispatchEvent(new Event('resize')));
})();
