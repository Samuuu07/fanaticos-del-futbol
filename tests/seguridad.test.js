const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { proteccion } = require("../scripts/seguridad");
const { conectarSpotify } = require("../js/radio");

const raiz = path.resolve(__dirname, "..");
const leer = ruta => fs.readFileSync(path.join(raiz, ruta), "utf8");

test("cada página aplica la política antes del primer recurso y bloquea scripts en línea", () => {
  for (const dir of ["", "articulos", "videos", "programas", "admin"]) {
    for (const nombre of fs.readdirSync(path.join(raiz, dir), { recursive: Boolean(dir) }).filter(f => f.endsWith(".html"))) {
      const ruta = path.join(dir, nombre);
      const html = leer(ruta);
      const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
      assert.ok(meta && meta.index < html.search(/<(?:script|link|base)\b/), ruta);
      const reglas = Object.fromEntries(meta[1].split("; ").map(s => {
        const [clave, ...valores] = s.split(" ");
        return [clave, valores];
      }));
      assert.deepEqual(reglas["default-src"], ["'none'"], ruta);
      assert.deepEqual(reglas["object-src"], ["'none'"], ruta);
      assert.ok(reglas["script-src"]?.length, ruta);
      assert.doesNotMatch(reglas["script-src"].join(" "), /unsafe-|\*|data:|blob:/, ruta);
      assert.match(html, /<meta name="referrer" content="(strict-origin-when-cross-origin|no-referrer)">/, ruta);
      for (const [etiqueta, atributos] of html.matchAll(/<script\b([^>]*)>/g)) {
        if (/type="application\/(?:ld\+)?json"/.test(atributos)) continue;
        const src = atributos.match(/\bsrc="([^"]+)"/)?.[1];
        assert.ok(src, ruta + " " + etiqueta);
        const url = new URL(src, "https://local.test/");
        if (url.origin === "https://local.test") continue;
        assert.ok(reglas["script-src"].includes(url.href), ruta);
        if (url.href === "https://www.instagram.com/embed.js" && dir === "videos") continue;
        assert.match(atributos, /integrity="sha384-[a-zA-Z0-9+/]{64}"/, ruta);
        assert.match(atributos, /crossorigin="anonymous"/, ruta);
      }
    }
  }
});

test("cada ficha permite solo el reproductor correspondiente", () => {
  for (const [origen, marco] of [
    ["youtube", "https://www.youtube-nocookie.com"], ["tiktok", "https://www.tiktok.com"],
    ["instagram", "https://www.instagram.com"], ["archivo", "'none'"], [undefined, "'none'"]
  ]) {
    const meta = proteccion("detalle", origen);
    assert.equal(meta.match(/frame-src ([^;]+)/)[1], marco);
    assert.equal(meta.includes("instagram.com/embed.js"), origen === "instagram");
    assert.equal(meta.includes("media-src 'self'"), origen === "archivo");
  }
});

test("la radio comprueba el origen y la ventana del episodio y desconecta al cerrar", t => {
  const enviados = [], recibidos = [];
  const marco = { contentWindow: { postMessage: (mensaje, origen) => enviados.push([mensaje.command, origen]) } };
  const origen = "https://open.spotify.com";
  global.window = new EventTarget();
  t.after(() => { delete global.window; });
  const control = conectarSpotify(marco, () => recibidos.push("listo"), data => recibidos.push(data));
  function emitir(origin, source, type) {
    window.dispatchEvent(Object.assign(new Event("message"), { origin, source, data: { type, payload: "estado" } }));
  }
  emitir("https://example.org", marco.contentWindow, "ready");
  emitir(origen, {}, "playback_update");
  assert.deepEqual(recibidos, []);
  emitir(origen, marco.contentWindow, "ready");
  emitir(origen, marco.contentWindow, "playback_update");
  control.pause();
  control.destroy();
  emitir(origen, marco.contentWindow, "ready");
  assert.deepEqual(recibidos, ["listo", "estado"]);
  assert.deepEqual(enviados, [["load_complete_ack", origen], ["play", origen], ["pause", origen]]);
});
