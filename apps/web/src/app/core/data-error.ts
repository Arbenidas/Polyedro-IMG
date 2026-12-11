type DataError = {
  code?: unknown;
  message?: unknown;
  hint?: unknown;
};

export function dataErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (!error || typeof error !== "object") return fallback;

  const candidate = error as DataError;
  const message = typeof candidate.message === "string" ? candidate.message.trim() : "";
  if (!message) return fallback;
  const code = typeof candidate.code === "string" && candidate.code.trim() ? ` (${candidate.code})` : "";
  const hint = typeof candidate.hint === "string" && candidate.hint.trim() ? ` ${candidate.hint.trim()}` : "";
  return `${message}${code}.${hint}`.trim();
}
