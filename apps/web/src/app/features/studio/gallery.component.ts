import { DatePipe } from "@angular/common";
import { Component, computed, Injectable, OnDestroy, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { EditorialOutput } from "@polyedro/contracts";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { IconComponent } from "../../shared/icon.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { FloatDirective, HeadlineDirective, MagnetDirective, PasteDirective } from "../../shared/motion";
import { RemoteAssetService } from "../editor/remote-asset.service";
import { LocalVisualsService } from "../workspace/local-visuals.service";
import { renderSocialScene } from "../workspace/social-canvas";
import { WorkspaceService } from "../workspace/workspace.service";
import { ensureFonts, sceneFamilies } from "./director-compose";
import { StudioService } from "./studio.service";
import { AccountService } from "../../core/account.service";
import { AdminService } from "../admin/admin.service";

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
  /** URL que la galería creó al dibujar una miniatura (las únicas que puede revocar). */
  readonly drawn = new Set<string>();
  version(piece: EditorialOutput) { return `${piece.id}:${piece.updated_at ?? ""}`; }
}

/** Galería: todo lo que se ha creado en el estudio, para abrirlo en el editor. */
@Component({
  selector: "poly-gallery",
  standalone: true,
  imports: [RouterLink, DatePipe, AppHeaderComponent, IconComponent, PasteDirective, FloatDirective, MagnetDirective, CollageBackdropComponent, HeadlineDirective],
  templateUrl: "./gallery.component.html",
  styleUrls: ["../workspace/workspace.css", "./gallery.component.css"],
})
export class GalleryComponent implements OnInit, OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  /** En /biblioteca la misma pantalla muestra la biblioteca pública: se copian, no se abren. */
  readonly library = this.route.snapshot.data["library"] === true;
  private readonly cacheKey = this.library ? "library" : this.brandId;
  readonly pieces = signal<EditorialOutput[]>(this.cache.pieces.get(this.cacheKey) ?? []);
  readonly thumbs = signal<Record<string, string>>(this.cachedThumbs(this.pieces()));
  readonly loading = signal(!this.cache.pieces.has(this.cacheKey));
  readonly copying = signal<string | null>(null);
  readonly error = signal("");
  readonly filter = signal<Filter>("all");
  /** Modo admin: piezas ocultas de la biblioteca y piezas propias ya publicadas en ella. */
  readonly hidden = signal<Set<string>>(new Set());
  readonly published = signal<Set<string>>(new Set());
  readonly adminBusy = signal<string | null>(null);
  readonly isAdmin = computed(() => this.account.isAdmin());
  get workspaceLocal() { return this.workspace.local; }
  readonly shown = computed(() => {
    const f = this.filter();
    const hidden = this.hidden();
    // Las ocultas solo las ve un admin (marcadas); el resto de cuentas no las ve.
    const visible = this.library && !this.isAdmin() ? this.pieces().filter(p => !hidden.has(p.id)) : this.pieces();
    return f === "all" ? visible : visible.filter(p => (this.slideCount(p) > 1) === (f === "carousel"));
  });

  /** Caché de imágenes de este navegador (para verla y vaciarla). */
  readonly cacheInfo = signal<{ count: number; bytes: number; limit: number } | null>(null);
  readonly clearing = signal(false);

  private destroyed = false;
  private readonly assetCache = new Map<string, Promise<string>>();

  constructor(
    private readonly route: ActivatedRoute,
    private readonly workspace: WorkspaceService,
    private readonly assets: RemoteAssetService,
    private readonly localVisuals: LocalVisualsService,
    private readonly cache: GalleryCache,
    private readonly studio: StudioService,
    private readonly router: Router,
    private readonly account: AccountService,
    private readonly admin: AdminService,
  ) {}

  async ngOnInit() {
    try {
      if (this.library && !this.workspace.local) void this.admin.hiddenLibrary().then(set => this.hidden.set(set)).catch(() => undefined);
      const list = this.library ? await this.workspace.libraryOutputs() : await this.workspace.socialGalleryOutputs(this.brandId, 48);
      this.cache.pieces.set(this.cacheKey, list);
      this.pieces.set(list);
      this.thumbs.set(this.cachedThumbs(list));
      void this.loadThumbs(list.filter(p => this.cache.thumbs.get(p.id)?.version !== this.cache.version(p))).finally(() => this.refreshCacheInfo());
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo cargar la galería.");
    } finally {
      this.loading.set(false);
    }
  }

  /** Admin: oculta o vuelve a mostrar una pieza de la biblioteca para todas las cuentas. */
  async toggleHidden(piece: EditorialOutput) {
    if (this.adminBusy()) return;
    const hide = !this.hidden().has(piece.id);
    this.adminBusy.set(piece.id);
    this.error.set("");
    try {
      await this.admin.setHidden(piece.id, hide);
      this.hidden.update(set => { const next = new Set(set); if (hide) next.add(piece.id); else next.delete(piece.id); return next; });
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo cambiar la pieza.");
    } finally {
      this.adminBusy.set(null);
    }
  }

  /** Admin: copia una pieza propia (con sus imágenes) a la biblioteca pública. */
  async publish(piece: EditorialOutput) {
    if (this.adminBusy() || this.published().has(piece.id)) return;
    if (!confirm(`¿Publicar «${piece.title || "esta pieza"}» en la biblioteca? Todas las cuentas podrán verla y usarla.`)) return;
    this.adminBusy.set(piece.id);
    this.error.set("");
    try {
      await this.admin.publish(piece.id);
      this.published.update(set => new Set(set).add(piece.id));
      this.cache.pieces.delete("library");
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo publicar.");
    } finally {
      this.adminBusy.set(null);
    }
  }

  /** Copia la pieza de la biblioteca en tu galería y la abre en el editor. */
  async use(piece: EditorialOutput) {
    if (this.copying()) return;
    this.copying.set(piece.id);
    this.error.set("");
    try {
      const copy = await this.studio.copyFromLibrary(this.brandId, piece);
      this.cache.pieces.delete(this.brandId);
      await this.router.navigate(["/brands", this.brandId, "outputs", copy.id]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : "No se pudo copiar la pieza.");
    } finally {
      this.copying.set(null);
    }
  }

  async refreshCacheInfo() {
    this.cacheInfo.set(await this.assets.cacheUsage());
  }

  async clearImageCache() {
    if (this.clearing()) return;
    this.clearing.set(true);
    try {
      await this.assets.clearCache();
    } catch {
      // Sin IndexedDB no hay nada que vaciar.
    } finally {
      this.clearing.set(false);
      await this.refreshCacheInfo();
    }
  }

  megabytes(bytes: number) { return Math.round(bytes / 1024 / 1024).toLocaleString("es"); }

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
        // Desde la caché persistente del navegador: solo se descarga la primera vez.
        const blob = await this.assets.blob(path);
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

  /** Ruta de la miniatura guardada: cambia con cada edición de la pieza. */
  private thumbPath(piece: EditorialOutput) {
    const stamp = (Date.parse(piece.updated_at ?? "") || 0).toString(36);
    return `${piece.owner_id}/thumbs/${piece.id}-${stamp}.jpg`;
  }

  /**
   * Primero las miniaturas ya guardadas (una imagen de ~25 KB por pieza, una sola petición);
   * solo las que faltan se dibujan a partir de las imágenes originales, y se guardan para la próxima vez.
   */
  private async loadThumbs(list: EditorialOutput[]) {
    if (!list.length) return;
    let missing = list;
    if (!this.workspace.local) {
      const found = await this.assets.localUrls(list.map(p => this.thumbPath(p))).catch(() => ({} as Record<string, string>));
      const ready: Record<string, string> = {};
      for (const piece of list) {
        const url = found[this.thumbPath(piece)];
        if (!url) continue;
        this.cache.thumbs.set(piece.id, { url, version: this.cache.version(piece) });
        ready[piece.id] = url;
      }
      if (this.destroyed) return;
      this.thumbs.update(prev => ({ ...prev, ...ready }));
      missing = list.filter(p => !ready[p.id]);
    }
    await this.renderThumbs(missing);
  }

  private async renderThumbs(list: EditorialOutput[]) {
    for (const piece of list) {
      if (this.destroyed) return;
      const scene = piece.content?.slides?.[0]?.scene;
      if (!scene) continue;
      try {
        await ensureFonts(sceneFamilies([scene])).catch(() => undefined);
        const blob = await toJpeg(await renderSocialScene(scene, this.resolveAsset, 0.32));
        if (this.destroyed) return;
        // La miniatura se guarda solo en piezas propias: la biblioteca es de solo lectura.
        if (!this.workspace.local && !this.library) void this.assets.put(this.thumbPath(piece), blob).catch(() => undefined);
        const url = URL.createObjectURL(blob);
        // Solo se revocan las que dibujó la galería: las de la caché las comparte toda la app.
        const old = this.cache.thumbs.get(piece.id);
        if (old && this.cache.drawn.delete(old.url)) URL.revokeObjectURL(old.url);
        this.cache.drawn.add(url);
        this.cache.thumbs.set(piece.id, { url, version: this.cache.version(piece) });
        this.thumbs.update(prev => ({ ...prev, [piece.id]: url }));
      } catch {
        // Conserva la vista previa tipográfica de respaldo si una escena no se puede rasterizar.
      }
    }
  }
}

/** Miniatura en JPEG: una décima parte de lo que pesa en PNG. */
async function toJpeg(blob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width; canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("No se pudo crear la miniatura.")), "image/jpeg", 0.82));
}
