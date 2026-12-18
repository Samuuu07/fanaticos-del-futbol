import { dibujarTarjeta } from "./tarjeta-social.js";

const web = new URL("../../", import.meta.url);
const $ = selector => document.querySelector(selector);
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
let vertical = true;
let turno = 0;

// Cambiar el texto o la pieza puede dejar una descarga anterior en preparación.
function limpiar() {
  turno++;
  if (guardar.hasAttribute("href")) URL.revokeObjectURL(guardar.href);
  guardar.removeAttribute("href");
  enviar.hidden = visor.hidden = true;
  fichero = null;
}

async function generar() {
  limpiar();
  const id = turno;
  const titulo = texto.value.trim();
  $("#contador").textContent = texto.value.length + " / 240";
  $("#medidas").textContent = vertical ? "1080 × 1920 px" : "1200 × 630 px";
  $("#historia").setAttribute("aria-pressed", String(vertical));
  $("#horizontal").setAttribute("aria-pressed", String(!vertical));
  if (!actual) return;
  if (!titulo) {
    estado.textContent = "Escribe un texto para la imagen.";
    return;
  }
  estado.textContent = "Preparando imagen…";
  try {
    await Promise.all([foto.decode(), escudo.decode(), document.fonts.load("700 64px Oswald")]);
    if (id !== turno) return;
    dibujarTarjeta(visor, {
      texto: titulo,
      cita: titulo !== actual.titulo.trim(),
      video: tipo === "videos",
      categoria: tipo === "videos" ? actual.tipo || "Vídeo" : actual.categoria,
      fecha: actual.fecha,
      posicion: foto.style.objectPosition
    }, foto, escudo, vertical);
    visor.setAttribute("aria-label", titulo);
    visor.hidden = false;
    estado.textContent = "";
    const png = await new Promise(resolve => visor.toBlob(resolve, "image/png"));
    if (turno !== id) return;
    if (!png) throw Error();
    guardar.download = actual.id + (vertical ? "-historia.png" : "-horizontal.png");
    guardar.href = URL.createObjectURL(png);
    if (navigator.share && navigator.canShare && window.File) {
      fichero = new File([png], guardar.download, { type: png.type });
      enviar.hidden = !navigator.canShare({ files: [fichero] });
    }
  } catch {
    if (id !== turno) return;
    limpiar();
    estado.textContent = "No se pudo preparar la imagen. Revisa la foto o vuelve a intentarlo.";
  }
}

function seleccionar() {
  clearTimeout(retraso);
  actual = piezas[lista.selectedIndex];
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
  $("details").hidden = !contenido.textContent;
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
  actual = null;
  document.querySelectorAll("[data-tipo]").forEach(b =>
    b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo)));
  $("label[for=pieza]").textContent = tipo === "videos" ? "Vídeo" : "Artículo";
  lista.disabled = texto.disabled = copiar.disabled = $("#restaurar").disabled = true;
  lista.replaceChildren(new Option("Cargando…"));
  texto.value = contenido.textContent = $("#titulo").textContent = $("#meta").textContent = $("#contador").textContent = "";
  foto.removeAttribute("src");
  $("details").hidden = true;
  estado.textContent = "Cargando publicaciones…";
  try {
    const respuesta = await fetch(new URL("data/" + tipo + "-publicados.json", web), { cache: "no-store", signal });
    if (!respuesta.ok) throw Error();
    const datos = await respuesta.json();
    if (signal.aborted) return;
    piezas = datos[tipo].filter(p => p?.id && p.titulo && p.imagen);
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
$("#historia").onclick = () => { vertical = true; generar(); };
$("#horizontal").onclick = () => { vertical = false; generar(); };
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
  const enlace = new URL(tipo + "/" + actual.id + ".html", web).href;
  try {
    await navigator.clipboard.writeText(enlace);
    copiar.textContent = "Enlace copiado";
  } catch {
    window.prompt("Enlace de la publicación", enlace);
  }
};
window.addEventListener("pagehide", limpiar);
cargar("articulos");
