import { CommonModule } from "@angular/common";
import { Component, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { EditorialService } from "../../editorial.service";

@Component({
  selector: "poly-login",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="login-shell">
      <section class="login-card" aria-labelledby="login-title">
        <header class="card-head">
          <span class="card-num">00</span>
          <p class="eyebrow">POLIEDRO IMG</p>
        </header>
        <div class="card-body">
          <h1 id="login-title">{{ registered() ? (needsConfirmation() ? 'Revisa tu correo.' : 'Tu cuenta está lista.') : (registering ? 'Crea tu cuenta.' : 'Imágenes que se editan por capas.') }}</h1>
          <p class="intro" *ngIf="!registered()">{{ registering ? 'Regístrate para empezar a trabajar en tu propio espacio editorial.' : 'Entra con tu cuenta de Polyedro: convierte ideas en carruseles e imágenes para redes.' }}</p>

          <form *ngIf="!registered()" (ngSubmit)="submit()" [attr.aria-busy]="loading()">
            <label>
              <span>Email</span>
              <input name="email" type="email" autocomplete="email" required email [disabled]="loading()" [(ngModel)]="email">
            </label>
            <label>
              <span>Contraseña</span>
              <input name="password" type="password" [attr.autocomplete]="registering ? 'new-password' : 'current-password'" required [minlength]="registering ? 10 : 1" [attr.aria-describedby]="registering ? 'password-help' : null" [disabled]="loading()" [(ngModel)]="password">
            </label>
            <p id="password-help" class="field-help" *ngIf="registering">Usa al menos 10 caracteres, con mayúsculas, minúsculas y números.</p>
            <label *ngIf="registering">
              <span>Confirmar contraseña</span>
              <input name="confirmPassword" type="password" autocomplete="new-password" required [disabled]="loading()" [(ngModel)]="confirmPassword">
            </label>
            <p class="error" *ngIf="error()" role="alert">{{ error() }}</p>
            <button type="submit" [disabled]="loading()">
              <i class="live-dot" *ngIf="loading()"></i>
              {{ loading() ? (registering ? 'Creando cuenta…' : 'Abriendo…') : (registering ? 'Crear cuenta' : 'Entrar al estudio') }}
            </button>
          </form>
          <div class="registration-result" *ngIf="registered()" aria-live="polite">
            <p *ngIf="needsConfirmation()">Si el correo puede registrarse, recibirás un enlace en <strong>{{ registeredEmail }}</strong>. Ábrelo para confirmar tu cuenta y entrar al estudio.</p>
            <p class="field-help" *ngIf="needsConfirmation()">Revisa también la carpeta de spam. Si ya tienes cuenta, puedes iniciar sesión.</p>
            <p *ngIf="!needsConfirmation()">Ya puedes entrar a tu espacio editorial.</p>
            <p class="error" *ngIf="error()" role="alert">{{ error() }}</p>
            <button *ngIf="!needsConfirmation()" type="button" [disabled]="loading()" (click)="enterStudio()">{{ loading() ? 'Abriendo…' : 'Entrar al estudio' }}</button>
          </div>
          <p class="auth-switch" *ngIf="!loading()">
            {{ registering ? '¿Ya tienes cuenta?' : '¿Es tu primera vez?' }}
            <a [routerLink]="registering ? '/login' : '/register'" [queryParams]="{redirect: redirect}">{{ registering ? 'Inicia sesión' : 'Crear una cuenta' }}</a>
          </p>
        </div>
      </section>
    </main>
  `,
  styles: [`
    /* Hallmark · genre: modern-minimal · macrostructure: Workbench
     * design-system: design.md · designed-as-app
     * Esta pantalla se había quedado fuera del sistema: hex a mano y una sombra
     * oscura sobre fondo oscuro, es decir, invisible. Ahora es el mismo panel
     * que el resto de la app, con la cabecera numerada de siempre.
     */
    :host { display: block; min-height: 100dvh; background: var(--paper); color: var(--ink); }
    .login-shell { display: grid; min-height: 100dvh; place-items: center; padding: var(--space-lg); box-sizing: border-box; }

    .login-card {
      position: relative;
      width: min(100%, 460px);
      border: var(--rule-w) solid var(--line);
      background: var(--paper-raised);
      /* Doble sombra sólida: la tinta primero, el acento detrás. Da la
         profundidad de un bloque impreso sin un solo degradado. */
      box-shadow: 6px 6px 0 var(--line), 16px 16px 0 var(--accent-warm);
      animation: poly-rise var(--dur-slow) var(--ease-out) both;
    }

    .card-head {
      display: flex;
      align-items: stretch;
      gap: var(--space-xs);
      min-height: 34px;
      border-bottom: var(--rule-w) solid var(--line);
      background: var(--surface-muted);
    }
    .card-num {
      display: grid;
      place-items: center;
      min-width: 34px;
      background: var(--ink);
      color: var(--paper);
      font: 700 var(--text-2xs) var(--font-mono);
    }
    .eyebrow {
      align-self: center;
      margin: 0;
      color: var(--accent-warm);
      font: var(--text-2xs) var(--font-mono);
      letter-spacing: .14em;
    }

    .card-body { padding: var(--space-lg); }
    h1 {
      position: relative;
      margin: 0 0 var(--space-sm);
      font: 650 var(--text-2xl)/1 var(--font-display);
      letter-spacing: -.03em;
    }
    h1::after {
      display: block;
      width: 56px;
      height: var(--rule-w);
      margin-top: var(--space-xs);
      transform-origin: left;
      background: var(--accent-warm);
      animation: login-rule var(--dur-slower) var(--ease-out) 180ms both;
      content: "";
    }
    @keyframes login-rule { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    .intro { margin: 0 0 var(--space-lg); color: var(--muted); font-size: var(--text-sm); line-height: 1.6; }

    form { display: grid; gap: var(--space-sm); }
    form > * { animation: poly-rise var(--dur-slow) var(--ease-out) both; }
    form > *:nth-child(1) { animation-delay: 120ms; }
    form > *:nth-child(2) { animation-delay: 170ms; }
    form > *:nth-child(3) { animation-delay: 220ms; }
    label { display: grid; gap: var(--space-2xs); }
    label span {
      color: var(--muted);
      font: var(--text-2xs) var(--font-mono);
      letter-spacing: .12em;
      text-transform: uppercase;
    }
    input {
      width: 100%;
      min-width: 0;
      min-height: 44px;
      box-sizing: border-box;
      padding: var(--space-xs) var(--space-sm);
      border: var(--rule-w) solid var(--line);
      background: var(--surface-muted);
      color: var(--ink);
      font: 500 var(--text-md)/1.2 var(--font-body);
      outline: none;
      transition:
        border-color var(--dur-fast) var(--ease-out),
        background-color var(--dur-fast) var(--ease-out),
        box-shadow var(--dur-fast) var(--ease-snap);
    }
    /* El campo enfocado se levanta: el foco se ve sin necesidad de un halo. */
    input:focus {
      border-color: var(--accent-warm);
      background: var(--surface);
      box-shadow: var(--shadow-hard-sm);
    }

    button {
      display: inline-flex;
      gap: var(--space-xs);
      align-items: center;
      justify-content: center;
      min-height: 44px;
      padding: 0 var(--space-md);
      border: var(--rule-w) solid var(--line);
      background: var(--accent-warm);
      box-shadow: var(--shadow-hard-sm);
      color: var(--accent-warm-ink);
      font: 650 var(--text-md)/1 var(--font-display);
      letter-spacing: -.01em;
      cursor: pointer;
      transition: box-shadow var(--dur-fast) var(--ease-snap), transform var(--dur-fast) var(--ease-snap);
    }
    button:hover:not(:disabled) { box-shadow: var(--shadow-hard); transform: translate(-2px, -2px); }
    button:active:not(:disabled) {
      box-shadow: 0 0 0 var(--line);
      transform: translate(2px, 2px);
      transition-duration: var(--dur-instant);
    }
    button:disabled { opacity: .6; cursor: wait; }
    button .live-dot { background: var(--accent-warm-ink); }

    .error {
      margin: 0;
      padding: var(--space-xs);
      border: var(--rule-w) solid var(--danger);
      color: var(--danger);
      font-size: var(--text-sm);
      animation: poly-rise var(--dur-fast) var(--ease-out) both;
    }
    .field-help { margin: 0; color: var(--muted); font-size: var(--text-sm); line-height: 1.5; }
    .registration-result { display: grid; gap: var(--space-sm); overflow-wrap: anywhere; }
    .registration-result p { margin: 0; line-height: 1.6; }
    .auth-switch {
      margin-top: var(--space-md);
      color: var(--muted);
      font-size: var(--text-sm);
    }
    a { color: var(--ink); text-underline-offset: .2em; }
    a:hover { color: var(--accent-warm); }
    a:focus-visible, button:focus-visible { outline: 2px solid var(--accent-warm); outline-offset: 4px; }
    @media (max-width: 480px) {
      .login-shell { padding: var(--space-md); }
      .card-body { padding: var(--space-md); }
      .login-card { box-shadow: var(--shadow-hard-sm); }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::after { animation: none !important; transition: none !important; }
    }
  `]
})
export class LoginComponent {
  email = "";
  password = "";
  confirmPassword = "";
  registeredEmail = "";
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly registered = signal(false);
  readonly needsConfirmation = signal(true);

  get registering() { return this.route.snapshot.data["register"] === true; }

  get redirect(): string | null {
    const path = this.route.snapshot.queryParamMap.get("redirect");
    return path?.startsWith("/") && !path.startsWith("//") && !/^\/(?:login|register)(?:[/?#]|$)/.test(path) ? path : null;
  }

  constructor(
    private readonly editorial: EditorialService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  async submit() {
    if (this.loading() || this.registered()) return;
    this.error.set(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim()) || !this.password) {
      this.error.set("Escribe un correo válido y tu contraseña.");
      return;
    }
    if (this.registering && (this.password.length < 10 || !/[a-z]/.test(this.password) || !/[A-Z]/.test(this.password) || !/[0-9]/.test(this.password))) {
      this.error.set("Usa al menos 10 caracteres, con mayúsculas, minúsculas y números.");
      return;
    }
    if (this.registering && this.password !== this.confirmPassword) {
      this.error.set("Las contraseñas no coinciden. Revisa la confirmación.");
      return;
    }
    this.loading.set(true);
    try {
      if (this.registering) {
        const { data, error } = await this.editorial.signUp(this.email.trim(), this.password);
        if (error) throw error;
        this.registeredEmail = this.email.trim();
        this.password = this.confirmPassword = "";
        this.needsConfirmation.set(!data.session);
        this.registered.set(true);
        if (!data.session) return;
      } else {
        const { error } = await this.editorial.signIn(this.email.trim(), this.password);
        if (error) throw error;
      }
      await this.openStudio();
    } catch (error) {
      this.error.set(this.registered() ? "Tu cuenta está creada, pero no pudimos abrir el estudio. Vuelve a intentarlo." : authErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  async enterStudio() {
    if (this.loading() || !this.registered() || this.needsConfirmation()) return;
    this.loading.set(true);
    this.error.set(null);
    try { await this.openStudio(); }
    catch { this.error.set("No pudimos abrir el estudio. Vuelve a intentarlo."); }
    finally { this.loading.set(false); }
  }

  private async openStudio() {
    const brand = await this.editorial.ensureDefaultBrand();
    await this.router.navigateByUrl(this.redirect || `/brands/${brand.id}`);
  }
}

function authErrorMessage(error: unknown): string {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  const messages: Record<string, string> = {
    signup_disabled: "El registro no está habilitado todavía. Inténtalo más tarde.",
    user_already_exists: "Ya existe una cuenta con este correo. Inicia sesión.",
    email_exists: "Ya existe una cuenta con este correo. Inicia sesión.",
    email_address_invalid: "Revisa el correo electrónico e inténtalo de nuevo.",
    email_address_not_authorized: "No se puede enviar la confirmación a este correo. Prueba más tarde.",
    weak_password: "Elige una contraseña más segura, con al menos 10 caracteres, mayúsculas, minúsculas y números.",
    over_email_send_rate_limit: "Se enviaron demasiados correos. Espera unos minutos antes de volver a intentarlo.",
    over_request_rate_limit: "Hubo demasiados intentos. Espera unos minutos y vuelve a intentarlo.",
    email_not_confirmed: "Confirma tu correo con el enlace que recibiste antes de iniciar sesión.",
    invalid_credentials: "El correo o la contraseña no son correctos. Revisa tus datos."
  };
  return messages[code] ?? "No pudimos completar la solicitud. Revisa tu conexión y vuelve a intentarlo.";
}
