// Ejecutar con node --test. Cada prueba genera la web en su propio directorio.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { spawnSync } = require("node:child_process");

const articulo = {
  id: "primero", titulo: "La crónica", fecha: "01/12/2026", categoria: "Crónica",
  imagen: "img/partido.jpg", contenido: "## Entradilla\n\nPrimer párrafo."
};
const otros = ["segundo", "tercero"].map(id => ({ ...articulo, id }));
const video = {
  id: "entrevista", titulo: "Entrevista", tipo: "Entrevista", imagen: articulo.imagen,
  fecha: articulo.fecha, url: "https://youtu.be/12345678901", articulo: articulo.id
};

function sitio(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fanaticos-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const ruta = nombre => path.join(dir, nombre);
  for (const nombre of ["scripts", "js", "index.html", "videos/index.html", "articulos/index.html", "programas/index.html"]) {
    fs.cpSync(path.join(__dirname, "..", nombre), ruta(nombre), { recursive: true });
  }
  fs.mkdirSync(ruta("data"));
  fs.mkdirSync(ruta("img"));
  fs.writeFileSync(ruta("img/partido.jpg"), "foto de prueba");
  const guardar = (nombre, datos) => fs.writeFileSync(ruta(nombre), JSON.stringify(datos));
  const leer = nombre => fs.readFileSync(ruta(nombre), "utf8");
  function generar(...args) {
    const r = spawnSync(process.execPath, ["scripts/generar-articulos.js", ...args], { cwd: dir, encoding: "utf8" });
    if (r.status !== 0) throw new Error(r.stderr || String(r.error));
  }
  guardar("data/articulos.json", { articulos: [articulo, ...otros] });
  guardar("data/videos.json", { videos: [] });
  guardar("data/programas.json", { programas: [] });
  guardar("data/programas-publicados.json", { programas: [] });
  generar();
  return { ruta, guardar, leer, generar };
}

function esquemaDe(html) {
  return JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
}

test("la portada identifica la marca, el logo y sus perfiles tras regenerar", t => {
  const { leer, generar } = sitio(t);
  const primera = leer("index.html");
  generar();
  const html = leer("index.html");
  assert.equal(primera, html);
  const grafo = esquemaDe(html)["@graph"];
  const web = grafo.find(d => d["@type"] === "WebSite");
  const marca = grafo.find(d => d["@type"] === "Organization");
  assert.equal(web.publisher["@id"], marca["@id"]);
  assert.equal(marca.name, "Fanáticos del Fútbol");
  assert.equal(web.name, marca.name);
  assert.equal(web.url, marca.url);
  assert.equal(marca.sameAs.length, 3);
  for (const perfil of marca.sameAs) {
    assert.ok(html.includes('href="' + perfil));
    assert.equal(new URL(perfil).search, "");
  }
  const iconos = Array.from(html.matchAll(/<link rel="(?:apple-touch-icon|icon)"[^>]*href="([^"]+)"/g), m => m[1]);
  assert.ok(iconos.includes(new URL(marca.logo).pathname));
  assert.ok(iconos.includes("/img/apple-touch-icon.png"));
  for (const src of iconos) assert.ok(fs.existsSync(path.join(__dirname, "..", src)), src);
});

test("la descripción opcional es segura, mantiene la fecha editorial y admite la entradilla", t => {
  const { leer, guardar, generar } = sitio(t);
  const ficha = () => leer("articulos/primero/index.html");
  const original = esquemaDe(ficha());
  assert.equal(original.description, "Primer párrafo.");
  guardar("data/articulos.json", { articulos: [
    { ...articulo, descripcion: "" },
    { ...otros[0], descripcion: "   " },
    { ...otros[1], descripcion: null }
  ] });
  generar();
  for (const { id } of [articulo, ...otros]) {
    const pagina = leer("articulos/" + id + "/index.html");
    assert.equal(esquemaDe(pagina).description, original.description);
    assert.match(pagina, /name="description" content="Primer párrafo\."/);
    assert.match(pagina, /property="og:description" content="Primer párrafo\."/);
  }
  const descripcion = 'Crónica "de prueba" & </script>';
  guardar("data/articulos.json", { articulos: [{ ...articulo, descripcion }, ...otros] });
  generar();
  const html = ficha();
  assert.equal(esquemaDe(html).description, descripcion);
  assert.equal(esquemaDe(html).dateModified, original.dateModified);
  assert.match(html, /name="description" content="Crónica &quot;de prueba&quot; &amp; &lt;\/script&gt;"/);
  assert.match(html, /<p>Primer párrafo\.<\/p>/);
});

