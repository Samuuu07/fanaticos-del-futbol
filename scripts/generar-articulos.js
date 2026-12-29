#!/usr/bin/env node
/* ============================================================
   FANÁTICOS DEL FÚTBOL — Generador de contenido estático
   ------------------------------------------------------------
   Lee artículos, vídeos y programas de data/ y genera:
     - articulos/<id>/index.html   (uno por artículo, con Open Graph
       reales, diseño idéntico a la web, sin depender de JS
       para pintar el contenido)
     - videos/<id>/index.html       y tarjetas en index.html y videos/index.html
     - data/*-publicados.json (últimas colecciones válidas para la web)
     - sitemap.xml            (páginas fijas, artículos y vídeos)

   Se ejecuta automáticamente desde GitHub Actions cada vez que
   cambia uno de los tres JSON. El "id" de cada artículo (campo
   fijo, ya validado por el CMS) es la única fuente de verdad
   para la URL — nunca se recalcula desde el título aquí.
   ============================================================ */

const fs = require("fs");
const { escapeHtml } = require("./html");
const { validarArticulos } = require("../js/validar-articulos");
const { validarFecha, validarColeccion, comprobarRetiradas } = require("../js/validar-colecciones");
const { prepararMiniaturas, fuentes } = require("./miniaturas");
const { sitio, rutaPublica, recientes, recomendaciones, cambios, esquema, listado, rss, iconos } = require("./editorial");
const { prepararVideos, contenidoVideo } = require("./videos");
const { completarTikToks } = require("./tiktok");
const { registrarNovedades } = require("./novedades");
const { proteccion, analitica } = require("./seguridad");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const ARTICLES_JSON = path.join(ROOT, "data", "articulos.json");
const OUTPUT_DIR = path.join(ROOT, "articulos");
const SITEMAP_PATH = path.join(ROOT, "sitemap.xml");

const REDES = {
  instagram: "https://www.instagram.com/fanaticosdelfutbolll?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
  x: "https://x.com/FannaticosF",
  tiktok: "https://www.tiktok.com/@fanaticosdelfutbolll?_t=8rCnwKtU8vp&_r=1"
};

/* ---------- Markdown seguro (solo negrita, cursiva y títulos) ----------
   Nunca se confía en el texto: primero se escapa TODO como HTML (igual
   que antes), y solo después se buscan los símbolos de formato sobre el
   texto ya escapado. Así, aunque alguien escriba <script> a mano en el
   editor, sale como texto literal, nunca como HTML real. No se soporta
   ningún otro símbolo de markdown (listas, enlaces, imágenes, HTML
   embebido...) — lo que no se reconoce se muestra tal cual, en texto. */
function formatearLineaMarkdown(textoEscapado) {
  return textoEscapado
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>");
}

