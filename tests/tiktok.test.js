const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { identificar, completarTikToks } = require("../scripts/tiktok");
const { prepararVideos, contenidoVideo } = require("../scripts/videos");
const urls = [
  "https://vm.tiktok.com/ZAABCD1/",
  "https://vt.tiktok.com/ZBBBCD2/",
  "https://www.tiktok.com/t/ZCCBCD3/?t=4"
];
const id = "7689287400102645013";
const salida = `https://www.tiktok.com/@equipo/video/${id}?lang=es`;
const video = url => ({ id: "prueba", titulo: "Prueba", imagen: "img/imagen.jpg", fecha: "16/12/2026", url });
const redirect = destino => new Response(null, { status: 302, headers: { location: destino } });

test("el CMS acepta vm, vt, /t/ y el enlace completo, y sigue rechazando datos no válidos", () => {
  let guardar;
  const contexto = vm.createContext({ URL, CMS: { registerEventListener: e => guardar = e.handler } });
  for (const script of ["js/origen-video.js", "js/validar-colecciones.js", "admin/validar-contenido.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", script), "utf8"), contexto);
  }
  const enviar = videos => guardar({
    entry: { get: k => k === "collection" ? "videos" : '{"videos":[]}', getIn: () => ({ toJS: () => videos }) }
  });
  enviar([...urls, salida, "vm.tiktok.com/ZAABCD1/"].map((url, i) => ({ ...video(url), id: "video-" + i })));
  assert.throws(() => enviar([video("https://vm.tiktok.com/")]));
  assert.throws(() => enviar([video("https://vm.tiktok.com.example/a12345")]));
  assert.throws(() => enviar([{ ...video(urls[0]), archivo: "videos/archivo.mp4" }]));
});

test("el generador extrae el ID como texto y valida cada salto de TikTok", async () => {
  const resolver = async u => redirect(u.hostname === "vm.tiktok.com" ? urls[1] : salida);
  assert.equal(await identificar(urls[0], resolver), id);
  for (const destino of ["https://example.com/@equipo/video/123456789012", "http://vt.tiktok.com/Z12345/",
    urls[0], "https://www.tiktok.com/@equipo"]) {
    let llamadas = 0;
    await assert.rejects(identificar(urls[0], async () => {
      llamadas++;
      return redirect(destino);
    }));
    assert.equal(llamadas, 1);
  }
});

test("si falla TikTok se conserva el enlace y al recuperarse se guarda el ID sin más peticiones", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "reels-cache-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const cache = path.join(dir, "enlaces.json");
  const preparar = () => prepararVideos({ videos: [video(urls[0]), { ...video(salida), id: "completo" }] });
  const sinRed = preparar();
  await completarTikToks(sinRed, cache, async () => { throw Error("sin red"); });
  assert.ok(contenidoVideo(sinRed[0]).includes(urls[0]));
  assert.ok(!contenidoVideo(sinRed[0]).includes("player/v1/"));
  assert.ok(contenidoVideo(sinRed[1]).includes("player/v1/" + id));

  const recuperado = preparar();
  await completarTikToks(recuperado, cache, async () => redirect(salida));
  assert.ok(contenidoVideo(recuperado[0]).includes("player/v1/" + id));
  let peticiones = 0;
  const otra = preparar();
  await completarTikToks(otra, cache, async () => { peticiones++; });
  assert.equal(peticiones, 0);
  assert.equal(otra[0].tiktokId, id);
});

test("TikTok permite pulsar play antes de emitir señales y recupera la portada si falla", () => {
  function iniciar() {
    const portada = { hidden: false };
    const eventos = {};
    const marco = {
      contentWindow: {}, hidden: false,
      addEventListener(tipo, fn) { eventos[tipo] = fn; },
      remove() { this.retirado = true; }
    };
    const plantilla = { content: { querySelector: () => ({ cloneNode: () => marco }) } };
    const caja = { querySelector: selector => selector === "template" ? plantilla : portada, append() {} };
    let recibir, espera;
    const contexto = vm.createContext({
      document: { addEventListener() {}, querySelector: selector => selector === ".video-tiktok" ? caja : null },
      window: { addEventListener: (_, fn) => recibir = fn, removeEventListener() {} },
      setTimeout: fn => espera = fn, clearTimeout: () => espera = null
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/main.js"), "utf8"), contexto);
    contexto.initTikTok();
    const emitir = (type, extras) => recibir({
      origin: "https://www.tiktok.com", source: marco.contentWindow, data: { type }, ...extras
    });
    return { emitir, agotarPlazo: () => espera?.(), eventos, portada, marco };
  }
  const { emitir, agotarPlazo, eventos, portada, marco } = iniciar();
  assert.ok(!marco.hidden && portada.hidden);
  eventos.load();
  agotarPlazo();
  assert.ok(!marco.retirado && portada.hidden);
  emitir("onPlayerReady");
  emitir("onPlayerError", { origin: "https://example.org" });
  emitir("onPlayerError", { source: {} });
  assert.ok(!marco.retirado && portada.hidden);
  emitir("onPlayerError");
  assert.ok(marco.retirado && !portada.hidden);

  const bloqueado = iniciar();
  bloqueado.agotarPlazo();
  assert.ok(bloqueado.marco.retirado && !bloqueado.portada.hidden);
  const fallo = iniciar();
  fallo.eventos.error();
  assert.ok(fallo.marco.retirado && !fallo.portada.hidden);
});
