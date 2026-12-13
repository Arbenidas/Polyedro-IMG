import { Component, HostListener, OnInit, computed, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AppHeaderComponent } from "../../shared/app-header.component";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { HeadlineDirective } from "../../shared/motion";
import { ALL_INSPIRATIONS, type InspirationPick } from "./inspiration";
import { InspirationService } from "./inspiration.service";
import type { ContentType } from "./studio-profile";

type Filter = "all" | ContentType | "mine";

/**
 * Inspiración Arte IA: todo lo que hemos hecho con IA (láminas, showrooms y tus piezas)
 * para copiar su estética con tu propio texto y tus fotos.
 */
@Component({
  selector: "poly-inspiration-page",
  standalone: true,
  imports: [AppHeaderComponent, CollageBackdropComponent, IconComponent, HeadlineDirective],
  templateUrl: "./inspiration-page.component.html",
  styleUrls: ["../workspace/workspace.css", "./templates-showroom.component.css", "./inspiration-page.component.css"],
})
export class InspirationPageComponent implements OnInit {
  readonly brandId = this.route.snapshot.paramMap.get("brandId") ?? "local-brand";
  readonly all = ALL_INSPIRATIONS;
  readonly mine = signal<InspirationPick[]>([]);
  readonly filter = signal<Filter>("all");
  readonly source = signal<string>("");
  readonly detail = signal<InspirationPick | null>(null);
  /** Lámina del carrusel que se ve en grande. */
  readonly slide = signal(0);

  readonly filters: { id: Filter; label: string }[] = [
    { id: "all", label: "Todas" },
    { id: "personal", label: "Marca personal" },
    { id: "technical", label: "Técnico" },
    { id: "product", label: "Producto" },
  ];
  readonly sources = [...new Set(ALL_INSPIRATIONS.map(p => p.source ?? ""))].filter(Boolean);

  readonly shown = computed(() => {
    const f = this.filter(), src = this.source();
    if (f === "mine") return this.mine();
    let list = f === "all" ? this.all : this.all.filter(p => p.type === f);
    if (src) list = list.filter(p => p.source === src);
    return f === "all" && !src ? [...this.mine(), ...list] : list;
  });
  readonly count = (f: Filter) => f === "all" ? this.all.length + this.mine().length : f === "mine" ? this.mine().length : this.all.filter(p => p.type === f).length;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly inspirations: InspirationService,
  ) {}

  ngOnInit() {
    void this.inspirations.mine(this.brandId).then(list => this.mine.set(list)).catch(() => undefined);
    const ver = this.route.snapshot.queryParamMap.get("ver");
    if (ver) void this.inspirations.find(this.brandId, ver).then(p => p && this.open(p));
  }

  setFilter(f: Filter) { this.filter.set(f); if (f === "mine") this.source.set(""); }
  open(p: InspirationPick) { this.detail.set(p); this.slide.set(0); }
  close() { this.detail.set(null); }
  slides(p: InspirationPick) { return p.slides?.length ? p.slides : [p.image]; }
  step(delta: number) {
    const list = this.shown(), cur = this.detail(); if (!list.length || !cur) return;
    const i = list.findIndex(p => p.id === cur.id);
    this.open(list[(i + delta + list.length) % list.length]!);
  }
  slideStep(delta: number) {
    const cur = this.detail(); if (!cur) return;
    const n = this.slides(cur).length;
    this.slide.set((this.slide() + delta + n) % n);
  }

  /** Va a Crear con esta inspiración elegida. */
  use(p: InspirationPick) {
    void this.router.navigate(["/brands", this.brandId, "estudio"], { queryParams: { inspiracion: p.id } });
  }

  @HostListener("document:keydown.escape") onEscape() { this.close(); }
  @HostListener("document:keydown.arrowright") onRight() { if (this.detail()) this.step(1); }
  @HostListener("document:keydown.arrowleft") onLeft() { if (this.detail()) this.step(-1); }
}
