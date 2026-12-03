// Shared helpers for dates. "2026-11-02T17:30:00Z" -> "02/11/2026" and "18:30" (Spain time)

export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}
