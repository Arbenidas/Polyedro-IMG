import { CommonModule } from "@angular/common";
import { Component, Input, OnDestroy, OnInit, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { runtimeConfig } from "../core/runtime-config";
import { LOCAL_BRAND } from "../editorial-presets";
import { ThemeService } from "../core/theme.service";
import { ModuleAvailabilityService } from "../core/module-availability.service";
import { EditorialService } from "../editorial.service";
import type { EditorialBrand } from "../editorial.models";
import { SupabaseService } from "../supabase.service";
import { ROLE_COPY, workspaceRole } from "../core/workspace-role";
import { IconComponent } from "./icon.component";
import { DraftProgressComponent } from "./draft-progress.component";

@Component({
  selector: "poly-app-header",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, IconComponent, DraftProgressComponent],
  template: `
    <header class="workspace-header" [class.collapsed]="collapsed()">
      <div class="rail-top">
        <a class="wordmark" [routerLink]="['/brands',currentBrandId,'estudio']" aria-label="Polyedro IMG, abrir estudio" title="Polyedro IMG">
          <svg class="poly-hex" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <polygon points="12 2 21 7 21 17 12 22 3 17 3 7"/>
            <path d="M12 2v20M3 7l9 5 9-5"/>
          </svg>
          @if(!collapsed()){<span class="wordmark-text"><strong>Polyedro</strong><small>IMG · ESTUDIO</small></span>}
        </a>
        @if(!collapsed() && role();as current){<span class="role-badge" [attr.data-role]="current" [attr.title]="roleCopy[current].detail" [attr.aria-label]="'Tu rol: '+roleCopy[current].detail"><span class="role-dot" aria-hidden="true"></span>{{roleCopy[current].label}}</span>}
        <button type="button" class="collapse-btn" (click)="toggleCollapsed()" [attr.aria-label]="collapsed() ? 'Expandir barra lateral' : 'Minimizar barra lateral'" [attr.title]="collapsed() ? 'Expandir menú' : 'Minimizar menú'">
          <poly-icon [name]="collapsed() ? 'panel-open' : 'panel-close'" [size]="16" />
        </button>
      </div>
      @if(!collapsed() && brandOptions().length>1){<label class="brand-picker">Espacio<select [value]="currentBrandId" (change)="switchBrand($event)" aria-label="Cambiar espacio editorial">@for(brand of brandOptions();track brand.id){<option [value]="brand.id">{{brand.name}}</option>}</select></label>}
      <div class="rail-nav"><p class="nav-label">ESTUDIO</p>
      <nav aria-label="Secciones principales">
        <a [routerLink]="['/brands',currentBrandId,'estudio']" routerLinkActive="active" ariaCurrentWhenActive="page" title="Galería"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/></svg><span>Galería</span></a>
        <a [routerLink]="['/brands',currentBrandId,'estudio']" fragment="idea" title="Nueva idea"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Nueva idea</span></a>
      </nav>
      </div>
      <div class="rail-footer">
        @if(local && !collapsed()){<p class="local-notice">Modo local · En este Mac</p>}
        <div class="tools"><button type="button" (click)="theme.toggle()" [attr.title]="theme.theme()==='dark' ? 'Modo claro' : 'Modo oscuro'" [attr.aria-label]="'Cambiar a modo '+(theme.theme()==='dark' ? 'claro' : 'oscuro')"><poly-icon [name]="theme.theme()==='dark' ? 'sun' : 'moon'" [size]="17" /><span>{{theme.theme()==='dark' ? 'Modo claro' : 'Modo oscuro'}}</span></button></div>
      </div>
    </header>
    <poly-draft-progress />
  `,
  styles: [`
    :host{display:block}.workspace-header{box-sizing:border-box;background:var(--paper-raised);color:var(--ink);border-right:1px solid var(--line);display:flex;flex-direction:column;gap:1.6rem;padding:1.5rem 1rem 1rem;z-index:40;transition:width .18s ease,padding .18s ease}
    .rail-top{display:flex;align-items:center;justify-content:space-between;gap:.4rem;padding-right:.15rem}
    .collapse-btn{display:none;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--paper);color:var(--muted);cursor:pointer;flex:none;margin-left:auto}
    .collapse-btn:hover{color:var(--ink);border-color:var(--ink)}
    .role-badge{display:inline-flex;align-items:center;gap:.35rem;padding:.28rem .5rem;border:1px solid var(--line);border-radius:999px;font:500 .6rem/1 var(--font-mono,monospace);letter-spacing:.12em;text-transform:uppercase;color:var(--muted);background:var(--paper);white-space:nowrap;cursor:default}
    .role-badge[data-role="admin"]{color:var(--ink);border-color:color-mix(in srgb,var(--accent-warm) 55%,var(--line));background:var(--accent-warm-soft)}
    .role-dot{width:6px;height:6px;border-radius:50%;background:var(--muted)}.role-badge[data-role="admin"] .role-dot{background:var(--accent-warm)}
    .wordmark{padding:.15rem .45rem;color:var(--ink);display:inline-flex;align-items:center;gap:.55rem;text-decoration:none;font:700 1rem/1 var(--font-display,Arial);letter-spacing:-.03em}.poly-hex{width:22px;height:22px;flex:none;color:var(--ink)}.wordmark-text{display:grid;gap:.2rem}.wordmark-text strong{font-size:1rem;font-weight:700;letter-spacing:-.03em}.wordmark-text small{font:400 .55rem/1 var(--font-mono,monospace);letter-spacing:.15em;color:var(--muted)}
    .brand-picker{display:grid;gap:.35rem;padding:0 .7rem;color:var(--muted);font:500 .65rem var(--font-mono,monospace);letter-spacing:.1em}.brand-picker select{width:100%;min-height:38px;border:1px solid var(--line);border-radius:9px;background:var(--paper-raised);color:var(--ink);padding:.4rem .55rem;font:500 .78rem var(--font-body,Arial);letter-spacing:normal}
    .rail-nav{display:grid;gap:1.6rem}
    .nav-label{margin:.7rem .75rem -.85rem;font:500 .62rem var(--font-mono,monospace);letter-spacing:.13em;color:var(--muted)}nav{display:grid;gap:.35rem}nav a,.tools a,.tools button{box-sizing:border-box;display:flex;align-items:center;gap:.8rem;min-height:44px;padding:.65rem .8rem;border-radius:10px;color:var(--muted);text-decoration:none;font:500 .9rem var(--font-body,Arial);border:0;background:transparent;text-align:left;cursor:pointer}nav a svg{width:20px;height:20px;flex:none}nav a:hover,.tools a:hover,.tools button:hover{background:var(--surface-muted);color:var(--ink)}nav a.active{background:var(--accent-warm-soft);color:var(--ink);font-weight:700}nav a.active svg{color:var(--accent-warm)}
    .rail-footer{margin-top:auto;display:grid;gap:.45rem}.tools{border-top:1px solid var(--line);padding-top:.55rem}.tools a,.tools button{font-size:.82rem;width:100%;min-height:39px}.tools .sign-out:hover{color:var(--danger)}.local-notice{margin:0;text-align:center;font:500 .66rem/1.3 var(--font-mono,monospace);letter-spacing:.06em;padding:.35rem .6rem;border-radius:8px;border:1px solid var(--line);background:var(--surface-muted);color:var(--muted)}a:focus-visible,button:focus-visible{outline:2px solid var(--accent-warm);outline-offset:2px}
    nav a.active poly-icon{color:var(--accent-warm)}
    @media(min-width:901px){
      .collapse-btn{display:inline-flex}
      .workspace-header{position:fixed;left:0;top:0;bottom:0;width:236px;overflow-y:auto}
      .workspace-header.collapsed{width:68px;padding:1.25rem .6rem 1rem;align-items:center;gap:1.1rem}
      .workspace-header.collapsed .rail-top{flex-direction:column;gap:.55rem;padding:0;width:100%}
      .workspace-header.collapsed .wordmark{padding:0;font-size:1.15rem;text-align:center}
      .workspace-header.collapsed .collapse-btn{margin-left:0}
      .workspace-header.collapsed .nav-label,.workspace-header.collapsed nav a span,.workspace-header.collapsed .tools span{display:none}
      .workspace-header.collapsed .rail-nav,.workspace-header.collapsed .rail-footer,.workspace-header.collapsed nav,.workspace-header.collapsed .tools{width:100%;justify-items:center}
      .workspace-header.collapsed nav a,.workspace-header.collapsed .tools a,.workspace-header.collapsed .tools button{justify-content:center;padding:.65rem;width:44px;height:44px}
      .local-notice{margin-bottom:0}
    }
    @media(max-width:900px){.workspace-header{padding:.8rem 1rem;gap:.65rem;position:relative;border-right:0;border-bottom:1px solid var(--line)}.wordmark{padding:0}.rail-top{padding-right:0;justify-content:flex-start;gap:.75rem;align-items:center}.brand-picker{position:absolute;top:.65rem;right:6.5rem;width:min(38vw,190px);padding:0}.brand-picker>select{min-height:32px}.brand-picker{font-size:0}.nav-label{display:none}.rail-nav{display:flex;overflow-x:auto;gap:.25rem}nav{display:flex;gap:.25rem}nav a{flex:none;min-height:42px;padding:.55rem .7rem;font-size:.8rem}nav a svg{width:17px;height:17px}.rail-footer{position:absolute;top:.8rem;right:1rem;margin:0}.local-notice{display:none}.tools{display:flex;gap:.25rem;border:0;padding:0;margin:0}.tools a,.tools button{width:auto;min-height:34px;padding:.4rem;font-size:.75rem}.tools span{display:none}}
  `],
})
export class AppHeaderComponent implements OnInit, OnDestroy {
  @Input() section = "Studio";
  @Input() backLink: string | unknown[] = "/brands/local-brand";
  @Input() backLabel = "Volver a inicio";
  @Input() wide = false;
  @Input() brandId?: string;
  readonly menuOpen = signal(false);
  readonly collapsed = signal(false);
  readonly signingOut = signal(false);
  readonly brandOptions = signal<EditorialBrand[]>([]);
  readonly local = runtimeConfig.devNoAuth;
  readonly roleCopy = ROLE_COPY;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly editorial = inject(EditorialService);
  private readonly supabase = inject(SupabaseService);
  private brandLoadGeneration = 0;
  private authSubscription?: { unsubscribe(): void };
  readonly modules = inject(ModuleAvailabilityService);
  readonly role = computed(() => workspaceRole(this.modules.snapshot()));
  ngOnInit() {
    this.restoreCollapsed();
    void this.modules.load().catch(() => undefined);
    if (!this.local) {
      void this.loadBrands();
      this.authSubscription = this.supabase.client.auth.onAuthStateChange(() => {
        this.brandOptions.set([]);
        setTimeout(() => void this.loadBrands(), 0);
      }).data.subscription;
    }
  }
  ngOnDestroy() { this.brandLoadGeneration++; this.authSubscription?.unsubscribe(); }
  get currentBrandId(): string {
    if (this.brandId) return this.brandId;
    return this.route.snapshot.paramMap?.get("brandId") || LOCAL_BRAND.id;
  }
  constructor(readonly theme: ThemeService) {}
  toggleCollapsed() {
    const next = !this.collapsed();
    this.collapsed.set(next);
    this.applyCollapsedClass(next);
    try { localStorage.setItem("polyedro-sidebar-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
  }
  private restoreCollapsed() {
    let saved = false;
    try { saved = localStorage.getItem("polyedro-sidebar-collapsed") === "1"; } catch { /* ignore */ }
    this.collapsed.set(saved);
    this.applyCollapsedClass(saved);
  }
  private applyCollapsedClass(state: boolean) {
    if (typeof document !== "undefined") document.body.classList.toggle("sidebar-collapsed", state);
  }
  switchBrand(event: Event) {
    const next=(event.target as HTMLSelectElement).value;
    if(!next||next===this.currentBrandId)return;
    this.editorial.rememberBrand(next);
    const from=`/brands/${this.currentBrandId}`;
    const target=this.router.url.startsWith(from)?`/brands/${next}${this.router.url.slice(from.length)}`:`/brands/${next}/estudio`;
    void this.router.navigateByUrl(target);
  }
  private async loadBrands() {
    const generation = ++this.brandLoadGeneration;
    try {
      const brands = await this.editorial.ownedBrands();
      if (generation === this.brandLoadGeneration) this.brandOptions.set(brands);
    } catch {
      if (generation === this.brandLoadGeneration) this.brandOptions.set([]);
    }
  }
  async signOut() {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    try { await this.editorial.signOut(); } catch { /* la sesión local se descarta igualmente */ }
    finally { this.signingOut.set(false); void this.router.navigateByUrl("/login"); }
  }
  toggleMenu() { this.menuOpen.update((open) => !open); }
  closeMenu() { this.menuOpen.set(false); }
}
