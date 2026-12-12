// Plan del showroom "capas con calidad IA": por estilo, el texto de cada lámina (mismo contenido
// que los showrooms solo IA, para compararlos) + la zona donde irá la tipografía + el plato
// visual que la IA debe pintar SIN texto, dejando esa zona despejada.
import { CAROUSELS, INTERNAL } from "../showroom-estilos/content.mjs";
import { SETS } from "../showroom-referencias/content.mjs";

const fromEstilos = id => {
  const c = [...CAROUSELS, ...INTERNAL].find(x => x.style === id);
  return {
    topic: c.topic, palette: c.palette,
    slides: [
      { kind: "cover", kicker: c.cover.kicker, title: c.cover.title, key: c.cover.key, body: c.cover.sub },
      ...c.points.map(p => ({ kind: "point", n: p.n, title: p.t, body: p.d })),
      { kind: "closing", title: c.cta.title, body: c.cta.body, button: c.cta.button },
    ],
  };
};
const fromRefs = (setId) => {
  const c = SETS.find(x => x.id === setId);
  return {
    topic: c.topic, palette: c.palette,
    slides: c.slides.map((s, i) => ({ kind: i === 0 ? "cover" : i === c.slides.length - 1 ? "closing" : "point", kicker: s.kicker, n: s.n, title: s.title, body: s.body, button: s.button, url: s.url, callouts: s.callouts })),
  };
};

// zone: dónde va la tipografía (top | bottom | left | right | center). plate: escena SIN texto.
export const PLAN = {
  "desk-collage": {
    ...fromEstilos("desk-collage"),
    zones: ["center", "top", "bottom", "top", "center"],
    plates: [
      "Overhead view of a green cutting mat with a white grid. A mechanical keyboard enters from the top-left corner, wired earbuds top-right, a coffee cup bottom-left, a yellow sticky pad bottom-right, small paper stars scattered near the corners. The whole central area is EMPTY mat.",
      "Overhead green cutting mat. In the bottom half, an open laptop seen from above showing colourful code on its screen, a ruler beside it. The top 55% is EMPTY mat.",
      "Overhead green cutting mat. In the top half, a printed black terminal window on paper taped with masking tape at the corners, a pair of yellow scissors beside it. The bottom 50% is EMPTY mat.",
      "Overhead green cutting mat. In the bottom half, three blank kraft paper luggage tags tied with string to a metal key ring, a roll of masking tape and pliers. The top 50% is EMPTY mat.",
      "Overhead green cutting mat framed by a loose ring of small objects all around the edges (a USB stick, a mouse, a notebook, a pencil, a camera, a sticky pad). The central 60% is EMPTY mat.",
    ],
  },
  "swiss-grid": {
    ...fromEstilos("swiss-grid"),
    zones: ["top", "left", "bottom", "top", "left"],
    plates: [
      "Bone cream paper with a fine printed grid of thin red-grey lines. In the bottom-right area, a crisp high-contrast black and white photo cutout of a laptop showing a browser window with a loading bar, a thin vermilion cable running off the right edge. The top 55% is EMPTY paper with only the grid.",
      "Bone cream paper with the fine grid. On the right 45%, a clean Swiss diagram drawn in thin black lines: two empty rectangles stacked vertically connected by a vermilion arrow. The left 55% is EMPTY paper with only the grid.",
      "Bone cream paper with the fine grid. The top half shows a black and white photo of a browser address bar cropped huge with a padlock icon (no readable text), bleeding off the top edge. The bottom 50% is EMPTY paper.",
      "Bone cream paper with the fine grid. The bottom half shows a black and white photo of a laptop showing a browser developer tools panel with rows of vermilion loading bars (no readable text). The top 50% is EMPTY paper.",
      "Bone cream paper with the fine grid. On the right side, a black and white photo of a vintage stopwatch with soft shadow. The left 55% is EMPTY paper.",
    ],
  },
  "paper-folder": {
    ...fromRefs("carpeta"),
    zones: ["center", "center", "top", "left", "center"],
    plates: [
      "A cream manila file folder with papers inside lies on a real desk (laptop top-left, pegboard, open book underneath), soft daylight, shot slightly from above; the folder front is large, BLANK and occupies the central 70% of the frame; a paper clip on its top-right corner, a small alarm clock top-left and a tablet bottom-left overlapping the folder edges.",
      "Overhead flat-lay of a desk: a single BLANK cream sheet of paper lies slightly rotated in the center taking 65% of the frame; a red tomato kitchen timer in the top-right corner, a phone face down and a pencil at the bottom edge.",
      "Close-up from above of an open paper planner: the bottom 55% is a monthly calendar grid with three days circled in red pen connected by a hand-drawn arrow; a fan of flashcards with a binder clip in the bottom-left; the top 45% is a BLANK cream index card taped with washi tape across the planner.",
      "A small whiteboard photographed straight on, on a pegboard wall: on the right half a simple hand-drawn sketch of a sun, a plant and arrows; on the left half a BLANK cream paper sheet pinned with a magnet; a marker on the ledge.",
      "Side view at desk level: the cream folder lying closed on a short stack of books, papers sticking out, a cup of tea with a tea bag; a large BLANK cream paper label covers the folder front in the center.",
    ],
  },
};
