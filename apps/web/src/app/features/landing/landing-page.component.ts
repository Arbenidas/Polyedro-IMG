import {
  Injector,
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import type { SocialCanvasElement } from "@polyedro/contracts";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { runtimeConfig } from "../../core/runtime-config";
import { ThemeService } from "../../core/theme.service";
import { LOCAL_BRAND } from "../../editorial-presets";
import { IconComponent } from "../../shared/icon.component";
import { PolyLogoComponent } from "../../shared/poly-logo.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { applyImageFilterPixels } from "../workspace/image-filter-pixels";
import {
  ARC_INSPIRATIONS,
  CATEGORY_FILMSTRIPS,
  FAQ_ITEMS,
  HERO_CYCLING_WORDS,
  INK_PAIRS,
  PRINT_FILTERS,
  SAMPLE_CAROUSEL,
  SAMPLE_PLAN_SLIDES,
  STACK_HIGHLIGHTS,
  TOOLKIT_ROLES,
  type PrintFilterId,
  type StudioSection,
} from "./landing-data";

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);

@Component({
  selector: "poly-landing-page",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, PolyLogoComponent, CollageBackdropComponent],
  templateUrl: "./landing-page.component.html",
  styleUrl: "./landing-page.component.css",
})
export class LandingPageComponent implements AfterViewInit, OnDestroy {
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly injector = inject(Injector);

  @ViewChild("root") private rootRef?: ElementRef<HTMLElement>;
  @ViewChild("preloader") private preloaderRef?: ElementRef<HTMLElement>;
  @ViewChild("loaderPct") private loaderPctRef?: ElementRef<HTMLElement>;
  @ViewChild("heroSection") private heroSectionRef?: ElementRef<HTMLElement>;
  @ViewChild("cycleWordEl") private cycleWordRef?: ElementRef<HTMLElement>;
  @ViewChild("heroTitle") private heroTitleRef?: ElementRef<HTMLElement>;
  @ViewChild("catsSection") private catsSectionRef?: ElementRef<HTMLElement>;
  @ViewChild("catsPin") private catsPinRef?: ElementRef<HTMLElement>;
  @ViewChild("catsViewport") private catsViewportRef?: ElementRef<HTMLElement>;
  @ViewChild("catsTrack") private catsTrackRef?: ElementRef<HTMLElement>;
  @ViewChild("catsBar") private catsBarRef?: ElementRef<HTMLElement>;
  @ViewChild("printSection") private printSectionRef?: ElementRef<HTMLElement>;
  @ViewChild("printShell") private printShellRef?: ElementRef<HTMLElement>;
  @ViewChild("printBar") private printBarRef?: ElementRef<HTMLElement>;
  @ViewChild("ftCta") private ftCtaRef?: ElementRef<HTMLElement>;
  @ViewChild("monument") private monumentRef?: ElementRef<HTMLElement>;
  @ViewChild("wordmark") private wordmarkRef?: ElementRef<HTMLElement>;
  @ViewChild("workbenchSection") private workbenchSectionRef?: ElementRef<HTMLElement>;
  @ViewChild("workbenchPin") private workbenchPinRef?: ElementRef<HTMLElement>;
  @ViewChild("scrubTitle") private scrubTitleRef?: ElementRef<HTMLElement>;
  @ViewChild("howStage") private howStageRef?: ElementRef<HTMLElement>;
  @ViewChild("printCanvas") private printCanvasRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild("rollerSweep") private rollerSweepRef?: ElementRef<HTMLElement>;
  @ViewChild("stackDeck") private stackDeckRef?: ElementRef<HTMLElement>;
  @ViewChild("toolkitSection") private toolkitSectionRef?: ElementRef<HTMLElement>;
  @ViewChild("toolkitPin") private toolkitPinRef?: ElementRef<HTMLElement>;
  @ViewChild("roleWheel") private roleWheelRef?: ElementRef<HTMLElement>;
  @ViewChild("toolkitSpinProp") private toolkitSpinPropRef?: ElementRef<HTMLElement>;
  @ViewChild("arcPin") private arcPinRef?: ElementRef<HTMLElement>;
  @ViewChild("arcStage") private arcStageRef?: ElementRef<HTMLElement>;

  /* ── Estado reactivo ── */
  readonly loaderDone = signal(false);
  /** Carga corta en móviles y al volver en la misma sesión: solo se rasga la hoja amarilla, sin periódico. */
  readonly quickIntro = (() => {
    try {
      const quick = window.matchMedia("(max-width: 760px)").matches || sessionStorage.getItem("poly-intro") === "1";
      sessionStorage.setItem("poly-intro", "1");
      return quick;
    } catch {
      return false;
    }
  })();
  /** Cuándo empieza a entrar el hero, según dure la carga. */
  readonly introDelay = this.quickIntro ? 0.5 : 1.85;
  readonly navCompact = signal(false);
  readonly navInverse = signal(false); // El hero es de papel claro
  readonly entering = signal(false);

  readonly heroWordIndex = signal(0);
  readonly currentHeroWord = computed(() => HERO_CYCLING_WORDS[this.heroWordIndex()]!);

  readonly activeCategory = signal(0);
  readonly catTotal = String(CATEGORY_FILMSTRIPS.length).padStart(2, "0");
  readonly catCounter = computed(() => String(this.activeCategory() + 1).padStart(2, "0"));
  /** Puertas del cierre: cada parte del estudio con una pieza real. */
  readonly footerDoors = [
    { target: "estudio", kicker: "Idea → publicación", label: "Crear", img: "/landing/como/post-carrusel.webp" },
    { target: "inspiracion", kicker: "66+ estéticas", label: "Inspiración", img: "/inspiracion/riso-feria.webp" },
    { target: "plantillas", kicker: "84 por capas", label: "Plantillas", img: "/inspiracion/desk-semana.webp" },
    { target: "lienzo", kicker: "Desde cero", label: "Diseño en blanco", img: "/landing/como/ilustracion.webp" },
    { target: "galeria", kicker: "Todo lo creado", label: "Galería", img: "/landing/como/post-cuadrado.webp" },
    { target: "marca", kicker: "Logo y colores", label: "Mi marca", img: "/landing/como/producto.webp" },
  ] as const;
  /** Fases que el scroll recorre en Imprenta, y capas del editor que se pegan al final. */
  readonly printStages = ["Acabados", "Tintas", "Troquel", "Capas del editor"] as const;
  readonly editorLayers = ["Selección", "Papel rasgado", "Cinta", "Garabato", "Pegatina", "Texto"] as const;
  readonly printStage = signal(0);
  /** Número de cada tarjeta de novedades, dibujado a trazo (DrawSVG). */
  readonly deckNumerals = [
    "M30 32 L58 12 V128 M28 128 H88",
    "M20 42 C 20 8, 82 4, 82 42 C 82 70, 42 92, 18 128 H86",
    "M22 20 H80 L46 62 C 82 56, 94 90, 74 116 C 58 136, 28 132, 16 112",
    "M68 128 V12 L12 94 H92",
    "M82 14 H30 L24 66 C 44 50, 86 54, 86 92 C 86 132, 36 138, 16 112",
  ];
  /** Recorte grabado que acompaña a cada tarjeta. */
  readonly deckCutouts: Record<string, string> = { plan: "maquina", photos: "polaroid", layers: "tipos", library: "sellos", r2: "pincel" };
  readonly printLayersShown = signal(0);
  /** Si el usuario elige un acabado, el scroll deja de cambiarlo. */
  private printLocked = false;

