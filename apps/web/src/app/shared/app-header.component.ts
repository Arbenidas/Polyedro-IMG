import { CommonModule } from "@angular/common";
import { Component, Input, OnDestroy, OnInit, computed, effect, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from "@angular/router";
import { runtimeConfig } from "../core/runtime-config";
import { LOCAL_BRAND } from "../editorial-presets";
import { ThemeService } from "../core/theme.service";
import { AccountService } from "../core/account.service";
import { ModuleAvailabilityService } from "../core/module-availability.service";
import { EditorialService } from "../editorial.service";
import type { EditorialBrand } from "../editorial.models";
import { SupabaseService } from "../supabase.service";
import { ROLE_COPY, workspaceRole } from "../core/workspace-role";
import { IconComponent } from "./icon.component";
import { applyBrandAccent, loadKit } from "../features/studio/studio-profile";
import { DraftProgressComponent } from "./draft-progress.component";

@Component({
  selector: "poly-app-header",
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, IconComponent, DraftProgressComponent],
  template: `
    <header class="workspace-header" [class.collapsed]="collapsed()">
      <div class="rail-top">
        <a class="wordmark" [routerLink]="['/brands',currentBrandId,'estudio']" aria-label="Polyedro IMG, abrir estudio" title="Polyedro IMG">
          <span class="logo-tile"><img class="poly-hex" src="/brand/polyedro-mark.svg" width="30" height="30" alt=""></span>
          <span class="wordmark-text"><strong>Polyedro</strong><small>Estudio de publicaciones</small></span>
        </a>
      </div>
      @if(!collapsed() && brandOptions().length>1){<label class="brand-picker">Espacio<select [value]="currentBrandId" (change)="switchBrand($event)" aria-label="Cambiar espacio editorial">@for(brand of brandOptions();track brand.id){<option [value]="brand.id">{{brand.name}}</option>}</select></label>}
      <nav class="rail-nav" aria-label="Secciones">
        <p class="nav-label"><span>Publicar</span></p>
        <a [routerLink]="['/brands',currentBrandId,'estudio']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Crear"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 1.9 1.9.8-1.9.8L19 20.5l-.8-1.9-1.9-.8 1.9-.8z"/></svg><span class="nav-text"><b>Crear</b><small>Nueva publicación</small></span></a>
        <a [routerLink]="['/brands',currentBrandId,'inspiracion']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Inspiración"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg><span class="nav-text"><b>Inspiración</b><small>Ideas hechas con Arte IA</small></span></a>
        <a [routerLink]="['/brands',currentBrandId,'galeria']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Galería"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="8" height="10" rx="1.5"/><rect x="13" y="3" width="8" height="6" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/></svg><span class="nav-text"><b>Galería</b><small>Todo lo que has creado</small></span></a>
        <a [routerLink]="['/brands',currentBrandId,'biblioteca']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Biblioteca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="4" height="16" rx="1"/><rect x="8" y="4" width="4" height="16" rx="1"/><path d="M14.2 5.2l3.8-1 3.6 14.6-3.8 1z"/></svg><span class="nav-text"><b>Biblioteca</b><small>Piezas del estudio para todos</small></span></a>
        <a [routerLink]="['/brands',currentBrandId,'lienzo']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Diseño en blanco"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.5" stroke-dasharray="3 2.4"/><path d="M12 9v6M9 12h6"/></svg><span class="nav-text"><b>Diseño en blanco</b><small>Empieza desde cero</small></span></a>
        <a [routerLink]="['/brands',currentBrandId,'plantillas']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Plantillas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="4" y="3" width="13" height="16" rx="1.5" transform="rotate(-6 10 11)"/><rect x="8" y="5" width="12" height="16" rx="1.5"/><path d="M11 10h6M11 13h6M11 16h3"/></svg><span class="nav-text"><b>Plantillas</b><small>Diseños listos por capas</small></span></a>
        <p class="nav-label"><span>Tu marca</span></p>
        <a [routerLink]="['/brands',currentBrandId,'marca']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Mi marca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/></svg><span class="nav-text"><b>Mi marca</b><small>Identidad, brief y estilo</small></span></a>
        @if(account.isAdmin()){
          <p class="nav-label admin-label"><span>Admin</span></p>
          <a [routerLink]="['/brands',currentBrandId,'admin','resumen']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Resumen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg><span class="nav-text"><b>Resumen</b><small>Uso y actividad del estudio</small></span></a>
          <a [routerLink]="['/brands',currentBrandId,'admin','usuarios']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Usuarios"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.2c2.9.1 5 2.6 5 5.8"/></svg><span class="nav-text"><b>Usuarios</b><small>Cuentas, roles y topes</small></span></a>
          <a [routerLink]="['/brands',currentBrandId,'admin','prompts']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Prompts"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg><span class="nav-text"><b>Prompts</b><small>Lo que la IA entiende por cada estilo</small></span></a>
          <a [routerLink]="['/brands',currentBrandId,'admin','plantillas']" routerLinkActive="active" ariaCurrentWhenActive="page" data-tip="Taller de plantillas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1" stroke-dasharray="2.5 2"/><rect x="3" y="13" width="8" height="8" rx="1"/><path d="M17 14v6M14 17h6"/></svg><span class="nav-text"><b>Taller</b><small>Nuevas plantillas y biblioteca</small></span></a>
        }
      </nav>
      <div class="rail-footer">
        @if(local){<p class="local-notice"><span>Modo local · En este Mac</span></p>}
        @if(!local && account.email(); as email){
          <div class="account-chip" [attr.data-tip]="email">
            @if(account.profile()?.avatar_url; as avatar){<img class="account-avatar" [src]="avatar" alt="" referrerpolicy="no-referrer">}
            @else{<span class="account-avatar" aria-hidden="true">{{ initial(email) }}</span>}
            <span class="nav-text account-text"><b>{{ account.profile()?.display_name || email }}</b><small>{{ account.isAdmin() ? 'Admin · ' : '' }}{{ account.profile()?.daily_images ?? 12 }} imágenes al día</small></span>
            <button type="button" class="account-out" (click)="signOut()" [disabled]="signingOut()" aria-label="Cerrar sesión" title="Cerrar sesión"><poly-icon name="arrow-right" [size]="15" /></button>
          </div>
        }
        <a class="rail-btn" routerLink="/" data-tip="Presentación" aria-label="Ver página de presentación de Polyedro IMG"><poly-icon name="book" [size]="18" /><span class="nav-text"><b>Presentación</b></span></a>
        <button type="button" class="rail-btn" (click)="theme.toggle()" [attr.data-tip]="theme.theme()==='dark' ? 'Modo claro' : 'Modo oscuro'" [attr.aria-label]="'Cambiar a modo '+(theme.theme()==='dark' ? 'claro' : 'oscuro')"><poly-icon [name]="theme.theme()==='dark' ? 'sun' : 'moon'" [size]="18" /><span class="nav-text"><b>{{theme.theme()==='dark' ? 'Modo claro' : 'Modo oscuro'}}</b></span></button>
        <button type="button" class="rail-btn" (click)="toggleCollapsed()" [attr.data-tip]="collapsed() ? 'Expandir menú' : ''" [attr.aria-label]="collapsed() ? 'Expandir barra lateral' : 'Minimizar barra lateral'"><poly-icon [name]="collapsed() ? 'panel-open' : 'panel-close'" [size]="18" /><span class="nav-text"><b>Minimizar menú</b></span></button>
      </div>
    </header>
    <poly-draft-progress />
  `,
  styles: [`
    :host{display:block}
    .workspace-header{--rail-pad:14px;box-sizing:border-box;background:var(--paper-raised);color:var(--ink);border-right:1.5px solid var(--ink);box-shadow:4px 0 18px -14px rgba(60,40,10,.5);display:flex;flex-direction:column;gap:22px;padding:18px var(--rail-pad) 14px;z-index:40;transition:width var(--dur-slow) var(--ease-out),padding var(--dur-slow) var(--ease-out)}
    /* Todo cuelga de la misma columna de 44 px: logo, iconos y botones quedan alineados en ambos estados. */
    .rail-top{display:flex;align-items:center;min-height:44px}
    .wordmark{display:flex;align-items:center;gap:11px;min-width:0;color:var(--ink);text-decoration:none}
    .logo-tile{display:grid;place-items:center;width:44px;height:44px;flex:none;border:1.5px solid var(--ink);border-radius:3px;background:#F1E9D8;color:#15130F;rotate:-5deg;box-shadow:3px 3px 0 var(--ink);transition:rotate var(--dur-slow) var(--ease-out)}.wordmark:hover .logo-tile{rotate:4deg}
    .poly-hex{width:30px;height:30px}
    .wordmark-text{display:grid;gap:3px;min-width:0;white-space:nowrap;overflow:hidden}
    .wordmark-text strong{font:400 1.45rem/.95 var(--font-poster);letter-spacing:.01em;text-transform:uppercase}
    .wordmark-text small{font:400 .68rem/1 var(--font-type);color:var(--muted)}
    .brand-picker{display:grid;gap:.35rem;color:var(--muted);font:400 .7rem var(--font-type);letter-spacing:.02em}.brand-picker select{width:100%;min-height:38px;border:1.5px solid var(--ink);border-radius:3px;background:var(--paper-raised);color:var(--ink);padding:.4rem .55rem;font:500 .78rem var(--font-body,Arial);letter-spacing:normal}
    .rail-nav{display:flex;flex-direction:column;gap:4px}
    .nav-label{position:relative;height:18px;margin:14px 0 4px;padding-left:8px;font:400 .7rem/18px var(--font-type);letter-spacing:.14em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
    .nav-label:first-child{margin-top:0}
    .nav-label::before{content:"";position:absolute;left:8px;right:8px;top:50%;height:1px;background:var(--line);opacity:0;transition:opacity var(--dur) var(--ease-out)}
    .nav-label span{transition:opacity var(--dur) var(--ease-out)}
    .rail-nav a,.rail-btn{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:0 0 0 12px;border:0;border-radius:3px;background:transparent;color:var(--muted);text-decoration:none;font:inherit;text-align:left;cursor:pointer;transition:background-color var(--dur) var(--ease-out),color var(--dur) var(--ease-out)}
    .rail-nav a svg{width:20px;height:20px;flex:none}
    .rail-btn poly-icon{flex:none}
    .nav-text{display:grid;gap:2px;min-width:0;white-space:nowrap;overflow:hidden;transition:opacity var(--dur) var(--ease-out)}
    .nav-text b{font:400 1.05rem/1 var(--font-poster);letter-spacing:.02em;text-transform:uppercase;color:inherit}
    .nav-text small{font-size:.72rem;color:var(--muted);font-weight:400}
    .rail-nav a:hover,.rail-btn:hover{background:var(--surface-muted);color:var(--ink)}.rail-nav a:hover svg{rotate:-8deg;scale:1.1}.rail-nav a svg{transition:rotate var(--dur-slow) var(--ease-out),scale var(--dur-slow) var(--ease-out)}
    .rail-nav a.active{background:var(--c-yellow);color:#15130f;clip-path:var(--torn);rotate:-1deg}.rail-nav a.active small{color:#15130f;opacity:.75}
    .rail-nav a.active svg{color:#15130f}
    
    .admin-label{color:var(--c-red,#c22a1b)}
    .rail-footer{margin-top:auto;display:flex;flex-direction:column;gap:2px;padding-top:10px;border-top:1.5px dashed var(--line)}
    .rail-btn{min-height:44px}
    .rail-btn .nav-text b{font:500 .82rem/1 var(--font-body);text-transform:none;letter-spacing:0}
    .account-chip{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 4px 4px 0;border-top:1px dashed var(--line);margin-bottom:4px}
    .account-avatar{display:grid;place-items:center;width:34px;height:34px;flex:none;margin-left:5px;border:1.5px solid var(--ink);border-radius:50%;background:#f4c430;color:#15130f;font:700 .9rem/1 var(--font-body);object-fit:cover}
    .account-text{display:grid;gap:2px;min-width:0;flex:1;white-space:nowrap;overflow:hidden}
    .account-text b{font:600 .8rem/1.1 var(--font-body);overflow:hidden;text-overflow:ellipsis}
    .account-text small{font:400 .66rem/1 var(--font-type);color:var(--muted)}
    .account-out{display:grid;place-items:center;width:30px;height:30px;flex:none;border:1px solid var(--line);border-radius:8px;background:none;color:var(--ink);cursor:pointer}
    .account-out:hover{background:var(--ink);color:var(--paper)}
    .collapsed .account-text,.collapsed .account-out{display:none}
    @media(max-width:900px){.account-chip{border:0;margin:0}.account-text{display:none}}
    .local-notice{margin:0 0 6px;text-align:center;font:400 .66rem/1.3 var(--font-type);letter-spacing:.02em;padding:.35rem .6rem;border-radius:2px;border:1px dashed var(--ink);background:var(--surface-muted);color:var(--muted);white-space:nowrap;overflow:hidden}
    a:focus-visible,button:focus-visible{outline:2px solid var(--accent-warm);outline-offset:2px}
    @media(min-width:901px){
      .workspace-header{position:fixed;left:0;top:0;bottom:0;width:236px;overflow-x:hidden;overflow-y:auto}
      /* Minimizada: 44 px de icono + 14 px a cada lado = 72 px. Solo se ocultan textos. */
      .workspace-header.collapsed{width:72px}
      .collapsed .wordmark-text,.collapsed .nav-text,.collapsed .nav-label span,.collapsed .local-notice span{opacity:0;pointer-events:none}
      .collapsed .nav-label::before{opacity:1}
      .collapsed .rail-nav a,.collapsed .rail-btn{width:44px;padding:0;justify-content:center;gap:0}
      .collapsed .rail-nav a{min-height:44px}.collapsed .rail-nav a.active{clip-path:none;box-shadow:2px 2px 0 var(--ink);border:1.5px solid var(--ink)}
      .collapsed .local-notice{display:none}
      .collapsed .nav-text{position:absolute;width:0}
      /* Etiqueta flotante al pasar por un icono con la barra minimizada. */
      .collapsed [data-tip]:not([data-tip=""]):hover::after{content:attr(data-tip);position:fixed;left:80px;margin-top:0;padding:6px 12px;border-radius:0;clip-path:var(--torn-ends);background:var(--ink);color:var(--paper-raised);font:400 .9rem/1 var(--font-poster);text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;pointer-events:none;box-shadow:var(--shadow-hard-sm);animation:poly-slide-right var(--dur) var(--ease-out) both}
    }
    @media(max-width:900px){.workspace-header{flex-direction:row;align-items:center;gap:.6rem;padding:.6rem 1rem;position:relative;border-right:0;border-bottom:1px solid var(--line)}.wordmark-text small,.nav-label,.nav-text small,.local-notice{display:none}.logo-tile{width:36px;height:36px}.rail-nav{flex-direction:row;overflow-x:auto}.rail-nav a{width:auto;min-height:40px;padding:0 .7rem}.rail-nav a.active::before{display:none}.rail-footer{flex-direction:row;margin:0 0 0 auto;padding:0;border:0}.rail-btn{width:40px;padding:0;justify-content:center}.rail-btn .nav-text{display:none}.rail-btn:last-child{display:none}}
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
  readonly account = inject(AccountService);
  readonly role = computed(() => workspaceRole(this.modules.snapshot()));
  ngOnInit() {
    this.restoreCollapsed();
    void this.modules.load().catch(() => undefined);
    if (!this.local) void this.account.ensure().catch(() => undefined);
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
  constructor(readonly theme: ThemeService) {
    // El acento de la app sigue a la marca: se recalcula al cambiar de tema.
    effect(() => applyBrandAccent(loadKit(this.currentBrandId), this.theme.theme()));
  }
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
    try { await this.account.signOut(); } catch { /* la sesión local se descarta igualmente */ }
    finally { this.signingOut.set(false); void this.router.navigateByUrl("/"); }
  }
  initial(email: string) { return (email.trim()[0] ?? "?").toUpperCase(); }
  toggleMenu() { this.menuOpen.update((open) => !open); }
  closeMenu() { this.menuOpen.set(false); }
}
