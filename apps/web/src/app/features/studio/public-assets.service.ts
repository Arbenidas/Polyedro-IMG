import { Injectable } from '@angular/core';
import Dexie, { type Table } from 'dexie';
import { SupabaseService } from '../../supabase.service';
import { OpenAiImagesService } from './openai-images.service';

export type PublicAssetKind = 'cutout' | 'illustration' | 'logo-remix';

export type PublicAssetItem = {
  id: string;
  title: string;
  prompt: string;
  kind: PublicAssetKind;
  style: string;
  tags: string[];
  /** URL pública (Supabase) o data URL local en modo offline / sin migración. */
  url: string;
  width: number;
  height: number;
  createdAt: string;
  source: 'remote' | 'local';
};

class PublicAssetsDatabase extends Dexie {
  assets!: Table<PublicAssetItem, string>;

  constructor() {
    super('polyedro-public-assets-v1');
    this.version(1).stores({
      assets: 'id, kind, createdAt',
    });
  }
}

const BUCKET = 'public-assets';

function extractTags(title: string, prompt: string, style: string): string[] {
  const words = `${title} ${prompt} ${style}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(w => w.length >= 3);
  return [...new Set(words)].slice(0, 12);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(blob);
  });
}

@Injectable({ providedIn: 'root' })
export class PublicAssetsService {
  private readonly db = new PublicAssetsDatabase();
  private remoteUnavailable = false;

  constructor(
    private readonly supabase: SupabaseService,
    private readonly openai: OpenAiImagesService,
  ) {}

  private publicAssetsTable() {
    // La tabla `public_assets` se crea con la migración 20261211_public_assets.sql;
    // se accede mediante un helper untyped hasta regenerar los tipos de Supabase.
    return (this.supabase.client as unknown as { from: (name: string) => any }).from('public_assets');
  }

  /** Lista assets de la galería pública (combina Supabase + caché local y filtra por búsqueda/tipo). */
  async list(query = '', kind: PublicAssetKind | 'all' = 'all'): Promise<PublicAssetItem[]> {
    const items = new Map<string, PublicAssetItem>();

    if (!this.remoteUnavailable) {
      try {
        let req = this.publicAssetsTable()
          .select('id, title, prompt, kind, style, tags, public_url, width, height, created_at')
          .eq('is_public', true)
          .order('created_at', { ascending: false })
          .limit(80);
        if (kind !== 'all') req = req.eq('kind', kind);
        const { data, error } = await req;
        if (error) {
          // Si la tabla aún no existe en Supabase, degradamos limpiamente a local sin romper la UI.
          if (error.code === '42P01' || error.message?.includes('public_assets')) this.remoteUnavailable = true;
        } else if (Array.isArray(data)) {
          for (const row of data as Array<Record<string, unknown>>) {
            const id = String(row['id'] ?? '');
            if (!id) continue;
            items.set(id, {
              id,
              title: String(row['title'] ?? 'Asset IA'),
              prompt: String(row['prompt'] ?? ''),
              kind: (row['kind'] as PublicAssetKind) ?? 'cutout',
              style: String(row['style'] ?? ''),
              tags: Array.isArray(row['tags']) ? (row['tags'] as string[]) : [],
              url: String(row['public_url'] ?? ''),
              width: Number(row['width'] ?? 1024),
              height: Number(row['height'] ?? 1024),
              createdAt: String(row['created_at'] ?? new Date().toISOString()),
              source: 'remote',
            });
          }
        }
      } catch {
        // Red no disponible: seguimos con los assets locales.
      }
    }

    const localRows = await this.db.assets.toArray();
    for (const row of localRows) {
      if (kind !== 'all' && row.kind !== kind) continue;
      if (!items.has(row.id)) items.set(row.id, row);
    }

    const q = query.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return [...items.values()]
      .filter(item => {
        if (!q) return true;
        const hay = `${item.title} ${item.prompt} ${item.style} ${item.tags.join(' ')}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        return q.split(/\s+/).every(token => hay.includes(token));
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** Publica automáticamente un asset generado o mejorado en la galería pública (Supabase + respaldo local). */
  async publish(input: {
    blob: Blob;
    title: string;
    prompt?: string;
    kind: PublicAssetKind;
    style?: string;
    width?: number;
    height?: number;
  }): Promise<PublicAssetItem> {
    const id = crypto.randomUUID();
    const title = input.title.trim().slice(0, 120) || 'Asset IA';
    const prompt = (input.prompt ?? '').trim().slice(0, 500);
    const style = (input.style ?? '').trim();
    const tags = extractTags(title, prompt, style);
    const createdAt = new Date().toISOString();
    let width = input.width ?? 1024;
    let height = input.height ?? 1024;

    if (!input.width || !input.height) {
      try {
        const bmp = await createImageBitmap(input.blob);
        width = bmp.width;
        height = bmp.height;
        bmp.close();
      } catch {
        // Mantener valores por defecto.
      }
    }

    // 1. Intentar guardar en Supabase (galería pública compartida entre usuarios).
    if (!this.remoteUnavailable) {
      try {
        const { data: auth } = await this.supabase.client.auth.getUser();
        if (auth.user) {
          const ext = input.blob.type === 'image/jpeg' ? 'jpg' : input.blob.type === 'image/webp' ? 'webp' : 'png';
          const storagePath = `${auth.user.id}/${id}.${ext}`;
          const up = await this.supabase.client.storage.from(BUCKET).upload(storagePath, input.blob, {
            contentType: input.blob.type || 'image/png',
            upsert: false,
          });
          if (!up.error) {
            const { data: pub } = this.supabase.client.storage.from(BUCKET).getPublicUrl(storagePath);
            const publicUrl = pub.publicUrl;
            const ins = await this.publicAssetsTable().insert({
              id,
              owner_id: auth.user.id,
              title,
              prompt,
              kind: input.kind,
              style,
              tags,
              storage_path: storagePath,
              public_url: publicUrl,
              width,
              height,
              is_public: true,
            });
            if (!ins.error) {
              const remoteItem: PublicAssetItem = {
                id, title, prompt, kind: input.kind, style, tags, url: publicUrl, width, height, createdAt, source: 'remote',
              };
              await this.db.assets.put(remoteItem);
              return remoteItem;
            }
          }
        }
      } catch {
        // Fallback silencioso a almacenamiento local.
      }
    }

    // 2. Respaldo local en IndexedDB para disponibilidad inmediata.
    const dataUrl = await blobToDataUrl(input.blob);
    const localItem: PublicAssetItem = {
      id, title, prompt, kind: input.kind, style, tags, url: dataUrl, width, height, createdAt, source: 'local',
    };
    await this.db.assets.put(localItem);
    return localItem;
  }

  /** Toma una imagen o logo subido por el usuario y lo regenera/mejora con IA como asset nuevo. */
  async remixWithAi(
    input: { file: Blob; title: string; instruction: string; styleLabel: string; transparent: boolean },
    signal?: AbortSignal,
  ): Promise<{ blob: Blob; asset: PublicAssetItem }> {
    const dataUrl = await blobToDataUrl(input.file);
    const prompt = [
      input.instruction.trim() || 'Mejora y estiliza este elemento como un asset visual profesional y limpio para diseño editorial.',
      input.styleLabel ? `Estilo visual: ${input.styleLabel}.` : '',
      input.transparent ? 'Fondo completamente transparente (PNG recortado sin fondo), bordes nítidos, listo para usar como sticker o logo.' : 'Composición limpia, iluminación de estudio y alto nivel de detalle.',
    ].filter(Boolean).join(' ');

    const result = await this.openai.generate({
      operation: 'edit',
      image: dataUrl,
      prompt,
      transparent: input.transparent,
    }, signal);

    const blob = await (await fetch(result.image, { signal })).blob();
    const asset = await this.publish({
      blob,
      title: input.title || 'Asset mejorado IA',
      prompt: input.instruction || input.styleLabel,
      kind: 'logo-remix',
      style: input.styleLabel,
    });
    return { blob, asset };
  }
}
