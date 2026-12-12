/**
 * Cuando se acaba la cuota diaria de imágenes, la persona no ve topes ni números:
 * ve que el servicio está en mantenimiento y que vuelva más tarde.
 */
export const MAINTENANCE_MESSAGE = "El servicio de imágenes está en mantenimiento. Vuelve a intentarlo en unas horas.";

/** ¿Este error viene del tope diario (o de un mensaje guardado de antes que lo menciona)? */
export function isQuotaError(text: string | undefined | null): boolean {
  return !!text && /daily_limit|tope de hoy|tope diario|mantenimiento/i.test(text);
}
