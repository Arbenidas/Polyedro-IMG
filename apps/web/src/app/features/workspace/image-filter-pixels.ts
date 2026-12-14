import type { SocialCanvasElement } from "@polyedro/contracts";

/**
 * Filtros de imprenta por píxeles (riso, bitmap, trama…). Va aparte del lienzo para
 * que la portada pueda usarlos sin cargar Fabric.
 */
export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [20, 20, 20];
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}

/** Tintas por defecto de cada filtro de imprenta (se pueden cambiar en el panel). */
export const FILTER_INKS: Partial<Record<NonNullable<SocialCanvasElement["imageFilter"]>, [string, string]>> = {
  duotone: ["#161514", "#E85527"],
  risograph: ["#2257D4", "#FF48B0"],
  lino: ["#1F3FD1", "#F3EEE2"],
  bitmap: ["#1F4FD8", "#F3EEE2"],
  "halftone-ink": ["#E3392A", "#F3EEE2"],
  posterize: ["#15130F", "#F6C21C"],
};

/** Ruido determinista: la misma imagen siempre sale con el mismo grano. */
const grainAt = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (((h ^ (h >>> 16)) >>> 0) / 4294967295);
};

export function applyImageFilterPixels(ctx: CanvasRenderingContext2D, w: number, h: number, element: Pick<SocialCanvasElement, "imageFilter" | "duotoneColors">) {
  const filter = element.imageFilter;
  if (!filter || filter === "none") return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const lumAt = (i: number) => (0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!) / 255;
  const [inkA, inkB] = element.duotoneColors ?? FILTER_INKS[filter] ?? ["#161514", "#E85527"];
  const A = hexToRgb(inkA), B = hexToRgb(inkB);
  // El tamaño del "punto" crece con la imagen para que la trama se vea igual en cualquier escala.
  const unit = Math.max(1, Math.round(Math.min(w, h) / 420));

  if (filter === "bw-contrast" || filter === "halftone-bw") {
    const contrast = filter === "halftone-bw" ? 1.55 : 1.32;
    const step = 4;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3]! === 0) continue;
        const lum = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;
        let v = Math.min(255, Math.max(0, (lum - 128) * contrast + 128));
        if (filter === "halftone-bw") {
          const dot = ((x % step) - step / 2) ** 2 + ((y % step) - step / 2) ** 2;
          const threshold = (1 - v / 255) * (step * step * 0.45);
          v = dot < threshold ? Math.max(18, v * 0.45) : Math.min(248, v * 1.12);
        }
        d[i] = d[i + 1] = d[i + 2] = v;
      }
    }
  } else if (filter === "duotone") {
    const [dr, dg, db] = A, [lr, lg, lb] = B;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]! === 0) continue;
      const t = lumAt(i);
      d[i] = Math.round(dr + (lr - dr) * t);
      d[i + 1] = Math.round(dg + (lg - dg) * t);
      d[i + 2] = Math.round(db + (lb - db) * t);
    }
  } else if (filter === "risograph") {
    // Dos tintas que se superponen (multiplicar) con registro desplazado, trama y grano de papel.
    const src = new Uint8ClampedArray(d);
    const off = 3 * unit, offY = Math.round(off * .6), cell = 5 * unit;
    const dens = (x: number, y: number, ink: 0 | 1) => {
      x = Math.min(w - 1, Math.max(0, Math.round(x))); y = Math.min(h - 1, Math.max(0, Math.round(y)));
      const i = (y * w + x) * 4;
      if (src[i + 3]! < 8) return 0;
      const r = src[i]! / 255, g = src[i + 1]! / 255, b = src[i + 2]! / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      // Tinta A carga las sombras; tinta B los medios tonos y los colores cálidos.
      const v = ink === 0 ? Math.pow(1 - lum, 1.15) * 1.08 : Math.min(1, (1 - lum) * 0.7 + Math.max(0, r - b) * 0.9 + Math.max(0, r - g) * 0.3);
      const angle = ink === 0 ? 0.26 : 1.31;
      const cx = x * Math.cos(angle) - y * Math.sin(angle), cy = x * Math.sin(angle) + y * Math.cos(angle);
      const fx = (cx / cell) % 1, fy = (cy / cell) % 1;
      const dist = Math.hypot((fx < 0 ? fx + 1 : fx) - .5, (fy < 0 ? fy + 1 : fy) - .5);
      const dot = dist < Math.sqrt(Math.max(0, v) / Math.PI) ? 1 : 0;
      return Math.min(1, Math.max(0, dot * 0.92 + (grainAt(x, y + ink * 9973) - .5) * 0.22) * src[i + 3]! / 255);
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const a = dens(x, y, 0), b = dens(x + off, y - offY, 1);
        const alpha = 1 - (1 - a) * (1 - b);
        if (alpha < .02) { d[i + 3] = 0; continue; }
        for (let c = 0; c < 3; c++) {
          const over = 255 * (1 - a * (1 - A[c]! / 255)) * (1 - b * (1 - B[c]! / 255));
          d[i + c] = Math.max(0, Math.min(255, (over - (1 - alpha) * 255) / alpha));
        }
        d[i + 3] = Math.round(alpha * 255 * .94);
      }
    }
  } else if (filter === "lino" || filter === "bitmap" || filter === "halftone-ink") {
    // Una sola tinta sobre el papel del fondo: lo claro se vuelve transparente.
    const lum = new Float32Array(w * h);
    for (let p = 0, i = 0; p < w * h; p++, i += 4) lum[p] = d[i + 3]! < 8 ? 1 : Math.min(1, Math.max(0, (lumAt(i) - .5) * 1.35 + .5));
    if (filter === "bitmap") {
      // Difusión de error (Floyd–Steinberg) en bloques para que el puntito se vea.
      const bw = Math.ceil(w / unit), bh = Math.ceil(h / unit), g = new Float32Array(bw * bh);
      for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) g[by * bw + bx] = lum[Math.min(h - 1, by * unit) * w + Math.min(w - 1, bx * unit)]!;
      for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
        const k = by * bw + bx, old = g[k]!, nv = old < .5 ? 0 : 1, err = old - nv; g[k] = nv;
        if (bx + 1 < bw) g[k + 1]! += err * 7 / 16;
        if (by + 1 < bh) { if (bx > 0) g[k + bw - 1]! += err * 3 / 16; g[k + bw]! += err * 5 / 16; if (bx + 1 < bw) g[k + bw + 1]! += err / 16; }
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) lum[y * w + x] = g[Math.floor(y / unit) * bw + Math.floor(x / unit)]!;
    }
    const cell = 7 * unit;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x, i = p * 4;
        const origA = d[i + 3]! / 255;
        let ink = 0;
        if (filter === "bitmap") ink = lum[p]! < .5 ? 1 : 0;
        else if (filter === "halftone-ink") {
          const ang = 0.785, cx = x * Math.cos(ang) - y * Math.sin(ang), cy = x * Math.sin(ang) + y * Math.cos(ang);
          const fx = ((cx / cell) % 1 + 1) % 1 - .5, fy = ((cy / cell) % 1 + 1) % 1 - .5;
          ink = Math.hypot(fx, fy) < Math.sqrt((1 - lum[p]!) / Math.PI) ? 1 : 0;
        } else {
          // Linóleo: umbral con vetas horizontales de gubia y motas de papel.
          const gouge = Math.sin(y / (2.2 * unit) + grainAt(Math.floor(x / (18 * unit)), 7) * 6) * .06;
          const speck = grainAt(x, y) < .08 ? .35 : 0;
          ink = lum[p]! + gouge + speck + (grainAt(x >> 1, y >> 1) - .5) * .16 < .52 ? 1 : 0;
        }
        if (!ink || origA === 0) { d[i + 3] = 0; continue; }
        d[i] = A[0]; d[i + 1] = A[1]; d[i + 2] = A[2]; d[i + 3] = Math.round(255 * origA);
      }
    }
  } else if (filter === "photocopy") {
    for (let y = 0; y < h; y++) {
      const streak = grainAt(0, Math.floor(y / 3)) < .04 ? .12 : 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3]! === 0) continue;
        let v = (lumAt(i) - .5) * 2.4 + .5 + (grainAt(x, y) - .5) * .35 - streak + (grainAt(Math.floor(x / 40), 3) - .5) * .08;
        v = v < .42 ? .06 : v < .6 ? .5 : .97;
        d[i] = d[i + 1] = d[i + 2] = Math.round(v * 255);
      }
    }
  } else if (filter === "posterize") {
    // Cartel serigráfico: tres planos (tinta oscura, color y papel).
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3]! === 0) continue;
      const t = lumAt(i);
      const [r, g, b] = t < .36 ? A : t < .68 ? B : [246, 239, 224];
      d[i] = r!; d[i + 1] = g!; d[i + 2] = b!;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

