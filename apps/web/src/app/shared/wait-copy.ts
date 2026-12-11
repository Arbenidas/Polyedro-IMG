/** Cuánto suele tardar cada etapa larga, medido en los logs de Cloud Run:
 *  la investigación entre 145 y 178 s, el plan editorial cerca de 290 s, el
 *  guion corto entre 70 y 110 s cuando hace research profundo. */
export const EXPECTED_WAIT_SECONDS = { research: 180, plan: 290, script: 110, draft: 90, local: 6 } as const;

/** Un reloj honesto vale más que una barra inventada: la barra del plan se
 *  quedaba clavada en 45% durante cinco minutos y era indistinguible de un
 *  cuelgue. Aquí el avance sale del tiempo transcurrido y nunca llega al final
 *  sola: sigue siendo una espera, no una promesa. */
export function waitPercent(elapsedSeconds: number, expectedSeconds: number, from = 0, to = 100) {
  if (expectedSeconds <= 0) return from;
  const ratio = Math.min(1, Math.max(0, elapsedSeconds / expectedSeconds));
  // Se frena cerca del final para no prometer un cierre que no controlamos.
  return Math.round(from + (to - from) * (ratio * 0.92));
}

export function elapsedClock(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

/** Lo que se le dice a alguien que lleva minutos mirando una barra. */
export function waitNotice(elapsedSeconds: number, expectedSeconds: number) {
  const clock = elapsedClock(elapsedSeconds);
  if (elapsedSeconds <= expectedSeconds) {
    // Debajo del minuto y medio decirlo "en minutos" redondea a cero y suena
    // a que no tarda nada: ahí la unidad honesta son los segundos.
    const budget = expectedSeconds < 90
      ? `${Math.round(expectedSeconds)} s`
      : `${Math.round(expectedSeconds / 60)} min`;
    return `${clock} · suele tardar unos ${budget}`;
  }
  return `${clock} · está tardando más de lo normal, pero sigue en marcha`;
}
