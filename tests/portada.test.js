const test = require("node:test");
const assert = require("node:assert/strict");
const { resumenPortada } = require("../js/portada");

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
  assert.deepEqual(semanas[0].items.map(t => t.href), ["articulos/articulo.html", radio.link, "videos/entrevista.html"]);
});

test("los siete días incluyen el cambio de hora de otoño", () => {
  const { semanas } = resumenPortada([noticia("24/10/2026"), noticia("30/10/2026")], [], [], new Date("2026-10-30T12:00:00Z"));
  assert.deepEqual(semanas[0].items.map(t => t.dias), [0, 6]);
});