function bloqueMarkdownAHtml(bloque) {
  const texto = bloque.trim();
  const h2 = texto.match(/^##\s+(.+)$/);
  if (h2) return `<h2 class="article-heading">${formatearLineaMarkdown(escapeHtml(h2[1].trim()))}</h2>`;
  const h3 = texto.match(/^###\s+(.+)$/);
  if (h3) return `<h3 class="article-subheading">${formatearLineaMarkdown(escapeHtml(h3[1].trim()))}</h3>`;
  return `<p>${formatearLineaMarkdown(escapeHtml(texto))}</p>`;
}

/* Quita los símbolos de markdown para usar el texto en resúmenes/meta
   (donde no se quiere ver **esto** literal, solo "esto"). */
function markdownATextoPlano(texto) {
  return String(texto || "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .trim();
}

function absoluteUrl(relativePath = "") {
  return sitio + relativePath.replace(/^\/+/, "");
}

// GitHub Pages puede servir cada ruta directamente, incluso sin JavaScript.
function publicarPagina(nombre, html) {
  const ruta = rutaPublica(nombre);
  const carpeta = path.join(ROOT, ruta);
  fs.mkdirSync(carpeta, { recursive: true });
  fs.writeFileSync(path.join(carpeta, "index.html"), html);
  // El índice de cada sección siempre pertenece al listado.
  if (path.basename(nombre) === "index.html") return;

  const redes = html.match(/<meta property="og:[^>]+>/g);
  fs.writeFileSync(path.join(ROOT, nombre), `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; script-src 'self'">
  <meta name="referrer" content="no-referrer">
  <title>Fanáticos del Fútbol</title>
  <link rel="canonical" href="${sitio}${ruta}">
  ${redes.join("\n  ")}
  <script src="/js/redireccion.js"></script>
  <noscript><meta http-equiv="refresh" content="0;url=/${ruta}"></noscript>
</head>
<body><a href="/${ruta}">Continuar a Fanáticos del Fútbol</a></body>
</html>
`);
}

function fichasPublicadas(carpeta) {
  if (!fs.existsSync(carpeta)) return [];
  return fs.readdirSync(carpeta, { withFileTypes: true })
    .filter(f => f.isDirectory() && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.name)
      && fs.existsSync(path.join(carpeta, f.name, "index.html")))
    .map(f => f.name);
}

function retirarFicha(carpeta, id) {
  const dir = path.join(carpeta, id);
  fs.unlinkSync(path.join(dir, "index.html"));
  if (!fs.readdirSync(dir).length) fs.rmdirSync(dir);
  const enlace = path.join(carpeta, id + ".html");
  if (id !== "index" && fs.existsSync(enlace)) fs.unlinkSync(enlace);
}

/* ---------- Cargar y validar datos ---------- */
if (!fs.existsSync(ARTICLES_JSON)) {
  console.error(`No existe ${ARTICLES_JSON}, no se genera nada.`);
  process.exit(1);
}

const articulos = JSON.parse(fs.readFileSync(ARTICLES_JSON, "utf8"))?.articulos;
validarArticulos(articulos);
articulos.forEach(a => validarFecha(a.fecha));
articulos.sort(recientes);

// Una lista recortada puede seguir siendo JSON válido. Permitir retirar una
// pieza desde el CMS y exigir una operación explícita para bajas en lote.
const idsActuales = new Set(articulos.map(a => a.id));
const retirados = fichasPublicadas(OUTPUT_DIR).filter(id => !idsActuales.has(id));
if (retirados.length > 1 && !process.argv.includes("--permitir-borrado-multiple")) {
  throw new Error(`Se retirarían ${retirados.length} artículos. Revisa articulos.json. Para una retirada intencionada, usa --permitir-borrado-multiple.\n${retirados.join("\n")}`);
}

/* ---------- Preparar cada artículo (mismo cálculo que js/data.js) ---------- */
const preparados = articulos.map(a => {
  const parrafos = (a.contenido || "")
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);

  // Las tarjetas conservan el primer párrafo. La descripción editorial puede
  // personalizarse en el CMS sin alterar la tarjeta ni el cuerpo del artículo.
  const primerParrafo = parrafos.find(p => !/^#{2,3}\s+/.test(p)) || parrafos[0] || "";
  let resumen = markdownATextoPlano(primerParrafo);
  if (resumen.length > 160) resumen = resumen.slice(0, 157).trim() + "...";

  // "mayusculas" = comportamiento actual (CSS text-transform: uppercase)
  // "normal"    = se muestra tal como se escribió en el CMS
  const caja = (a.caja === "normal") ? "normal" : "mayusculas";

  return {
    id: a.id,
    titulo: a.titulo.trim(),
    descripcion: a.descripcion?.trim() || resumen,
    fecha: a.fecha || "",
    imagen: a.imagen || "img/logofanaticossinfondo.png",
    imagenPos: a.imagen_pos,
    imagen_pos: a.imagen_pos,
    imagen_pos_destacada: a.imagen_pos_destacada,
    alt: a.alt,
    imagenIzquierda: a.imagen_lado === "izquierda",
    categoria: a.categoria || "",
    autor: a.autor || "Manuel Cavia",
    resumen,
    parrafos,
    caja
  };
});

/* ---------- Plantilla HTML de un artículo ---------- */
function socialIconsHTML() {
  const ICONS = {
    instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23.3 22h-6.9l-5.4-6.6L4.8 22H1.7l8.1-9.3L1 2h7l4.9 6z"/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 3c.5 2.4 2 4 4.6 4.2V10c-1.6 0-3.1-.5-4.4-1.4v6.6a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.7a2.9 2.9 0 1 0 2 2.8V3H14z"/></svg>`
  };
  return `
        <a href="${escapeHtml(REDES.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${ICONS.instagram}</a>
        <a href="${escapeHtml(REDES.x)}" target="_blank" rel="noopener" aria-label="X">${ICONS.x}</a>
        <a href="${escapeHtml(REDES.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${ICONS.tiktok}</a>`;
}

function articuloHTML(art, prev, next, relacionados, modificacion) {
  const mini = pieza => `<img class="nav-mini" ${fuentes(pieza.imagen, "/", "74px")} loading="lazy" alt="" style="object-position:${/^(left|center|right|\d{1,3}%) (top|center|bottom|\d{1,3}%)$/.test(pieza.imagenPos) ? pieza.imagenPos : "center center"}">`;
  const canonical = absoluteUrl(`articulos/${art.id}/`);
  const imagenAbs = absoluteUrl(art.imagen);
  const tituloEsc = escapeHtml(art.titulo);
  const resumenEsc = escapeHtml(art.descripcion);
  // Clase en <body> para controlar mayúsculas/minúsculas del título y lead
  const bodyCaseClass = art.caja === "normal" ? "article-case-normal" : "article-case-upper";
  const encuadre = /^(?:left|center|right|\d{1,3}%) (?:top|center|bottom|\d{1,3}%)$/.test(art.imagenPos)
    ? art.imagenPos : "center center";

  const parrafosHTML = art.parrafos.length
    ? art.parrafos.map(bloqueMarkdownAHtml).join("\n              ")
    : `<p>${resumenEsc}</p>`;

  const navHTML = `
            <nav class="article-nav" aria-label="Artículos anterior y siguiente">
              <div class="article-nav-heading">
                <h2>Sigue leyendo</h2>
                <a class="section-link" href="/articulos/">Todos los artículos</a>
              </div>
              <div class="article-nav-grid">${prev ? `
                  <a href="/articulos/${escapeHtml(prev.id)}/" class="article-nav-card prev">
                    <span class="article-nav-arrow" aria-hidden="true">&larr;</span>
                    ${mini(prev)}
                    <span class="article-nav-text">
                      <span class="article-nav-label">Artículo anterior</span>
                      <span class="article-nav-title">${escapeHtml(prev.titulo)}</span>
                    </span>
                  </a>` : ""}${next ? `
                  <a href="/articulos/${escapeHtml(next.id)}/" class="article-nav-card next">
                    <span class="article-nav-text">
                      <span class="article-nav-label">Siguiente artículo</span>
                      <span class="article-nav-title">${escapeHtml(next.titulo)}</span>
                    </span>
                    ${mini(next)}
                    <span class="article-nav-arrow" aria-hidden="true">&rarr;</span>
                  </a>` : ""}
              </div>
            </nav>`;

  const relacionadosHTML = relacionados.length ? `
            <section class="article-related" aria-labelledby="lecturas-relacionadas">
              <h2 id="lecturas-relacionadas">${relacionados.every(a => a.categoria === art.categoria) ? "También en " + escapeHtml(art.categoria) : "Otras lecturas"}</h2>
              <ul class="article-related-list" role="list">
                ${relacionados.map(relacionado => {
                  const position = /^(?:left|center|right|\d{1,3}%) (?:top|center|bottom|\d{1,3}%)$/.test(relacionado.imagenPos)
                    ? relacionado.imagenPos : "center center";
                  return `<li>
                  <a class="article-related-link" href="/articulos/${escapeHtml(relacionado.id)}/">
                    <span class="article-related-media">
                      <img ${fuentes(relacionado.imagen, "/", "180px")} alt="" loading="lazy" decoding="async" style="object-position:${position}">
                    </span>
                    <div class="article-related-text">${relacionado.fecha ? `
                      <span class="article-related-date">${escapeHtml(relacionado.fecha)}</span>` : ""}
                      <h3>${escapeHtml(relacionado.titulo)}</h3>
                    </div>
                    <span class="article-related-arrow" aria-hidden="true">&rarr;</span>
                  </a>
                </li>`;
                }).join("\n                ")}
              </ul>
            </section>` : "";

  const contenido = `<article class="article-layout article-story" data-category="${escapeHtml(art.categoria)}">
            <a class="back-link" href="/articulos/">&larr; Todos los artículos</a>
            <header class="article-header${art.imagenIzquierda ? " photo-left" : ""}">
              <figure class="article-featured-media">
                <img ${fuentes(art.imagen, "/", "(max-width: 760px) 100vw, min(60vw, 780px)")} data-original="/${escapeHtml(art.imagen)}" alt="${escapeHtml(art.alt || "")}" fetchpriority="high" style="object-position:${encuadre}">
              </figure>
              <div class="article-heading-text">
                <a class="article-category" href="/articulos/?categoria=${encodeURIComponent(art.categoria)}">${escapeHtml(art.categoria)}</a>
                <h1${art.titulo.length > 78 ? ' class="long-title"' : ""}>${tituloEsc}</h1>
              </div>
            </header>

            <div class="article-meta">
              <span class="article-byline">Por <strong>${escapeHtml(art.autor)}</strong></span>
              <time datetime="${escapeHtml(art.fecha.split("/").reverse().join("-"))}">${escapeHtml(art.fecha)}</time>
              <span class="article-share-controls" data-share-controls hidden>
                <button class="article-share" type="button" aria-label="Compartir artículo">
                  <span data-icon="share" aria-hidden="true"></span>Compartir
                </button>
              </span>
              <span class="share-status" data-share-status role="status"></span>
            </div>
            <div class="article-content">
              ${parrafosHTML}
            </div>${navHTML}${relacionadosHTML}
        </article>`;
  return paginaDetalle({ canonical, imagenAbs, tituloEsc, resumenEsc, bodyClass: bodyCaseClass, contenido,
    jsonLd: esquema(art, "articulos/" + art.id + "/", modificacion) });
}

function paginaDetalle({ canonical, imagenAbs, tituloEsc, resumenEsc, bodyClass, contenido, jsonLd, origenVideo }) {
  const esVideo = Boolean(origenVideo);
  return `<!doctype html>
<html lang="es">

<head>
    <meta charset="UTF-8">
    ${proteccion("detalle", origenVideo)}
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="/js/theme.js"></script>
    <title>${tituloEsc} — Fanáticos del Fútbol</title>
    <meta name="description" content="${resumenEsc}">
    <link rel="canonical" href="${canonical}">

    <meta property="og:type" content="${esVideo ? "video.other" : "article"}">
    <meta property="og:site_name" content="Fanáticos del Fútbol">
    <meta property="og:title" content="${tituloEsc}">
    <meta property="og:description" content="${resumenEsc}">
    <meta property="og:image" content="${escapeHtml(imagenAbs)}">
    <meta property="og:url" content="${canonical}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${tituloEsc}">
    <meta name="twitter:description" content="${resumenEsc}">
    <meta name="twitter:image" content="${escapeHtml(imagenAbs)}">

    <script type="application/ld+json">${jsonLd}</script>
    <link rel="alternate" type="application/rss+xml" href="/feed.xml" title="Fanáticos del Fútbol">
    <link rel="stylesheet" href="/css/styles.css">
    ${iconos.join("\n    ")}
    ${analitica}
</head>

<body class="${bodyClass}">

    <a class="skip-link" href="#article-main">Saltar al contenido</a>
    <header class="site-header">
        <div class="wrap">
            <a class="brand" href="/" aria-label="Fanáticos del Fútbol — Inicio">
                <img src="/img/logofanaticossinfondo.png" srcset="/img/fanaticos-marca.webp 1x" width="52" height="52" alt="Logo Fanáticos del Fútbol">
                <span class="brand-name">Fanáticos del fútbol<span>.</span></span>
            </a>
            <nav class="main-nav" id="menu-principal" aria-label="Navegación principal">
                <a href="/">Inicio</a>
                <a href="/articulos/"${esVideo ? "" : ' aria-current="page"'}>Artículos</a>
                <a href="/programas/">Programas</a>
                <a href="/videos/"${esVideo ? ' aria-current="page"' : ""}>Vídeos y entrevistas</a>
                <a href="/#quienes-somos">Quiénes somos</a>
                <div class="header-social">${socialIconsHTML()}
                </div>
            </nav>
            <button type="button" aria-controls="menu-principal" class="nav-toggle" aria-label="Abrir menú" aria-expanded="false"></button>
        </div>
    </header>

    <main id="article-main">
        ${contenido}
    </main>

    <footer class="site-footer">
        <div class="wrap">
            <div class="footer-top">
                <div class="footer-col">
                    <div class="footer-brand">
                        <img src="/img/logofanaticossinfondo.png" srcset="/img/fanaticos-marca.webp 1x" width="52" height="52" alt="Logo Fanáticos del Fútbol">
                        <span class="brand-name">Fanáticos del Fútbol</span>
                    </div>
                    <p>Periodismo deportivo sobre el Burgos CF. Artículos, opinión y radio, hechos por un aficionado para aficionados.</p>
                    <div class="footer-social">${socialIconsHTML()}
                    </div>
                </div>
                <div class="footer-col">
                    <h4>Navegación</h4>
                    <ul>
                        <li><a href="/">Inicio</a></li>
                        <li><a href="/articulos/">Artículos</a></li>
                        <li><a href="/programas/">Programas</a></li>
                        <li><a href="/videos/">Vídeos y entrevistas</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                  <h4>Vive! Radio</h4>
                  <p>Cada martes en directo, de 23 a 00, con nuestro propio programa, Fanáticos del BCF.</p>
                </div>
            </div>
            <div class="footer-bottom">
                <span class="footer-credits">
                    Desarrollado por <a href="https://www.instagram.com/_saamuuu._/" target="_blank" rel="noopener">Samuel Antón</a>
                </span>
                <span>© <span data-year></span> Fanáticos del Fútbol</span>
                <span>Hecho con pasión blanquinegra</span>
            </div>
        </div>
    </footer>

    <script src="/js/main.js"></script>${esVideo ? `
    <script src="/js/visor-videos.js"></script>` : ""}
</body>

</html>
`;
}

// Validar todas las entradas antes de tocar HTML, cachés, índices o copias publicadas.
const datos = path.join(ROOT, "data");
function leerColeccion(tipo, publicada = false) {
  const archivo = path.join(datos, tipo + (publicada ? "-publicados" : "") + ".json");
  const lista = JSON.parse(fs.readFileSync(archivo, "utf8"))?.[tipo];
  validarColeccion(tipo, lista);
  return lista;
}

function protegerColeccion(tipo, lista, anteriores) {
  // La excepción se aplica solo a la colección indicada y nunca a datos mal formados.
  const permiso = "--permitir-borrado-" + tipo;
  if (process.argv.includes(permiso)) return;
  try {
    comprobarRetiradas(tipo, anteriores, lista);
  } catch (error) {
    throw new Error(error.message + " Para una retirada intencionada, usa " + permiso);
  }
}

/* ---------- Generar los HTML ---------- */
async function generar() {
  const carpetaVideos = path.join(ROOT, "videos");
  const fichas = fichasPublicadas(carpetaVideos);
  const originales = leerColeccion("videos");
  const programas = leerColeccion("programas").sort(recientes);
  const videos = prepararVideos({ videos: originales });
  const ids = new Set(fichas);
  if (fs.existsSync(path.join(datos, "videos-publicados.json"))) {
    for (const pieza of leerColeccion("videos", true)) ids.add(pieza.id);
  }
  protegerColeccion("videos", originales, Array.from(ids, id => ({ id })));
  // Los programas no tienen fichas HTML. Su copia anterior es la referencia de bajas.
  protegerColeccion("programas", programas, leerColeccion("programas", true));
  await prepararMiniaturas(ROOT, [...articulos, ...programas, ...videos]);
  const fichasEditoriales = [
    // Cambiar únicamente la metadescripción no es una revisión del texto publicado.
    ...articulos.map(({ descripcion, ...articulo }) => ["articulos/" + articulo.id + ".html", articulo]),
    ...originales.map(v => ["videos/" + v.id + ".html", v])
  ];
  const historial = path.join(datos, "ediciones.json");
  const ediciones = cambios(fichasEditoriales, fs.existsSync(historial) ? JSON.parse(fs.readFileSync(historial, "utf8")) : {});
  let novedades = {};
  try {
    novedades = registrarNovedades(datos, articulos, videos);
  } catch (error) {
    console.warn("No se han actualizado las etiquetas de novedades.", error.message);
  }
  const paginas = ["index.html", "articulos.html", "programas.html", "videos.html"].map(nombre => {
    const archivo = path.join(ROOT, rutaPublica(nombre), "index.html");
    return [nombre, listado(nombre, fs.readFileSync(archivo, "utf8"), preparados, programas, videos, novedades, REDES)];
  });
  await completarTikToks(videos, path.join(carpetaVideos, "tiktok.json"));

  const sugerencias = recomendaciones(preparados);
  preparados.forEach((art, i) => {
    const prev = i > 0 ? preparados[i - 1] : null;
    const next = i < preparados.length - 1 ? preparados[i + 1] : null;
    const html = articuloHTML(art, prev, next, sugerencias[i], ediciones["articulos/" + art.id + ".html"].fecha);
    publicarPagina(`articulos/${art.id}.html`, html);
  });
  console.log(`✅ Generados ${preparados.length} artículos en /articulos`);

  /* ---------- Páginas de vídeo y colecciones ---------- */
  const videosActuales = new Set();
  for (const [indice, video] of videos.entries()) {
    const archivo = "videos/" + video.id + ".html";
    videosActuales.add(video.id);
    const html = paginaDetalle({
      canonical: absoluteUrl(rutaPublica(archivo)),
      imagenAbs: absoluteUrl(video.imagen),
      tituloEsc: escapeHtml(video.titulo),
      resumenEsc: escapeHtml(video.descripcion || video.titulo),
      bodyClass: "video-detail",
      contenido: contenidoVideo(video, preparados.find(art => art.id === video.articulo), REDES, videos, indice),
      jsonLd: esquema(video, rutaPublica(archivo), null, true),
      origenVideo: video.origen
    });
    publicarPagina(archivo, html);
  }
  for (const id of fichas) {
    if (!videosActuales.has(id)) retirarFicha(carpetaVideos, id);
  }
  for (const [nombre, html] of paginas) publicarPagina(nombre, html);

  /* ---------- Generar sitemap.xml ---------- */
  function urlEntry(ruta, changefreq, priority) {
    const fecha = ediciones[ruta]?.fecha;
    return `  <url>
    <loc>${absoluteUrl(rutaPublica(ruta))}</loc>${fecha ? "\n    <lastmod>" + fecha + "</lastmod>" : ""}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  }

  const entradas = [
    urlEntry("", "weekly", "1.0"),
    urlEntry("articulos.html", "weekly", "0.8"),
    urlEntry("programas.html", "weekly", "0.7"),
    urlEntry("videos.html", "weekly", "0.7"),
    ...videos.map(v => urlEntry(`videos/${v.id}.html`, "monthly", "0.6")),
    ...preparados.map(a => urlEntry(`articulos/${a.id}.html`, "monthly", "0.6"))
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">

${entradas.join("\n\n")}

</urlset>
`;

  fs.writeFileSync(SITEMAP_PATH, sitemap, "utf8");
  // Solo exponer a la web una colección validada con sus páginas ya generadas.
  for (const [tipo, lista] of Object.entries({ articulos, videos: originales, programas })) {
    fs.writeFileSync(path.join(datos, tipo + "-publicados.json"),
      JSON.stringify({ [tipo]: lista }, null, 2) + "\n", "utf8");
  }
  for (const id of retirados) retirarFicha(OUTPUT_DIR, id);
  fs.writeFileSync(path.join(ROOT, "feed.xml"), rss(preparados, programas, videos));
  fs.writeFileSync(path.join(datos, "ediciones.json"), JSON.stringify(ediciones, null, 2) + "\n");
  console.log(`✅ sitemap.xml regenerado con ${entradas.length} URLs`);
}

generar().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
