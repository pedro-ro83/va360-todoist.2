export const SOON_DAYS = 3;

export function uid() {
  return "id_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + "T00:00:00");
  return Math.round((d - today) / (1000 * 60 * 60 * 24));
}

export function formatDeadline(dateStr) {
  const days = daysUntil(dateStr);
  if (days === null) return "";
  if (days === 0) return "Hoy";
  if (days === 1) return "Manana";
  if (days === -1) return "Ayer";
  if (days < 0) return `Hace ${Math.abs(days)} dias`;
  if (days < 7) return `En ${days} dias`;
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
}

export function priorityLabel(p) {
  return p === "high" ? "Alta" : p === "med" ? "Media" : "Baja";
}
