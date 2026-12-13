import Dexie, { type Table } from "dexie";

/**
 * Caché persistente de imágenes del almacenamiento (Supabase o R2), por RUTA y no
 * por enlace firmado: las imágenes generadas y las miniaturas nunca cambian en la
 * misma ruta, así que una vez descargadas se sirven desde el navegador para
 * siempre y no vuelven a contar como tráfico de salida de Supabase.
 *
 * Un registro por imagen, con su tamaño y su último uso (IndexedDB guarda el
 * archivo aparte: listar los registros no lee las imágenes). Si se pasa del tope
 * se borran las que llevan más tiempo sin usarse (LRU).
 */
export const IMAGE_CACHE_LIMIT = 300 * 1024 * 1024;
/** Al podar se baja hasta aquí, para no podar en cada imagen nueva. */
const PRUNE_TO = Math.floor(IMAGE_CACHE_LIMIT * 0.85);
/** La fecha de uso solo se reescribe si es más vieja que esto: leer no debe escribir siempre. */
const TOUCH_AFTER = 6 * 3600 * 1000;

type Entry = { path: string; size: number; used: number; blob: Blob };

class ImageCacheDatabase extends Dexie {
  images!: Table<Entry, string>;

  constructor() {
    super("polyedro-image-cache");
    this.version(1).stores({ images: "path, used" });
  }
}

class ImageCache {
  private db: ImageCacheDatabase | null = null;
  private broken = false;
  private total: number | null = null;
  private pruning: Promise<void> | null = null;

  private open(): ImageCacheDatabase | null {
    if (this.broken) return null;
    if (!this.db) {
      try {
        if (typeof indexedDB === "undefined") throw new Error("sin IndexedDB");
        this.db = new ImageCacheDatabase();
      } catch {
        this.broken = true;
        return null;
      }
    }
    return this.db;
  }

  async get(path: string): Promise<Blob | null> {
    const db = this.open();
    if (!db) return null;
    try {
      const entry = await db.images.get(path);
      if (!entry?.blob) return null;
      if (Date.now() - entry.used > TOUCH_AFTER) void db.images.update(path, { used: Date.now() }).catch(() => undefined);
      return entry.blob;
    } catch {
      return null;
    }
  }

  async put(path: string, blob: Blob): Promise<void> {
    const db = this.open();
    if (!db || !blob.size || blob.size > IMAGE_CACHE_LIMIT / 4) return;
    try {
      const total = await this.currentTotal();
      const previous = (await db.images.get(path))?.size ?? 0;
      await db.images.put({ path, size: blob.size, used: Date.now(), blob });
      this.total = total - previous + blob.size;
      if (this.total > IMAGE_CACHE_LIMIT) await this.prune();
    } catch {
      // Sin espacio o en modo privado: la imagen se sigue usando, solo que no se guarda.
    }
  }

  async delete(path: string): Promise<void> {
    const db = this.open();
    if (!db) return;
    try {
      await db.images.delete(path);
      this.total = null;
    } catch { /* nada que borrar */ }
  }

  async clear(): Promise<void> {
    const db = this.open();
    if (!db) return;
    await db.images.clear();
    this.total = 0;
  }

  async usage(): Promise<{ count: number; bytes: number; limit: number }> {
    const db = this.open();
    if (!db) return { count: 0, bytes: 0, limit: IMAGE_CACHE_LIMIT };
    try {
      const entries = await db.images.toArray();
      const bytes = entries.reduce((sum, e) => sum + e.size, 0);
      this.total = bytes;
      return { count: entries.length, bytes, limit: IMAGE_CACHE_LIMIT };
    } catch {
      return { count: 0, bytes: 0, limit: IMAGE_CACHE_LIMIT };
    }
  }

  private async currentTotal(): Promise<number> {
    if (this.total !== null) return this.total;
    return (await this.usage()).bytes;
  }

  /** Borra las imágenes usadas hace más tiempo hasta quedar por debajo del tope. */
  private prune(): Promise<void> {
    if (this.pruning) return this.pruning;
    const db = this.open();
    if (!db) return Promise.resolve();
    this.pruning = (async () => {
      // Otra pestaña puede haber añadido o quitado imágenes: se mide de nuevo.
      let total = (await this.usage()).bytes;
      if (total <= IMAGE_CACHE_LIMIT) return;
      const victims: string[] = [];
      await db.images.orderBy("used").until(() => total <= PRUNE_TO).each(entry => {
        victims.push(entry.path);
        total -= entry.size;
      });
      await db.images.bulkDelete(victims);
      this.total = total;
    })().catch(() => { this.total = null; }).finally(() => { this.pruning = null; });
    return this.pruning;
  }
}

/** Una sola caché para toda la app (todas las pestañas comparten la base). */
export const imageCache = new ImageCache();
