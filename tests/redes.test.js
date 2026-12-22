const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { registrarNovedades } = require("../scripts/novedades");
const { claveVideo, resolverOrigen } = require("../js/origen-video");
const { prepararVideos, contenidoVideo } = require("../scripts/videos");

function ejecutar(contexto, archivo) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", archivo), "utf8"), contexto);
}

test("el aviso del CMS distingue enlaces nuevos y repetidos sin bloquear entradas antiguas", async () => {
  const ficha = { fecha: "01/12/2026", imagen: "img/a.png" };
  const uno = { ...ficha, id: "uno", titulo: "Uno", url: "https://instagram.com/reel/ABC123/" };
  const dos = { ...ficha, id: "dos", titulo: "Dos", url: "https://www.instagram.com/p/ABC123/?igsh=abc" };
  const tres = { ...ficha, id: "tres", titulo: "Tres", url: "https://instagram.com/reel/XYZ/" };
  const eventos = {}, avisos = [];
  let aceptar = false;
  const contexto = vm.createContext({
    URL, window: { confirm: aviso => { avisos.push(aviso); return aceptar; } },
    fetch: async () => ({ json: async () => ({ videos: [uno, dos] }) }),
    CMS: { registerEventListener: e => eventos[e.name] = e.handler }
  });
  ejecutar(contexto, "js/origen-video.js");
  ejecutar(contexto, "js/validar-colecciones.js");
  ejecutar(contexto, "admin/validar-contenido.js");
  await new Promise(resolve => setImmediate(resolve));
  function guardar(videos) {
    const lista = videos.map(v => ({ toJS: () => v }));
    lista.toJS = () => videos;
    const entry = { get: () => "videos", getIn: () => lista };
    eventos.preSave({ entry });
    eventos.postSave({ entry });
  }
  guardar([tres, dos, uno]);
  assert.throws(() => guardar([]), /vacía/);
  assert.throws(() => guardar([uno]), /retirarían/);
  assert.equal(avisos.length, 0);
  const cambio = [{ ...tres, url: uno.url }, dos, uno];
  assert.throws(() => guardar(cambio), /cancelado/);
  assert.match(avisos[0], /Tres/);
  aceptar = true;
  guardar(cambio);
  guardar(cambio);
  assert.equal(avisos.length, 2);
});

test("el CMS protege programas, incluso con enlaces nuevos y sin conexión a Pages", () => {
  const anteriores = ["a","b","c"].map(id => ({
    titulo: id, fecha: "01/12/2026", link: "https://open.spotify.com/episode/" + id.repeat(22)
  }));
  const eventos = {};
  const contexto = vm.createContext({ URL, CMS: { registerEventListener: e => eventos[e.name] = e.handler } });
  ejecutar(contexto, "js/validar-colecciones.js");
  ejecutar(contexto, "admin/validar-contenido.js");
  const guardar = lista => eventos.preSave({ entry: {
    get: k => k === "collection" ? "programas" : JSON.stringify({ programas: anteriores }),
    getIn: () => ({ toJS: () => lista })
  } });
  assert.throws(() => guardar(undefined), /Falta/);
  assert.throws(() => guardar([]), /vacía/);
  assert.throws(() => guardar(anteriores.map(p => ({ ...p, link: p.link.replace("episode/", "episode/Z").slice(0, -1) }))), /retirarían/);
  guardar(anteriores.slice(1).map(p => ({ ...p, link: p.link + "?si=1" })));
});

test("variantes de YouTube y TikTok conservan su clave", () => {
  const clave = url => claveVideo(resolverOrigen({ url }));
  assert.equal(clave("https://youtu.be/12345678901"), clave("https://youtube.com/watch?v=12345678901"));
  assert.equal(clave("https://vm.tiktok.com/Abcd123/?extra=1"), clave("vm.tiktok.com/Abcd123"));
  assert.notEqual(clave("https://vm.tiktok.com/Abcd123"), clave("https://vm.tiktok.com/Abcd456"));
});

test("nuevo usa el primer registro, ignora el archivo previo y no se renueva al editar", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "noticias-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const publicar = (id, enlace, fecha) => {
    fs.writeFileSync(path.join(dir, "programas.json"), JSON.stringify({ programas: [{ link: enlace }] }));
    registrarNovedades(dir, [{ id: "anterior" }, { id }], [{ id }], fecha);
    return JSON.parse(fs.readFileSync(path.join(dir, "novedades.json")));
  };
  publicar("antiguo", "https://example.com/1", 1);
  const datos = publicar("hoy", "https://example.com/2?x", 2);
  assert.equal(datos["a:anterior"], null);
  assert.equal(datos["v:hoy"], 2);
  assert.equal(datos["a:hoy"], 2);
  assert.equal(datos["p:https://example.com/2"], 2);
  assert.deepEqual(publicar("hoy", "https://example.com/2?y", 3), datos);
});

test("los enlaces anterior y siguiente respetan los extremos y el orden del listado", () => {
  const videos = prepararVideos({ videos: ["a", "b", "c"].map(id => ({
    id, titulo: "Pieza " + id, imagen: "img/a.png", url: "https://instagram.com/reel/" + id, fecha: "01/12/2026"
  })) });
  const html = i => contenidoVideo(videos[i], null, {}, videos, i);
  assert.doesNotMatch(html(0), /rel="prev"/);
  assert.match(html(1), /rel="prev" href="\/videos\/a\/"/);
  assert.match(html(1), /rel="next" href="\/videos\/c\/"/);
  assert.doesNotMatch(html(2), /rel="next"/);
  assert.doesNotMatch(contenidoVideo(videos[0]), /video-pager/);
});
