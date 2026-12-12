import { DatePipe } from "@angular/common";
import { Component, computed, Injectable, OnDestroy, OnInit, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import type { EditorialOutput } from "@polyedro/contracts";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { IconComponent } from "../../shared/icon.component";
import { RemoteAssetService } from "../editor/remote-asset.service";
import { LocalVisualsService } from "../workspace/local-visuals.service";
import { renderSocialScene } from "../workspace/social-canvas";
import { WorkspaceService } from "../workspace/workspace.service";
import { ensureFonts, sceneFamilies } from "./director-compose";

type Filter = "all" | "carousel" | "single";

/**
 * Memoria de la galería mientras la app está abierta: la lista y las miniaturas
 * ya renderizadas no se vuelven a pedir ni a dibujar al volver a entrar. Una
 * miniatura solo se rehace si la pieza cambió (updated_at distinto).
 */
@Injectable({ providedIn: "root" })
export class GalleryCache {
  readonly pieces = new Map<string, EditorialOutput[]>();
  readonly thumbs = new Map<string, { url: string; version: string }>();
  version(piece: EditorialOutput) { return `${piece.id}:${piece.updated_at ?? ""}`; }
}

/** Galería: todo lo que se ha creado en el estudio, para abrirlo en el editor. */
@Component({
  selector: "poly-gallery",
  standalone: true,
  imports: [RouterLink, DatePipe, AppHeaderComponent, IconComponent],
  templateUrl: "./gallery.component.html",
  styleUrls: ["../workspace/workspace.css", "./gallery.component.css"],
})
export class GalleryComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly pieces = signal<EditorialOutput[]>(this.cache.pieces.get(this.brandId) ?? []);
  readonly thumbs = signal<Record<string, string>>(this.cachedThumbs(this.pieces()));
  readonly loading = signal(!this.cache.pieces.has(this.brandId));
  readonly error = signal("");
  readonly filter = signal<Filter>("all");
  readonly shown = computed(() => {
    const f = this.filter();
    return f === "all" ? this.pieces() : this.pieces().filter(p => (this.slideCount(p) > 1) === (f === "carousel"));
  });

  private destroyed = false;
  private readonly assetCache = new Map<string, Promise<string>>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly workspace: WorkspaceService,
    private readonly assets: RemoteAssetService,
    private readonly localVisuals: LocalVisualsService,
    private readonly cache: GalleryCache,
  ) {}

  async ngOnInit() {
    try {
      const list = await this.workspace.socialGalleryOutputs(this.brandId, 48);
      this.cache.pieces.set(this.brandId, list);
      this.pieces.set(list);
      this.thumbs.set(this.cachedThumbs(list));
      void this.renderThumbs(list.filter(p => this.cache.thumbs.get(p.id)?.version !== this.cache.version(p)));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo cargar la galería.");
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy() {
    this.destroyed = true;
  }

  private cachedThumbs(list: EditorialOutput[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const p of list) { const t = this.cache.thumbs.get(p.id); if (t) out[p.id] = t.url; }
    return out;
  }

  slideCount(piece: EditorialOutput): number { return piece.content?.slides?.length ?? 1; }
  coverBg(piece: EditorialOutput): string { return piece.content?.slides?.[0]?.scene?.background || "#22211e"; }
  coverHeading(piece: EditorialOutput): string { return piece.content?.slides?.[0]?.heading || piece.title || "Sin título"; }

  private readonly resolveAsset = async (path: string) => {
    if (path.startsWith("local:")) return this.localVisuals.resolve(path.slice(6));
    if (!this.assetCache.has(path)) {
      this.assetCache.set(path, (async () => {
        const { data, error } = await this.assets.signedUrl(path);
        if (error || !data?.signedUrl) throw error ?? new Error("No se pudo abrir la imagen.");
        const response = await fetch(data.signedUrl);
        if (!response.ok) throw new Error("No se pudo descargar la imagen.");
        const blob = await response.blob();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
      })().catch(err => { this.assetCache.delete(path); throw err; }));
    }
    return this.assetCache.get(path)!;
  };

  private async renderThumbs(list: EditorialOutput[]) {
    for (const piece of list) {
      if (this.destroyed) return;
      const scene = piece.content?.slides?.[0]?.scene;
      if (!scene) continue;
      try {
        await ensureFonts(sceneFamilies([scene])).catch(() => undefined);
        const blob = await renderSocialScene(scene, this.resolveAsset, 0.32);
        if (this.destroyed) return;
        const url = URL.createObjectURL(blob);
        const old = this.cache.thumbs.get(piece.id);
        if (old) URL.revokeObjectURL(old.url);
        this.cache.thumbs.set(piece.id, { url, version: this.cache.version(piece) });
        this.thumbs.update(prev => ({ ...prev, [piece.id]: url }));
      } catch {
        // Conserva la vista previa tipográfica de respaldo si una escena no se puede rasterizar.
      }
    }
  }
}
