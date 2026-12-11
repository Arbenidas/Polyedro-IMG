import { Injectable } from "@angular/core";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@polyedro/contracts/database";
import { runtimeConfig } from "./core/runtime-config";

@Injectable({ providedIn: "root" })
export class SupabaseService {
  readonly client = createClient<Database>(
    runtimeConfig.supabaseUrl,
    runtimeConfig.supabasePublishableKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
}
