// Recordar los pares ya publicados para avisar solo de nuevos duplicados.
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

const referencias = new Map();
if (typeof window !== "undefined") {
  for (const tipo of ["videos", "programas"]) {
    fetch("../data/" + tipo + "-publicados.json", { cache: "no-store" })
      .then(r => r.json())
      .then(data => {
        validarColeccion(tipo, data[tipo]);
        if (!referencias.has(tipo)) referencias.set(tipo, data[tipo]);
      })
      .catch(() => { /* Si Pages tarda o falla, usar la versión original de Decap. */ });
  }
}

CMS.registerEventListener({
  name: "preSave",
  handler: ({ entry }) => {
    const tipo = entry.get("collection");
    if (tipo === "articulos") {
      validarArticulos(entry.getIn(["data", "articulos"])?.toJS());
      return;
    }
    if (tipo !== "videos" && tipo !== "programas") return;
    const lista = entry.getIn(["data", tipo])?.toJS();
    validarColeccion(tipo, lista);
    if (!lista.length) throw new Error("La lista quedaría vacía. Revisa el contenido antes de publicar.");
    let anterior = referencias.get(tipo);
    if (!anterior) {
      try {
        anterior = JSON.parse(entry.get("raw"))[tipo];
        validarColeccion(tipo, anterior);
      } catch {
        throw new Error("No se pudo comprobar la lista anterior. Espera unos segundos y vuelve a guardar.");
      }
    }
    comprobarRetiradas(tipo, anterior, lista);
    if (tipo === "programas") return;
    for (const video of lista) {
      if (video.archivo && video.url?.trim()) {
        throw new Error(`«${video.titulo}» tiene archivo y enlace. Quita uno de los dos antes de guardar.`);
      }
    }
    const conocidos = paresRepetidos(anterior);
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
    const tipo = entry.get("collection");
    if (tipo === "videos" || tipo === "programas") {
      const lista = entry.getIn(["data", tipo])?.toJS();
      if (lista?.length) referencias.set(tipo, lista);
    }
  } });
}
