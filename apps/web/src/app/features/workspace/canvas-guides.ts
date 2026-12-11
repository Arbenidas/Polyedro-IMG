/** Guías inteligentes del lienzo: al mover un elemento, se ajusta a los bordes y
 *  centros de la lámina y de los demás elementos, como en un editor de diseño. */
export type Box = { left: number; top: number; width: number; height: number };
export type Guide = { axis: "x" | "y"; at: number };
export type Snap = { dx: number; dy: number; guides: Guide[] };

const stops = (start: number, size: number) => [start, start + size / 2, start + size];

function nearest(own: number[], targets: number[], threshold: number) {
  let best: { delta: number; at: number } | null = null;
  for (const value of own) for (const target of targets) {
    const delta = target - value;
    if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, at: target };
  }
  return best;
}

export function snapBox(box: Box, others: Box[], frame: { width: number; height: number }, threshold: number): Snap {
  const xs = [0, frame.width / 2, frame.width, ...others.flatMap(o => stops(o.left, o.width))];
  const ys = [0, frame.height / 2, frame.height, ...others.flatMap(o => stops(o.top, o.height))];
  const x = nearest(stops(box.left, box.width), xs, threshold);
  const y = nearest(stops(box.top, box.height), ys, threshold);
  const guides: Guide[] = [];
  if (x) guides.push({ axis: "x", at: x.at });
  if (y) guides.push({ axis: "y", at: y.at });
  return { dx: x?.delta ?? 0, dy: y?.delta ?? 0, guides };
}
