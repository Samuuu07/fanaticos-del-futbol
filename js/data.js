/* ============================================================
   FANÁTICOS DEL FÚTBOL — Carga de datos
   Lee la última generación válida de artículos y los programas
   editados desde Decap CMS y reconstruye ARTICULOS / PROGRAMAS con
   el mismo formato que usaba el resto del sitio.

   - El id de cada artículo viene fijo del JSON (campo "id"),
     nunca se recalcula desde el título: así un artículo ya
     publicado no cambia de URL si se edita el título después,
     y publicar dos artículos con títulos parecidos no puede
     "robarle" la URL a uno ya publicado.
   - articulos-publicados.json y programas-publicados.json se cargan y parsean de
     forma independiente: si uno de los dos está roto, el otro
     sigue funcionando en vez de tirar todo el sitio a la vez.
   ============================================================ */

const REDES = {
  instagram: "https://www.instagram.com/fanaticosdelfutbolll?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
  x: "https://x.com/FannaticosF",
  tiktok: "https://www.tiktok.com/@fanaticosdelfutbolll?_t=8rCnwKtU8vp&_r=1"
};

// null = todavía no se sabe / falló la carga (distinto de "cargado pero vacío": [])
window.ARTICULOS = null;
window.PROGRAMAS = null;
window.ARTICULOS_ERROR = false;
window.PROGRAMAS_ERROR = false;

// Quita negrita/cursiva/títulos de markdown para usar el texto en el
// resumen de la tarjeta (donde no se quiere ver **esto** literal).
function markdownATextoPlano(texto) {
  return String(texto || "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .trim();
}

// Encuadres de las fotografías anteriores al selector de punto focal del CMS.
// Una posición elegida en el editor tiene prioridad sobre el encuadre histórico.
const encuadresOriginales = {
  duraderrotaenelplantio: "center top",
  lasituaciondealexsancris: "center top",
  lameritocraciaenelmadrid: "center 25%",
  jesusaresounfutbolista: "center 4%",
  notasdelburgoscf: "center top",
  lahoradedaniceballos: "center 2%",
  opinionmbappe: "center 5%",
  problemasdelburgos: "center 5%",
  laligavspremier: "center 5%",
  juancruz: "center 5%"
};

function encuadreArticulo(articulo) {
  const nombre = String(articulo.imagen || "").split("/").pop().split(".")[0].toLowerCase();
  return articulo.imagen_pos || encuadresOriginales[nombre] || "center center";
}

async function cargarArticulos() {
  try {
    const res = await fetch("/data/articulos-publicados.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();

    const usados = new Set();
    window.ARTICULOS = data.articulos.filter(a => {
      if (!a?.id || usados.has(a.id)) return false;
      usados.add(a.id);
      return true;
    }).map(a => {
      const parrafos = (a.contenido || "")
        .split(/\n\s*\n/)
        .map(p => p.trim())
        .filter(Boolean);

      const primerParrafo = parrafos.find(p => !/^#{2,3}\s+/.test(p)) || parrafos[0] || "";
      let resumen = markdownATextoPlano(primerParrafo);
      if (resumen.length > 160) resumen = resumen.slice(0, 157).trim() + "...";

      return {
        id: a.id,
        titulo: a.titulo,
        fecha: a.fecha,
        imagen: a.imagen,
        imagen_pos: encuadreArticulo(a),
        imagen_pos_destacada: a.imagen_pos_destacada,
        resumen,
        categoria: a.categoria,
        autor: a.autor || "Manuel Cavia",
        parrafos
      };
    });
  } catch (err) {
    console.error("Error cargando data/articulos-publicados.json:", err);
    window.ARTICULOS = null;
    window.ARTICULOS_ERROR = true;
  } finally {
    document.dispatchEvent(new Event("articulosListos"));
  }
}

function fechaOrdenable(fecha) {
  return String(fecha || "").split("/").reverse().join("-");
}

async function cargarProgramas() {
  try {
    const res = await fetch("/data/programas-publicados.json", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    window.PROGRAMAS = data.programas
      .sort((a, b) => fechaOrdenable(b.fecha).localeCompare(fechaOrdenable(a.fecha)))
      .map(p => ({
        titulo: p.titulo,
        fecha: p.fecha,
        imagen: p.imagen || "img/whatsapp-image-2026-09-30-at-22.09.15.jpeg",
        imagen_pos: p.imagen_pos || "center 20%",
        link: p.link
      }));
  } catch (err) {
    console.error("Error cargando data/programas-publicados.json:", err);
    window.PROGRAMAS = null;
    window.PROGRAMAS_ERROR = true;
  } finally {
    document.dispatchEvent(new Event("programasListos"));
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const requests = [];
  const portada = document.querySelector("#indice-portada");
  if (portada) {
    const datos = JSON.parse(portada.textContent);
    window.ARTICULOS = datos.articulos;
    window.PROGRAMAS = datos.programas;
    window.NOVEDADES = datos.novedades;
  } else if (document.querySelector("[data-articles-grid]")) requests.push(cargarArticulos());
  if (!portada && document.querySelector("[data-programs-list]")) requests.push(cargarProgramas());
  Promise.allSettled(requests).then(() => document.dispatchEvent(new Event("datosListos")));
});
