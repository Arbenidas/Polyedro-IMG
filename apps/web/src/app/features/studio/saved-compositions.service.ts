import { Injectable } from "@angular/core";
import Dexie, { type Table } from "dexie";
import type { CarouselPalette } from "@polyedro/contracts";
import type { IdeaApproach, IdeaFormat, StudioStyleId } from "./studio.service";

export type SavedComposition = {
  id: string;
  brandId: string;
  name: string;
  createdAt: string;
  format: IdeaFormat;
  approach: IdeaApproach;
  style?: StudioStyleId;
  palette?: CarouselPalette;
  /** Miniatura JPEG/PNG en data URL usada tanto en la tarjeta como de referencia visual. */
  thumbnailDataUrl?: string;
  /** Dirección visual guardada (styleBible) para mantener la misma estética con nuevo contenido. */
  imageStyle?: string;
  fonts?: { display: string; text: string; accent: string };
};

export type ColorPalettePreset = {
  id: string;
  label: string;
  palette: CarouselPalette;
};

export const COLOR_PALETTE_PRESETS: ColorPalettePreset[] = [
  { id: "terracota", label: "Terracota", palette: { primary: "#171613", secondary: "#E85527", tertiary: "#F7DF64" } },
  { id: "cobalto", label: "Cobalto", palette: { primary: "#141824", secondary: "#2563EB", tertiary: "#F5F0E4" } },
  { id: "bosque", label: "Bosque", palette: { primary: "#223D26", secondary: "#F2DF3A", tertiary: "#F5F2EB" } },
  { id: "suizo", label: "Rojo Suizo", palette: { primary: "#141413", secondary: "#E63B1F", tertiary: "#F5F2EB" } },
  { id: "esmeralda", label: "Esmeralda", palette: { primary: "#102A27", secondary: "#10B981", tertiary: "#FEF3C7" } },
  { id: "pop", label: "Pop Rosa", palette: { primary: "#18181B", secondary: "#EC4899", tertiary: "#FACC15" } },
];

class CompositionsDatabase extends Dexie {
  compositions!: Table<SavedComposition, string>;

  constructor() {
    super("polyedro-compositions-v1");
    this.version(1).stores({
      compositions: "id, brandId, createdAt",
    });
  }
}

@Injectable({ providedIn: "root" })
export class SavedCompositionsService {
  private readonly db = new CompositionsDatabase();

  async list(brandId: string): Promise<SavedComposition[]> {
    const all = await this.db.compositions.where("brandId").equals(brandId).toArray();
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async save(composition: Omit<SavedComposition, "id" | "createdAt"> & { id?: string }): Promise<SavedComposition> {
    const record: SavedComposition = {
      ...composition,
      id: composition.id ?? crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await this.db.compositions.put(record);
    return record;
  }

  async remove(id: string): Promise<void> {
    await this.db.compositions.delete(id);
  }
}
