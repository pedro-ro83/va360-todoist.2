// Router basado en hash. Rutas soportadas:
//   #/            -> { name: "home" }
//   #/task/<id>   -> { name: "taskDetail", params: { id } }

export function getRoute() {
  const hash = window.location.hash || "";
  const match = hash.match(/^#\/task\/(.+)$/);
  if (match) {
    return { name: "taskDetail", params: { id: decodeURIComponent(match[1]) } };
  }
  return { name: "home" };
}

export function navigate(hash) {
  if (window.location.hash === hash) {
    // Forzamos el evento para que los suscriptores re-pinten
    // aunque el hash no cambie.
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    window.location.hash = hash;
  }
}

export function onRouteChange(cb) {
  window.addEventListener("hashchange", () => cb(getRoute()));
}
