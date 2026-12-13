import type { KnowledgeBrief } from "./knowledge-brief";

export type OutputKind = "social" | "script" | "blog";
export type EditorialIdea = { id:string;title:string;hook:string;promise:string;startingPoint:string;example:string;outline:string[];visualPlan:string;recommendedFormat:OutputKind;recommendedArticleMode?:"article"|"guide";seriesOutline:Array<{title:string;objective:string}> };
export type EditorialDiscovery = { dossier:Dossier;ideas:EditorialIdea[];needsResearch:boolean };
export type ResearchSource = { url: string; title: string; snippet: string; author?: string; publishedAt?: string; siteName?: string; evidence?: string; discoveredBy?: "searxng" | "tavily" | "gemini" };
export type DossierFact = {text:string;url:string;attribution?:string;quote?:string;reviewedByHumanAt?:string};
// Transient response only. Never attach it to a dossier, output or persisted browser state.
export type WebSearchAnswer = { text: string; sources: Array<{url:string;title:string}> };
export type Dossier = {
  title: string; summary: string; whyItMatters: string; angle: string; verifiedAt: string;
  evidenceStatus: "sources" | "authored"; warning: string;
  facts: DossierFact[];
  sources: ResearchSource[];
  localTextModel?: {model:string;thinking:boolean;seconds?:number;evalTokens?:number;thinkingChars?:number;doneReason?:string;continued?:boolean};
  /** `reviewed` is legacy persisted data; never treat it as verified. */
  sourceReview?: {model:string;status:"attributed"|"reviewed";notice:string;rounds?:number;humanReviewedAt?:string};
  originalText?: string; researchQuery?: string; explanationReady?: boolean;
  primer?: string; knowledgeBrief?: KnowledgeBrief; editorialFocus?:EditorialIdea; researchMode?:"sources"|"notes"|"proposal";
};
export type SocialDesign = { theme: "ink" | "paper" | "blue"; layout: "editorial" | "frame"; typography: "sans" | "serif"; brand: string; accent?: string; direction?: SocialArtDirection; localTechnique?: LocalTechnique; localPalette?: string[] };
export type SocialChannel = "instagram_portrait" | "instagram_square" | "linkedin_portrait" | "tiktok_vertical";
export type SocialIcon = "code" | "layers" | "route" | "database" | "shield" | "terminal" | "layout" | "check";
export type SocialVisual = { kind: "icon" | "code" | "steps" | "comparison"; icon: SocialIcon; label?: string; items?: Array<{label:string;detail:string}> };
export type SocialCode = { language: "dart" | "javascript" | "typescript" | "java" | "python" | "sql" | "json" | "html" | "css" | "bash" | "http" | "text"; focusLines?: number[]; context?: string };
export type CarouselLayout = "cover" | "context" | "stat" | "comparison" | "steps" | "flow" | "quote" | "mistake" | "closing";
/** Los cuatro primeros son los sistemas del carrusel v2; el resto se conserva para borradores antiguos. */
export type SocialArtDirection = "grid-stickers" | "bento-dark" | "neo-brutal" | "swiss-orange" | "swiss" | "magazine" | "type-poster" | "field-notes" | "cut-paper" | "press-sheet" | "color-block" | "big-number" | "split" | "pop-card" | "bubbles" | "quote" | "sticker-note" | "lime-poster" | "display-serif";
export type LocalTechnique = "risograph" | "paper-collage" | "woodcut" | "screenprint" | "technical-watercolor" | "photographic-duotone" | "editorial-photography" | "clay-sculpture" | "ink-drawing" | "pencil-study" | "gouache" | "vector-editorial";
export type LocalVisualPrompt = {scene:string; objects:string[]; relation:string; composition:string; light:string; technique:LocalTechnique; palette:string[]; mood:string};
/** Fabric serializes grapheme runs excluding line breaks. Do not use UTF-16 offsets here. */
export type SocialTextStyle = {fill?:string;fontSize?:number;fontFamily?:string;fontWeight?:number|string;fontStyle?:"normal"|"italic"|"oblique";underline?:boolean;textBackgroundColor?:string};
export type SocialTextRun = {start:number;end:number;style:SocialTextStyle};
/** Shared provenance. Hosted providers do not expose a seed or sampler steps. */
export type LocalGeneration = {prompt:LocalVisualPrompt;description:string;seed?:number;model:string;provider?:string;mode?:"object"|"illustration";steps?:number;width:number;height:number;createdAt:string;originalAssetId?:string;originalAssetPath?:string;maskAssetId?:string;maskAssetPath?:string;cutoutStyle?:{outlineColor:string;outlineWidth:number;shadowBlur:number};cutoutFailed?:boolean;cutoutError?:string;seconds?:number;peakMlxGb?:number};
export type SocialBlendMode = "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten";
export type SocialImageFilter = "none" | "bw-contrast" | "halftone-bw" | "duotone" | "risograph" | "lino" | "bitmap" | "halftone-ink" | "photocopy" | "posterize";
export type SocialShadowPreset = "none" | "soft-card" | "studio-cutout" | "sticky-note" | "hard-offset";
export type SocialCanvasElementType = "text" | "rect" | "circle" | "ellipse" | "line" | "image" | "svg";
export type SocialCanvasElement = {
  id:string; type:SocialCanvasElementType; role?:string; x:number;y:number;width:number;height:number;
  text?:string;fill?:string;stroke?:string;strokeWidth?:number;radius?:number;rotation?:number;
  fontSize?:number;fontWeight?:number;fontFamily?:string;textAlign?:"left"|"center"|"right";charSpacing?:number;lineHeight?:number;
  assetPath?:string;localAssetId?:string;generation?:LocalGeneration;dataUrl?:string;svg?:string;opacity?:number;imageFit?:"cover"|"contain";
  fontStyle?:"normal"|"italic"|"oblique";underline?:boolean;textStyles?:SocialTextRun[];
  /** Panel de capas: nombre visible, capa oculta o bloqueada. `locked:false` desbloquea un fondo de plantilla. */
  name?:string;hidden?:boolean;locked?:boolean;
  /** La persona movió o editó esta pieza de la plantilla: se respeta al regenerar o cambiar de estilo. */
  edited?:boolean;
  /** Flecha de diagrama: une dos nodos (ids de capa) y se recalcula cuando se mueven. */
  connector?:{from:string;to:string};
  /** Capa que acompaña a otra (la etiqueta de un nodo): se mueve con ella. */
  anchor?:string;
  /** Sombra de la capa: dura (blur 0) para el neo-brutal, difusa para el resplandor del bento. */
  shadow?:{color:string;blur:number;offsetX:number;offsetY:number};
  /** Modo de fusión estilo Photoshop (multiply, overlay, screen, etc.). */
  blendMode?:SocialBlendMode;
  /** Máscara vectorial SVG aplicada como clipPath (p. ej. Fluid Design o papel rasgado). */
  clipSvg?:string;
  /** Filtro fotográfico no destructivo en el lienzo. */
  imageFilter?:SocialImageFilter;
  /** Colores [sombras, luces] cuando `imageFilter === "duotone"`. */
  duotoneColors?:[string,string];
  /** Borde blanco/color grueso estilo sticker die-cut alrededor de un recorte PNG transparente. */
  dieCutBorder?:{color:string;width:number};
  /** Contorno dibujado detrás del relleno de la letra (`paintFirst: "stroke"`). */
  textStroke?:{color:string;width:number};
  /** Atajo semántico de sombra realista de estudio. */
  shadowPreset?:SocialShadowPreset;
};
export type SocialCanvasScene = {version:1;width:number;height:number;background:string;elements:SocialCanvasElement[]; artFrame?:{x:number;y:number;width:number;height:number}; direction?:SocialArtDirection; layout?:CarouselLayout};
/** Paleta que elige la persona para un carrusel: cada color tiene un papel en el diseño. */
export type CarouselPalette = { primary: string; secondary: string; tertiary: string; background?: string };
export type SocialSlide = {
  id?:string;
  heading: string; body: string; kicker?: string; example?: string; type?: "cover" | "explain" | "example" | "closing";
  /** Plantilla curada del carrusel; la IA llena sus huecos (ver carousel-templates.ts). */
  layout?: CarouselLayout; stat?: {value:string;caption?:string};
  visual?: SocialVisual; code?: SocialCode; diagram?: SimpleDiagram; diagramScene?: string; diagramSvg?: string; image?: string; logo?: string;
  scene?:SocialCanvasScene;
  /** Carrusel v2: la lámina tal como la escribió la IA (y la imagen de portada en la primera). */
  carousel?: { slide: CarouselSlide; art?: CarouselArt };
};
/** Los cinco primeros son los arquetipos de firma que ofrece el estudio; el resto
 *  se conserva para borradores antiguos y se traduce a uno de los cinco al animar. */