test("el dominio de Pages coincide con los enlaces generados al publicar contenido nuevo", t => {
  const raiz = nombre => fs.readFileSync(path.join(__dirname, "..", nombre), "utf8");
  const base = "https://" + raiz("CNAME").trim() + "/";
  assert.ok(raiz("robots.txt").includes("Sitemap: " + base + "sitemap.xml"));
  assert.ok(raiz("404.html").includes('<base href="/">'));
  assert.ok(fs.existsSync(path.join(__dirname, "..", "favicon.ico")));

  const { guardar, leer, generar } = sitio(t);
  guardar("data/videos.json", { videos: [video] });
  const episodio = "https://open.spotify.com/episode/1SXFnN40mtQrenixpevoxf";
  guardar("data/programas.json", { programas: [{ titulo: "Radio", fecha: articulo.fecha, link: episodio }] });
  generar();
  const sitemap = leer("sitemap.xml");
  const rss = leer("feed.xml");
  assert.ok(rss.includes(`<atom:link href="${base}feed.xml"`));
  assert.ok(rss.includes(`<link>${episodio}</link>`));
  for (const ruta of ["", "articulos/", "videos/", "programas/", "articulos/primero/", "videos/entrevista/"]) {
    const url = base + ruta;
    const html = leer(ruta + "index.html");
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), ruta);
    assert.ok(html.includes(`rel="canonical" href="${url}"`), ruta);
    assert.match(html, /<link rel="icon"[^>]* href="\/favicon\.ico">/, ruta);
    assert.ok(html.includes(`property="og:url" content="${url}"`), ruta);
    assert.ok(html.includes(`property="og:image" content="${base}img/`), ruta);
    assert.doesNotMatch(html, /href="[^"]*\.html(?:[?#"])/);
    if (!ruta) continue;
    const anterior = ruta.slice(0, -1) + ".html";
    const redireccion = leer(anterior);
    assert.ok(redireccion.includes(`rel="canonical" href="${url}"`), anterior);
    assert.ok(redireccion.includes(`content="0;url=/${ruta}"`), anterior);
    assert.ok(redireccion.includes('src="/js/redireccion.js"'), anterior);
    if (ruta.split("/").length !== 3) continue;
    const ficha = esquemaDe(html);
    assert.equal(ficha.url, url);
    assert.equal(ficha.publisher.url, base);
    assert.equal((ficha.image || ficha.thumbnailUrl)[0], base + articulo.imagen);
    assert.ok(rss.includes(`<link>${url}</link>`), ruta);
    assert.ok(rss.includes(`<guid>${base}${anterior}</guid>`), ruta);
  }
});

test("los enlaces antiguos conservan los filtros y el ancla en el dominio actual", () => {
  const codigo = fs.readFileSync(path.join(__dirname, "../js/redireccion.js"), "utf8");
  let destino;
  vm.runInNewContext(codigo, {
    URL,
    document: { querySelector: () => ({ href: "https://fanaticosdelfutbol.es/videos/" }) },
    location: { search: "?q=lama&vista=cuadricula", hash: "#contenido", replace: url => destino = url }
  });
  assert.equal(destino, "/videos/?q=lama&vista=cuadricula#contenido");
});

test("una colección incompleta o duplicada conserva toda la publicación anterior", t => {
  const { ruta, guardar, leer, generar } = sitio(t);
  const salidas = ["index.html", "videos/index.html", "sitemap.xml", "data/articulos-publicados.json",
    ...[articulo, ...otros].map(a => "articulos/" + a.id + "/index.html")];
  const original = salidas.map(leer);
  for (const articulos of [undefined, null, {}, [], [null], [articulo], [articulo, articulo, ...otros],
    [{ ...articulo, id: "ID erróneo" }, ...otros], [{ ...articulo, contenido: "" }, ...otros]]) {
    guardar("data/articulos.json", { articulos });
    assert.throws(() => generar(), /artículo|Identificador/);
    assert.deepEqual(salidas.map(leer), original);
  }
  fs.writeFileSync(ruta("data/articulos.json"), '{"articulos":[');
  assert.throws(() => generar(), /SyntaxError/);
  assert.deepEqual(salidas.map(leer), original);
});

