// Recordar los pares ya publicados, sin condicionar el guardado a la red.
function paresRepetidos(videos) {
  const vistos = new Map(), pares = new Map();
  for (const video of videos) {
    const clave = claveVideo(resolverOrigen(video));
    for (const previo of vistos.get(clave) || []) {
      const par = JSON.stringify([clave, ...[previo.id, video.id].sort()]);
      pares.set(par, [previo.titulo, video.titulo]);
    }
    if (!vistos.has(clave)) vistos.set(clave, []);
    vistos.get(clave).push(video);
  }
  return pares;
}

let conocidos = new Map();
if (typeof window !== "undefined") {
  fetch("../data/videos.json", { cache: "no-store" }).then(r => r.json())
    .then(data => { conocidos = paresRepetidos(data.videos); })
    .catch(() => { /* Si no hay conexión, basta con la lista del editor. */ });
}

CMS.registerEventListener({
  name: "preSave",
  handler: ({ entry }) => {
    if (entry.get("collection") === "articulos") {
      validarArticulos(entry.getIn(["data", "articulos"])?.toJS());
      return;
    }
    if (entry.get("collection") !== "videos") return;
    const videos = entry.getIn(["data", "videos"]);
    const lista = [];
    videos?.forEach(item => {
      const video = item.toJS();
      if (video.archivo && video.url?.trim()) {
        throw new Error(`«${video.titulo}» tiene archivo y enlace. Quita uno de los dos antes de guardar.`);
      }
      lista.push(video);
    });
    const pares = paresRepetidos(lista);
    const nuevos = [...pares].filter(([par]) => !conocidos.has(par));
    if (nuevos.length && typeof window !== "undefined") {
      const titulos = nuevos.map(([, [a, b]]) => `«${a}» y «${b}»`).join("\n");
      if (!window.confirm(`Estas entradas usan el mismo vídeo.\n\n${titulos}\n\n¿Quieres guardarlas igualmente? Pulsa Cancelar para revisar los enlaces.`)) {
        throw new Error("Guardado cancelado para revisar los vídeos repetidos.");
      }
    }
  }
});

if (typeof window !== "undefined") {
  CMS.registerEventListener({ name: "postSave", handler: ({ entry }) => {
    if (entry.get("collection") === "videos") conocidos = paresRepetidos(entry.getIn(["data", "videos"])?.toJS() || []);
  } });
}