  /** Las tres fases que cuenta «Cómo funciona»: idea → assets → publicaciones. */
  readonly howSteps = [
    { num: "01", title: "Tu idea", sub: "Una frase, tus fotos y tu marca" },
    { num: "02", title: "Assets e imágenes", sub: "Investiga, escribe y genera" },
    { num: "03", title: "Publicaciones", sub: "Listas para redes, editables" },
  ] as const;
  /** Una sola marca (Brasa, café) y una sola idea: estas piezas son las que acaban en las publicaciones. */
  readonly howAssets = [
    { label: "Tu foto", src: "/landing/como/retrato.webp", cutout: false },
    { label: "Tu producto", src: "/landing/como/producto.webp", cutout: true },
    { label: "Foto del proceso", src: "/landing/como/escena.webp", cutout: false },
    { label: "Ilustración", src: "/landing/como/ilustracion.webp", cutout: true },
    { label: "Sticker", src: "/landing/como/sticker.webp", cutout: true },
    { label: "Tu paleta", src: "", cutout: false },
  ] as const;
  readonly brandPalette = ["#F4EDE0", "#C4522E", "#6B3E26", "#1E1A16"] as const;
  readonly howStep = signal(0);
  readonly howProgress = signal(0);
  readonly explodedManual = signal(false);
  readonly activeArcIndex = signal(0);
  readonly openFaq = signal<number | null>(0);

  /* ── Datos ── */
  readonly categoryFilmstrips = CATEGORY_FILMSTRIPS;
  readonly printFilters = PRINT_FILTERS;
  readonly inkPairs = INK_PAIRS;
  readonly samplePlanSlides = SAMPLE_PLAN_SLIDES;
  readonly sampleCarousel = SAMPLE_CAROUSEL;
  readonly stackHighlights = STACK_HIGHLIGHTS;
  readonly toolkitRoles = TOOLKIT_ROLES;
  readonly arcInspirations = ARC_INSPIRATIONS;
  readonly faqItems = FAQ_ITEMS;

  /* ── Laboratorio de imprenta ── */
  readonly activeFilter = signal<PrintFilterId>("risograph");
  readonly activeInkPair = signal(0);
  readonly stickerBorder = signal(true);
  readonly renderMs = signal(12);

  readonly activeFilterMeta = computed(
    () => this.printFilters.find(f => f.id === this.activeFilter()) ?? { id: "none", label: "Original", code: "ORIGINAL", note: "" },
  );
  readonly currentInks = computed<[string, string]>(() => this.inkPairs[this.activeInkPair()]!.colors);
  readonly printSheetNo = computed(() => {
    const i = this.printFilters.findIndex(f => f.id === this.activeFilter());
    return String(i < 0 ? 0 : i + 1).padStart(2, "0");
  });
  readonly filterUsesCustomInks = computed(() => this.activeFilter() !== "photocopy" && this.activeFilter() !== "none");

  private brandPromise?: Promise<string>;
  private ctx?: gsap.Context;
  private mm?: gsap.MatchMedia;
  private heroBounceTimer?: ReturnType<typeof setInterval>;
  private splits: SplitText[] = [];
  private cleanups: Array<() => void> = [];
  private wordTimer?: ReturnType<typeof setInterval>;
  private subjectImage?: HTMLImageElement;
  private destroyed = false;

  ngAfterViewInit() {
    void this.initPrintLab();

    if (this.reducedMotion()) {
      this.loaderDone.set(true);
      this.positionArcCards(0);
      this.positionRoleWheel(0.35);
      return;
    }

    this.initWeightHovers();
    this.runPreloader();
    this.initHeroTitle();
    this.startHeroWordLoop();
    this.initScrollChoreography();
  }

  ngOnDestroy() {
    this.destroyed = true;
    clearInterval(this.wordTimer);
    clearInterval(this.heroBounceTimer);
    this.cleanups.forEach(fn => fn());
    this.splits.forEach(s => s.revert());
    this.mm?.revert();
    this.ctx?.revert();
  }

  /* ── Navegación al estudio ──────────────────────────────────────────────── */
  private resolveBrandId(): Promise<string> {
    if (runtimeConfig.devNoAuth) return Promise.resolve(LOCAL_BRAND.id);
    this.brandPromise ??= (async () => {
      // Supabase y la capa editorial solo se cargan al entrar al estudio, no con la portada
      const [{ SharedSessionService }, { EditorialService }] = await Promise.all([
        import("../../core/shared-session.service"),
        import("../../editorial.service"),
      ]);
      await this.injector.get(SharedSessionService).ensure();
      const brand = await this.injector.get(EditorialService).ensureDefaultBrand();
      return brand.id;
    })().catch(() => {
      this.brandPromise = undefined;
      return LOCAL_BRAND.id;
    });
    return this.brandPromise;
  }

  async enterStudio(section: StudioSection = "estudio") {
    if (this.entering()) return;
    this.entering.set(true);
    try {
      const brandId = await this.resolveBrandId();
      await this.router.navigate(["/brands", brandId, section]);
    } catch {
      await this.router.navigate(["/sin-conexion"]);
    } finally {
      if (!this.destroyed) this.entering.set(false);
    }
  }

  async enterWithInspiration(inspirationId: string) {
    if (this.entering()) return;
    this.entering.set(true);
    try {
      const brandId = await this.resolveBrandId();
      await this.router.navigate(["/brands", brandId, "estudio"], { queryParams: { inspiracion: inspirationId } });
    } catch {
      await this.router.navigate(["/sin-conexion"]);
    } finally {
      if (!this.destroyed) this.entering.set(false);
    }
  }

  scrollTo(event: Event, targetId: string) {
    event.preventDefault();
    const el = document.getElementById(targetId);
    if (!el) return;
    el.scrollIntoView({ behavior: this.reducedMotion() ? "auto" : "smooth", block: "start" });
  }

  /* ── Controles interactivos ─────────────────────────────────────────────── */
  /** En móvil la galería de colecciones es un carril con scroll propio. */
  onCatsScroll() {
    const vp = this.catsViewportRef?.nativeElement;
    const first = vp?.querySelector<HTMLElement>(".cx-panel");
    if (!vp || !first || vp.classList.contains("is-animated")) return;
    const i = Math.round(vp.scrollLeft / (first.offsetWidth + 18));
    const idx = Math.max(0, Math.min(this.categoryFilmstrips.length - 1, i));
    if (idx !== this.activeCategory()) this.activeCategory.set(idx);
  }

  toggleExploded() {
    this.explodedManual.update(v => !v);
  }

  toggleFaq(index: number) {
    this.openFaq.update(cur => (cur === index ? null : index));
  }

  /* ── Motor de 6 filtros de imprenta en vivo ─────────────────────────────── */
  setFilter(id: PrintFilterId, userInitiated = false) {
    if (userInitiated) this.printLocked = true;
    if (this.activeFilter() === id) return;
    this.activeFilter.set(id);
    this.renderPrintProof(true);
  }