export type MotionArchetype =
  | "type-headline"
  | "terminal-live"
  | "code-spotlight"
  | "architecture-flow"
  | "folder-tree"
  | "kinetic-stat"
  | "versus-split"
  | "sketch-board"
  | "illustrated-spotlight"
  | "step-explainer"
  | "story-collage"
  | "chat-story"
  | "concept-diagram";
export type VideoEditMood = "reflective" | "storytelling" | "explainer" | "energetic-hook";
export type VideoCaptionPreset = "editorial-mix" | "cine-minimal" | "collage-pop" | "hook-pill";
export type VideoEditPace = "calm" | "natural" | "snappy";
export type VideoSceneLayout = "camera-full" | "card-above" | "collage-pip" | "split-screen" | "asset-full";
export type VideoCameraMotion = "static" | "slow-push" | "punch-in" | "micro-pan";
export type VideoTransitionKind = "hard-cut" | "whip-slide" | "zoom-punch" | "paper-pop" | "cross-dissolve";
export type VideoAssetRecommendation = "none" | "explainer-motion" | "editorial-card" | "ai-image" | "ai-video";
export type AlignedCaptionWord = {
  word: string;
  startMs: number;
  endMs: number;
  emphasis?: boolean;
  sceneIndex?: number;
};
export type VideoSceneCue = {
  sceneIndex: number;
  layout: VideoSceneLayout;
  cameraMotion: VideoCameraMotion;
  transitionIn: VideoTransitionKind;
  emphasisWords: string[];
  assetRecommendation: VideoAssetRecommendation;
  archetype?: MotionArchetype;
  hookPillText?: string;
  overlayQuote?: string;
  overlayKicker?: string;
  assetPrompt?: string;
  directorNote?: string;
};
export type VideoEditDirection = {
  mood: VideoEditMood;
  captionPreset: VideoCaptionPreset;
  pace: VideoEditPace;
  rationale: string;
  hookTitle?: string;
  autoTrimSilences?: boolean;
  sceneCues: VideoSceneCue[];
  provider?: string;
  model?: string;
  generatedAt?: string;
};
export type MotionBackdrop = "pan-grid" | "iso-dots" | "editorial-grain" | "chromatic-glow";
export type MotionCurve = "snappy-spring" | "editorial-mask" | "sketch-draw";
export type MotionThemeSpec = {
  presetId?: string;
  name?: string;
  bg: string;
  surface: string;
  ink: string;
  accentPrimary: string;
  accentSecondary: string;
  backdrop: MotionBackdrop;
  curve: MotionCurve;
  displayFont?: "Anton" | "Space Grotesk Variable" | "Merriweather" | "Caveat";
};
/** Cómo se muestra una referencia en el video: imagen fija, animación generada en
 *  el navegador a partir de la propia referencia, o un clip generado con IA. */
