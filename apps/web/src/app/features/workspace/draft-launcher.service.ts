import { Injectable, computed, signal } from "@angular/core";
import { Router } from "@angular/router";
import type { CarouselPalette, Dossier, OutputKind } from "@polyedro/contracts";
import { OutputJobsService } from "../../core/output-jobs.service";
import { RadarService } from "../radar/radar.service";
import { angleInstruction, draftSpec, formatLabel, parseExpansion, type RadarFormat, type RadarItem } from "../radar/radar.logic";
import { focusResearchQuery, needsResearch, primarySource } from "./editorial-ideas";
import { radarDossier } from "./radar-dossier";
import { draftDetail, isAutoOpenUrl, type DraftStage } from "./draft-launcher.logic";
import { WorkspaceApiError, WorkspaceService, topicDossier, type OutputJob, type SavedTopic } from "./workspace.service";

export type DraftLaunch = {
  id: string;
  brandId: string;
  title: string;
  /** «Video», «Carrusel» o «Artículo». */
  label: string;
  stage: DraftStage;
  detail: string;
  radarItemId?: string;
  topicId?: string;
  jobId?: string;
  outputId?: string;
};

export type DraftRequest = {
  brandId: string;
  title: string;
  label: string;
  kind: OutputKind;
  format: string;
  depth?: "short" | "explainer";
  instruction: string;
  /** Colores del carrusel que eligió la persona. */
  palette?: CarouselPalette;
  radarItemId?: string;
  /** Deja lista la ficha guardada: investiga si hace falta y la guarda. */
  prepare: (report: (stage: "research" | "save") => void, signal: AbortSignal) => Promise<SavedTopic>;
};

/**
 * Lleva un tema hasta el editor en un solo paso: investiga lo que falte, guarda
 * la ficha, pide el borrador y abre el editor al terminar. El progreso vive aquí
 * para que una sola tarjeta lo muestre en cualquier pantalla.
 */
@Injectable({ providedIn: "root" })
export class DraftLauncherService {
  readonly launches = signal<DraftLaunch[]>([]);
  readonly active = computed(() => this.launches().filter(launch => !["done", "failed", "cancelled"].includes(launch.stage)));
  /** Trabajos del servidor que ya se mostraron y la persona cerró. */
  readonly dismissedJobs = signal<ReadonlySet<string>>(new Set());
  private readonly controllers = new Map<string, AbortController>();
  private readonly requests = new Map<string, DraftRequest>();

  constructor(private readonly workspace: WorkspaceService, private readonly radar: RadarService, private readonly jobs: OutputJobsService, private readonly router: Router) {
    this.jobs.subscribe(jobs => this.syncJobs(jobs));
  }

  /** El borrador que se está preparando para un tema del radar, si lo hay. */
  forItem(radarItemId: string): DraftLaunch | undefined {
    return this.active().find(launch => launch.radarItemId === radarItemId);
  }

  /** Un clic en el radar: el ángulo del formato, si el detalle ya existe, es el enfoque. */
  fromRadar(brandId: string, item: RadarItem, format: RadarFormat): string {
    const current = this.forItem(item.id);
    if (current) return current.id;
    const spec = draftSpec(format);
    const angle = angleInstruction(format, parseExpansion(item.expansion).detail?.angles);
    return this.launch({
      brandId, title: item.title, label: formatLabel(format), kind: spec.kind, format: spec.format, depth: spec.depth,
      instruction: angle || item.suggested_angle || "", radarItemId: item.id,
      prepare: async (report, signal) => {
        const previous = item.shared_item ? undefined : (await this.workspace.topics(brandId)).find(topic => topic.radar_item_id === item.id);
        const existing = previous ? await this.workspace.topic(previous.id) : null;
        let dossier: Dossier = existing ? topicDossier(existing) : radarDossier(item);
        if (angle) dossier = { ...dossier, angle };
        if (!this.workspace.local && needsResearch(dossier)) { report("research"); dossier = await this.enrich(brandId, dossier, signal); }
        else if (existing && !angle) return existing;
        report("save");
        const saved = await this.workspace.saveDossier(brandId, dossier, existing ? { id: existing.id } : item.shared_item ? { publicRadarItemId: item.id } : { radarItemId: item.id });
        await this.radar.save(item).catch(() => undefined);
        return saved;
      },
    });
  }

  /** Arranca un borrador con la preparación que decida cada pantalla (radar, ficha, idea). */
  launch(request: DraftRequest): string {
    const id = crypto.randomUUID();
    const controller = new AbortController();
    this.controllers.set(id, controller);
    this.requests.set(id, request);
    this.launches.update(list => [{ id, brandId: request.brandId, title: request.title, label: request.label, stage: "save" as const, detail: draftDetail("save"), radarItemId: request.radarItemId }, ...list].slice(0, 6));
    void this.run(id, request, controller.signal);
    return id;
  }

  /** Completa la ficha con investigación y fuentes, conservando el enfoque elegido. */
  async enrich(brandId: string, previous: Dossier, signal?: AbortSignal): Promise<Dossier> {
    const incoming = this.workspace.local
      ? await this.workspace.explainLocal(previous)
      : primarySource(previous)
        ? await this.workspace.investigateFromSource(brandId, primarySource(previous)!, previous.title)
        : await this.workspace.investigate(brandId, focusResearchQuery(previous), previous.editorialFocus ? "idea" : "auto", true, false, true, undefined, signal);
    if (!incoming.summary.trim()) throw new Error(incoming.warning || "No se encontró información suficiente sobre el tema.");
    return { ...incoming, title: previous.editorialFocus ? previous.title : incoming.title, angle: previous.angle || incoming.angle, ...(previous.editorialFocus ? { editorialFocus: previous.editorialFocus } : {}) };
  }

