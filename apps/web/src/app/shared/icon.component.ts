import { ChangeDetectionStrategy, Component, Input, OnChanges, inject } from "@angular/core";
import { DomSanitizer, type SafeHtml } from "@angular/platform-browser";
import {
  AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BarChart3, Bold, BookOpen, BringToFront, Calendar, Camera,
  ChevronDown, ChevronRight, Circle, CircleAlert, CircleHelp, Clapperboard, Clock, Code, Copy, Download, Ellipsis, Eye, EyeOff, Film, Flame, GitBranch, GripVertical,
  Image, Italic, Layers, LayoutTemplate, Lightbulb, ListChecks, Lock, LockOpen, Megaphone, MessageSquareQuote, Mic, Minus,
  PaintBucket, Palette, PanelLeftClose, PanelLeftOpen, Pause, PenTool, Pencil, Play, Plus, Redo2, RefreshCw, Scissors, Send, SendToBack, Shapes, SlidersHorizontal, Sparkles,
  Square, Terminal, Timer, Trash2, Type, Undo2, Upload, Video, Volume2, WandSparkles, X, Settings, Moon, Sun, LogOut, BookmarkPlus,
  ExternalLink, RotateCcw, Check, Search, type IconNode,
} from "lucide";

/** Iconos de la interfaz (Lucide). Un único sitio para que todo use el mismo trazo. */
const ICONS = {
  search: Search,
  "align-center": AlignCenter, "align-left": AlignLeft, "align-right": AlignRight, "arrow-down": ArrowDown, "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight, "arrow-up": ArrowUp, "bar-chart": BarChart3, bold: Bold, book: BookOpen, "bring-front": BringToFront, calendar: Calendar, camera: Camera,
  "chevron-down": ChevronDown, "chevron-right": ChevronRight, circle: Circle, alert: CircleAlert, clapperboard: Clapperboard, clock: Clock, code: Code, copy: Copy, download: Download, more: Ellipsis, eye: Eye,
  "eye-off": EyeOff, film: Film, flame: Flame, "git-branch": GitBranch, grip: GripVertical, help: CircleHelp, image: Image,
  italic: Italic, layers: Layers, layout: LayoutTemplate, lightbulb: Lightbulb, checklist: ListChecks, lock: Lock,
  "lock-open": LockOpen, megaphone: Megaphone, quote: MessageSquareQuote, mic: Mic, minus: Minus, paint: PaintBucket,
  palette: Palette, "panel-close": PanelLeftClose, "panel-open": PanelLeftOpen, pause: Pause, pen: PenTool, pencil: Pencil, play: Play, plus: Plus, redo: Redo2, refresh: RefreshCw, scissors: Scissors, send: Send,
  "send-back": SendToBack, shapes: Shapes, sliders: SlidersHorizontal, sparkles: Sparkles, square: Square, terminal: Terminal,
  timer: Timer, trash: Trash2, type: Type, undo: Undo2, upload: Upload, video: Video, volume: Volume2, wand: WandSparkles, x: X, settings: Settings,
  moon: Moon, sun: Sun, "log-out": LogOut, bookmark: BookmarkPlus, external: ExternalLink, restore: RotateCcw, check: Check,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

export function iconMarkup(name: IconName, size = 18, strokeWidth = 1.8): string {
  const node = ICONS[name] ?? ICONS.square;
  const shapes = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([key, value]) => `${key}="${value}"`).join(" ")}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${shapes}</svg>`;
}

@Component({
  selector: "poly-icon",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="poly-icon" [innerHTML]="html"></span>`,
  styles: [":host{display:inline-flex;line-height:0;flex:none}.poly-icon{display:inline-flex}"],
})
export class IconComponent implements OnChanges {
  @Input({ required: true }) name!: IconName;
  @Input() size = 18;
  @Input() stroke = 1.8;
  private readonly sanitizer = inject(DomSanitizer);
  html: SafeHtml = "";
  // El SVG sale de los datos de Lucide empaquetados con la app; no hay entrada del usuario.
  ngOnChanges() { this.html = this.sanitizer.bypassSecurityTrustHtml(iconMarkup(this.name, this.size, this.stroke)); }
}
