import { Component, computed, effect, OnDestroy, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import type { CarouselPalette } from "@polyedro/contracts";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { IconComponent } from "../../shared/icon.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { FloatDirective, HeadlineDirective, PasteDirective } from "../../shared/motion";
import { ThemeService } from "../../core/theme.service";
import { applyBrandAccent, setLiveKit, BRIEF_FIELDS, briefProgress, CONTENT_TYPES, extractPalette, loadKit, saveKit, shrink, type BrandBrief, type BrandKit, type ContentType, type StoreInfo } from "./studio-profile";

const MAX_REFS = 9;

/**
 * Mi marca: lo que la persona define una vez (identidad, logo, colores, referencias y
 * tienda) y el estudio reutiliza en cada publicación. Se guarda en este navegador.
 */
@Component({
  selector: "poly-brand-kit",
  standalone: true,
  imports: [RouterLink, AppHeaderComponent, IconComponent, PasteDirective, FloatDirective, CollageBackdropComponent, HeadlineDirective],
  templateUrl: "./brand-kit.component.html",
  styleUrls: ["../workspace/workspace.css", "./brand-kit.component.css"],
})
export class BrandKitComponent implements OnDestroy {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly kit = signal<BrandKit>(loadKit(this.brandId));
  readonly types = CONTENT_TYPES;
  readonly saved = signal(true);
  readonly full = signal(false);
  readonly refCount = computed(() => this.kit().refs?.length ?? 0);
  readonly maxRefs = MAX_REFS;
  readonly isStore = computed(() => this.kit().type === "product");
  readonly briefFields = BRIEF_FIELDS;
  /** Guiado (preguntas con sugerencias) o pegado (para quien ya tiene su brief). */
  readonly briefTab = signal<"guided" | "paste">(this.kit().brief?.raw?.trim() ? "paste" : "guided");
  readonly progress = computed(() => briefProgress(this.kit()));
  /* Brief paso a paso: una pregunta a la vez; el último paso es el resumen. */
  readonly briefStep = signal(Math.min(this.firstUnanswered(), BRIEF_FIELDS.length));
  readonly stepDir = signal<"next" | "prev">("next");
  readonly currentField = computed(() => BRIEF_FIELDS[this.briefStep()] ?? null);
  readonly answeredCount = computed(() => BRIEF_FIELDS.filter(f => this.kit().brief?.[f.key]?.trim()).length);
  readonly basicsDone = computed(() => !!this.kit().name?.trim() && !!this.kit().bio?.trim());
  /** Lo siguiente que más mejora el resultado, para guiar a quien empieza. */
  readonly nextTip = computed(() => {
    const k = this.kit();
    if (!k.name?.trim() || !k.bio?.trim()) return "Empieza por el nombre y a qué te dedicas: con eso ya podemos crear.";
    if (!k.logo) return "Sube tu logo: lo ponemos en cada publicación y sacamos tus colores de él.";
    if (!k.refs?.length) return "Añade 2 o 3 publicaciones que te gusten para recomendarte mejores estilos.";
    if (!k.brief?.raw?.trim() && !k.brief?.audience?.trim()) return "Cuéntanos a quién le hablas: los textos salen mucho más certeros.";
    if (!k.brief?.raw?.trim() && !k.brief?.tone?.trim()) return "Elige cómo hablas para que todas tus publicaciones suenen a ti.";
    return "Tu marca está lista. Cuanto más completes, más afinadas salen las publicaciones.";
  });
  private saveTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly route: ActivatedRoute, private readonly theme: ThemeService) {
    // Los colores de la app cambian en vivo al tocar los de la marca.
    effect(() => applyBrandAccent(this.kit(), this.theme.theme()));
    // Guardado automático, sin botón: medio segundo después del último cambio.
    effect(() => {
      const kit = this.kit();
      setLiveKit(this.brandId, kit);
      this.saved.set(false);
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => { const ok = saveKit(this.brandId, kit); this.full.set(!ok); this.saved.set(ok); }, 500);
    });
  }

  /** Al salir se guarda ya, sin esperar al guardado diferido. */
  ngOnDestroy() { clearTimeout(this.saveTimer); saveKit(this.brandId, this.kit()); }

  set<K extends keyof BrandKit>(key: K, value: BrandKit[K]) { this.kit.update(k => ({ ...k, [key]: value })); }
  setText(key: "name" | "handle" | "bio", event: Event) { this.set(key, (event.target as HTMLInputElement).value.slice(0, key === "bio" ? 200 : 60)); }
  setStore(key: keyof StoreInfo, event: Event) { const value = (event.target as HTMLInputElement).value.slice(0, 120); this.kit.update(k => ({ ...k, store: { ...k.store, [key]: value } })); }
  setType(type: ContentType) { this.set("type", type); }
  setBrief(key: keyof BrandBrief, value: string) { this.kit.update(k => ({ ...k, brief: { ...k.brief, [key]: value.slice(0, key === "raw" ? 3000 : 200) } })); }
  goStep(i: number) { this.stepDir.set(i >= this.briefStep() ? "next" : "prev"); this.briefStep.set(Math.max(0, Math.min(i, BRIEF_FIELDS.length))); this.focusAnswer(); }
  firstEmpty(): number { const i = BRIEF_FIELDS.findIndex(f => !this.kit().brief?.[f.key]?.trim()); return i < 0 ? 0 : i; }
  nextStep() { this.goStep(this.briefStep() + 1); }
  prevStep() { this.goStep(this.briefStep() - 1); }
  private firstUnanswered(): number { const i = BRIEF_FIELDS.findIndex(f => !loadKit(this.brandId).brief?.[f.key]?.trim()); return i < 0 ? BRIEF_FIELDS.length : i; }
  /** Deja el cursor en la respuesta del paso nuevo, para poder escribir y pulsar Enter. */
  private focusAnswer() { setTimeout(() => (document.querySelector(".wz-input") as HTMLTextAreaElement | null)?.focus({ preventScroll: true }), 60); }
  briefValue(key: keyof BrandBrief): string { return this.kit().brief?.[key] ?? ""; }
  /** Una sugerencia se añade al texto (o se quita si ya estaba). */
  toggleChip(key: keyof BrandBrief, chip: string) {
    const parts = this.briefValue(key).split(",").map(p => p.trim()).filter(Boolean);
    const has = parts.some(p => p.toLowerCase() === chip.toLowerCase());
    this.setBrief(key, (has ? parts.filter(p => p.toLowerCase() !== chip.toLowerCase()) : [...parts, chip]).join(", "));
  }
  hasChip(key: keyof BrandBrief, chip: string): boolean { return this.briefValue(key).toLowerCase().split(",").map(p => p.trim()).includes(chip.toLowerCase()); }
  setColor(key: keyof CarouselPalette, event: Event) { const value = (event.target as HTMLInputElement).value.toUpperCase(); this.kit.update(k => ({ ...k, palette: { ...k.palette, [key]: value }, useColors: true })); }

  async onLogo(input: HTMLInputElement) {
    const file = input.files?.[0]; input.value = "";
    if (!file?.type.startsWith("image/")) return;
    const logo = await shrink(file, 480, "image/png");
    const fromLogo = await extractPalette([logo]).catch(() => null);
    this.kit.update(k => ({ ...k, logo, ...(fromLogo && !k.useColors ? { palette: fromLogo, useColors: true } : {}) }));
  }
  removeLogo() { this.kit.update(k => { const { logo: _, ...rest } = k; return rest; }); }

  async onRefs(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []).filter(f => f.type.startsWith("image/")); input.value = "";
    const room = MAX_REFS - this.refCount();
    const added = await Promise.all(files.slice(0, Math.max(0, room)).map(f => shrink(f, 720, "image/jpeg")));
    if (added.length) this.kit.update(k => ({ ...k, refs: [...(k.refs ?? []), ...added] }));
  }
  removeRef(i: number) { this.kit.update(k => ({ ...k, refs: (k.refs ?? []).filter((_, j) => j !== i) })); }
  async colorsFromRefs() {
    const p = await extractPalette(this.kit().refs ?? []).catch(() => null);
    if (p) this.kit.update(k => ({ ...k, palette: p, useColors: true }));
  }
}