  async cancel(id: string) {
    const launch = this.launches().find(item => item.id === id);
    if (!launch) return;
    if (launch.jobId) {
      try { const job = await this.jobs.cancel(launch.jobId); this.jobs.upsert(job); }
      catch (error) { this.patch(id, { stage: "failed", detail: error instanceof Error ? error.message : "No se pudo cancelar el borrador." }); }
      return;
    }
    this.controllers.get(id)?.abort();
    this.patch(id, { stage: "cancelled", detail: draftDetail("cancelled") });
  }

  retry(id: string) {
    const request = this.requests.get(id);
    this.dismiss(id);
    if (request) this.launch(request);
  }

  canRetry(id: string) { return this.requests.has(id); }

  dismiss(id: string) {
    this.controllers.get(id)?.abort();
    this.controllers.delete(id);
    this.requests.delete(id);
    this.launches.update(list => list.filter(item => item.id !== id));
  }

  /** Al cambiar de cuenta no queda nada de la anterior a la vista. */
  clear() {
    for (const controller of this.controllers.values()) controller.abort();
    this.controllers.clear();
    this.requests.clear();
    this.launches.set([]);
    this.dismissedJobs.set(new Set());
  }

  dismissJob(jobId: string) { this.dismissedJobs.update(set => new Set([...set, jobId])); }

  /** Trabajos del servidor que no salieron de esta pestaña (otra pestaña, una recarga, la ficha antigua). */
  readonly untracked = computed(() => {
    const tracked = new Set(this.launches().map(launch => launch.jobId).filter(Boolean));
    const dismissed = this.dismissedJobs();
    const recent = Date.now() - 15 * 60_000;
    return this.jobs.jobs().filter(job => !tracked.has(job.id) && !dismissed.has(job.id) &&
      (job.status === "queued" || job.status === "running" || ((job.status === "succeeded" || job.status === "failed") && Date.parse(job.finished_at ?? job.updated_at) > recent))).slice(0, 3);
  });

  private async run(id: string, request: DraftRequest, signal: AbortSignal) {
    try {
      const topic = await request.prepare(stage => this.patch(id, { stage, detail: draftDetail(stage) }), signal);
      signal.throwIfAborted();
      this.patch(id, { topicId: topic.id });
      if (!this.workspace.local && this.workspace.outputJobsEnabled) {
        try {
          const job = await this.workspace.startOutputJob(topic, request.kind, request.instruction, request.format, undefined, request.depth, id, request.palette);
          signal.throwIfAborted();
          this.patch(id, { jobId: job.id });
          this.jobs.upsert(job);
          return;
        } catch (error) {
          if (!(error instanceof WorkspaceApiError && (error.code === "output_jobs_disabled" || error.status === 404))) throw error;
        }
      }
      this.patch(id, { stage: "generating", detail: draftDetail("generating") });
      const dossier = topicDossier(topic);
      const pending = this.workspace.generate(topic, request.kind, request.instruction, request.format, undefined, signal, request.depth, request.palette);
      this.workspace.startLiveExplanation(request.brandId, topic.id, dossier.researchQuery ?? dossier.title, dossier);
      const output = await pending;
      if (topic.radar_item_id) {
        const item = await this.radar.item(request.brandId, topic.radar_item_id).catch(() => null);
        if (item) await this.radar.markUsed(item).catch(() => undefined);
      }
      this.finish(id, output.id);
    } catch (error) {
      if (signal.aborted) return;
      this.patch(id, { stage: "failed", detail: error instanceof Error && error.message ? error.message : "No se pudo crear el borrador." });
    } finally {
      this.controllers.delete(id);
    }
  }

  private syncJobs(jobs: OutputJob[]) {
    for (const launch of this.launches()) {
      if (!launch.jobId || ["done", "failed", "cancelled"].includes(launch.stage)) continue;
      const job = jobs.find(item => item.id === launch.jobId);
      if (!job) continue;
      if (job.status === "succeeded" && job.result_output_id) this.finish(launch.id, job.result_output_id);
      else if (job.status === "failed") this.patch(launch.id, { stage: "failed", detail: job.error_message || "No se pudo completar el borrador. La ficha quedó guardada." });
      else if (job.status === "cancelled") this.patch(launch.id, { stage: "cancelled", detail: draftDetail("cancelled") });
      else {
        const stage: DraftStage = job.status === "queued" ? "queued" : "generating";
        this.patch(launch.id, { stage, detail: draftDetail(stage, job.phase) });
      }
    }
  }

  private finish(id: string, outputId: string) {
    const launch = this.launches().find(item => item.id === id);
    if (!launch || launch.stage === "done") return;
    this.patch(id, { stage: "done", outputId, detail: draftDetail("done") });
    // Se abre solo si la persona sigue en el radar, la ficha o la idea; en un editor no se la interrumpe.
    if (isAutoOpenUrl(this.router.url, launch.brandId)) {
      void this.router.navigate(["/brands", launch.brandId, "outputs", outputId]).then(opened => { if (opened) this.dismiss(id); });
    }
  }

  private patch(id: string, changes: Partial<DraftLaunch>) {
    this.launches.update(list => list.map(item => item.id === id ? { ...item, ...changes } : item));
  }
}
