import { DatePipe, DecimalPipe, NgTemplateOutlet } from "@angular/common";
import { Component, OnDestroy, OnInit, computed, inject, signal } from "@angular/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import type { EditorialOutput } from "@polyedro/contracts";
import type { Subscription } from "rxjs";
import { AccountService } from "../../core/account.service";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { ensureFonts, sceneFamilies, type DirectorDesign } from "../studio/director-compose";
import { ALL_INSPIRATIONS, type Inspiration } from "../studio/inspiration";
import { CAROUSEL_STYLES } from "../studio/studio.service";
import { COLLAGE_CATEGORIES, COLLAGE_TEMPLATES, TemplateThumbCache, searchCollageTemplates, type CollageTemplate, type CollageTemplateCategory } from "../workspace/collage-templates";
import { renderSocialScene } from "../workspace/social-canvas";
import { WorkspaceService } from "../workspace/workspace.service";
import {
  AdminService,
  type AdminPlanTestResult,
  type AdminPrompt,
  type AdminUser,
  type CustomStyle,
  type PromptVersion,
  type TestQuality,
  type UsageDay,
} from "./admin.service";

export type AdminTab = "resumen" | "usuarios" | "prompts" | "plantillas";
const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "resumen", label: "Resumen" },
  { id: "usuarios", label: "Usuarios y topes" },
  { id: "prompts", label: "Taller y laboratorio" },
  { id: "plantillas", label: "Plantillas y biblioteca" },
];

type Draft = Pick<AdminUser, "role" | "daily_images" | "daily_ideas" | "blocked">;

type TestHistoryItem = {
  id: string;
  kind: "Lámina" | "Recorte" | "Plan" | "Prompt";
  label: string;
  model: string;
  quality?: TestQuality;
  ms?: number;
  image?: string;
  transparent?: boolean;
  assembledPrompt?: string;
  plan?: AdminPlanTestResult["piece"];
};

const EMPTY_STYLE: CustomStyle = {
  id: "",
  label: "",
  detail: "",
  prompt: "",
  rules: "",
  swatch: "linear-gradient(135deg,#f5f2eb 55%,#e85527 55%)",
  preview_url: null,
  profiles: ["personal", "tech", "product"],
  published: false,
};