test("un artículo y el primer vídeo aparecen en las páginas y el sitemap, y se pueden retirar", t => {
  const { guardar, leer, ruta, generar } = sitio(t);
  const nuevo = { ...articulo, id: "nuevo", imagen_lado: "izquierda", titulo: "A & B" };
  guardar("data/articulos.json", { articulos: [nuevo, articulo, ...otros] });
  guardar("data/videos.json", { videos: [video] });
  generar();
  assert.match(leer("articulos/nuevo/index.html"), /A &amp; B/);
  assert.match(leer("articulos/nuevo/index.html"), /photo-left/);
  assert.match(leer("articulos/nuevo/index.html"), /data-category="Crónica"/);
  assert.match(leer("index.html"), /src="js\/radio.js"/);
  assert.equal(JSON.parse(leer("data/articulos-publicados.json")).articulos[0].id, nuevo.id);
  assert.match(leer("videos/entrevista/index.html"), /articulos\/primero\//);
  const indice = leer("index.html").match(/id="videos-semana">([^<]+)<\/script>/);
  assert.deepEqual(JSON.parse(indice[1]), [{ id: video.id, titulo: video.titulo, fecha: video.fecha, formatoEditorial: video.tipo }]);
  for (const archivo of ["index.html", "videos/index.html", "sitemap.xml"]) {
    assert.match(leer(archivo), /videos\/entrevista\//);
  }
  guardar("data/articulos.json", { articulos: [articulo, ...otros] });
  guardar("data/videos.json", { videos: [] });
  assert.throws(() => generar(), /vacía/);
  generar("--permitir-borrado-videos");
  assert.ok(!fs.existsSync(ruta("articulos/nuevo.html")));
  assert.ok(!fs.existsSync(ruta("videos/entrevista.html")));
  assert.ok(!fs.existsSync(ruta("articulos/nuevo/index.html")));
  assert.ok(!fs.existsSync(ruta("videos/entrevista/index.html")));
  assert.doesNotMatch(leer("sitemap.xml"), /entrevista\/|nuevo\//);
  assert.doesNotMatch(leer("index.html"), /videos-semana|entrevista\//);
  assert.match(leer("videos/index.html"), /Todavía no hay vídeos/);
});

test("los Reels usan la ficha propia y conviven con entradas de Instagram, TikTok y MP4", t => {
  const { guardar, leer, generar } = sitio(t);
  const reel = {
    ...video, id: "reel", titulo: "Rueda & entrevista", url: "https://www.instagram.com/reel/ABC_123-45/?igsh=abc",
    imagen_pos: "20% 11%", transcripcion: "Texto <original>"
  };
  guardar("data/videos.json", { videos: [
    reel,
    { ...video, id: "tiktok", url: "https://www.tiktok.com/@equipo/video/1234567890" },
    { ...video, id: "post", url: "https://www.instagram.com/p/ABC_123-45/" },
    { ...video, id: "local", url: "", archivo: "media/videos/partido.mp4" }
  ] });
  generar();
  const pagina = leer("videos/reel/index.html");
  assert.equal(esquemaDe(pagina).transcript, reel.transcripcion);
  assert.equal(esquemaDe(pagina).sameAs, "https://www.instagram.com/reel/ABC_123-45/");
  assert.match(pagina, /class="reel-feature"[\s\S]+<h1>Rueda &amp; entrevista<\/h1>[\s\S]+class="reel-stage"/);
  assert.match(pagina, /href="https:\/\/www.instagram.com\/reel\/ABC_123-45\/"/);
  assert.match(pagina, /Rueda &amp; entrevista/);
  assert.match(pagina, /--card-focus:20% 11%/);
  assert.match(pagina, /Texto &lt;original&gt;/);
  assert.match(pagina, /articulos\/primero\//);
  assert.doesNotMatch(pagina, /reel\/ABC_123-45\/\?|reel-dialog/);
  assert.match(pagina, /instagram\.com\/embed\.js/);
  assert.match(leer("videos/post/index.html"), /instagram.com\/embed.js/);
  assert.match(leer("videos/tiktok/index.html"), /class="reel-feature"[\s\S]*class="reel-stage"[\s\S]*Ver en TikTok/);
  assert.match(leer("videos/tiktok/index.html"), /tiktok.com\/player\/v1\/1234567890/);
  assert.match(leer("videos/local/index.html"), /<video src="\/media\/videos\/partido\.mp4"/);
  const indice = JSON.parse(leer("index.html").match(/id="videos-semana">([^<]+)<\/script>/)[1]);
  assert.deepEqual(indice.map(v => v.id), ["reel", "tiktok", "post", "local"]);
});

test("la portada lee solo artículos publicados y los programas se actualizan por separado", async t => {
  const { guardar, leer, generar } = sitio(t);
  const programa = { titulo: "Programa nuevo", fecha: articulo.fecha, link: "https://open.spotify.com/episode/1SXFnN40mtQrenixpevoxf" };
  guardar("data/programas.json", { programas: [programa] });
  generar();
  guardar("data/programas.json", {});
  guardar("data/articulos.json", {});
  const contexto = {
    window: {}, Event, document: { addEventListener() {}, dispatchEvent() {} },
    fetch: async nombre => ({ ok: true, json: async () => JSON.parse(leer(nombre)) })
  };
  vm.runInNewContext(leer("js/data.js"), contexto);
  await Promise.all([contexto.cargarArticulos(), contexto.cargarProgramas()]);
  assert.equal(contexto.window.ARTICULOS.length, 3);
  assert.equal(contexto.window.PROGRAMAS[0].link, programa.link);
});

for (const tipo of ["videos", "programas"]) {
  test(tipo + ": un JSON dañado, vacío o recortado no modifica ninguna salida", t => {
    const { guardar, leer, generar, ruta } = sitio(t);
    const piezas = ["uno", "dos", "tres"].map(id => tipo === "videos"
      ? { ...video, id } : { titulo: id, fecha: articulo.fecha, link: "https://example.com/" + id });
    const archivo = "data/" + tipo + ".json";
    guardar(archivo, { [tipo]: piezas });
    generar();
    const salidas = ["index.html", "videos/index.html", "sitemap.xml", "data/novedades.json",
      "data/articulos-publicados.json", "data/programas-publicados.json", "data/videos-publicados.json",
      ...fs.readdirSync(ruta("videos"), { recursive: true }).filter(f => f.endsWith(".html")).map(f => "videos/" + f)];
    const original = salidas.map(leer);
    const permiso = "--permitir-borrado-" + tipo;
    for (const lista of [undefined, null, {}, [null], [{ titulo: "Faltan campos" }]]) {
      guardar(archivo, { [tipo]: lista });
      assert.throws(() => generar(permiso), /Falta/);
      assert.deepEqual(salidas.map(leer), original);
    }
    fs.writeFileSync(ruta(archivo), '{"lista":[');
    assert.throws(() => generar(), /SyntaxError/);
    assert.deepEqual(salidas.map(leer), original);
    for (const lista of [[], piezas.slice(0, 1)]) {
      guardar(archivo, { [tipo]: lista });
      assert.throws(() => generar(), /vacía|retirarían/);
      assert.deepEqual(salidas.map(leer), original);
    }
    const editadas = piezas.slice(1).reverse();
    editadas[0].titulo = "Corregido";
    guardar(archivo, { [tipo]: editadas });
    generar();
    assert.deepEqual(JSON.parse(leer("data/" + tipo + "-publicados.json"))[tipo], editadas);
    guardar(archivo, { [tipo]: [] });
    generar(permiso);
    assert.deepEqual(JSON.parse(leer("data/" + tipo + "-publicados.json"))[tipo], []);
  });
}


test("la falta de una foto no reemplaza los listados, el RSS ni el sitemap", t => {
  const { guardar, leer, generar } = sitio(t);
  const archivos = ["index.html","articulos/index.html","programas/index.html","feed.xml","sitemap.xml","data/ediciones.json"];
  const previos = archivos.map(leer);
  guardar("data/videos.json", {videos:[{...video, imagen:"img/ausente.png"}]});
  assert.throws(() => generar(), /Falta la imagen/);
  assert.deepEqual(archivos.map(leer),previos);
});
