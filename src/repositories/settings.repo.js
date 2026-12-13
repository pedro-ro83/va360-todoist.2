// Repositorio de ajustes de la app (proyecto seleccionado, filtro, usuario
// actual). Expone `getSettings` y `patchSettings`.

import { read, write } from "../infra/local-storage.js";
import {
  STORAGE_KEYS,
  DEFAULT_FILTER,
  DEFAULT_SELECTED_PROJECT,
} from "../domain/constants.js";

function defaults() {
  return {
    selectedProjectId: DEFAULT_SELECTED_PROJECT,
    filter: DEFAULT_FILTER,
    currentUserId: null,
  };
}

/**
 * Devuelve el objeto de settings actual, con defaults rellenos si faltan.
 * @returns {Promise<import("../domain/types.js").Settings>}
 */
export async function getSettings() {
  const stored = read(STORAGE_KEYS.SETTINGS, null);
  if (!stored || typeof stored !== "object") return defaults();
  return { ...defaults(), ...stored };
}

/**
 * Hace merge superficial de `patch` sobre los settings persistidos.
 * @param {Partial<import("../domain/types.js").Settings>} patch
 * @returns {Promise<import("../domain/types.js").Settings>}
 */
export async function patchSettings(patch) {
  const current = await getSettings();
  const next = { ...current, ...patch };
  write(STORAGE_KEYS.SETTINGS, next);
  return next;
}
