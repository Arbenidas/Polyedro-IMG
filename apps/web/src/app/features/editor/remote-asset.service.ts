import { Injectable } from "@angular/core";
import { SupabaseService } from "../../supabase.service";

@Injectable({ providedIn: "root" })
export class RemoteAssetService {
  private readonly bucket = "editorial-assets";

  constructor(private readonly supabase: SupabaseService) {}

  async upload(input: {
    brandId: string;
    projectId?: string;
    file: Blob;
    name: string;
    kind: string;
    contentHash?: string;
    tags?: string[];
  }) {
    const { data: auth, error: authError } = await this.supabase.client.auth.getUser();
    if (authError || !auth.user) throw authError ?? new Error("Sesión requerida.");

    const id = crypto.randomUUID();
    const projectSegment = input.projectId ?? "library";
    const extension = input.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
    const storagePath = `${auth.user.id}/${projectSegment}/${id}.${extension}`;

    const upload = await this.supabase.client.storage
      .from(this.bucket)
      .upload(storagePath, input.file, {
        contentType: input.file.type || "application/octet-stream",
        upsert: false
      });
    if (upload.error) throw upload.error;

    const metadata = await this.supabase.client
      .from("editorial_assets")
      .insert({
        id,
        owner_id: auth.user.id,
        brand_id: input.brandId,
        project_id: input.projectId ?? null,
        name: input.name,
        kind: input.kind,
        storage_path: storagePath,
        mime_type: input.file.type || "application/octet-stream",
        byte_size: input.file.size,
        content_hash: input.contentHash ?? null,
        tags: input.tags ?? [],
        metadata: {}
      })
      .select()
      .single();
    if (metadata.error) {
      await this.supabase.client.storage.from(this.bucket).remove([storagePath]);
      throw metadata.error;
    }
    return metadata.data;
  }

  list(brandId: string) {
    return this.supabase.client
      .from("editorial_assets")
      .select("*")
      .eq("brand_id", brandId)
      .order("updated_at", { ascending: false });
  }

  signedUrl(storagePath: string, expiresIn = 900) {
    return this.supabase.client.storage.from(this.bucket).createSignedUrl(storagePath, expiresIn);
  }

  async remove(id: string, storagePath: string) {
    const storage = await this.supabase.client.storage.from(this.bucket).remove([storagePath]);
    if (storage.error) throw storage.error;
    const metadata = await this.supabase.client.from("editorial_assets").delete().eq("id", id);
    if (metadata.error) throw metadata.error;
  }
}
