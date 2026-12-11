/*
 * Puente entre las láminas del editor (SocialSlide con su escena de lienzo) y
 * el motor del carrusel v2. Es el único camino de render del carrusel:
 *
 * - las láminas de un borrador v2 traen su versión `carousel.slide`;
 * - las de borradores anteriores (o del modo local) se convierten al vuelo.
 */
import type { CarouselArt, CarouselDoc, CarouselSlide, SocialArtDirection, SocialCanvasScene, SocialSlide } from "@polyedro/contracts";
import { composeCarousel, composeSlide } from "./carousel-compose";
import { CAROUSEL_STYLES } from "./carousel-styles";
import type { CarouselStyleId } from "./carousel.model";

export const CAROUSEL_STYLE_IDS = Object.keys(CAROUSEL_STYLES) as CarouselStyleId[];

/** El estilo v2 que corresponde a una dirección guardada (las antiguas se traducen). */
export function styleIdFor(direction?: SocialArtDirection | string): CarouselStyleId {
  if (direction && (CAROUSEL_STYLE_IDS as string[]).includes(direction)) return direction as CarouselStyleId;
  if (direction === "swiss" || direction === "type-poster" || direction === "big-number" || direction === "press-sheet") return "swiss-orange";
  if (direction === "color-block" || direction === "pop-card" || direction === "lime-poster" || direction === "bubbles") return "neo-brutal";
  return "grid-stickers";
}

const sentences = (text: string) => text.match(/[^.!?]+[.!?]*/g)?.map(part => part.trim()).filter(Boolean) ?? [];

/** Convierte una lámina del formato anterior en una receta v2. */
export function legacyToCarousel(slide: SocialSlide, index: number, total: number): CarouselSlide {
  const title = (slide.heading ?? "").trim() || "Sin título";
  const kicker = slide.kicker?.trim() || undefined;
  const body = (slide.body ?? "").trim();
  if (index === 0) return { recipe: "hero", kicker, title, subtitle: body || undefined };
  if (total > 1 && index === total - 1) {
    const points = sentences(body).slice(0, 3);
    return points.length >= 2 ? { recipe: "cta", kicker, title, points, action: "Guarda este post" } : { recipe: "note", kicker, title, body, icon: "bookmark" };
  }
  const items = slide.visual?.items ?? [];
  if (slide.stat?.value) return { recipe: "stat", kicker, title, value: slide.stat.value, caption: slide.stat.caption ?? body };
  if (slide.visual?.kind === "comparison" && items.length >= 2) {
    const side = (item: { label: string; detail: string }, icon: string) => ({ title: item.label, caption: item.detail, pictogram: { shape: "link" as const, from: icon, to: "check" } });
    return { recipe: "versus", kicker, title, subtitle: body || undefined, left: side(items[0]!, "route"), right: side(items[1]!, "ai") };
  }
  if (slide.diagram?.nodes?.length && slide.diagram.nodes.length >= 2) {
    return { recipe: "chain", kicker, title, nodes: slide.diagram.nodes.slice(0, 4).map((node, i) => ({ id: node.id ?? String(i), icon: "layers", label: node.label, caption: node.detail })) };
  }
  if (items.length >= 2) return { recipe: "steps", kicker, title, steps: items.slice(0, 4).map(item => ({ title: item.label, caption: item.detail })) };
  return { recipe: "note", kicker, title, body, icon: slide.visual?.icon };
}

export function carouselSlideOf(slide: SocialSlide, index: number, total: number): CarouselSlide {
  return slide.carousel?.slide ?? legacyToCarousel(slide, index, total);
}

/** Las láminas del editor para un documento v2 (sin escena: se compone después). */
export function slidesFromDoc(doc: CarouselDoc, idPrefix = ""): SocialSlide[] {
  return doc.slides.map((slide, index) => ({
    id: idPrefix ? `${idPrefix}:slide:${index}` : crypto.randomUUID(),
    heading: slide.title,
    body: summary(slide),
    kicker: slide.kicker ?? "",
    type: index === 0 ? "cover" : index === doc.slides.length - 1 ? "closing" : "explain",
    carousel: { slide, ...(index === 0 && doc.art ? { art: doc.art } : {}) },
  }));
}

