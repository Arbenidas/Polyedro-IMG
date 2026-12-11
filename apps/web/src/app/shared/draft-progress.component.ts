import { Component, computed, inject } from "@angular/core";
import { NavigationEnd, Router, RouterLink } from "@angular/router";
import { toSignal } from "@angular/core/rxjs-interop";
import { filter, map } from "rxjs";
import { OutputJobsService } from "../core/output-jobs.service";
import { DraftLauncherService } from "../features/workspace/draft-launcher.service";
import { draftDetail } from "../features/workspace/draft-launcher.logic";

/**
 * El único lugar donde se ve cómo va un borrador: desde que se pulsa «Crear»
 * en el radar hasta que el editor está listo, en cualquier pantalla.
 */
@Component({
  selector: "poly-draft-progress",
  standalone: true,
  imports: [RouterLink],
  template: `
    @if(visible() && (launcher.launches().length || launcher.untracked().length)){
      <section class="draft-progress" aria-label="Borradores en preparación" aria-live="polite">
        @for(launch of launcher.launches();track launch.id){
          <article class="draft-row" [attr.data-stage]="launch.stage">
            <span class="draft-mark" aria-hidden="true">@switch(launch.stage){@case('done'){✓}@case('failed'){!}@case('cancelled'){–}@default{<i class="draft-pulse"></i>}}</span>
            <div class="draft-copy">
              <p class="draft-kind">{{launch.label}}</p>
              <p class="draft-title" [title]="launch.title">{{launch.title}}</p>
              <p class="draft-detail">{{launch.detail}}</p>
              @if(launch.stage==='done' && launch.outputId){<a class="draft-open" [routerLink]="['/brands',launch.brandId,'outputs',launch.outputId]" (click)="launcher.dismiss(launch.id)">Abrir el borrador →</a>}
              @if(launch.stage==='failed'){
                <span class="draft-links">
                  @if(launcher.canRetry(launch.id)){<button type="button" class="draft-link" (click)="launcher.retry(launch.id)">Reintentar</button>}
                  @if(launch.topicId){<a class="draft-link" [routerLink]="['/brands',launch.brandId,'topics',launch.topicId]" (click)="launcher.dismiss(launch.id)">Leer a fondo</a>}
                </span>
              }
            </div>
            @if(['done','failed','cancelled'].includes(launch.stage)){
              <button type="button" class="draft-close" (click)="launcher.dismiss(launch.id)" aria-label="Cerrar aviso">×</button>
            }@else{
              <button type="button" class="draft-close" (click)="launcher.cancel(launch.id)" [attr.aria-label]="'Cancelar el borrador de '+launch.title" title="Cancelar">×</button>
            }
          </article>
        }
        @for(job of launcher.untracked();track job.id){
          <article class="draft-row" [attr.data-stage]="job.status">
            <span class="draft-mark" aria-hidden="true">@switch(job.status){@case('succeeded'){✓}@case('failed'){!}@default{<i class="draft-pulse"></i>}}</span>
            <div class="draft-copy">
              <p class="draft-kind">Borrador</p>
              <p class="draft-detail">{{job.status==='succeeded'?'Borrador listo.':job.status==='failed'?(job.error_message||'No se pudo crear el borrador.'):detail(job.status, job.phase)}}</p>
              @if(job.status==='succeeded' && job.result_output_id){<a class="draft-open" [routerLink]="['/brands',job.brand_id,'outputs',job.result_output_id]" (click)="launcher.dismissJob(job.id)">Abrir el borrador →</a>}
              @else{<a class="draft-link" [routerLink]="['/brands',job.brand_id,'topics',job.topic_id]">{{job.status==='failed'?'Volver a intentar':'Ver el tema'}}</a>}
            </div>
            @if(job.status==='queued'||job.status==='running'){<button type="button" class="draft-close" (click)="cancelJob(job.id)" aria-label="Cancelar el borrador en curso" title="Cancelar">×</button>}
            @else{<button type="button" class="draft-close" (click)="launcher.dismissJob(job.id)" aria-label="Cerrar aviso">×</button>}
          </article>
        }
      </section>
    }
  `,
  styles: [`
    .draft-progress{position:fixed;right:1rem;bottom:1rem;z-index:60;display:grid;gap:.5rem;width:min(360px,calc(100vw - 2rem));max-height:calc(100dvh - 2rem);overflow:auto}
    .draft-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.7rem;align-items:start;padding:.8rem .85rem;border:1px solid var(--line-strong,var(--line));border-radius:14px;background:var(--paper-raised);color:var(--ink);box-shadow:0 14px 34px rgb(20 22 18 / .14);animation:draft-in .18s ease-out both}
    .draft-row[data-stage=failed]{border-color:color-mix(in srgb,var(--danger,#b42318) 45%,var(--line))}
    .draft-mark{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--accent-warm-soft);color:var(--accent-warm);font:700 .78rem/1 var(--font-body,Arial)}
    .draft-row[data-stage=failed] .draft-mark{background:color-mix(in srgb,var(--danger,#b42318) 14%,transparent);color:var(--danger,#b42318)}
    .draft-pulse{width:8px;height:8px;border-radius:50%;background:var(--accent-warm);animation:draft-pulse 1.4s ease-in-out infinite}
    .draft-copy{display:grid;gap:.15rem;min-width:0}
    .draft-copy p{margin:0}
    .draft-kind{font:600 .6rem/1.2 var(--font-mono,monospace);letter-spacing:.12em;text-transform:uppercase;color:var(--accent-warm)}
    .draft-title{font:600 .84rem/1.3 var(--font-body,Arial);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .draft-detail{font-size:.78rem;line-height:1.4;color:var(--muted)}
    .draft-open{justify-self:start;margin-top:.3rem;padding:.35rem .7rem;border-radius:999px;background:var(--ink);color:var(--paper);font:600 .76rem var(--font-body,Arial);text-decoration:none}
    .draft-links{display:flex;gap:.8rem;margin-top:.2rem}
    .draft-link{padding:0;border:0;background:transparent;color:var(--ink);font:500 .76rem var(--font-body,Arial);text-decoration:underline;text-underline-offset:2px;cursor:pointer}
    .draft-close{width:28px;height:28px;border:0;border-radius:50%;background:transparent;color:var(--muted);font-size:1.15rem;line-height:1;cursor:pointer}
    .draft-close:hover{background:var(--surface-muted);color:var(--ink)}
    @keyframes draft-pulse{50%{opacity:.35;transform:scale(.8)}}
    @keyframes draft-in{from{opacity:0;transform:translateY(6px)}}
    @media(max-width:650px){.draft-progress{right:.75rem;left:.75rem;bottom:.75rem;width:auto}}
    @media(prefers-reduced-motion:reduce){.draft-pulse,.draft-row{animation:none}}
  `],
})
export class DraftProgressComponent {
  readonly launcher = inject(DraftLauncherService);
  private readonly jobs = inject(OutputJobsService);
  private readonly router = inject(Router);
  private readonly url = toSignal(this.router.events.pipe(filter(event => event instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  /** En un editor la tarjeta taparía sus barras; ahí solo se muestran los borradores que siguen en marcha. */
  readonly visible = computed(() => !/\/outputs\//.test(this.url()) || this.launcher.active().length > 0);
  readonly detail = (status: string, phase: string) => draftDetail(status === "queued" ? "queued" : "generating", phase);
  cancelJob(id: string) { void this.jobs.cancel(id).catch(() => undefined); }
}
