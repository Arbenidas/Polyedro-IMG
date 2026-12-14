import { Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { SupabaseService } from "../supabase.service";
import { EditorialService } from "../editorial.service";
import { AiProviderPreferencesService } from "./ai-provider-preferences.service";
import { ModuleAvailabilityService } from "./module-availability.service";
import { WorkspaceService } from "../features/workspace/workspace.service";
import { runtimeConfig } from "./runtime-config";
import { OutputJobsService } from "./output-jobs.service";
import { DraftLauncherService } from "../features/workspace/draft-launcher.service";

/** La antigua cuenta compartida (hoy biblioteca): su sesión se cierra sola al abrir el estudio. */
const LIBRARY_EMAIL = "estudio@polyedro-img.invalid";

/** Drops in-memory work before another account's workspace is mounted. */
@Injectable({ providedIn: "root" })
export class AuthSessionBoundaryService {
  private started = false;
  private userId: string | null = null;
  private libraryAccount = false;

  constructor(
    private readonly supabase: SupabaseService,
    private readonly router: Router,
    private readonly editorial: EditorialService,
    private readonly providers: AiProviderPreferencesService,
    private readonly modules: ModuleAvailabilityService,
    private readonly workspace: WorkspaceService,
    private readonly jobs: OutputJobsService,
    private readonly drafts: DraftLauncherService,
  ) {}

  start() {
    if (this.started || runtimeConfig.devNoAuth) return;
    this.started = true;
    this.supabase.client.auth.onAuthStateChange((event, session) => {
      const nextId = session?.user && !session.user.is_anonymous ? session.user.id : null;
      if (event === "INITIAL_SESSION") {
        this.userId = nextId;
        this.libraryAccount = session?.user?.email === LIBRARY_EMAIL;
        if(nextId)setTimeout(()=>this.jobs.start(),0);
        return;
      }
      const previousId = this.userId;
      const wasLibrary = this.libraryAccount;
      this.userId = nextId;
      this.libraryAccount = session?.user?.email === LIBRARY_EMAIL;
      if (previousId === nextId) return;
      this.clearAccountState();
      if(nextId)setTimeout(()=>this.jobs.start(),0);
      // Al cerrar la antigua sesión compartida no se salta a la portada: el guard ya lleva a /entrar.
      if (previousId && !nextId && wasLibrary) return;
      if (previousId && !nextId) {
        void this.router.navigateByUrl("/", { replaceUrl: true });
      } else if (previousId && nextId) {
        // Account changed without an intermediate signed-out page. Do not reuse
        // the old brand URL; resolve the new account's last owned workspace.
        setTimeout(()=>void this.openNewAccountWorkspace(),0);
      }
    });
  }

  private clearAccountState() {
    this.providers.clear();
    this.modules.clear();
    this.workspace.clearSessionState();
    this.jobs.clear();
    this.drafts.clear();
  }

  private async openNewAccountWorkspace() {
    try {
      const brand = await this.editorial.preferredBrand();
      this.editorial.rememberBrand(brand.id);
      await this.router.navigate(["/brands", brand.id, "estudio"], { replaceUrl: true });
    } catch {
      await this.router.navigateByUrl("/", { replaceUrl: true });
    }
  }
}
