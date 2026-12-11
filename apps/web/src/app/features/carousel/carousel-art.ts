/*
 * Imagen de portada del carrusel v2: se genera a partir de la ficha de arte
 * que escribió la IA y se recorta el objeto sobre fondo verde.
 *
 * El recorte por color es deliberado: el modelo de imágenes entrega un verde
 * liso que se quita limpio y en milisegundos, sin cargar el modelo de quitar
 * fondos. El color de referencia se toma de las esquinas porque el modelo no
 * siempre pinta #00FF00 exacto.
 */
import type { CarouselArt } from "@polyedro/contracts";

export type ArtRequest = (input: { role: "plate" | "object"; kind: CarouselArt["kind"]; prompt: string }) => Promise<string>;

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  return image;
}

/** Quita el fondo de color liso de una imagen y devuelve un PNG con transparencia, recortado a su contenido. */
export async function chromaKey(src: string): Promise<Blob> {
  const image = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No se pudo preparar el recorte.");
  context.drawImage(image, 0, 0);
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;
  const { width, height } = canvas;
  // Si la imagen ya trae transparencia (OpenAI con fondo transparente), solo se recorta a su contenido.
  const cornerAlpha = [0, width - 1, (height - 1) * width, height * width - 1].map(i => data[i * 4 + 3]!);
  if (cornerAlpha.every(alpha => alpha < 16)) return await cropToContent(canvas, data);
  // Color de fondo: promedio de las cuatro esquinas.
  const key = [0, 0, 0];
  const corners = [[4, 4], [width - 5, 4], [4, height - 5], [width - 5, height - 5]];
  for (const [x, y] of corners) { const i = (y! * width + x!) * 4; key[0] += data[i]!; key[1] += data[i + 1]!; key[2] += data[i + 2]!; }
  key.forEach((value, i) => (key[i] = value / corners.length));
  const inner = 60, outer = 140;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
      const distance = Math.hypot(r - key[0]!, g - key[1]!, b - key[2]!);
      let alpha = distance <= inner ? 0 : distance >= outer ? 1 : (distance - inner) / (outer - inner);
      // Un fondo verde con grano o textura (tratamientos retro, risografía) se aleja del color medio de las esquinas:
      // lo que es claramente verde también es fondo. El sujeto nunca lleva verde, lo pide el prompt.
      const dominance = g - Math.max(r, b);
      if (g > 70 && dominance > 40) alpha = Math.min(alpha, dominance >= 90 ? 0 : 1 - (dominance - 40) / 50);
      // Quita el reflejo verde de los bordes y de las superficies brillantes.
      const limit = Math.max(r, b);
      if (g > limit) data[i + 1] = limit + (g - limit) * alpha * 0.25;
      data[i + 3] = Math.round(alpha * 255);
      if (alpha > 0.5) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
    }
  }
  context.putImageData(frame, 0, 0);
  const pad = 8;
  const crop = document.createElement("canvas");
  const cropWidth = Math.max(1, Math.min(width, maxX + pad) - Math.max(0, minX - pad));
  const cropHeight = Math.max(1, Math.min(height, maxY + pad) - Math.max(0, minY - pad));
  crop.width = cropWidth;
  crop.height = cropHeight;
  crop.getContext("2d")!.drawImage(canvas, Math.max(0, minX - pad), Math.max(0, minY - pad), cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
  return await new Promise<Blob>((resolve, reject) => crop.toBlob(blob => (blob ? resolve(blob) : reject(new Error("No se pudo guardar el recorte."))), "image/png"));
}

async function cropToContent(canvas: HTMLCanvasElement, data: Uint8ClampedArray): Promise<Blob> {
  const { width, height } = canvas;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]! > 127) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  if (maxX < minX) { minX = 0; minY = 0; maxX = width - 1; maxY = height - 1; }
  const pad = 8, left = Math.max(0, minX - pad), top = Math.max(0, minY - pad);
  const crop = document.createElement("canvas");
  crop.width = Math.max(1, Math.min(width, maxX + pad) - left);
  crop.height = Math.max(1, Math.min(height, maxY + pad) - top);
  crop.getContext("2d")!.drawImage(canvas, left, top, crop.width, crop.height, 0, 0, crop.width, crop.height);
  return await new Promise<Blob>((resolve, reject) => crop.toBlob(blob => (blob ? resolve(blob) : reject(new Error("No se pudo guardar el recorte."))), "image/png"));
}

async function dataUrlBlob(dataUrl: string): Promise<Blob> {
  return await (await fetch(dataUrl)).blob();
}

/**
 * Genera el fondo (y el objeto recortado si la ficha lo pide). Devuelve los
 * archivos; quien llama los guarda donde corresponda y anota sus referencias.
 */
export async function generateCarouselArt(art: CarouselArt, request: ArtRequest): Promise<{ plate?: Blob; cutout?: Blob }> {
  if (art.kind === "none") return {};
  const scene = art.scene?.trim() || (art.kind === "object" ? "warm off-white seamless paper backdrop" : "");
  if (!scene) return {};
  const [plate, object] = await Promise.all([
    request({ role: "plate", kind: art.kind, prompt: scene }),
    art.kind === "object" && art.object?.trim() ? request({ role: "object", kind: art.kind, prompt: art.object.trim() }) : Promise.resolve(""),
  ]);
  return { plate: await dataUrlBlob(plate), ...(object ? { cutout: await chromaKey(object) } : {}) };
}
