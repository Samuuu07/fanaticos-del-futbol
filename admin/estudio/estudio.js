import { dibujarTarjeta, medidas } from "./tarjeta-social.js";

const web = new URL("../../", import.meta.url);
const $ = selector => document.querySelector(selector);
$("#volver").addEventListener("click", () => window.frameElement.closest("dialog").close());
const lista = $("#pieza");
const foto = $("#foto");
const escudo = $("nav img");
const texto = $("#texto");
const contenido = $("article");
const visor = $("canvas");
const estado = $("[role=status]");
const guardar = $("#guardar");
const enviar = $("#compartir");
const copiar = $("#copiar");
let tipo, piezas, actual, fichero, solicitud, retraso;
let formato = "historia";
const tema = $("#tema");
const radio = "img/whatsapp-image-2026-09-30-at-22.09.15.jpeg";
const etiquetas = { articulos: "Artículo", videos: "Vídeo", programas: "Programa", semana: "Fanáticos en un minuto" };

async function publicaciones(nombre, signal) {
  const ruta = nombre === "novedades" ? nombre : nombre + "-publicados";
  const r = await fetch(new URL("data/" + ruta + ".json", web), { cache: "no-store", signal });
  if (!r.ok) throw Error();
  const datos = await r.json();
  if (nombre === "novedades") return datos;
  return datos[nombre].map((p, i) => nombre === "programas"
    ? { ...p, imagen: p.imagen || radio, categoria: "Vive! Radio", id: "programa-" + p.fecha.replaceAll("/", "-") + "-" + (i + 1) }
    : p);
}

async function semanas(signal) {
  const [a, p, v, registro] = await Promise.all(["articulos", "programas", "videos", "novedades"]
    .map(nombre => publicaciones(nombre, signal)));
  return resumenPortada(a, p, v, new Date(), registro).semanas.map(({ rango, items }) => {
    // Tres titulares, con un espacio por medio si los hay.
    const medio = item => item.externo ? "radio" : item.categoria ? "articulo" : "video";
    const variados = items.filter((item, i) => items.findIndex(x => medio(x) === medio(item)) === i);
    const destacados = [...variados, ...items.filter(x => !variados.includes(x))].slice(0, 3);
    const foto = destacados.find(x => medio(x) === "articulo") || destacados[0];
    return { titulo: "Fanáticos en un minuto", fecha: rango, id: "semana-" + items[0].iso,
      categoria: "La semana blanquinegra", imagen: foto.imagen, imagen_pos: foto.imagen_pos, destacados };
  });
}

function ajustar() {
  const [x, y] = (actual?.imagen_pos || "center center").split(" ");
  const porcentaje = valor => valor.endsWith("%") ? parseFloat(valor) :
    ["top", "left"].includes(valor) ? 0 : ["bottom", "right"].includes(valor) ? 100 : 50;
  $("#x").value = porcentaje(x);
  $("#y").value = porcentaje(y || "center");
  $("#zoom").value = 100;
}

function tematica() {
  if (tema.value !== "auto") return tema.value;
  if (tipo === "programas") return "radio";
  if (tipo === "videos") return "entrevista";
  if (texto.value.trim() !== actual.titulo.trim()) return "cita";
  return { "Opinión": "editorial", "Análisis": "blanquinegra" }[actual.categoria] || "clasica";
}

let turno = 0;

// Cambiar el texto o la pieza puede dejar una descarga anterior en preparación.
function limpiar() {
  turno++;
  if (guardar.hasAttribute("href")) URL.revokeObjectURL(guardar.href);
  guardar.removeAttribute("href");
  enviar.hidden = true;
  fichero = null;
}

