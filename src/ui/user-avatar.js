// Componente avatar (circulo con 1-2 iniciales blancas sobre `avatarColor`)
// y helpers deterministicos. Pertenece a la capa UI; no toca storage.

const AVATAR_COLORS = [
  "#f87171", "#fb923c", "#fbbf24", "#a3e635",
  "#34d399", "#2dd4bf", "#60a5fa", "#818cf8",
  "#a78bfa", "#c084fc", "#f472b6", "#fb7185",
];

/**
 * Devuelve un HEX del pool determinado por un hash simple del nombre.
 * @param {string} name
 * @returns {string}
 */
export function deterministicColor(name) {
  const s = String(name || "");
  if (s.length === 0) return AVATAR_COLORS[0];
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

/**
 * Devuelve 1 o 2 iniciales en mayusculas.
 * @param {string} name
 */
export function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Crea el DOM del avatar.
 * @param {{ name?: string, avatarColor?: string } | null} user
 * @param {number} size  Diametro en pixels.
 */
export function createAvatar(user, size = 32) {
  const el = document.createElement("span");
  el.className = "avatar";
  el.style.width = size + "px";
  el.style.height = size + "px";
  el.style.fontSize = Math.max(10, Math.round(size * 0.42)) + "px";
  if (user && user.avatarColor) {
    el.style.background = user.avatarColor;
    el.textContent = initialsOf(user.name);
  } else {
    el.style.background = "#9ca3af";
    el.textContent = "?";
  }
  return el;
}
