/*
 * Paleta del carrusel: la persona elige 3 o 4 colores y el papel de cada uno.
 * Se recuerda por espacio de trabajo para no tener que elegirla cada vez.
 */
import type { CarouselPalette } from "@polyedro/contracts";

export type PaletteRole = keyof CarouselPalette;
export const PALETTE_ROLES: ReadonlyArray<{ role: PaletteRole; label: string; hint: string }> = [
  { role: "primary", label: "Principal", hint: "Titulares, bloques y lo que más se ve" },
  { role: "secondary", label: "Secundario", hint: "Acentos, resaltados y etiquetas" },
  { role: "tertiary", label: "Terciario", hint: "Detalles, formas y apoyos" },
  { role: "background", label: "Fondo", hint: "Opcional: el color de la lámina" },
];

export const PALETTE_PRESETS: ReadonlyArray<{ name: string; palette: CarouselPalette }> = [
  { name: "Editorial", palette: { primary: "#1D3557", secondary: "#E63946", tertiary: "#A8DADC", background: "#F1FAEE" } },
  { name: "Bosque", palette: { primary: "#1B4332", secondary: "#B7E4C7", tertiary: "#F4A261", background: "#FAF7F0" } },
  { name: "Pop", palette: { primary: "#3A0CA3", secondary: "#F72585", tertiary: "#FFD60A", background: "#FFFFFF" } },
  { name: "Arena", palette: { primary: "#3D405B", secondary: "#E07A5F", tertiary: "#81B29A", background: "#F4F1DE" } },
  { name: "Noche", palette: { primary: "#E0E1DD", secondary: "#00B4D8", tertiary: "#FFB703", background: "#0D1B2A" } },
  { name: "Mono", palette: { primary: "#111111", secondary: "#FF3B30", tertiary: "#9A9A9A", background: "#F5F5F2" } },
];

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (value: unknown): value is string => typeof value === "string" && HEX.test(value.trim());

/** Una paleta válida tiene principal, secundario y terciario; el fondo es opcional. */
export function cleanPalette(value: Partial<CarouselPalette> | null | undefined): CarouselPalette | undefined {
  if (!value || !isHex(value.primary) || !isHex(value.secondary) || !isHex(value.tertiary)) return undefined;
  const palette: CarouselPalette = { primary: value.primary.trim().toUpperCase(), secondary: value.secondary.trim().toUpperCase(), tertiary: value.tertiary.trim().toUpperCase() };
  if (isHex(value.background)) palette.background = value.background.trim().toUpperCase();
  return palette;
}

const key = (brandId: string) => `polyedro-carousel-palette:${brandId}`;
export function loadPalette(brandId: string): CarouselPalette | undefined {
  try { return cleanPalette(JSON.parse(localStorage.getItem(key(brandId)) ?? "null")); } catch { return undefined; }
}
export function savePalette(brandId: string, palette: CarouselPalette | undefined): void {
  try { if (palette) localStorage.setItem(key(brandId), JSON.stringify(palette)); else localStorage.removeItem(key(brandId)); } catch { /* Sin almacenamiento, la paleta vale solo para esta sesión. */ }
}