async function generar() {
  limpiar();
  const id = turno;
  const titulo = texto.value.trim();
  $("#contador").textContent = texto.value.length + " / 240";
  $("#medidas").textContent = medidas[formato].join(" × ") + " px";
  document.querySelectorAll("[data-formato]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.formato === formato)));
  if (!actual) return;
  if (!titulo) {
    visor.hidden = true;
    estado.textContent = "Escribe un texto para la imagen.";
    return;
  }
  if (visor.hidden) estado.textContent = "Preparando imagen…";
  try {
    await Promise.all([foto.decode(), escudo.decode(), document.fonts.load("700 64px Oswald"), document.fonts.load("700 32px Inter")]);
    if (id !== turno) return;
    dibujarTarjeta(visor, {
      texto: titulo,
      cita: titulo !== actual.titulo.trim(),
      video: tipo === "videos",
      categoria: tipo === "videos" ? actual.tipo || "Vídeo" : actual.categoria,
      fecha: actual.fecha,
      tema: tematica(), manual: tema.value !== "auto",
      destacados: actual.destacados, zoom: +$("#zoom").value / 100,
      posicion: $("#x").value + "% " + $("#y").value + "%"
    }, foto, escudo, formato);
    visor.setAttribute("aria-label", titulo);
    visor.hidden = false;
    estado.textContent = "";
    const png = await new Promise(resolve => visor.toBlob(resolve, "image/png"));
    if (turno !== id) return;
    if (!png) throw Error();
    guardar.download = actual.id + "-" + formato + ".png";
    guardar.href = URL.createObjectURL(png);
    if (navigator.share && navigator.canShare && window.File) {
      fichero = new File([png], guardar.download, { type: png.type });
      enviar.hidden = !navigator.canShare({ files: [fichero] });
    }
  } catch {
    if (id !== turno) return;
    limpiar();
    visor.hidden = true;
    estado.textContent = "No se pudo preparar la imagen. Revisa la foto o vuelve a intentarlo.";
  }
}

function seleccionar() {
  clearTimeout(retraso);
  actual = piezas[lista.selectedIndex];
  ajustar();
  visor.hidden = true;
  const resumen = $("#resumen");
  resumen.hidden = !actual.destacados;
  resumen.replaceChildren(...(actual.destacados || []).map(p => {
    const li = document.createElement("li");
    li.textContent = p.tipo + " · " + p.titulo;
    return li;
  }));
  const video = tipo === "videos";
  $("#titulo").textContent = actual.titulo;
  $("#meta").textContent = [video ? actual.tipo || "Vídeo" : actual.categoria, actual.fecha].join(" · ");
  const ruta = new URL(actual.imagen.replace(/^\/+/, ""), web);
  if (ruta.href.startsWith(web.href)) foto.src = ruta.href;
  else foto.removeAttribute("src");
  foto.style.objectPosition = actual.imagen_pos || "center center";
  const fuente = video ? [actual.descripcion, actual.transcripcion].filter(Boolean).join("\n\n") : actual.contenido;
  contenido.textContent = (fuente || "").replace(/^#{1,6}\s+/gm, "").replace(/\*{1,3}/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
  contenido.scrollTop = 0;
  $("#frases").hidden = !contenido.textContent;
  texto.value = actual.titulo;
  lista.disabled = texto.disabled = copiar.disabled = $("#restaurar").disabled = false;
  copiar.textContent = "Copiar enlace";
  generar();
}

async function cargar(coleccion) {
  solicitud?.abort();
  solicitud = new AbortController();
  const { signal } = solicitud;
  clearTimeout(retraso);
  limpiar();
  tipo = coleccion;
  visor.hidden = $("#resumen").hidden = true;
  if (tipo === "semana") formato = "historia";
  tema.value = "auto";
  actual = null;
  document.querySelectorAll("[data-tipo]").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo)));
  $("label[for=pieza]").textContent = etiquetas[tipo];
  lista.disabled = texto.disabled = copiar.disabled = $("#restaurar").disabled = true;
  lista.replaceChildren(new Option("Cargando…"));
  texto.value = contenido.textContent = $("#titulo").textContent = $("#meta").textContent = $("#contador").textContent = "";
  foto.removeAttribute("src");
  $("#frases").hidden = true;
  estado.textContent = "Cargando publicaciones…";
  try {
    const datos = await (tipo === "semana" ? semanas(signal) : publicaciones(tipo, signal));
    if (signal.aborted) return;
    piezas = datos.filter(p => p?.id && p.titulo && p.imagen);
    if (!piezas.length) {
      lista.replaceChildren(new Option("Sin publicaciones"));
      estado.textContent = "Todavía no hay publicaciones con imagen en esta sección.";
      return;
    }
    lista.replaceChildren(...piezas.map(p => new Option(p.titulo + " · " + p.fecha, p.id)));
    seleccionar();
  } catch {
    if (signal.aborted) return;
    lista.replaceChildren(new Option("Sin datos"));
    estado.textContent = "No se pudo cargar el contenido. Pulsa de nuevo la sección para reintentar.";
  }
}

document.querySelectorAll("[data-tipo]").forEach(b => {
  b.onclick = () => cargar(b.dataset.tipo);
});
lista.onchange = seleccionar;
document.querySelectorAll("[data-formato]").forEach(b => {
  b.onclick = () => { formato = b.dataset.formato; generar(); };
});
tema.onchange = generar;
$("#centrar").onclick = () => { ajustar(); generar(); };
let frame;
function redibujar() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(generar);
}
for (const input of document.querySelectorAll("#encuadre input")) input.oninput = redibujar;
let arrastre;
visor.onpointerdown = e => {
  if (!actual) return;
  visor.setPointerCapture(e.pointerId);
  arrastre = { x: e.clientX, y: e.clientY, fx: +$("#x").value, fy: +$("#y").value };
};
visor.onlostpointercapture = () => { arrastre = null; };
visor.onpointermove = e => {
  if (!arrastre) return;
  const escala = visor.clientWidth / visor.width;
  const [dx, dy] = visor.dataset.margen.split(",").map(Number);
  if (dx > 1) $("#x").value = arrastre.fx - 100 * (e.clientX - arrastre.x) / (dx * escala);
  if (dy > 1) $("#y").value = arrastre.fy - 100 * (e.clientY - arrastre.y) / (dy * escala);
  redibujar();
};
$("#restaurar").onclick = () => { texto.value = actual.titulo; generar(); };
texto.oninput = generar;

document.addEventListener("selectionchange", () => {
  clearTimeout(retraso);
  const sel = getSelection();
  if (!sel || sel.isCollapsed || !contenido.contains(sel.anchorNode) || !contenido.contains(sel.focusNode)) return;
  const frase = sel.toString().trim().replace(/\s+/g, " ");
  if (frase.length > 240) {
    $("#contador").textContent = "Selecciona una frase más corta · " + frase.length + " / 240";
    return;
  }
  if (frase) retraso = setTimeout(() => { texto.value = frase; generar(); }, 110);
});
enviar.onclick = async () => {
  try {
    if (fichero) await navigator.share({ files: [fichero] });
  } catch (e) {
    if (e.name !== "AbortError") enviar.textContent = "Usa Descargar imagen";
  }
};
copiar.onclick = async () => {
  const enlace = new URL(tipo === "semana" ? "./#semana" : tipo === "programas" ? actual.link : tipo + "/" + actual.id + ".html", web).href;
  try {
    await navigator.clipboard.writeText(enlace);
    copiar.textContent = "Enlace copiado";
  } catch {
    window.prompt("Enlace de la publicación", enlace);
  }
};
window.addEventListener("pagehide", limpiar);
cargar("articulos");
