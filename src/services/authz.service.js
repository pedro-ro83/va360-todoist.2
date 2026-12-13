// Servicio de permisos puro. No toca storage ni state directamente.
// Reglas:
// - project.ownerId == null se considera legacy y es visible para todos.
// - user.globalRole === "owner" es super-usuario (ve y edita todo).
// Los parametros user, project y task pueden ser null/undefined; se devuelve
// false en ese caso salvo donde el contrato indique lo contrario.

function memberOf(user, project) {
  if (!user || !project) return null;
  const members = project.members || [];
  return members.find(m => m.userId === user.id) || null;
}

export function canViewProject(user, project) {
  if (!project) return false;
  if (project.ownerId == null) return true;
  if (!user) return false;
  if (user.globalRole === "owner") return true;
  if (user.id === project.ownerId) return true;
  return !!memberOf(user, project);
}

export function canEditProject(user, project) {
  if (!user || !project) return false;
  if (user.globalRole === "owner") return true;
  if (user.id === project.ownerId) return true;
  const m = memberOf(user, project);
  return !!m && m.role === "admin";
}

export function canCreateTaskIn(user, project) {
  if (canEditProject(user, project)) return true;
  const m = memberOf(user, project);
  return !!m && (m.role === "admin" || m.role === "editor");
}

export function canEditTask(user, task, project) {
  if (canEditProject(user, project)) return true;
  if (!user || !task) return false;
  const m = memberOf(user, project);
  if (!m) return false;
  if (m.role !== "admin" && m.role !== "editor") return false;
  if (!task.assigneeId) return true;
  if (task.assigneeId === user.id) return true;
  if (task.createdBy === user.id) return true;
  return false;
}

export function canAssignTask(user, task, project) {
  if (canEditTask(user, task, project)) return true;
  if (!user || !task) return false;
  if (task.assigneeId) return false;
  const m = memberOf(user, project);
  return !!m && m.role !== "viewer";
}

export function visibleProjects(user, allProjects) {
  const list = allProjects || [];
  return list.filter(p => canViewProject(user, p));
}