export type ReferenceMedia =
  | { kind: "image" }
  | { kind: "motion"; seconds?: number }
  | { kind: "ai-video"; prompt: string; seconds: number; aspectRatio: "9:16" | "16:9"; assetPath?: string; localAssetId?: string; model?: string; createdAt?: string };
export type ScriptVisualResource = SocialSlide & {id:string;cue:string;media?:ReferenceMedia;archetype?:MotionArchetype;
  /** Palabra exacta del titular que el motion graphic resalta. */
  emphasis?:string;
  /** Coreografía que la IA escribe para esta escena según su contexto. */
  motionScript?: MotionScript;
  /** "script" anima la coreografía (si existe); "archetype" fuerza el arquetipo fijo. */
  motionMode?: "script" | "archetype"};

/* ───────────── Coreografía dinámica de motion graphics ─────────────
 * En vez de elegir una plantilla, la IA compone la escena con primitivas:
 * planos (shots) que se reemplazan, y dentro de cada plano bloques que
 * entran en el momento que la explicación lo pide. Los bloques "headline",
 * "text", "code", "steps", "compare" y "stat" leen por defecto los campos de
 * la propia referencia, así lo que se edita en el estudio se ve en la animación. */
export type MotionEnergy = "calm" | "steady" | "punchy";
export type MotionCamera = "still" | "push" | "drift" | "punch";
export type MotionEnter = "rise" | "words" | "type" | "fade" | "land" | "wipe" | "slide";
export type MotionAccent = "none" | "sweep" | "highlight" | "underline" | "circle" | "box" | "strike" | "color" | "pulse";
/** Cómo entra un plano nuevo sobre el anterior. "flash" es un destello superpuesto que no acorta nada. */
export type MotionTransition = "push" | "fade" | "slide" | "wipe" | "flash";
export type MotionTone = "ink" | "accent" | "muted";
export type MotionBlock =
  | { kind: "kicker"; text?: string }
  | { kind: "headline"; text?: string; emphasis?: string; size?: "xl" | "l" | "m" }
  | { kind: "text"; text?: string }
  | { kind: "stat"; caption?: string; bar?: boolean }
  | { kind: "code"; focus?: number[] }
  | { kind: "steps" }
  | { kind: "compare"; verdict?: "a" | "b" }
  | { kind: "list"; items: string[]; mark?: "check" | "cross" | "dot" | "number" }
  | { kind: "quote"; text: string; author?: string }
  | { kind: "image" };