/** Texto plano de una lámina, para el panel de texto, la leyenda alternativa y la publicación. */
function summary(slide: CarouselSlide): string {
  switch (slide.recipe) {
    case "hero": return slide.subtitle ?? "";
    case "versus": return `${slide.left.title}: ${slide.left.caption} ${slide.right.title}: ${slide.right.caption}`;
    case "chain": case "hub": return slide.nodes.map(node => node.label).join(" → ");
    case "steps": return slide.steps.map((step, i) => `${i + 1}. ${step.title}`).join(" ");
    case "stat": return `${slide.value} ${slide.caption}`;
    case "myth": return `Mito: ${slide.myth} Realidad: ${slide.fact}`;
    case "cta": return [...slide.points, slide.action].join(" ");
    case "note": return slide.body;
  }
}

/** Compone una lámina del editor con el motor v2. */
export function composeSocialSlide(slide: SocialSlide, index: number, total: number, direction?: SocialArtDirection | string, brand = "", art?: CarouselArt): SocialCanvasScene {
  const styleId = styleIdFor(direction);
  const recipe = carouselSlideOf(slide, index, total);
  const coverArt = art ?? slide.carousel?.art;
  const scene = index === 0 && recipe.recipe === "hero" && coverArt?.plate
    ? composeCarousel({ version: 2, style: styleId, brand, art: coverArt, slides: [recipe] })[0]!
    : composeSlide(recipe, index, total, CAROUSEL_STYLES[styleId], brand);
  return { ...scene, direction: styleId };
}

/** Compone (o recompone conservando lo editado) todas las láminas del carrusel. */
export function composeSocialSlides(slides: SocialSlide[], direction: SocialArtDirection | string | undefined, brand: string, merge: (previous: SocialCanvasScene | undefined, next: SocialCanvasScene) => SocialCanvasScene): SocialSlide[] {
  return slides.map((slide, index) => ({ ...slide, scene: merge(slide.scene, composeSocialSlide(slide, index, slides.length, direction, brand)) }));
}

/**
 * Aplica un texto nuevo (reescritura o edición en el panel) a la lámina y a su
 * versión v2, que es la que se dibuja. Sin esto, la lámina se recomponía con
 * el texto anterior.
 */
export function withSlideText(slide: SocialSlide, text: { heading?: string; body?: string; kicker?: string }): SocialSlide {
  const next: SocialSlide = { ...slide, ...text };
  const current = slide.carousel?.slide;
  if (!current) return next;
  const updated = { ...current, title: text.heading ?? current.title, kicker: text.kicker ?? current.kicker } as CarouselSlide;
  // Solo hero, note y stat tienen un párrafo que el panel edita; en el resto el cuerpo es un resumen.
  if (text.body !== undefined) {
    if (updated.recipe === "hero" && text.body !== (updated.subtitle ?? "")) updated.subtitle = text.body || undefined;
    else if (updated.recipe === "note" && text.body !== updated.body) updated.body = text.body;
    else if (updated.recipe === "stat" && text.body !== updated.caption) updated.caption = text.body;
  }
  if (updated.highlight && !updated.title.toLocaleLowerCase("es").includes(updated.highlight.toLocaleLowerCase("es"))) delete updated.highlight;
  return { ...next, carousel: { ...slide.carousel!, slide: updated } };
}

const plain = (value?: string) => (value ?? "").replace(/\s+/g, " ").trim();
const same = (a?: string, b?: string) => plain(a).toLocaleLowerCase("es") === plain(b).toLocaleLowerCase("es");

/**
 * Lleva a los datos lo que la persona escribió sobre el lienzo (título,
 * antetítulo, subtítulo). Lo que se pinta en mayúsculas solo vuelve si cambió
 * de verdad, para no guardar el título en mayúsculas.
 */
export function syncCarouselFromScene(slide: SocialSlide, scene: SocialCanvasScene): void {
  const current = slide.carousel?.slide;
  if (!current) return;
  const text = (role: string) => scene.elements.find(e => e.role === role && e.type === "text")?.text;
  const title = ["title:lead", "hero", "title", "title:tail"].map(text).filter((v): v is string => v !== undefined);
  const update: { heading?: string; body?: string; kicker?: string } = {};
  if (title.length && !same(title.join(" "), current.title)) update.heading = plain(title.join(" "));
  const kicker = text("kicker") ?? text("meta:kicker");
  if (kicker !== undefined && !same(kicker, current.kicker)) update.kicker = plain(kicker);
  const body = text("subtitle") ?? text("note:body") ?? text("stat:caption");
  if (body !== undefined && current.recipe !== "versus" && current.recipe !== "hub" && current.recipe !== "chain") update.body = plain(body);
  if (Object.keys(update).length) Object.assign(slide, withSlideText(slide, update));
}