/** Modo admin: estado del estudio, cuentas, taller de prompts con laboratorio en vivo, estilos propios e inspector de plantillas. */
@Component({
  selector: "poly-admin-page",
  standalone: true,
  imports: [AppHeaderComponent, CollageBackdropComponent, RouterLink, DatePipe, DecimalPipe, NgTemplateOutlet],
  templateUrl: "./admin-page.component.html",
  styleUrl: "./admin-page.component.css",
})
export class AdminPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly admin = inject(AdminService);
  private readonly workspace = inject(WorkspaceService);
  private readonly thumbCache = inject(TemplateThumbCache);
  readonly account = inject(AccountService);

  readonly tabs = TABS;
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "";
  readonly tab = signal<AdminTab>("resumen");
  readonly error = signal("");
  readonly notice = signal("");
  readonly busy = signal(false);

  /* ── Resumen y usuarios ── */
  readonly people = signal<AdminUser[]>([]);
  readonly drafts = signal<Record<string, Draft>>({});
  readonly usage = signal<UsageDay[]>([]);
  readonly libraryPieces = signal<number | null>(null);

  /* ── Taller de prompts y estilos propios ── */
  readonly prompts = signal<AdminPrompt[]>([]);
  readonly customStyles = signal<CustomStyle[]>([]);
  readonly promptsLoading = signal(false);
  readonly promptQuery = signal("");
  readonly selectedKey = signal<string | null>(null);
  readonly text = signal("");
  readonly versions = signal<PromptVersion[]>([]);

  readonly creatingStyle = signal(false);
  readonly selectedCustomId = signal<string | null>(null);
  readonly styleDraft = signal<CustomStyle>({ ...EMPTY_STYLE });
  readonly profileOptions = [
    { id: "personal", label: "Marca personal" },
    { id: "tech", label: "Técnico" },
    { id: "product", label: "Producto" },
  ];

  /* ── Laboratorio de pruebas (Prompt → Resultado) ── */
  readonly testIdea = signal("3 errores al diseñar un logo que te hacen perder clientes");
  readonly sampleIdeas = [
    "3 errores al diseñar un logo",
    "Cómo funciona una API REST en 4 pasos",
    "Lanzamiento de café de especialidad tostado en casa",
  ];
  readonly testStyleId = signal<string>("editorial-paper");
  readonly testQuality = signal<TestQuality>("low");
  readonly testing = signal(false);
  readonly testingLabel = signal("");
  readonly testError = signal("");
  readonly testHistory = signal<TestHistoryItem[]>([]);
  readonly activeResult = signal<TestHistoryItem | null>(null);

  /* ── Inspector de plantillas, inspiraciones IA y biblioteca ── */
  readonly plantillasView = signal<"ia" | "capas" | "biblioteca">("ia");
  readonly inspirations = ALL_INSPIRATIONS as Array<Inspiration & { slides?: string[]; styleId?: string; source?: string }>;
  readonly inspoQuery = signal("");
  readonly inspoType = signal<"all" | "product" | "technical" | "personal">("all");
  readonly inspoSource = signal<string>("all");
  readonly inspoSources = [...new Set((ALL_INSPIRATIONS as Array<{ source?: string }>).map(i => i.source || "Láminas Arte IA"))];
  readonly inspectedInspoId = signal<string | null>(ALL_INSPIRATIONS[0]?.id ?? null);
  readonly inspoSlideIndex = signal(0);

  readonly libraryList = signal<EditorialOutput[]>([]);
  readonly inspectedLibId = signal<string | null>(null);

  readonly templateCount = COLLAGE_TEMPLATES.length;
  readonly categories = COLLAGE_CATEGORIES.map(c => ({ ...c, count: COLLAGE_TEMPLATES.filter(t => t.category === c.id).length }));
  readonly tplQuery = signal("");
  readonly tplCategory = signal<CollageTemplateCategory | "all">("all");
  readonly inspectedTemplateId = signal<string | null>(COLLAGE_TEMPLATES[0]?.id ?? null);
  readonly templatePreviewUrl = signal<string>("");
  readonly templatePreviewBusy = signal(false);
  private previewRun = 0;

  /* ── Derivados ── */
  readonly activeToday = computed(() => this.people().filter(u => u.images_today || u.ideas_today).length);
  readonly todayTotals = computed(() => this.people().reduce((a, u) => ({ images: a.images + u.images_today, ideas: a.ideas + u.ideas_today }), { images: 0, ideas: 0 }));
  readonly monthTotals = computed(() => this.usage().reduce((a, d) => ({ images: a.images + d.images, ideas: a.ideas + d.ideas }), { images: 0, ideas: 0 }));
  readonly topUsers = computed(() => [...this.people()].filter(u => u.images_30d || u.ideas_30d).sort((a, b) => b.images_30d - a.images_30d).slice(0, 6));
  readonly overrides = computed(() => this.prompts().filter(p => p.override).length);
  readonly styleCount = computed(() => this.prompts().filter(p => p.key.startsWith("style.")).length);
  readonly publishedCustomCount = computed(() => this.customStyles().filter(s => s.published).length);

  readonly selected = computed(() => this.prompts().find(p => p.key === this.selectedKey()) ?? null);
  readonly selectedCustom = computed(() => this.customStyles().find(s => s.id === this.selectedCustomId()) ?? null);

  readonly filteredCustomStyles = computed(() => {
    const q = norm(this.promptQuery());
    return this.customStyles().filter(s => !q || norm(`${s.label} ${s.id} ${s.detail}`).includes(q));
  });

  readonly filteredPromptGroups = computed(() => {
    const q = norm(this.promptQuery());
    const groups = new Map<string, AdminPrompt[]>();
    for (const pr of this.prompts()) {
      if (q && !norm(`${pr.label} ${pr.key} ${pr.group} ${pr.detail}`).includes(q)) continue;
      groups.set(pr.group, [...(groups.get(pr.group) ?? []), pr]);
    }
    return [...groups].map(([name, items]) => ({ name, items }));
  });

  readonly allTestStyles = computed(() => [
    ...CAROUSEL_STYLES.map(s => ({ id: s.id as string, label: s.label })),
    ...this.customStyles().map(s => ({ id: s.id, label: `${s.label} (${s.published ? "propio" : "borrador"})` })),
  ]);

  readonly isEditingStyle = computed(() =>
    this.creatingStyle() || !!this.selectedCustom() || !!this.selected()?.key.startsWith("style."),
  );

  readonly isImageLayerPrompt = computed(() => {
    if (this.creatingStyle() || this.selectedCustom()) return false;
    const key = this.selected()?.key ?? "";
    return key.startsWith("image.") || key.startsWith("treatment.");
  });

  readonly filteredTemplates = computed(() => searchCollageTemplates(this.tplQuery(), this.tplCategory()));

  readonly filteredInspirations = computed(() => {
    const q = norm(this.inspoQuery());
    const type = this.inspoType();
    const source = this.inspoSource();
    return this.inspirations.filter(i => {
      if (type !== "all" && i.type !== type) return false;
      if (source !== "all" && (i.source || "Láminas Arte IA") !== source) return false;
      return !q || norm(`${i.title} ${i.style} ${i.detail} ${i.imageStyle} ${i.id} ${i.source ?? ""}`).includes(q);
    });
  });

  readonly inspectedInspo = computed(() => this.inspirations.find(i => i.id === this.inspectedInspoId()) ?? null);

  readonly inspectedLib = computed(() => {
    const out = this.libraryList().find(o => o.id === this.inspectedLibId()) ?? null;
    if (!out) return null;
    const content = (out.content ?? {}) as Record<string, unknown>;
    const design = (content["directorDesign"] ?? null) as (DirectorDesign & { approach?: string; concept?: string; slides?: Array<{ heading?: string; background?: { type?: string; prompt?: string } }> }) | null;
    const thumb = typeof content["thumbnailDataUrl"] === "string" ? content["thumbnailDataUrl"] : null;
    const slides = Array.isArray(design?.slides) ? design.slides : [];
    return { output: out, design, thumb, slides };
  });

  readonly inspectedTemplate = computed(() => {
    const id = this.inspectedTemplateId();
    const template = COLLAGE_TEMPLATES.find(t => t.id === id);
    if (!template) return null;
    const scene = template.build();
    const colorSet = new Set<string>();
    const fontSet = new Set<string>();
    const addHex = (v: unknown) => {
      if (typeof v === "string" && /^#[0-9a-fA-F]{3,8}$/.test(v.trim())) colorSet.add(v.trim().toUpperCase());
    };
    addHex(scene.background);
    const elements = (scene.elements ?? []).map(el => {
      const anyEl = el as unknown as Record<string, unknown>;
      addHex(anyEl["fill"]);
      addHex(anyEl["color"]);
      addHex(anyEl["backgroundColor"]);
      addHex(anyEl["stroke"]);
      if (typeof anyEl["fontFamily"] === "string" && anyEl["fontFamily"]) fontSet.add(anyEl["fontFamily"]);
      const kind = String(anyEl["type"] ?? "capa");
      const rawText = typeof anyEl["text"] === "string" ? anyEl["text"].replace(/\s+/g, " ").trim().slice(0, 64) : "";
      const summary = rawText || String(anyEl["name"] ?? anyEl["shape"] ?? anyEl["filter"] ?? kind);
      const x = Math.round(Number(anyEl["x"] ?? 0));
      const y = Math.round(Number(anyEl["y"] ?? 0));
      const w = Math.round(Number(anyEl["width"] ?? 0));
      const h = Math.round(Number(anyEl["height"] ?? 0));
      return { kind, summary, coords: `${x},${y} · ${w}×${h}` };
    });
    return {
      template,
      sceneJson: JSON.stringify(scene, null, 2),
      width: scene.width,
      height: scene.height,
      colors: [...colorSet].slice(0, 12),
      fonts: [...fontSet],
      elements,
    };
  });

  private readonly maxImages = computed(() => Math.max(1, ...this.usage().map(d => d.images)));
  private sub?: Subscription;

  ngOnInit() {
    this.sub = this.route.paramMap.subscribe(params => {
      const t = params.get("tab") as AdminTab | null;
      this.tab.set(TABS.some(x => x.id === t) ? t! : "resumen");
      this.error.set(""); this.notice.set("");
      if (this.tab() === "plantillas" && this.inspectedTemplateId()) void this.renderTemplatePreview(this.inspectedTemplateId()!);
    });
    void this.load();
  }
  ngOnDestroy() { this.sub?.unsubscribe(); }

  private async load() {
    this.promptsLoading.set(true);
    const results = await Promise.allSettled([
      this.admin.users().then(list => this.people.set(list)),
      this.admin.usage(30).then(list => this.usage.set(list)),
      this.admin.prompts().then(list => {
        this.prompts.set(list);
        if (!this.selectedKey() && !this.selectedCustomId() && !this.creatingStyle() && list[0]) this.select(list[0]);
      }),
      this.admin.customStyles().then(list => this.customStyles.set(list)),
      this.countLibrary(),
    ]);
    this.promptsLoading.set(false);
    const failed = results.find(r => r.status === "rejected") as PromiseRejectedResult | undefined;
    if (failed) this.error.set(failed.reason instanceof Error ? failed.reason.message : "No se pudo cargar todo el panel.");
  }

  private async countLibrary() {
    const [list, hidden] = await Promise.all([this.workspace.libraryOutputs(500), this.admin.hiddenLibrary()]);
    const visible = list.filter(p => !hidden.has(p.id));
    this.libraryPieces.set(visible.length);
    this.libraryList.set(visible);
    if (!this.inspectedLibId() && visible[0]) this.inspectedLibId.set(visible[0].id);
  }

  inspectTemplate(t: CollageTemplate) {
    this.inspectedTemplateId.set(t.id);
    void this.renderTemplatePreview(t.id);
  }

  private async renderTemplatePreview(id: string) {
    const t = COLLAGE_TEMPLATES.find(x => x.id === id);
    if (!t) return;
    const cached = this.thumbCache.large.get(id) ?? this.thumbCache.small.get(id);
    if (cached) { this.templatePreviewUrl.set(cached); return; }
    const run = ++this.previewRun;
    this.templatePreviewBusy.set(true);
    this.templatePreviewUrl.set("");
    try {
      const scene = t.build();
      await ensureFonts(sceneFamilies([scene])).catch(() => undefined);
      const blob = await renderSocialScene(scene, async path => path, 0.52);
      const url = URL.createObjectURL(blob);
      this.thumbCache.large.set(id, url);
      if (run === this.previewRun) this.templatePreviewUrl.set(url);
    } catch {
      if (run === this.previewRun) this.templatePreviewUrl.set("");
    } finally {
      if (run === this.previewRun) this.templatePreviewBusy.set(false);
    }
  }

  selectInspo(inspo: Inspiration & { slides?: string[] }) {
    this.inspectedInspoId.set(inspo.id);
    this.inspoSlideIndex.set(0);
  }

  /** Abre una inspiración Arte IA o una pieza en el Laboratorio como borrador de estilo nuevo para modificarla y probarla. */
  cloneToLab(title: string, detail: string, prompt: string, previewUrl?: string | null) {
    this.creatingStyle.set(true);
    this.selectedCustomId.set(null);
    this.selectedKey.set(null);
    this.styleDraft.set({
      ...EMPTY_STYLE,
      id: this.slugify(title),
      label: title.slice(0, 60),
      detail: detail.slice(0, 140),
      prompt,
      preview_url: previewUrl ?? null,
      profiles: ["personal", "tech", "product"],
      published: false,
    });
    this.notice.set(`Cargado «${title}» en el laboratorio como borrador. Modifícalo, pruébalo y publícalo si te gusta.`);
    void this.router.navigate(["/brands", this.brandId, "admin", "prompts"]);
  }

  libThumb(out: EditorialOutput): string | null {
    const content = (out.content ?? {}) as Record<string, unknown>;
    return typeof content["thumbnailDataUrl"] === "string" ? content["thumbnailDataUrl"] : null;
  }

  pct(n: number) { return Math.round((n / this.maxImages()) * 100); }

  /* ── Usuarios ── */
  draft(u: AdminUser): Draft {
    return this.drafts()[u.user_id] ?? { role: u.role, daily_images: u.daily_images, daily_ideas: u.daily_ideas, blocked: u.blocked };
  }
  edit(u: AdminUser, patch: Partial<Draft>) {
    this.drafts.update(all => ({ ...all, [u.user_id]: { ...this.draft(u), ...patch } }));
  }
  dirty(u: AdminUser) {
    const d = this.drafts()[u.user_id];
    return !!d && (d.role !== u.role || d.daily_images !== u.daily_images || d.daily_ideas !== u.daily_ideas || d.blocked !== u.blocked);
  }
  async saveUser(u: AdminUser) {
    const d = this.draft(u);
    this.busy.set(true); this.error.set(""); this.notice.set("");
    try {
      await this.admin.setUser({ user_id: u.user_id, ...d });
      this.people.update(list => list.map(x => x.user_id === u.user_id ? { ...x, ...d } : x));
      this.drafts.update(all => { const next = { ...all }; delete next[u.user_id]; return next; });
      this.notice.set(`Guardado: ${u.display_name || u.email}.`);
    } catch (e) { this.error.set(e instanceof Error ? e.message : "No se pudo guardar."); }
    finally { this.busy.set(false); }
  }

  /* ── Prompts del sistema ── */
  current(p: AdminPrompt) { return p.override ?? p.original; }
  select(p: AdminPrompt) {
    this.creatingStyle.set(false);
    this.selectedCustomId.set(null);
    this.selectedKey.set(p.key);
    this.text.set(this.current(p));
    this.versions.set([]);
    this.notice.set("");
    this.testError.set("");
  }
  async savePrompt(p: AdminPrompt) {
    const body = this.text();
    this.busy.set(true); this.error.set("");
    try {
      if (body.trim() === p.original.trim()) await this.admin.resetPrompt(p.key);
      else await this.admin.savePrompt(p.key, body);
      const override = body.trim() === p.original.trim() ? null : body;
      this.prompts.update(list => list.map(x => x.key === p.key ? { ...x, override } : x));
      this.notice.set(`«${p.label}» pasado a producción. Se usa en las próximas generaciones.`);
      this.versions.set([]);
    } catch (e) { this.error.set(e instanceof Error ? e.message : "No se pudo guardar."); }
    finally { this.busy.set(false); }
  }
  async resetPrompt(p: AdminPrompt) {
    this.busy.set(true); this.error.set("");
    try {
      await this.admin.resetPrompt(p.key);
      this.prompts.update(list => list.map(x => x.key === p.key ? { ...x, override: null } : x));
      this.text.set(p.original);
      this.notice.set(`«${p.label}» vuelve al original.`);
      this.versions.set([]);
    } catch (e) { this.error.set(e instanceof Error ? e.message : "No se pudo restaurar."); }
    finally { this.busy.set(false); }
  }
  async loadVersions(key: string) {
    try { this.versions.set(await this.admin.versions(key)); } catch { this.versions.set([]); }
  }

  /* ── Estilos propios (borrador → producción) ── */
  startNewStyle() {
    this.creatingStyle.set(true);
    this.selectedCustomId.set(null);
    this.selectedKey.set(null);
    this.styleDraft.set({ ...EMPTY_STYLE, profiles: ["personal", "tech", "product"] });
    this.notice.set("");
    this.testError.set("");
  }

  selectCustomStyle(st: CustomStyle) {
    this.creatingStyle.set(false);
    this.selectedCustomId.set(st.id);
    this.selectedKey.set(null);
    this.styleDraft.set({ ...st, profiles: [...st.profiles] });
    this.notice.set("");
    this.testError.set("");
  }

  slugify(value: string) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  }

  patchStyle(patch: Partial<CustomStyle>, syncSlug = false) {
    this.styleDraft.update(cur => {
      const next = { ...cur, ...patch };
      if (syncSlug && patch.label !== undefined) next.id = this.slugify(patch.label);
      return next;
    });
  }

  toggleProfile(profileId: string) {
    this.styleDraft.update(cur => {
      const has = cur.profiles.includes(profileId);
      const profiles = has ? cur.profiles.filter(p => p !== profileId) : [...cur.profiles, profileId];
      return { ...cur, profiles };
    });
  }

  canSaveStyle() {
    const d = this.styleDraft();
    return /^[a-z0-9][a-z0-9-]{1,48}$/.test(d.id) && d.label.trim().length >= 2 && d.prompt.trim().length >= 10;
  }

  async saveStyle(published: boolean) {
    const d = { ...this.styleDraft(), published };
    this.busy.set(true); this.error.set(""); this.notice.set("");
    try {
      await this.admin.saveCustomStyle(d);
      const list = await this.admin.customStyles();
      this.customStyles.set(list);
      const saved = list.find(s => s.id === d.id) ?? d;
      this.creatingStyle.set(false);
      this.selectedCustomId.set(saved.id);
      this.styleDraft.set({ ...saved, profiles: [...saved.profiles] });
      this.notice.set(published
        ? `Estilo «${saved.label}» publicado en Polyedro. Ya aparece en Crear.`
        : `Estilo «${saved.label}» guardado como borrador (solo visible en admin).`);
    } catch (e) { this.error.set(e instanceof Error ? e.message : "No se pudo guardar el estilo."); }
    finally { this.busy.set(false); }
  }

  async removeStyle() {
    const id = this.selectedCustomId();
    if (!id) return;
    this.busy.set(true); this.error.set(""); this.notice.set("");
    try {
      await this.admin.deleteCustomStyle(id);
      this.customStyles.update(list => list.filter(s => s.id !== id));
      this.selectedCustomId.set(null);
      this.creatingStyle.set(false);
      this.notice.set("Estilo eliminado.");
    } catch (e) { this.error.set(e instanceof Error ? e.message : "No se pudo eliminar."); }
    finally { this.busy.set(false); }
  }

  async useResultAsPreview(dataUrl: string) {
    const compressed = await shrinkDataUrl(dataUrl, 600);
    this.patchStyle({ preview_url: compressed });
    this.notice.set("Imagen asignada como portada del estilo. Guarda o publica para conservarla.");
  }

  /* ── Laboratorio de pruebas ── */
  private buildTestPayload() {
    const idea = this.testIdea().trim() || this.sampleIdeas[0]!;
    if (this.creatingStyle() || this.selectedCustom()) {
      const d = this.styleDraft();
      const rules = d.rules.trim() ? `\nREGLAS ESPECÍFICAS DEL ESTILO: ${d.rules.trim()}` : "";
      return {
        idea,
        styleId: d.id || undefined,
        customStylePrompt: `${d.label || "Estilo de prueba"}: ${d.prompt.trim()}${rules}`,
        draftOverrides: {} as Record<string, string>,
      };
    }
    const pr = this.selected();
    const draftOverrides: Record<string, string> = {};
    if (pr && this.text().trim()) draftOverrides[pr.key] = this.text();
    const styleId = pr?.key.startsWith("style.") ? pr.key.slice(6) : this.testStyleId();
    return { idea, styleId, customStylePrompt: undefined, draftOverrides };
  }

  private pushResult(item: TestHistoryItem) {
    this.activeResult.set(item);
    this.testHistory.update(list => [item, ...list].slice(0, 8));
  }

  async runPromptPreview() {
    this.testing.set(true); this.testingLabel.set("Armando prompt final…"); this.testError.set("");
    try {
      const base = this.buildTestPayload();
      const res = await this.admin.previewPrompt({ ...base, format: "single", approach: "full-ai" });
      this.pushResult({
        id: crypto.randomUUID(),
        kind: "Prompt",
        label: "Prompt exacto armado (sin coste)",
        model: "local",
        assembledPrompt: `=== PROMPT DE LÁMINA ===\n${res.assembledPrompt}\n\n=== SYSTEM PROMPT DE DIRECTORA ===\n${res.systemPrompt}`,
      });
    } catch (e) { this.testError.set(e instanceof Error ? e.message : "No se pudo armar la vista previa."); }
    finally { this.testing.set(false); }
  }

  async runSlideTest(slidePrompt?: string, overrideStyle?: string) {
    this.testing.set(true); this.testingLabel.set("Generando lámina de prueba con tu borrador…"); this.testError.set("");
    try {
      const base = this.buildTestPayload();
      const res = await this.admin.testImageOrSlide({
        mode: "slide",
        ...base,
        ...(overrideStyle ? { customStylePrompt: overrideStyle } : {}),
        ...(slidePrompt ? { slidePrompt } : {}),
        quality: this.testQuality(),
      });
      this.pushResult({
        id: crypto.randomUUID(),
        kind: "Lámina",
        label: slidePrompt ? "Lámina del plan" : (this.creatingStyle() || this.selectedCustom() ? `Estilo: ${this.styleDraft().label || "Nuevo"}` : (this.selected()?.label ?? "Prueba")),
        model: res.model,
        quality: res.quality,
        ms: res.ms,
        image: res.image,
        assembledPrompt: res.assembledPrompt,
      });
    } catch (e) { this.testError.set(e instanceof Error ? e.message : "No se pudo generar la lámina."); }
    finally { this.testing.set(false); }
  }

  async runImageTest() {
    this.testing.set(true); this.testingLabel.set("Generando recorte / imagen de prueba…"); this.testError.set("");
    try {
      const base = this.buildTestPayload();
      const key = this.selected()?.key ?? "";
      const imageKind = key.startsWith("treatment.") ? `treatment:${key.slice(10)}`
        : key === "image.illustration" ? "illustration"
        : key === "image.plate-photo" ? "plate-photo"
        : key === "image.plate-object" ? "plate-object"
        : "cutout";
      const res = await this.admin.testImageOrSlide({
        mode: "image",
        idea: base.idea,
        imageKind,
        draftOverrides: base.draftOverrides,
        quality: this.testQuality(),
      });
      this.pushResult({
        id: crypto.randomUUID(),
        kind: "Recorte",
        label: this.selected()?.label ?? "Recorte",
        model: res.model,
        quality: res.quality,
        ms: res.ms,
        image: res.image,
        transparent: res.transparent,
        assembledPrompt: res.assembledPrompt,
      });
    } catch (e) { this.testError.set(e instanceof Error ? e.message : "No se pudo generar la imagen."); }
    finally { this.testing.set(false); }
  }

  async runPlanTest() {
    this.testing.set(true); this.testingLabel.set("Probando dirección de arte (solo texto, sin gastar imagen)…"); this.testError.set("");
    try {
      const base = this.buildTestPayload();
      const key = this.selected()?.key ?? "";
      const approach = key === "director.editorial-rules" || key === "inspiration.list" ? "editorial" : "full-ai";
      const res = await this.admin.testPlan({ ...base, format: "single", approach });
      this.pushResult({
        id: crypto.randomUUID(),
        kind: "Plan",
        label: `Plan (${approach === "full-ai" ? "Arte IA" : "Por capas"})`,
        model: res.model,
        ms: res.ms,
        plan: res.piece,
        assembledPrompt: res.systemPrompt,
      });
    } catch (e) { this.testError.set(e instanceof Error ? e.message : "No se pudo probar el plan."); }
    finally { this.testing.set(false); }
  }

  paletteEntries(colors?: Record<string, string>) {
    if (!colors) return [];
    return Object.entries(colors).filter(([, v]) => typeof v === "string" && v.startsWith("#")).map(([name, hex]) => ({ name, hex }));
  }
}

function norm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function shrinkDataUrl(src: string, maxSide: number): Promise<string> {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(src); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.84));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}
