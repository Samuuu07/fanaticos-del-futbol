function validarFecha(fecha) {
  const iso = String(fecha).split("/").reverse().join("-");
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(fecha) || !Number.isFinite(Date.parse(iso)) ||
      new Date(iso).toISOString().slice(0, 10) !== iso) {
    throw new Error("Revisa la fecha «" + fecha + "». Usa un día válido en formato DD/MM/AAAA.");
  }
}

// Se ejecuta tanto en Decap como antes de modificar la publicación de GitHub Pages.
function validarColeccion(tipo, lista) {
  const videos = tipo === "videos";
  const nombre = videos ? "vídeos" : "programas";
  if (!Array.isArray(lista)) throw new Error(`Falta la lista de ${nombre} o está dañada.`);
  const campos = videos ? ["id", "titulo", "fecha", "imagen"] : ["titulo", "fecha", "link"];
  const ids = new Set();
  lista.forEach((pieza, i) => {
    for (const campo of campos) {
      if (typeof pieza?.[campo] !== "string" || !pieza[campo].trim()) {
        throw new Error(`Falta «${campo}» en la pieza nº ${i + 1} de ${nombre}.`);
      }
    }
    validarFecha(pieza.fecha);
    if (!videos) {
      let url;
      try { url = new URL(pieza.link); } catch { /* Mostrar el mismo aviso. */ }
      if (!url || url.protocol !== "https:" || url.username || url.password ||
          (url.hostname === "open.spotify.com" && !/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?episode\/[a-zA-Z0-9]{22}\/?$/.test(url.pathname))) {
        throw new Error(`Revisa el enlace de «${pieza.titulo}». Usa un enlace HTTPS al episodio.`);
      }
    } else {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(pieza.id) || ids.has(pieza.id)) {
        throw new Error("Identificador de vídeo inválido o repetido: " + pieza.id);
      }
      ids.add(pieza.id);
    }
  });
}

function clavePrograma(link) {
  // El mismo episodio puede compartirse con parámetros de seguimiento distintos.
  const episodio = link.trim().match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?episode\/([a-z0-9]+)\/?(?:[?#]|$)/i);
  return episodio ? "spotify:" + episodio[1] : link.trim();
}

// Contar bajas reales, también cuando se añaden otras piezas en la misma edición.
function comprobarRetiradas(tipo, anteriores, actuales) {
  const videos = tipo === "videos";
  const nombre = videos ? "vídeos" : "programas";
  const clave = pieza => videos ? pieza.id : clavePrograma(pieza.link);
  if (!actuales.length && anteriores.length) {
    throw new Error(`La lista de ${nombre} quedaría vacía. Se conserva la publicación anterior.`);
  }
  const disponibles = new Map();
  for (const pieza of actuales) {
    const id = clave(pieza);
    disponibles.set(id, (disponibles.get(id) || 0) + 1);
  }
  let bajas = 0;
  for (const pieza of anteriores) {
    const id = clave(pieza);
    if (disponibles.get(id)) disponibles.set(id, disponibles.get(id) - 1);
    else bajas++;
  }
  if (bajas > 1) {
    throw new Error(`Se retirarían ${bajas} ${nombre}. Revisa la lista y retira solo una pieza cada vez.`);
  }
}

if (typeof module !== "undefined" && module.exports) module.exports = { validarFecha, validarColeccion, comprobarRetiradas };
