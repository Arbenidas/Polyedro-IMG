import { Injectable } from "@angular/core";
import type { EditorialOutput } from "@polyedro/contracts";
import { RemoteAssetService } from "../editor/remote-asset.service";
import { LocalVisualsService } from "../workspace/local-visuals.service";
import { WorkspaceService } from "../workspace/workspace.service";
import { ALL_INSPIRATIONS, type InspirationPick } from "./inspiration";
import type { DirectedContent } from "./studio.service";

/** Las piezas de «Arte IA completo» de la persona, para usarlas como inspiración en Crear. */
@Injectable({ providedIn: "root" })
export class InspirationService {
  private cache = new Map<string, InspirationPick[]>();

  constructor(
    private readonly workspace: WorkspaceService,
    private readonly assets: RemoteAssetService,
    private readonly localVisuals: LocalVisualsService,
  ) {}

  /** Usa las miniaturas que ya guarda la galería (≈25 KB): no descarga las láminas completas. */
  async mine(brandId: string): Promise<InspirationPick[]> {
    const cached = this.cache.get(brandId);
    if (cached) return cached;
    const list = (await this.workspace.socialGalleryOutputs(brandId, 48))
      .filter(p => (p.content as DirectedContent | undefined)?.directorDesign?.approach === "full-ai");
    const withArt = list.map(p => ({ piece: p, path: slideArt(p) })).filter((x): x is { piece: EditorialOutput; path: string } => !!x.path);
    let thumbs: Record<string, string> = {};
    if (this.workspace.local) {
      for (const { path } of withArt) thumbs[path] = await this.localVisuals.resolve(path.slice(6)).catch(() => "");
    } else {
      const found = await this.assets.signedUrls(withArt.map(x => thumbPath(x.piece))).catch(() => ({} as Record<string, string>));
      thumbs = Object.fromEntries(withArt.map(x => [x.path, found[thumbPath(x.piece)] ?? ""]));
    }
    const out = withArt.flatMap(({ piece, path }) => {
      const image = thumbs[path];
      if (!image) return [];
      const design = (piece.content as DirectedContent).directorDesign!;
      return [{ id: piece.id, title: piece.title || "Pieza sin título", style: "Tu pieza Arte IA", detail: design.concept?.slice(0, 160) || "Una de tus láminas creadas con Arte IA.", image, imageStyle: design.imageStyle, mine: true, assetPath: path, source: "Tuyas" }];
    });
    this.cache.set(brandId, out);
    return out;
  }

  /** La lámina completa en data URL, para mandarla como referencia de estilo (los enlaces firmados caducan). */
  /** Busca una inspiración por id: primero en las muestras y showrooms, luego en las piezas propias. */
  async find(brandId: string, id: string): Promise<InspirationPick | null> {
    return ALL_INSPIRATIONS.find(p => p.id === id) ?? (await this.mine(brandId).catch(() => [])).find(p => p.id === id) ?? null;
  }

  async fullImage(pick: InspirationPick): Promise<string> {
    if (!pick.mine || !pick.assetPath) return pick.slides?.[0] ?? pick.image;
    const url = pick.assetPath.startsWith("local:")
      ? await this.localVisuals.resolve(pick.assetPath.slice(6))
      : (await this.assets.signedUrl(pick.assetPath)).data?.signedUrl;
    if (!url) throw new Error("No se pudo abrir la imagen de esa pieza.");
    const blob = await (await fetch(url)).blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
}

/** Ruta de la miniatura que guarda la galería (misma regla que gallery.component). */
function thumbPath(piece: EditorialOutput) {
  const stamp = (Date.parse(piece.updated_at ?? "") || 0).toString(36);
  return `${piece.owner_id}/thumbs/${piece.id}-${stamp}.jpg`;
}

/** La imagen pintada por IA de la portada: la capa de imagen que cubre toda la lámina. */
function slideArt(piece: EditorialOutput): string | undefined {
  const scene = piece.content?.slides?.[0]?.scene;
  if (!scene) return undefined;
  const art = scene.elements.find(e => e.type === "image" && e.assetPath && e.width >= scene.width * 0.9 && e.height >= scene.height * 0.9);
  return art?.assetPath;
}