export type MotionCue = {
  block: MotionBlock;
  /** Segundo (desde el inicio de la escena) en que el bloque empieza a entrar. */
  at: number;
  enter?: MotionEnter;
  accent?: MotionAccent;
  /** Segundo del énfasis; por defecto, poco después de terminar la entrada. */
  accentAt?: number;
  tone?: MotionTone;
};
export type MotionShot = { at: number; cues: MotionCue[]; transition?: MotionTransition };
export type MotionScript = {
  version: 1;
  /** Qué tiene que entender quien mira (sirve para revisar la decisión de la IA). */
  intent?: string;
  energy: MotionEnergy;
  align: "start" | "center";
  camera: MotionCamera;
  /** Duración para la que se escribió (s). Si el clip es más corto, se comprime. */
  length: number;
  /** Baja la cadencia a propósito (cada 2 o 3 fotogramas): aspecto artesanal o stop-motion. */
  posterize?: 2 | 3;
  shots: MotionShot[];
};
export type SimpleDiagram = {
  kind?: "flow" | "containment" | "hierarchy";
  nodes: Array<{ id: string; label: string; role?: "browser" | "server" | "database" | "component" | "generic"; detail?: string; axis?: "horizontal" | "vertical" }>;
  edges: Array<{ from: string; to: string; label?: string }>;
};
export type EditorialOutputContent = {
  format?: "single" | "carousel"; hook?: string; caption?: string; cta?: string; body?: string; scriptText?: string;
  /** Paleta que eligió la persona al crear el carrusel. */
  palette?: CarouselPalette;
  /** Guion: "short" dura 60–90 s; "explainer" desarrolla un concepto en 8–10 min.
   *  Ausente se trata como "short". */
  depth?: "short" | "explainer";
  resourceFormat?: "landscape" | "portrait" | "square";
  transparentResources?: boolean;
  slides?: SocialSlide[]; visualResources?:ScriptVisualResource[]; design?: SocialDesign;
  /** Carrusel v2: el documento que escribió la IA. Si existe, las escenas de `slides` se componen desde aquí. */
  carousel?: CarouselDoc;
  /** Dirección de arte y paleta por tema para Motion Graphics y referencias de video. */
  motionTheme?: MotionThemeSpec;
  /** Plan de edición y dirección creativa escena por escena para el estudio de video. */
  editDirection?: VideoEditDirection;
  /** Formato/canal de la pieza. Decide el tamaño del lienzo. */
  channel?: SocialChannel;
  markdown?: string; targetQuery?: string; slug?: string; metaDescription?: string; articleMode?: "article" | "guide";
  diagram?: SimpleDiagram; diagramScene?: string; diagramSvg?: string;
  sources?: ResearchSource[]; provider?: string; model?: string;
};
export type EditorialOutput = {
  id: string; owner_id: string; brand_id: string; topic_id: string; kind: OutputKind;
  title: string; instruction: string; content: EditorialOutputContent; created_at: string; updated_at: string;
};