  setInkPair(index: number) {
    if (this.activeInkPair() === index) return;
    this.activeInkPair.set(index);
    this.renderPrintProof(true);
  }

  toggleStickerBorder() {
    this.stickerBorder.update(v => !v);
    this.renderPrintProof(false);
  }

  private async initPrintLab() {
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = "/landing/filter-subject.webp";
      await img.decode();
      if (this.destroyed) return;
      this.subjectImage = img;
      this.renderPrintProof(false);
    } catch {
      // Silencioso.
    }
  }

  private renderPrintProof(animateRoller: boolean) {
    const canvas = this.printCanvasRef?.nativeElement;
    const img = this.subjectImage;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const t0 = performance.now();
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    const [inkA, inkB] = this.currentInks();
    ctx.save();
    ctx.fillStyle = this.activeFilter() === "photocopy" ? "#DBD2C2" : inkB;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.44, w * 0.33, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const scale = Math.min((w * 0.84) / img.naturalWidth, (h * 0.9) / img.naturalHeight);
    const dw = Math.round(img.naturalWidth * scale);
    const dh = Math.round(img.naturalHeight * scale);
    const dx = Math.round((w - dw) / 2);
    const dy = h - dh;

    const subjectCanvas = document.createElement("canvas");
    subjectCanvas.width = w;
    subjectCanvas.height = h;
    const sctx = subjectCanvas.getContext("2d", { willReadFrequently: true });
    if (!sctx) return;
    sctx.drawImage(img, dx, dy, dw, dh);

    if (this.stickerBorder()) {
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = w;
      maskCanvas.height = h;
      const mctx = maskCanvas.getContext("2d");
      if (mctx) {
        mctx.drawImage(img, dx, dy, dw, dh);
        mctx.globalCompositeOperation = "source-in";
        mctx.fillStyle = "#FFFFFF";
        mctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.shadowColor = "rgba(21, 19, 15, 0.2)";
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 5;
        const r = 8;
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          ctx.drawImage(maskCanvas, Math.round(Math.cos(ang) * r), Math.round(Math.sin(ang) * r));
        }
        ctx.restore();
        ctx.drawImage(maskCanvas, 0, 0);
      }
    }

    const filter = this.activeFilter();
    if (filter !== "none") {
      applyImageFilterPixels(sctx, w, h, {
        imageFilter: filter as SocialCanvasElement["imageFilter"],
        duotoneColors: [inkA, inkB],
      });
    }

    ctx.drawImage(subjectCanvas, 0, 0);
    this.renderMs.set(Math.max(2, Math.round(performance.now() - t0)));

    if (animateRoller && !this.reducedMotion()) {
      const sweep = this.rollerSweepRef?.nativeElement;
      if (sweep) {
        this.zone.runOutsideAngular(() => {
          gsap.fromTo(sweep, { yPercent: -106, opacity: 1 }, { yPercent: 106, opacity: 0, duration: 0.48, ease: "power2.out" });
        });
      }
    }
  }

  /* ── Titular del Hero: letras que entran, rebotan solas y al pasar el ratón ── */
  private initHeroTitle() {
    const title = this.heroTitleRef?.nativeElement;
    if (!title) return;
    this.zone.runOutsideAngular(() => {
      const parts = Array.from(title.querySelectorAll<HTMLElement>("[data-split]"));
      const chars: HTMLElement[] = [];
      parts.forEach(el => {
        const split = new SplitText(el, { type: "chars", charsClass: "gs-char" });
        this.splits.push(split);
        chars.push(...(split.chars as HTMLElement[]));
      });
      const letters = chars.filter(c => /\p{L}/u.test(c.textContent ?? ""));

      // Entrada: cada letra sube desde abajo, girada, con rebote
      gsap.from(chars, {
        yPercent: 130,
        rotation: () => gsap.utils.random(-28, 28),
        scale: 0.6,
        opacity: 0,
        duration: 0.9,
        ease: "back.out(2.2)",
        stagger: { each: 0.035, from: "start" },
        delay: this.introDelay,
      });
      gsap.from(title.querySelector(".gs-title-logo"), { scale: 0.4, rotation: -30, opacity: 0, duration: 0.8, ease: "back.out(2)", delay: this.introDelay + 0.25 });

      // Salto con aplastamiento, como una letra de goma
      const bounce = (el: HTMLElement) => {
        if (gsap.isTweening(el)) return;
        gsap.timeline()
          .to(el, { scaleY: 0.72, scaleX: 1.18, transformOrigin: "50% 100%", duration: 0.12, ease: "power2.out" })
          .to(el, { y: "-0.28em", scaleY: 1.12, scaleX: 0.92, duration: 0.24, ease: "power2.out" })
          .to(el, { y: 0, scaleY: 0.86, scaleX: 1.1, duration: 0.2, ease: "power2.in" })
          .to(el, { scaleY: 1, scaleX: 1, duration: 0.45, ease: "elastic.out(1, 0.4)" });
      };
      letters.forEach(el => {
        const onEnter = () => bounce(el);
        el.addEventListener("pointerenter", onEnter, { passive: true });
        this.cleanups.push(() => el.removeEventListener("pointerenter", onEnter));
      });

      // En reposo, de vez en cuando salta una letra al azar (o el logo se abre en abanico)
      const logo = title.querySelector<HTMLElement>(".gs-title-logo");
      this.heroBounceTimer = setInterval(() => {
        if (document.hidden || window.scrollY > window.innerHeight) return;
        if (logo && Math.random() < 0.25) logo.dispatchEvent(new PointerEvent("pointerenter"));
        else bounce(letters[Math.floor(Math.random() * letters.length)]!);
      }, 2200);
    });
  }

  /* ── Rueda vertical curva de perfiles (ttm.supply Toolkit) ──────────────── */
  private positionRoleWheel(progress: number) {
    const wheel = this.roleWheelRef?.nativeElement;
    if (!wheel || window.innerWidth <= 1080) return;
    const items = Array.from(wheel.querySelectorAll<HTMLElement>("[data-role-idx]"));
    const total = items.length;
    if (!total) return;

    const focus = progress * (total - 1);
    items.forEach((el, idx) => {
      const d = idx - focus;
      const y = d * 68;
      const x = Math.min(220, d * d * 12);
      const opacity = Math.max(0.09, 1 - Math.abs(d) * 0.26);
      gsap.set(el, { x, y, opacity });
    });

    if (this.toolkitSpinPropRef?.nativeElement) {
      gsap.set(this.toolkitSpinPropRef.nativeElement, { rotation: progress * 540 });
    }
  }

  /* ── Rueda Orbital de Inspiración Arte IA (2600px) ──────────────────────── */
  private positionArcCards(progress: number) {
    const stage = this.arcStageRef?.nativeElement;
    if (!stage) return;
    const cards = Array.from(stage.querySelectorAll<HTMLElement>("[data-arc-card]"));
    const total = cards.length;
    if (!total) return;

    const R = 1060;
    const activeFloat = progress * (total - 1);
    const nearest = Math.max(0, Math.min(total - 1, Math.round(activeFloat)));
    if (this.activeArcIndex() !== nearest) {
      this.zone.run(() => this.activeArcIndex.set(nearest));
    }

    cards.forEach((card, idx) => {
      const theta = (idx - activeFloat) * 0.34;
      const x = Math.sin(theta) * R;
      const y = (1 - Math.cos(theta)) * R;
      const deg = (theta * 180) / Math.PI;
      gsap.set(card, { x, y, rotation: deg, autoAlpha: Math.abs(theta) < 1.05 ? 1 : 0 });
    });

    const wheelSvg = stage.querySelector<SVGElement>(".lp-arc-wheel-svg");
    if (wheelSvg) gsap.set(wheelSvg, { rotation: -activeFloat * 19.5 });
  }

  /* ── WeightHover en enlaces de barra ────────────────────────────────────── */
  private initWeightHovers() {
    const root = this.rootRef?.nativeElement;
    if (!root || !matchMedia("(pointer: fine)").matches) return;

    this.zone.runOutsideAngular(() => {
      const links = Array.from(root.querySelectorAll<HTMLElement>("[data-weight-hover]"));
      links.forEach(link => {
        const text = link.textContent ?? "";
        link.setAttribute("aria-label", text);
        link.innerHTML = Array.from(text)
          .map(ch => (ch === " " ? " " : `<span class="wh-char" aria-hidden="true">${ch}</span>`))
          .join("");
        const chars = Array.from(link.querySelectorAll<HTMLElement>(".wh-char"));

        const onMove = (e: PointerEvent) => {
          chars.forEach(c => {
            const r = c.getBoundingClientRect();
            const dist = Math.abs(e.clientX - (r.left + r.width / 2));
            const boost = Math.max(0, 1 - dist / 54);
            c.style.fontVariationSettings = `"wght" ${Math.round(500 + boost * 240)}`;
            c.style.transform = `translateY(${(-boost * 1.5).toFixed(2)}px)`;
          });
        };
        const onLeave = () => {
          chars.forEach(c => {
            c.style.fontVariationSettings = `"wght" 500`;
            c.style.transform = "none";
          });
        };
        link.addEventListener("pointermove", onMove, { passive: true });
        link.addEventListener("pointerleave", onLeave, { passive: true });
        this.cleanups.push(() => {
          link.removeEventListener("pointermove", onMove);
          link.removeEventListener("pointerleave", onLeave);
        });
      });
    });
  }

  /* ── Preloader de registro ──────────────────────────────────────────────── */
  private runPreloader() {
    const loader = this.preloaderRef?.nativeElement;
    if (!loader) {
      this.loaderDone.set(true);
      return;
    }

    this.zone.runOutsideAngular(() => {
      const dx = Math.max(200, window.innerWidth / 2 - 120);
      const dy = Math.max(140, window.innerHeight / 2 - 120);
      const counter = { v: 18 };
      const pctEl = this.loaderPctRef?.nativeElement;
      const half = (name: string) => loader.querySelector<HTMLElement>(`[data-tear="${name}"]`);
      this.cutTears(loader);

      const tl = gsap.timeline({
        onComplete: () => this.zone.run(() => this.loaderDone.set(true)),
      });

      if (this.quickIntro) {
        if (pctEl) pctEl.textContent = "PLIEGO · 100%";
        tl.to("[data-loader-dot], .loader-line-top, .loader-line-bottom, .loader-line-left, .loader-line-right, .loader-emblem", { autoAlpha: 0, duration: 0.18 }, 0.05)
          .to(half("paper-left"), { x: -8, rotation: -0.5, duration: 0.12, ease: "power2.out" }, 0.12)
          .to(half("paper-right"), { x: 8, rotation: 0.5, duration: 0.12, ease: "power2.out" }, 0.12)
          .to(half("paper-left"), { xPercent: -72, x: -40, y: "6vh", rotation: -9, duration: 0.5, ease: "power3.in" }, 0.24)
          .to(half("paper-right"), { xPercent: 72, x: 40, y: "-4vh", rotation: 8, duration: 0.5, ease: "power3.in" }, 0.27);
        return;
      }

      tl.to(counter, {
        v: 100,
        duration: 0.85,
        ease: "power2.out",
        onUpdate: () => { if (pctEl) pctEl.textContent = `PLIEGO · ${Math.round(counter.v)}%`; },
      }, 0);

      // El registro se abre y el emblema se aparta
      tl.to('[data-loader-dot="tl"]', { x: -dx, y: -dy, duration: 0.42, ease: "expo.inOut" }, 0.85)
        .to('[data-loader-dot="tr"]', { x: dx, y: -dy, duration: 0.42, ease: "expo.inOut" }, 0.85)
        .to('[data-loader-dot="bl"]', { x: -dx, y: dy, duration: 0.42, ease: "expo.inOut" }, 0.85)
        .to('[data-loader-dot="br"]', { x: dx, y: dy, duration: 0.42, ease: "expo.inOut" }, 0.85)
        .to(".loader-line-top, .loader-line-bottom", { scaleX: 0, duration: 0.35, ease: "power3.in" }, 0.85)
        .to(".loader-line-left, .loader-line-right", { scaleY: 0, duration: 0.35, ease: "power3.in" }, 0.85)
        .to(".loader-emblem", { scale: 0.86, autoAlpha: 0, duration: 0.28, ease: "power2.in" }, 0.95);

      // 1 · La hoja amarilla se rasga de arriba abajo: tensión y tirón a los lados
      tl.to(half("paper-left"), { x: -10, rotation: -0.6, duration: 0.16, ease: "power2.out" }, 1.0)
        .to(half("paper-right"), { x: 10, rotation: 0.6, duration: 0.16, ease: "power2.out" }, 1.0)
        .to(half("paper-left"), { xPercent: -72, x: -40, y: "6vh", rotation: -9, duration: 0.62, ease: "power3.in" }, 1.16)
        .to(half("paper-right"), { xPercent: 72, x: 40, y: "-4vh", rotation: 8, duration: 0.62, ease: "power3.in" }, 1.2)
        .fromTo(".ldr-news .ldr-skin", { scale: 1.08 }, { scale: 1, duration: 1.1, ease: "power2.out" }, 1.05);

      // 2 · Debajo, la portada del periódico; se rasga en horizontal y deja ver la landing
      tl.to(half("news-top"), { y: -8, duration: 0.14, ease: "power2.out" }, 1.72)
        .to(half("news-bottom"), { y: 8, duration: 0.14, ease: "power2.out" }, 1.72)
        .to(half("news-top"), { yPercent: -78, rotation: -4, duration: 0.6, ease: "power3.in" }, 1.86)
        .to(half("news-bottom"), { yPercent: 78, rotation: 3, duration: 0.6, ease: "power3.in" }, 1.9);
    });
  }

  /** Dibuja bordes rasgados al azar: cada mitad lleva su piel y, un poco más allá, la fibra blanca del papel roto. */
  private cutTears(loader: HTMLElement) {
    const jag = (steps: number, amp: number) => {
      const pts: number[] = [];
      let drift = 0;
      for (let i = 0; i <= steps; i++) {
        drift = drift * 0.55 + (Math.random() - 0.5) * amp;
        pts.push(drift + (Math.random() - 0.5) * amp * 0.5);
      }
      return pts;
    };
    const vertical = (base: number, pts: number[], off: number) =>
      pts.map((d, i) => `${(base + d + off).toFixed(2)}% ${((i / (pts.length - 1)) * 100).toFixed(2)}%`);
    const horizontal = (base: number, pts: number[], off: number) =>
      pts.map((d, i) => `${((i / (pts.length - 1)) * 100).toFixed(2)}% ${(base + d + off).toFixed(2)}%`);

    const set = (name: string, fiber: string, skin: string) => {
      const el = loader.querySelector<HTMLElement>(`[data-tear="${name}"]`);
      if (!el) return;
      el.querySelector<HTMLElement>(".ldr-fiber")!.style.clipPath = `polygon(${fiber})`;
      el.querySelector<HTMLElement>(".ldr-skin")!.style.clipPath = `polygon(${skin})`;
    };

    // Hoja amarilla: corte vertical irregular cerca del centro
    const v = jag(46, 2.6);
    const vF = jag(46, 1.4);
    const seamV = (off: number) => vertical(52, v.map((d, i) => d + vF[i]! * (off ? 1 : 0)), off);
    set("paper-left", ["0% 0%", ...seamV(0.9), "0% 100%"].join(","), ["0% 0%", ...vertical(52, v, 0), "0% 100%"].join(","));
    set("paper-right", ["100% 0%", ...seamV(-0.9), "100% 100%"].join(","), ["100% 0%", ...vertical(52, v, 0), "100% 100%"].join(","));

    // Periódico: corte horizontal irregular
    const h = jag(60, 3.2);
    const hF = jag(60, 1.6);
    const seamH = (off: number) => horizontal(54, h.map((d, i) => d + hF[i]! * (off ? 1 : 0)), off);
    set("news-top", ["0% 0%", "100% 0%", ...seamH(1.2).reverse()].join(","), ["0% 0%", "100% 0%", ...horizontal(54, h, 0).reverse()].join(","));
    set("news-bottom", ["0% 100%", "100% 100%", ...seamH(-1.2).reverse()].join(","), ["0% 100%", "100% 100%", ...horizontal(54, h, 0).reverse()].join(","));
  }

  /* ── Ticker vertical de audiencia en el Hero ────────────────────────────── */
  private startHeroWordLoop() {
    this.zone.runOutsideAngular(() => {
      this.wordTimer = setInterval(() => {
        const el = this.cycleWordRef?.nativeElement;
        if (!el || document.hidden) return;
        gsap.to(el, {
          yPercent: -115,
          opacity: 0,
          duration: 0.28,
          ease: "power2.in",
          onComplete: () => {
            const next = (this.heroWordIndex() + 1) % HERO_CYCLING_WORDS.length;
            this.zone.run(() => this.heroWordIndex.set(next));
            requestAnimationFrame(() => {
              const target = this.cycleWordRef?.nativeElement;
              if (!target || this.destroyed) return;
              gsap.fromTo(target, { yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.42, ease: "back.out(1.6)" });
            });
          },
        });
      }, 2400);
    });
  }

  /* ── Coreografía maestra con ScrollTrigger ──────────────────────────────── */
  private initScrollChoreography() {
    const root = this.rootRef?.nativeElement;
    if (!root) return;

    this.positionArcCards(0);
    this.positionRoleWheel(0);

    this.zone.runOutsideAngular(() => {
      this.ctx = gsap.context(() => {
        gsap.from("[data-hero-intro]", {
          opacity: 0,
          y: 26,
          duration: 0.72,
          stagger: 0.09,
          delay: this.introDelay + 0.45,
          ease: "power3.out",
        });


        // Compactación de la barra flotante + inversión automática sobre zonas oscuras (Hero y Toolkit)
        ScrollTrigger.create({
          start: "top -80",
          onUpdate: self => {
            const compact = self.scroll() > 80;
            if (this.navCompact() !== compact) this.zone.run(() => this.navCompact.set(compact));
          },
        });

        const updateNavPolarity = () => {
          const tkEl = this.toolkitSectionRef?.nativeElement;
          let tkIn = false;
          if (tkEl) {
            const r = tkEl.getBoundingClientRect();
            tkIn = r.top <= 48 && r.bottom >= 48;
          }
          const howEl = this.workbenchSectionRef?.nativeElement;
          let howIn = false;
          if (howEl) {
            const r = howEl.getBoundingClientRect();
            howIn = r.top <= 48 && r.bottom >= 48;
          }
          const inv = tkIn || howIn;
          if (this.navInverse() !== inv) this.zone.run(() => this.navInverse.set(inv));
        };
        ScrollTrigger.create({ trigger: root, start: "top top", end: "bottom bottom", onUpdate: updateNavPolarity });

        this.initSectionMotion(root);

        // Título de «Cómo funciona» con peso variable al entrar
        if (this.scrubTitleRef?.nativeElement) {
          const weightProxy = { p: 0 };
          const titleEl = this.scrubTitleRef.nativeElement;
          gsap.to(weightProxy, {
            p: 1,
            ease: "none",
            scrollTrigger: { trigger: titleEl, start: "top 92%", end: "top 40%", scrub: 0.45 },
            onUpdate: () => {
              titleEl.style.fontVariationSettings = `"wght" ${Math.round(420 + weightProxy.p * 300)}`;
            },
          });
        }


        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach(el => {
          gsap.from(el, {
            opacity: 0,
            y: 26,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 86%", once: true },
          });
        });
      }, root);

      // Coreografías fijadas de escritorio ancho
      this.mm = gsap.matchMedia();
      this.mm.add("(min-width: 1081px)", () => {
        // 1b. Colecciones: galería horizontal fijada
        const catsPin = this.catsPinRef?.nativeElement;
        const catsTrack = this.catsTrackRef?.nativeElement;
        if (catsPin && catsTrack) this.buildCatsGallery(catsPin, catsTrack);

        // 1. «Cómo funciona» fijado: la idea se escribe, se convierte en assets y acaba en publicaciones
        const howPin = this.workbenchPinRef?.nativeElement;
        const howStage = this.howStageRef?.nativeElement;
        if (howPin && howStage) this.buildHowTimeline(howPin, howStage);

        // 1c. Imprenta fijada: el scroll enseña acabados, tintas, troquel y capas del editor
        const printShell = this.printShellRef?.nativeElement;
        if (printShell) this.buildPrintPress(printShell);

        // 2. Mazo de 5 tarjetas apilables en 3D
        const deck = this.stackDeckRef?.nativeElement;
        if (deck) {
          const cards = gsap.utils.toArray<HTMLElement>(deck.querySelectorAll(".deck-card"));
          cards.forEach((card, i) => {
            const nextCard = cards[i + 1];
            if (nextCard) {
              gsap.to(card, {
                scale: 0.88 + i * 0.02,
                rotationX: -6.5,
                y: -12,
                ease: "none",
                scrollTrigger: { trigger: nextCard, start: "top 88%", end: "top 18%", scrub: 0.5 },
              });
            }
          });
        }

        // 3. Rueda vertical curva en obsidiana (ttm.supply Toolkit)
        const tkPin = this.toolkitPinRef?.nativeElement;
        if (tkPin) {
          const tk = { p: 0 };
          gsap.to(tk, {
            p: 1,
            ease: "none",
            scrollTrigger: { trigger: tkPin, pin: true, scrub: 0.55, start: "top top", end: "+=1900" },
            onUpdate: () => this.positionRoleWheel(tk.p),
          });
        }

        // 4. Rueda Orbital de Inspiración Arte IA (tambor 2600px)
        const arcPin = this.arcPinRef?.nativeElement;
        if (arcPin) {
          const wheel = { p: 0 };
          gsap.to(wheel, {
            p: 1,
            ease: "none",
            scrollTrigger: { trigger: arcPin, pin: true, scrub: 0.75, start: "top top", end: "+=2300" },
            onUpdate: () => this.positionArcCards(wheel.p),
          });
        }

        return () => {
          this.howStageRef?.nativeElement.classList.remove("is-animated");
          this.catsViewportRef?.nativeElement.classList.remove("is-animated");
          this.printShellRef?.nativeElement.classList.remove("is-pinned");
        };
      });
    });
  }

  /** Colecciones: el carril avanza en horizontal mientras la sección queda fija; cada abanico se abre al llegar. */
  private buildCatsGallery(pin: HTMLElement, track: HTMLElement) {
    const viewport = track.parentElement as HTMLElement;
    viewport.classList.add("is-animated");
    viewport.scrollLeft = 0;
    const panels = Array.from(track.querySelectorAll<HTMLElement>(".cx-panel"));
    const bar = this.catsBarRef?.nativeElement;
    const dist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

    const slide = gsap.to(track, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: pin,
        pin: true,
        scrub: 0.6,
        start: "top top",
        end: () => `+=${Math.round(dist() * 1.15)}`,
        invalidateOnRefresh: true,
        onUpdate: self => {
          if (bar) bar.style.transform = `scaleX(${self.progress.toFixed(3)})`;
          const i = Math.round(self.progress * (panels.length - 1));
          if (this.activeCategory() !== i) this.zone.run(() => this.activeCategory.set(i));
        },
      },
    });

    panels.forEach((panel, pi) => {
      const cards = Array.from(panel.querySelectorAll<HTMLElement>(".cx-card"));
      const fanned = {
        x: (i: number) => (i - 2) * 44,
        y: (i: number) => Math.abs(i - 2) * 16,
        rotation: (i: number) => (i - 2) * 9,
      };
      if (pi === 0) {
        gsap.fromTo(cards, { x: 0, y: 60, rotation: 0, autoAlpha: 0 }, {
          ...fanned, autoAlpha: 1, duration: 0.9, stagger: 0.06, ease: "back.out(1.5)",
          scrollTrigger: { trigger: pin, start: "top 65%", once: true },
        });
      } else {
        gsap.fromTo(cards, { x: 0, y: 30, rotation: (i: number) => (i - 2) * 2 }, {
          ...fanned, ease: "power2.out",
          scrollTrigger: { trigger: panel, containerAnimation: slide, start: "left 92%", end: "center 60%", scrub: true },
        });
      }
      const paper = panel.querySelector(".cx-paper");
      if (paper) {
        gsap.fromTo(paper, { xPercent: -16, rotation: -14 }, {
          xPercent: 10, rotation: -2, ease: "none",
          scrollTrigger: { trigger: panel, containerAnimation: slide, start: "left right", end: "right left", scrub: true },
        });
      }
      const idx = panel.querySelector(".cx-index");
      if (idx) {
        gsap.fromTo(idx, { xPercent: 40 }, {
          xPercent: -30, ease: "none",
          scrollTrigger: { trigger: panel, containerAnimation: slide, start: "left right", end: "right left", scrub: true },
        });
      }
    });
  }

  /** Imprenta: la tarjeta se queda fija y el scroll recorre todo lo que hace el taller, sin un clic. */
  private buildPrintPress(shell: HTMLElement) {
    shell.classList.add("is-pinned");
    const q = gsap.utils.selector(shell);
    const ids = this.printFilters.map(f => f.id);
    const bar = this.printBarRef?.nativeElement;
    const ed = (k: string) => q(`[data-ed="${k}"]`);

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: shell,
        pin: true,
        start: "top 84px",
        end: "+=2800",
        scrub: 0.5,
        onUpdate: self => {
          const p = self.progress;
          if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`;
          const stage = p < 0.42 ? 0 : p < 0.56 ? 1 : p < 0.64 ? 2 : 3;
          const layers = stage < 3 ? 0 : Math.min(this.editorLayers.length, Math.floor((p - 0.64) / 0.055) + 1);
          this.zone.run(() => {
            if (this.printStage() !== stage) this.printStage.set(stage);
            if (this.printLayersShown() !== layers) this.printLayersShown.set(layers);
            if (this.printLocked) return;
            if (stage === 0) {
              const id = ids[Math.min(ids.length - 1, Math.floor(p / 0.07))]!;
              if (this.activeFilter() !== id) this.setFilter(id);
              if (!this.stickerBorder()) { this.stickerBorder.set(true); this.renderPrintProof(false); }
            } else {
              if (this.activeFilter() !== "risograph") this.setFilter("risograph");
              const ink = stage === 1 ? Math.min(this.inkPairs.length - 1, Math.floor((p - 0.42) / 0.035)) : 0;
              if (stage === 1 && this.activeInkPair() !== ink) this.setInkPair(ink);
              const border = stage !== 2;
              if (this.stickerBorder() !== border) { this.stickerBorder.set(border); this.renderPrintProof(true); }
            }
          });
        },
      },
    });

    // Las capas del editor entran en el último tramo (0,64 → 1)
    tl.set({}, {}, 0)
      .fromTo(ed("select"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.64)
      .fromTo(q('[data-ed="select"] .ed-draw'), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.05 }, 0.64)
      .fromTo(ed("torn"), { xPercent: 70, yPercent: -60, rotation: 30, autoAlpha: 0 }, { xPercent: 0, yPercent: 0, rotation: 14, autoAlpha: 1, duration: 0.05, ease: "power3.out" }, 0.695)
      .fromTo(ed("tape"), { scaleX: 0, autoAlpha: 0 }, { scaleX: 1, autoAlpha: 1, duration: 0.04, ease: "power2.out" }, 0.75)
      .fromTo(ed("doodle"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.005 }, 0.805)
      .fromTo(q('[data-ed="doodle"] .ed-draw'), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.05, stagger: 0.03 }, 0.805)
      .fromTo(ed("ring"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.005 }, 0.83)
      .fromTo(q('[data-ed="ring"] .ed-draw'), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.05 }, 0.83)
      .fromTo(ed("star"), { scale: 2.4, rotation: -90, autoAlpha: 0 }, { scale: 1, rotation: 12, autoAlpha: 1, duration: 0.05, ease: "back.out(2)" }, 0.86)
      .fromTo(ed("burst"), { scale: 0, rotation: -40 }, { scale: 1, rotation: 10, duration: 0.05, ease: "back.out(2.4)" }, 0.915)
      .fromTo(q(".ed-panel"), { x: -30, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.04, ease: "power2.out" }, 0.62)
      .to({}, { duration: 0.03 }, 0.97);
  }

  /** Movimiento de las secciones de papel: titulares, imprenta, mazo y cierre (todas las anchuras). */
  private initSectionMotion(root: HTMLElement) {
    // Titulares que suben palabra a palabra desde una máscara
    gsap.utils.toArray<HTMLElement>("[data-split-title]", root).forEach(el => {
      const split = new SplitText(el, { type: "lines,words", mask: "lines" });
      this.splits.push(split);
      gsap.from(split.words, {
        yPercent: 110,
        rotation: 4,
        duration: 0.9,
        stagger: 0.05,
        ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 85%", once: true },
      });
    });

    // Imprenta: el pliego entra como recién salido de la máquina y el scroll lo pasa por los seis acabados
    const print = this.printSectionRef?.nativeElement;
    if (print) {
      const q = gsap.utils.selector(print);
      const shell = q(".lp-print-shell")[0] as HTMLElement | undefined;
      if (shell) {
        gsap.timeline({ scrollTrigger: { trigger: shell, start: "top 78%", once: true } })
          .from(q(".lp-proof-sheet"), { xPercent: 45, rotation: 9, autoAlpha: 0, duration: 1, ease: "power3.out" }, 0)
          .fromTo(q(".lp-flt-card"), { y: 46, autoAlpha: 0, rotation: (i: number) => (i % 2 ? 3 : -3) }, { y: 0, autoAlpha: 1, rotation: 0, duration: 0.65, stagger: 0.07, ease: "back.out(1.6)", clearProps: "transform,opacity,visibility" }, 0.1)
          .fromTo(q(".lp-ink-btn"), { scale: 0.5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: "back.out(2.2)", clearProps: "transform,opacity,visibility" }, 0.5)
          .from(q(".lp-proof-scissors"), { x: 160, rotation: 40, autoAlpha: 0, duration: 0.8, ease: "power3.out" }, 0.8);

        gsap.fromTo(q(".lp-proof-sheet"), { y: 30 }, {
          y: -30, ease: "none",
          scrollTrigger: { trigger: print, start: "top bottom", end: "bottom top", scrub: true },
        });
        gsap.fromTo(q(".lp-proof-scissors"), { rotation: -10 }, {
          rotation: 18, y: -60, ease: "none",
          scrollTrigger: { trigger: print, start: "top bottom", end: "bottom top", scrub: true },
        });
      }
    }

    // Mazo: cada tarjeta se dibuja (subrayado, flecha, marcas de corte) y monta su pieza al llegar
    gsap.utils.toArray<HTMLElement>(".deck-card", root).forEach(card => {
      const trig = { trigger: card, start: "top 72%", once: true };
      const tl = gsap.timeline({ scrollTrigger: trig });
      tl.fromTo(card.querySelector(".deck-card-copy"), { rotation: -6, y: 60, autoAlpha: 0 }, { rotation: -1.2, y: 0, autoAlpha: 1, duration: 0.8, ease: "back.out(1.3)" }, 0)
        .fromTo(card.querySelector(".dk-tape"), { scaleX: 0, autoAlpha: 0 }, { scaleX: 1, autoAlpha: 1, duration: 0.35, ease: "power2.out" }, 0.55)
        .fromTo(card.querySelectorAll(".dk-num .deck-draw"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.1, ease: "power2.inOut" }, 0.2)
        .fromTo(card.querySelector(".dk-cut"), { x: 160, y: 60, rotation: 35, scale: 0.6, autoAlpha: 0 }, { x: 0, y: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 0.9, ease: "back.out(1.5)" }, 0.5)
        .fromTo(card.querySelectorAll(".dk-scribble .deck-draw"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, stagger: 0.25, ease: "power1.inOut" }, 1)
        .fromTo(card.querySelectorAll(".deck-crops .deck-draw"), { drawSVG: "50% 50%" }, { drawSVG: "0% 100%", duration: 0.8, ease: "power2.inOut" }, 0)
        .fromTo(card.querySelectorAll(".deck-underline .deck-draw"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.out" }, 0.25)
        .fromTo(card.querySelectorAll(".deck-arrow .deck-draw"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.45, stagger: 0.35, ease: "power1.inOut" }, 0.45)
        .from(card.querySelectorAll(".deck-bullets li"), { x: -24, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: "power3.out" }, 0.2);

      const kind = card.querySelector(".deck-card-visual > :not(.deck-crops)");
      if (!kind) return;
      const k = (sel: string) => Array.from(kind.querySelectorAll<HTMLElement>(sel));
      if (kind.classList.contains("vis-plan-stack")) {
        tl.from(k(".vis-plan-top > *"), { y: -14, autoAlpha: 0, duration: 0.4, stagger: 0.1 }, 0.3)
          .from(k(".vis-plan-row"), { x: 60, rotation: 3, autoAlpha: 0, duration: 0.6, stagger: 0.12, ease: "back.out(1.4)" }, 0.4)
          .from(k(".vis-chip-ok"), { scale: 0.3, duration: 0.6, ease: "elastic.out(1, 0.5)" }, 1);
      } else if (kind.classList.contains("vis-photos-comp")) {
        tl.from(k(".vis-photo-input"), { x: -80, rotation: -10, autoAlpha: 0, duration: 0.7, ease: "power3.out" }, 0.3)
          .fromTo(k(".vis-arrow-bridge .deck-draw"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.4, stagger: 0.3 }, 0.8)
          .from(k(".vis-photo-output"), { rotationY: 95, transformPerspective: 900, autoAlpha: 0, duration: 0.9, ease: "back.out(1.3)" }, 1.15);
      } else if (kind.classList.contains("vis-explode-panel")) {
        // Solo opacidad en las capas: su despiece lo hace el CSS (.is-open) y no debe pisarse el transform
        tl.fromTo(k(".vlayer"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, stagger: 0.1, clearProps: "opacity,visibility" }, 0.3);
        // El pliego se despieza al llegar con el scroll y se une al volver atrás
        ScrollTrigger.create({
          trigger: card,
          start: "top 55%",
          onEnter: () => this.zone.run(() => this.explodedManual.set(true)),
          onLeaveBack: () => this.zone.run(() => this.explodedManual.set(false)),
        });
      } else if (kind.classList.contains("vis-library-desk")) {
        tl.from(k(".vis-desk-bg"), { scale: 1.15, autoAlpha: 0, duration: 0.9, ease: "power2.out" }, 0.2)
          .from(k(".vis-stamps img"), { scale: 2.2, rotation: () => gsap.utils.random(-40, 40), autoAlpha: 0, duration: 0.45, stagger: 0.14, ease: "back.out(2.2)" }, 0.6)
          .from(k(".vis-paper-dots i"), { scale: 0, duration: 0.4, stagger: 0.05, ease: "back.out(3)" }, 1);
      } else if (kind.classList.contains("vis-r2-card")) {
        tl.from(k(".vis-bars span"), { scaleX: 0, transformOrigin: "left center", duration: 0.6, stagger: 0.1, ease: "power3.out" }, 0.3)
          .from(k(".vis-pipeline-nodes > div"), { y: 30, autoAlpha: 0, duration: 0.5, stagger: 0.15, ease: "back.out(1.6)" }, 0.7)
          .from(k(".vis-pipeline-nodes > span"), { x: -12, autoAlpha: 0, duration: 0.3, stagger: 0.15 }, 0.9);
      }
      gsap.fromTo(card.querySelector(".dk-cut"), { yPercent: 12 }, { yPercent: -12, rotation: 6, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } });
      // La pieza flota un poco con el scroll
      gsap.fromTo(kind, { y: 26 }, { y: -26, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } });
    });

    // Cierre: las tres publicaciones se abren en abanico y las puertas caen como fichas
    const cta = this.ftCtaRef?.nativeElement;
    if (cta) {
      const posts = cta.querySelectorAll("[data-ft-post]");
      gsap.fromTo(posts, { x: 0, y: 80, rotation: 0, autoAlpha: 0 }, {
        x: (i: number) => (i - 1) * 84,
        y: (i: number) => (i === 1 ? -14 : 18),
        rotation: (i: number) => (i - 1) * 11,
        autoAlpha: 1, duration: 1, stagger: 0.1, ease: "back.out(1.4)",
        scrollTrigger: { trigger: cta, start: "top 75%", once: true },
      });
      gsap.from(cta.querySelector(".ft-cta-paper"), { rotation: -30, xPercent: -30, autoAlpha: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: cta, start: "top 75%", once: true } });
    }
    const doors = gsap.utils.toArray<HTMLElement>("[data-ft-door]", root);
    if (doors.length) {
      gsap.from(doors, {
        y: 50, rotation: (i: number) => (i % 2 ? 4 : -4), autoAlpha: 0, duration: 0.7, stagger: 0.07, ease: "back.out(1.5)",
        scrollTrigger: { trigger: doors[0], start: "top 85%", once: true },
      });
    }

    // Wordmark monumental: las letras suben con el scroll; recortes en paralaje
    const wm = this.wordmarkRef?.nativeElement;
    const mon = this.monumentRef?.nativeElement;
    if (wm && mon) {
      const split = new SplitText(wm, { type: "chars" });
      this.splits.push(split);
      gsap.from(split.chars, {
        yPercent: 105,
        rotation: (i: number) => (i % 2 ? 6 : -6),
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: mon, start: "top 95%", end: "top 40%", scrub: 0.6 },
      });
      gsap.fromTo(mon.querySelectorAll(".ttm-mon-prop"), { y: 80 }, {
        y: -30, rotation: "+=12", ease: "none",
        scrollTrigger: { trigger: mon, start: "top bottom", end: "bottom bottom", scrub: true },
      });
    }
  }

  /** Escena de tres actos. Sin esta clase (móvil o movimiento reducido) se ve en columna, estática. */
  private buildHowTimeline(pin: HTMLElement, stage: HTMLElement) {
    stage.classList.add("is-animated");
    const q = gsap.utils.selector(stage);
    const typed = q("[data-hw='typed']")[0] as HTMLElement | undefined;
    const split = typed ? new SplitText(typed, { type: "chars" }) : null;
    if (split) this.splits.push(split);
    const assets = q("[data-hw-asset]") as HTMLElement[];
    const posts = q("[data-hw-post]") as HTMLElement[];
    const status = q("[data-hw='status']") as HTMLElement[];

    // Rejilla del acto 2 (a la derecha del núcleo) y destino de cada asset en el acto 3
    const grid = [[58, 29], [73, 29], [88, 29], [58, 71], [73, 71], [88, 71]];
    const postX = [22, 50, 78];

    gsap.set(q("[data-hw='prompt']"), { left: "50%", top: "50%", xPercent: -50, yPercent: -50, scale: 1 });
    gsap.set(q("[data-hw='core']"), { left: "37%", top: "50%", xPercent: -50, yPercent: -50, scale: 0.5, autoAlpha: 0 });
    gsap.set(assets, { left: "37%", top: "50%", xPercent: -50, yPercent: -50, scale: 0.2, autoAlpha: 0, rotation: 0 });
    gsap.set(posts, { left: i => `${postX[i]}%`, top: "50%", xPercent: -50, yPercent: -50, y: 70, scale: 0.86, autoAlpha: 0 });
    gsap.set(q("[data-hw='ready']"), { left: "50%", bottom: 0, xPercent: -50, y: 30, autoAlpha: 0 });
    gsap.set(q("[data-hw='chip']"), { y: 14, autoAlpha: 0 });
    gsap.set(status, { autoAlpha: 0, y: 8 });
    if (split) gsap.set(split.chars, { autoAlpha: 0 });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: pin,
        pin: true,
        scrub: 0.5,
        start: "top top",
        end: "+=3200",
        onUpdate: self => {
          const p = self.progress;
          const step = p < 0.3 ? 0 : p < 0.64 ? 1 : 2;
          this.zone.run(() => {
            this.howProgress.set(Number(p.toFixed(3)));
            if (this.howStep() !== step) this.howStep.set(step);
          });
        },
      },
    });

    // Acto 1 · la idea se escribe
    if (split) tl.to(split.chars, { autoAlpha: 1, duration: 0.04, stagger: 0.022, ease: "none" }, 0);
    tl.to(q("[data-hw='chip']"), { y: 0, autoAlpha: 1, duration: 0.3, stagger: 0.12, ease: "back.out(1.6)" }, ">-0.1");

    // Acto 2 · Polyedro la convierte en assets
    tl.addLabel("assets", "+=0.35")
      .to(q("[data-hw='prompt']"), { left: "14%", scale: 0.5, duration: 0.7 }, "assets")
      .to(q("[data-hw='core']"), { scale: 1, autoAlpha: 1, duration: 0.55, ease: "back.out(1.4)" }, "assets+=0.25");
    status.forEach((el, i) => {
      tl.to(el, { autoAlpha: 1, y: 0, duration: 0.2 }, `assets+=${0.5 + i * 0.42}`);
      if (i < status.length - 1) tl.to(el, { autoAlpha: 0.35, duration: 0.2 }, `assets+=${0.9 + i * 0.42}`);
    });
    assets.forEach((el, i) => {
      tl.to(el, {
        left: `${grid[i]![0]}%`,
        top: `${grid[i]![1]}%`,
        scale: 1,
        autoAlpha: 1,
        rotation: (i % 3 - 1) * 3,
        duration: 0.6,
        ease: "power3.out",
      }, `assets+=${0.75 + i * 0.13}`);
    });

    // Acto 3 · los assets se montan en publicaciones listas para redes
    tl.addLabel("posts", "+=0.45")
      .to(q("[data-hw='prompt']"), { autoAlpha: 0, scale: 0.5, left: "4%", duration: 0.5 }, "posts")
      .to(q("[data-hw='core']"), { autoAlpha: 0, scale: 0.6, duration: 0.5 }, "posts");
    assets.forEach((el, i) => {
      tl.to(el, {
        left: `${postX[Math.floor(i / 2)]}%`,
        top: "50%",
        scale: 0.35,
        rotation: 0,
        autoAlpha: 0,
        duration: 0.6,
        ease: "power2.in",
      }, `posts+=${i * 0.06}`);
    });
    tl.to(posts, { y: 0, scale: 1, autoAlpha: 1, duration: 0.6, stagger: 0.12, ease: "back.out(1.3)" }, "posts+=0.4")
      .to(posts[1] ?? [], { y: -16, duration: 0.6 }, ">")
      .to(q("[data-hw='ready']"), { y: 0, autoAlpha: 1, duration: 0.4, ease: "back.out(1.6)" }, "<")
      .to({}, { duration: 0.6 });
  }

  private reducedMotion(): boolean {
    return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
}
