import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { AccountService } from "../../core/account.service";
import { EditorialService } from "../../editorial.service";
import { CollageBackdropComponent } from "../../shared/collage-backdrop.component";
import { PolyLogoComponent } from "../../shared/poly-logo.component";

type Phase = "checking" | "form" | "busy" | "sent" | "redirecting";
type Mode = "entrar" | "crear" | "olvido" | "nueva";

/** Secciones del estudio a las que se puede volver tras entrar (`?seccion=`). */
const SECTIONS = new Set(["estudio", "inspiracion", "galeria", "lienzo", "plantillas", "marca", "biblioteca"]);

/**
 * /entrar: Google o correo y contraseña (entrar, crear cuenta, recuperar). La misma
 * pantalla recibe la vuelta de Google y los enlaces del correo, y lleva al estudio.
 */
@Component({
  selector: "poly-entry-page",
  standalone: true,
  imports: [FormsModule, RouterLink, CollageBackdropComponent, PolyLogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="en-shell">
      <poly-collage-backdrop variant="landing-hero" />

      <a class="en-back" routerLink="/">← Volver a la portada</a>

      <section class="en-card" aria-labelledby="en-title">
        <i class="en-tape" aria-hidden="true"></i>
        <header class="en-head">
          <poly-logo class="en-logo" animate="draw" />
          <span class="en-kicker">Polyedro IMG · Pliego de entrada</span>
        </header>

        @switch (phase()) {
          @case ("checking") {
            <h1 id="en-title">Abriendo tu estudio…</h1>
            <p class="en-lead">Un momento, comprobamos tu sesión.</p>
          }
          @case ("redirecting") {
            <h1 id="en-title">Ya estás dentro.</h1>
            <p class="en-lead">Llevándote a tu mesa de trabajo…</p>
          }
          @case ("sent") {
            <h1 id="en-title">Revisa tu correo.</h1>
            <p class="en-lead">{{ sentCopy() }} <strong>{{ email }}</strong>. Ábrelo en este navegador; si no llega, mira en spam.</p>
            <button type="button" class="en-link" (click)="switchMode('entrar')">Volver a entrar</button>
          }
          @default {
            @if (mode() === "nueva") {
              <h1 id="en-title">Elige tu nueva <em>contraseña</em>.</h1>
              <p class="en-lead">Escríbela dos veces y entras directo al estudio.</p>
            } @else if (mode() === "olvido") {
              <h1 id="en-title">¿Olvidaste tu <em>contraseña</em>?</h1>
              <p class="en-lead">Te enviamos un enlace para elegir una nueva.</p>
            } @else {
              <h1 id="en-title">{{ mode() === "crear" ? "Crea tu cuenta y " : "Entra y " }}<em>publica</em> tu idea.</h1>
              <p class="en-lead">Tu galería, tu marca y tu cupo diario de imágenes. Las plantillas, inspiraciones y la biblioteca del estudio son de todos.</p>
              <button type="button" class="en-google" [disabled]="phase() === 'busy'" (click)="google()">
                <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
                  <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h6a5.1 5.1 0 0 1-2.2 3.4v2.8h3.6c2.1-2 3.2-4.9 3.2-8.2z"/>
                  <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23z"/>
                  <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9z"/>
                  <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z"/>
                </svg>
                Continuar con Google
              </button>
              <div class="en-or" aria-hidden="true"><span>o con correo y contraseña</span></div>
              <div class="en-tabs" role="tablist" aria-label="Entrar o crear cuenta">
                <button type="button" role="tab" [attr.aria-selected]="mode() === 'entrar'" [class.on]="mode() === 'entrar'" (click)="switchMode('entrar')">Entrar</button>
                <button type="button" role="tab" [attr.aria-selected]="mode() === 'crear'" [class.on]="mode() === 'crear'" (click)="switchMode('crear')">Crear cuenta</button>
              </div>
            }

            <form (ngSubmit)="submit()" class="en-form" [attr.aria-busy]="phase() === 'busy'">
              @if (mode() !== "nueva") {
                <label class="en-field">
                  <span>Correo</span>
                  <input name="email" type="email" autocomplete="email" required placeholder="tu@correo.com" [(ngModel)]="email" [disabled]="phase() === 'busy'">
                </label>
              }
              @if (mode() !== "olvido") {
                <label class="en-field">
                  <span>{{ mode() === "entrar" ? "Contraseña" : "Contraseña nueva" }}</span>
                  <input name="password" type="password" required [minlength]="mode() === 'entrar' ? 1 : 8"
                    [attr.autocomplete]="mode() === 'entrar' ? 'current-password' : 'new-password'" [(ngModel)]="password" [disabled]="phase() === 'busy'">
                </label>
              }
              @if (mode() === "crear" || mode() === "nueva") {
                <label class="en-field">
                  <span>Repite la contraseña</span>
                  <input name="confirm" type="password" required autocomplete="new-password" [(ngModel)]="confirm" [disabled]="phase() === 'busy'">
                </label>
                <p class="en-note">Al menos 8 caracteres.</p>
              }
              <button type="submit" class="en-submit" [disabled]="phase() === 'busy'">{{ submitLabel() }}</button>
            </form>

            @if (mode() === "entrar") {
              <button type="button" class="en-link en-forgot" (click)="switchMode('olvido')">¿Olvidaste tu contraseña?</button>
            } @else if (mode() === "olvido") {
              <button type="button" class="en-link en-forgot" (click)="switchMode('entrar')">Volver a entrar</button>
            }
          }
        }

        @if (error()) { <p class="en-error" role="alert">{{ error() }}</p> }
      </section>
    </main>
  `,
  styles: [`
    :host { display: block; }
    .en-shell {
      position: relative; isolation: isolate; min-height: 100svh; display: grid; place-items: center;
      padding: 96px 20px 48px; overflow: hidden;
      background: var(--paper, #f1e9d8); color: var(--ink, #15130f);
      font-family: var(--font-body, system-ui, sans-serif);
    }
    poly-collage-backdrop { position: absolute; inset: 0; z-index: -1; }
    .en-back {
      position: absolute; top: 22px; left: 24px; padding: 8px 14px; border-radius: 999px;
      background: color-mix(in srgb, #fffdf7 70%, transparent); border: 1px solid rgba(21,19,15,.1);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      color: inherit; text-decoration: none; font: 500 .82rem/1 var(--font-body, system-ui);
    }
    .en-card {
      position: relative; width: min(460px, 100%); padding: 38px 34px 30px; border-radius: 6px;
      background: #fbf8f0; rotate: -.6deg;
      box-shadow: 0 2px 0 rgba(21,19,15,.05), 0 40px 80px -36px rgba(20,14,6,.55);
      clip-path: polygon(0 0, 100% 0, 100% 97.4%, 96% 99%, 91% 97.6%, 85% 99.4%, 79% 97.8%, 72% 99.2%, 65% 97.6%, 58% 99.3%, 51% 97.7%, 44% 99.4%, 37% 97.6%, 30% 99.1%, 23% 97.7%, 16% 99.3%, 9% 97.8%, 4% 99.1%, 0 97.5%);
      animation: en-drop .7s cubic-bezier(.3,1.3,.4,1) both;
    }
    .en-tape {
      position: absolute; top: -10px; left: 50%; width: 150px; height: 40px; translate: -50% 0; rotate: -3deg;
      background: url("/landing/nuevo/cinta.webp") center / contain no-repeat; opacity: .92;
    }
    .en-head { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; }
    .en-logo { width: 42px; height: 42px; }
    .en-kicker { font: 600 .66rem/1.2 var(--font-mono, ui-monospace, monospace); letter-spacing: .14em; text-transform: uppercase; color: #c22a1b; }
    h1 { margin: 0 0 10px; font: 700 clamp(1.8rem, 4vw, 2.3rem)/1.02 "Inter Tight", var(--font-display, sans-serif); letter-spacing: -.035em; }
    h1 em { font-family: "DM Serif Display", Georgia, serif; font-style: italic; font-weight: 400; color: #c22a1b; }
    .en-lead { margin: 0 0 24px; color: #3a352c; font-size: .95rem; line-height: 1.5; }
    .en-google {
      width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 12px; padding: 14px 18px;
      border: 1.5px solid #15130f; border-radius: 999px; background: #fff; color: #15130f;
      font: 600 .95rem/1 var(--font-body, system-ui); cursor: pointer;
      box-shadow: 3px 3px 0 #15130f; transition: transform .2s ease, box-shadow .2s ease;
    }
    .en-google:hover:not(:disabled) { transform: translate(-2px, -2px); box-shadow: 5px 5px 0 #15130f; }
    .en-google:disabled { opacity: .6; cursor: default; }
    .en-or { display: flex; align-items: center; gap: 12px; margin: 20px 0 14px; color: #6e665a; font: 500 .7rem/1 var(--font-mono, ui-monospace, monospace); letter-spacing: .1em; text-transform: uppercase; }
    .en-or::before, .en-or::after { content: ""; flex: 1; border-top: 1px dashed rgba(21,19,15,.25); }
    .en-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; margin-bottom: 18px; border: 1.5px solid #15130f; border-radius: 999px; background: #fff; }
    .en-tabs button { padding: 10px 12px; border: 0; border-radius: 999px; background: none; color: #3a352c; font: 600 .86rem/1 var(--font-body, system-ui); cursor: pointer; transition: background-color .25s ease, color .25s ease; }
    .en-tabs button.on { background: #15130f; color: #fbf8f0; }
    .en-form { display: grid; gap: 12px; }
    .en-field { display: grid; gap: 6px; font: 600 .78rem/1 var(--font-body, system-ui); }
    .en-field input {
      padding: 12px 14px; border: 1.5px solid rgba(21,19,15,.25); border-radius: 12px;
      background: #fff; font: 500 .95rem/1.2 var(--font-body, system-ui); color: inherit;
    }
    .en-field input:focus { outline: 2px solid #2f5bd9; outline-offset: 1px; border-color: #15130f; }
    .en-submit {
      margin-top: 4px; padding: 14px 18px; border: 1.5px solid #15130f; border-radius: 999px; background: #15130f; color: #fbf8f0;
      font: 600 .95rem/1 var(--font-body, system-ui); cursor: pointer; box-shadow: 3px 3px 0 #c22a1b;
      transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease;
    }
    .en-submit:hover:not(:disabled) { transform: translate(-2px, -2px); box-shadow: 5px 5px 0 #c22a1b; }
    .en-submit:disabled { opacity: .6; cursor: progress; }
    .en-forgot { display: block; margin: 14px auto 0; font-size: .84rem; }
    .en-note { margin: 14px 0 0; font-size: .8rem; color: #6e665a; }
    .en-link { padding: 0; border: 0; background: none; color: #15130f; text-decoration: underline; font: inherit; cursor: pointer; }
    .en-error { margin: 16px 0 0; padding: 10px 12px; border-radius: 10px; background: #fde7e3; color: #8f1d12; font-size: .85rem; }
    @keyframes en-drop { from { opacity: 0; transform: translateY(40px) rotate(-5deg); } }
    @media (max-width: 520px) { .en-card { padding: 32px 22px 26px; } }
    @media (prefers-reduced-motion: reduce) { .en-card { animation: none; } }
  `],
})
export class EntryPageComponent implements OnInit {
  private readonly account = inject(AccountService);
  private readonly editorial = inject(EditorialService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly phase = signal<Phase>("checking");
  readonly mode = signal<Mode>("entrar");
  readonly error = signal("");
  readonly sentCopy = signal("");
  email = "";
  password = "";
  confirm = "";

  private get next(): string {
    const next = this.route.snapshot.queryParamMap.get("next") ?? "";
    return next.startsWith("/") && !next.startsWith("//") ? next : "";
  }

  async ngOnInit() {
    const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
    const failure = params.get("error_description");
    const recovering = this.route.snapshot.queryParamMap.get("modo") === "nueva";
    try {
      if (await this.account.ensure()) {
        if (recovering) { this.mode.set("nueva"); this.phase.set("form"); return; }
        return void await this.goIn();
      }
    } catch {
      /* sin conexión: se muestra el formulario */
    }
    if (failure) this.error.set(/expired|invalid/i.test(failure) ? "El enlace caducó o ya se usó. Pide uno nuevo." : "No se pudo completar: " + failure);
    if (this.route.snapshot.queryParamMap.get("modo") === "crear") this.mode.set("crear");
    this.phase.set("form");
  }

  async google() {
    this.error.set("");
    try {
      await this.account.signInWithGoogle(this.target());
    } catch (error) {
      this.error.set(error instanceof Error && /provider is not enabled/i.test(error.message)
        ? "El acceso con Google aún no está activado. Usa tu correo y contraseña mientras tanto."
        : "No se pudo abrir Google. Inténtalo de nuevo.");
    }
  }

  switchMode(mode: Mode) {
    this.mode.set(mode);
    this.error.set("");
    this.password = this.confirm = "";
    this.phase.set("form");
  }

  submitLabel() {
    if (this.phase() === "busy") return { entrar: "Entrando…", crear: "Creando cuenta…", olvido: "Enviando…", nueva: "Guardando…" }[this.mode()];
    return { entrar: "Entrar al estudio", crear: "Crear cuenta", olvido: "Enviarme el enlace", nueva: "Guardar y entrar" }[this.mode()];
  }

  async submit() {
    const mode = this.mode();
    const email = this.email.trim();
    this.error.set("");
    if (mode !== "nueva" && !email) return this.error.set("Escribe tu correo.");
    if (mode === "crear" || mode === "nueva") {
      if (this.password.length < 8) return this.error.set("La contraseña necesita al menos 8 caracteres.");
      if (this.password !== this.confirm) return this.error.set("Las dos contraseñas no coinciden.");
    }
    this.phase.set("busy");
    try {
      if (mode === "entrar") {
        await this.account.signIn(email, this.password);
        if (await this.account.ensure()) return void await this.goIn();
        throw new Error("Esa cuenta no puede abrir el estudio.");
      }
      if (mode === "crear") {
        if (await this.account.signUp(email, this.password, this.target())) {
          if (await this.account.ensure()) return void await this.goIn();
        }
        this.sentCopy.set("Te enviamos un enlace para confirmar tu cuenta a");
        return this.phase.set("sent");
      }
      if (mode === "olvido") {
        await this.account.sendPasswordReset(email);
        this.sentCopy.set("Si hay una cuenta con ese correo, te enviamos un enlace para elegir contraseña a");
        return this.phase.set("sent");
      }
      await this.account.updatePassword(this.password);
      await this.goIn();
    } catch (error) {
      this.phase.set("form");
      this.error.set(this.explain(error));
    }
  }

  private explain(error: unknown): string {
    const message = error instanceof Error ? error.message : String(error ?? "");
    if (/invalid login credentials/i.test(message)) return "Correo o contraseña incorrectos.";
    if (/email not confirmed/i.test(message)) return "Aún no confirmaste tu correo: abre el enlace que te enviamos.";
    if (/already registered|already been registered/i.test(message)) return "Ya hay una cuenta con ese correo. Entra o recupera la contraseña.";
    if (/rate limit|too many/i.test(message)) return "Demasiados intentos seguidos. Espera unos minutos.";
    if (/password/i.test(message) && /(weak|short|characters|should)/i.test(message)) return "Esa contraseña es demasiado débil: usa más caracteres y mezcla letras y números.";
    if (/same.*password|different from the old/i.test(message)) return "La nueva contraseña debe ser distinta de la anterior.";
    if (/no puede abrir/.test(message)) return message;
    return "No se pudo completar. Revisa los datos e inténtalo de nuevo.";
  }

  private async goIn() {
    this.phase.set("redirecting");
    if (this.next) return void await this.router.navigateByUrl(this.next, { replaceUrl: true });
    const section = this.route.snapshot.queryParamMap.get("seccion") ?? "estudio";
    const inspiracion = this.route.snapshot.queryParamMap.get("inspiracion");
    const brand = await this.editorial.preferredBrand();
    await this.router.navigate(["/brands", brand.id, SECTIONS.has(section) ? section : "estudio"], {
      replaceUrl: true,
      queryParams: inspiracion ? { inspiracion } : {},
    });
  }

  /** Adónde volver tras confirmar el correo: la ruta pedida o /entrar con la sección. */
  private target() {
    if (this.next) return this.next;
    const query = new URLSearchParams();
    const section = this.route.snapshot.queryParamMap.get("seccion");
    const inspiracion = this.route.snapshot.queryParamMap.get("inspiracion");
    if (section && SECTIONS.has(section)) query.set("seccion", section);
    if (inspiracion) query.set("inspiracion", inspiracion);
    return query.size ? `/entrar?${query}` : "";
  }
}
