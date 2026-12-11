import { z } from "zod";

export const socialPublicationStatusSchema = z.enum(["draft", "scheduled", "queued", "publishing", "published", "failed", "needs_reauth", "cancelled"]);
export const socialPublicationInputSchema = z.object({
  asset_id: z.uuid(), connection_id: z.uuid(),
  caption: z.string().trim().min(1).refine(value => [...value].length <= 2500, "Máximo 2500 caracteres"),
  idempotency_key: z.uuid(),
  /** Absolute instant with an explicit offset; omitted means publish now. */
  scheduled_at: z.iso.datetime({ offset: true }).optional(),
}).strict();
export const socialConnectionSchema = z.object({
  id: z.uuid(), owner_id: z.uuid(), brand_id: z.uuid(), provider: z.enum(["mock","facebook_pages","instagram","tiktok"]),
  external_account_id: z.string(), display_name: z.string(),
  status: z.enum(["connected", "disconnected", "needs_reauth"]),
  created_at: z.string(), updated_at: z.string(),
});
export const socialPublicationSchema = z.object({
  id: z.uuid(), owner_id: z.uuid(), brand_id: z.uuid(), asset_id: z.uuid().nullable(), connection_id: z.uuid(),
  provider: z.literal("mock"), caption: z.string(), status: socialPublicationStatusSchema,
  idempotency_key: z.uuid(), created_at: z.string(), published_at: z.string().nullable(),
  external_post_id: z.string().nullable(), last_error_code: z.string().nullable(),
  scheduled_at: z.string().nullable().optional(), cancelled_at: z.string().nullable().optional(),
});
export type SocialPublicationInput = z.infer<typeof socialPublicationInputSchema>;
export type SocialPublication = z.infer<typeof socialPublicationSchema>;
export type SocialConnection = z.infer<typeof socialConnectionSchema>;
export const socialProviderSnapshotSchema = z.object({
  enabled: z.boolean(), providers: z.array(z.object({
    code: z.enum(["mock", "facebook_pages", "instagram", "tiktok"]), name: z.string(), available: z.boolean(), simulated: z.boolean().optional(),connection_available:z.boolean().optional(),
    stage:z.enum(["connection_only","inbox_upload"]).optional(),
    connection_status:z.enum(["disabled","not_configured","pilot_required","ready"]).optional(),
    /** Names of the failed server requirements (never values); only sent to pilot members. */
    missing_config:z.array(z.string()).optional(),
  })),
});
export const socialPreparedAssetSchema = z.object({
  id:z.uuid(), owner_id:z.uuid(), brand_id:z.uuid(), mime_type:z.literal("image/png"),
  byte_size:z.number().int().positive().max(10485760), content_hash:z.string().regex(/^[a-f0-9]{64}$/),
});
export type SocialProviderSnapshot = z.infer<typeof socialProviderSnapshotSchema>;
export type SocialPreparedAsset = z.infer<typeof socialPreparedAssetSchema>;
export const facebookPendingPageSchema=z.object({session_id:z.uuid(),page_id:z.string().regex(/^[0-9]{1,40}$/),display_name:z.string(),expires_at:z.string()});
export type FacebookPendingPage=z.infer<typeof facebookPendingPageSchema>;
export const facebookCompletionSchema=z.discriminatedUnion("status",[
  z.object({brand_id:z.uuid(),status:z.literal("ready")}),
  z.object({brand_id:z.uuid(),status:z.literal("failed"),error_code:z.enum([
    "facebook_authorization_denied","facebook_permissions_missing","facebook_no_pages","module_unavailable","facebook_authorization_failed",
  ]).optional()}),
]);
export const instagramPendingAccountSchema=z.object({session_id:z.uuid(),account_id:z.string().regex(/^[0-9]{1,40}$/),display_name:z.string(),expires_at:z.string()});
export type InstagramPendingAccount=z.infer<typeof instagramPendingAccountSchema>;
export const instagramCompletionSchema=z.discriminatedUnion("status",[
  z.object({brand_id:z.uuid(),status:z.literal("ready")}),
  z.object({brand_id:z.uuid(),status:z.literal("failed"),error_code:z.enum([
    "instagram_authorization_denied","instagram_permissions_missing","instagram_no_accounts","module_unavailable","instagram_authorization_failed",
  ]).optional()}),
]);
export const tiktokCompletionSchema=z.discriminatedUnion("status",[
  z.object({brand_id:z.uuid(),status:z.literal("ready")}),
  z.object({brand_id:z.uuid(),status:z.literal("failed"),error_code:z.enum([
    "tiktok_authorization_failed","tiktok_authorization_denied","tiktok_permissions_missing",
  ]).optional()}),
]);
export const tiktokVideoMaxBytes=16*1024*1024;
export const tiktokUploadSchema=z.object({
  id:z.uuid(),owner_id:z.uuid(),brand_id:z.uuid(),connection_id:z.uuid(),idempotency_key:z.uuid(),
  content_hash:z.string().regex(/^[a-f0-9]{64}$/),byte_size:z.number().int().positive().max(tiktokVideoMaxBytes),
  status:z.enum(["initializing","processing","inbox","published","failed","uncertain"]),created_at:z.string(),updated_at:z.string(),
  /** Only on refresh: "not_started" means TikTok never received this attempt, so there is nothing to wait for. */
  remote:z.literal("not_started").optional(),
});
export type TikTokUpload=z.infer<typeof tiktokUploadSchema>;
