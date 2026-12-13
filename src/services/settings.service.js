// Servicio de ajustes de UI (proyecto seleccionado y filtro). Pequeno pero
// lo mantenemos aqui para que la UI no toque settings.repo.js directamente.

import * as settingsRepo from "../repositories/settings.repo.js";

export async function getSettings() {
  return settingsRepo.getSettings();
}

/** @param {string} id */
export async function selectProject(id) {
  return settingsRepo.patchSettings({ selectedProjectId: id });
}

/** @param {"all"|"pending"|"done"|"soon"} filter */
export async function setFilter(filter) {
  return settingsRepo.patchSettings({ filter });
}
