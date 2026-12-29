const test = require("node:test");
const assert = require("node:assert/strict");
const { resumenPortada, accesoReciente } = require("../js/portada");
const { episodioSpotify } = require("../js/radio");

const martes = new Date("2026-12-15T12:00:00Z");
function noticia(fecha) {
  return { id: "articulo", titulo: "Artículo", categoria: "Noticia", fecha };
}

test("titulares ordenados por fecha, sin adelantar noticias y con un máximo de tres", () => {
  const articulos = ["15/12/2026", "16/12/2026", "10/12/2026", "02/12/2026", "12/12/2026"].map(noticia);
  const { titulares } = resumenPortada(articulos, [], [], martes);
  assert.deepEqual(titulares.map(t => t.dias), [0, 3, 5]);
});

test("si se publica poco, se muestran las semanas con contenido y caduca la franja", () => {
  const articulos = ["01/12/2026", "18/11/2026", "17/11/2026"].map(noticia);
  const { titulares, semanas } = resumenPortada(articulos, [], [], martes);
  assert.equal(titulares.length, 0);
  assert.deepEqual(semanas.map(s => s.items[0].dias), [14, 27]);
  assert.deepEqual(resumenPortada([], [], [], martes), { titulares: [], semanas: [] });
});

test("la semana agrupa los tres formatos y cambia de día a medianoche en Madrid", () => {
  const radio = { fecha: "31/12/2026", link: "https://open.spotify.com/episode/123" };
  const video = { fecha: "26/12/2026", id: "entrevista" };
  const { semanas } = resumenPortada([noticia("01/01/2027")], [radio], [video], new Date("2026-12-31T23:15:00Z"));
  assert.equal(semanas.length, 1);
  assert.deepEqual(semanas[0].items.map(t => t.href), ["/articulos/articulo/", radio.link, "/videos/entrevista/"]);
});

test("los siete días incluyen el cambio de hora de otoño", () => {
  const { semanas } = resumenPortada([noticia("24/10/2026"), noticia("30/10/2026")], [], [], new Date("2026-10-30T12:00:00Z"));
  assert.deepEqual(semanas[0].items.map(t => t.dias), [0, 6]);
});

test("la cabecera destaca el formato más reciente y recupera sus enlaces al pasar siete días", () => {
  const cronica = { ...noticia("09/12/2026"), categoria: "Crónica" };
  const programa = { fecha: "11/12/2026", link: "https://open.spotify.com/episode/0gMoiQvlPtDRf8QNjXvKga" };
  const video = { fecha: "12/12/2026", id: "estreno" };
  const portada = (articulos, programas = [], videos = []) =>
    resumenPortada(articulos, programas, videos, martes).titulares;
  assert.equal(accesoReciente(portada([cronica])[0]).texto, "Leer la crónica");
  assert.equal(accesoReciente(portada([{ ...cronica, categoria: "Entrevistas" }])[0]).texto, "Leer la entrevista");
  assert.equal(accesoReciente(portada([cronica], [programa])[0]).icono, "headphones");
  const items = portada([cronica], [programa], [video, { ...video, fecha: "16/12/2026" }]);
  assert.deepEqual(items.map(p => p.href), ["/videos/estreno/", programa.link, "/articulos/articulo/"]);
  assert.equal(accesoReciente(items[0]).icono, "play");
  assert.equal(accesoReciente(portada([noticia("14/12/2026")], [programa])[0]).texto, "Leer la noticia");
  const anteriores = portada([{ ...cronica, fecha: "08/12/2026" }], [{ ...programa, fecha: "08/12/2026" }]);
  assert.equal(anteriores.length, 1);
  assert.equal(accesoReciente(anteriores[0]), null);
  assert.equal(accesoReciente(undefined), null);
});

test("el reproductor reconoce enlaces de episodios y deja intactos otros destinos", () => {
  const id = "0gMoiQvlPtDRf8QNjXvKga";
  for (const prefijo of ["", "intl-es/", "embed/"]) {
    assert.equal(episodioSpotify(`https://open.spotify.com/${prefijo}episode/${id}?si=xyz&utm_source=copy-link`), id);
  }
  for (const enlace of ["", undefined, "https://open.spotify.com/episode/", "https://open.spotify.com/show/" + id,
    "https://otro.example/episode/" + id, "https://open.spotify.com/episode/" + id + "/extra"]) {
    assert.equal(episodioSpotify(enlace), null);
  }
});
