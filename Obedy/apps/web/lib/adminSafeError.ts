/**
 * Безопасные сообщения об ошибках для админки: не показывать stack trace и технический текст.
 */

/** В UI админки показывать «Чебаркуль» вместо «Main City». */
export function displayCityName(name: string): string {
  return name === "Main City" ? "Чебаркуль" : name;
}

export function safeErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const m = (err as Error).message ?? "";
  if (m.length > 120 || m.includes("\n") || m.includes(" at ")) return fallback;
  return m;
}