/* ---------------------------------------------------------------------------
 * Carrusel v2 (ver apps/api/.../CarouselSpec.java y apps/web/.../features/carousel).
 * ------------------------------------------------------------------------- */
export type CarouselStyleId = "grid-stickers" | "bento-dark" | "neo-brutal" | "swiss-orange";
export type CarouselPictogram = { shape: "link"; from: string; to: string } | { shape: "fan"; from: string; to: string[] };
export type CarouselVersusSide = { title: string; pictogram: CarouselPictogram; badge?: string; caption: string };
export type CarouselNode = { id: string; icon: string; label: string; caption?: string };
type CarouselHeader = { kicker?: string; title: string; highlight?: string };
export type CarouselSlide =
  | (CarouselHeader & { recipe: "hero"; sticker?: string; subtitle?: string; versus?: [CarouselVersusSide, CarouselVersusSide]; swipe?: string })
  | (CarouselHeader & { recipe: "versus"; subtitle?: string; left: CarouselVersusSide; right: CarouselVersusSide })
  | (CarouselHeader & { recipe: "chain"; subtitle?: string; nodes: CarouselNode[] })
  | (CarouselHeader & { recipe: "hub"; subtitle?: string; center: CarouselNode; nodes: CarouselNode[] })
  | (CarouselHeader & { recipe: "steps"; steps: Array<{ title: string; caption: string }> })
  | (CarouselHeader & { recipe: "stat"; value: string; caption: string })
  | (CarouselHeader & { recipe: "myth"; myth: string; fact: string })
  | (CarouselHeader & { recipe: "cta"; points: string[]; action: string })
  /** Título y párrafo: solo para convertir láminas de borradores anteriores. */
  | (CarouselHeader & { recipe: "note"; body: string; icon?: string });
/** Imagen de portada: la IA la describe; el editor la genera y guarda las referencias. */
export type CarouselArt = {
  kind: "photo" | "object" | "none";
  scene?: string;
  object?: string;
  /** Fondo generado (ruta de recurso o data URL). */
  plate?: string;
  /** Objeto recortado con transparencia (ruta de recurso o data URL). */
  cutout?: string;
  /** La generación falló: el editor no reintenta solo. */
  failed?: string;
};
export type CarouselDoc = { version: 2; topic?: string; brand?: string; style: CarouselStyleId; art?: CarouselArt; slides: CarouselSlide[] };
