import { Injectable } from "@angular/core";
import Dexie, { type Table } from "dexie";
import type { ContentProject } from "../content/content.models";
import type { TopicDraft } from "../topic/topic.models";
import type {
  CutoutRecord,
  EditorialTemplate,
  LibraryAsset,
  SceneDocument,
  StorageStatus
} from "./editor.models";

type StoredAsset = Omit<LibraryAsset, "blob"> & { blob?: Blob };

class PolyedroDatabase extends Dexie {
  scenes!: Table<SceneDocument, string>;
  assets!: Table<StoredAsset, string>;
  templates!: Table<EditorialTemplate, string>;
  contentProjects!: Table<ContentProject, string>;
  cutouts!: Table<CutoutRecord, string>;
  topicDrafts!: Table<TopicDraft, string>;

  constructor() {
    super("polyedro-editorial-v1");
    this.version(1).stores({
      scenes: "id, projectId, slideId, updatedAt",
      assets: "id, hash, technology, kind, source, derivedFromAssetId, lastUsedAt, *tags, *themes",
      templates: "id, family, channel, slideRole, density, style, favorite, source, catalogVersion, recipeId, *tags",
      contentProjects: "id, brandId, status, updatedAt",
      cutouts: "outputAssetId, sourceAssetId, updatedAt",
      topicDrafts: "id, category, createdAt"
    });
  }
}

@Injectable({ providedIn: "root" })
export class LocalLibraryService {
  private readonly db = new PolyedroDatabase();




  async storageStatus(persistent?: boolean): Promise<StorageStatus> {
    const estimate = await navigator.storage?.estimate?.().catch(() => ({ usage: 0, quota: 0 }));
    return {
      usage: estimate?.usage ?? 0,
      quota: estimate?.quota ?? 0,
      persistent: persistent ?? await navigator.storage?.persisted?.().catch(() => false) ?? false
    };
  }


  scene(id: string) {
    return this.db.scenes.get(id);
  }



  scenes() {
    return this.db.scenes.orderBy("updatedAt").reverse().toArray();
  }

  templates() {
    return this.db.templates.toArray();
  }




  project(id: string) {
    return this.db.contentProjects.get(id);
  }



  topicDraft(id: string) {
    return this.db.topicDrafts.get(id);
  }

  topicDrafts() {
    return this.db.topicDrafts.orderBy("createdAt").reverse().toArray();
  }


  async assets(): Promise<LibraryAsset[]> {
    const assets = await this.db.assets.toArray();
    return assets.sort((a, b) => {
      const usedA = a.lastUsedAt ? Date.parse(a.lastUsedAt) : 0;
      const usedB = b.lastUsedAt ? Date.parse(b.lastUsedAt) : 0;
      return usedB - usedA || b.useCount - a.useCount || a.name.localeCompare(b.name);
    });
  }

  asset(id: string) {
    return this.db.assets.get(id) as Promise<LibraryAsset | undefined>;
  }

  cutout(outputAssetId: string) {
    return this.db.cutouts.get(outputAssetId);
  }

  cutouts() {
    return this.db.cutouts.orderBy("updatedAt").reverse().toArray();
  }

  saveCutout(cutout: CutoutRecord) {
    return this.db.cutouts.put(structuredClone(cutout));
  }


  async saveAsset(asset: LibraryAsset, options: { deduplicate?: boolean } = {}): Promise<LibraryAsset> {
    if (options.deduplicate !== false) {
      const duplicate = await this.db.assets.where("hash").equals(asset.hash).first();
      if (duplicate) return duplicate as LibraryAsset;
    }
    await this.db.assets.put(asset);
    return asset;
  }


  async writeLargeBlob(id: string, blob: Blob): Promise<"opfs" | "indexeddb"> {
    try {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle("polyedro-assets", { create: true });
      const handle = await directory.getFileHandle(id, { create: true });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return "opfs";
    } catch {
      const asset = await this.db.assets.get(id);
      if (asset) await this.db.assets.update(id, { blob });
      return "indexeddb";
    }
  }

  async readLargeBlob(id: string): Promise<Blob | undefined> {
    try {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle("polyedro-assets");
      const handle = await directory.getFileHandle(id);
      return await handle.getFile();
    } catch {
      return (await this.db.assets.get(id))?.blob;
    }
  }








}
