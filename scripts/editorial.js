const { escapeHtml } = require("./html");
const { createHash } = require("node:crypto");
const { articleCardHTML, programRowHTML } = require("./tarjetas");
const { actualizarBloque, tarjetasVideo } = require("./videos");
const { proteccion, analitica } = require("./seguridad");
const sitio = "https://fanaticosdelfutbol.es/";
// Las claves de edición y los enlaces antiguos conservan la extensión original.
const rutaPublica = nombre => nombre === "index.html" ? "" : nombre.replace(/\.html$/, "/");
const iso = p => p.fecha.split("/").reverse().join("-");
const recientes = (a, b) => iso(b).localeCompare(iso(a));
const seguro = datos => JSON.stringify(datos).replace(/</g, "\\u003c");
const marca = "Fanáticos del Fútbol";
const organizacion = {
  "@type": "Organization", "@id": sitio + "#organizacion", name: marca, url: sitio,
  logo: sitio + "img/favicon-192.png"
};
const iconos = [
  '<link rel="icon" type="image/x-icon" href="/favicon.ico">',
  ...[48, 96, 192].map(n => `<link rel="icon" type="image/png" sizes="${n}x${n}" href="/img/favicon-${n}.png">`),
  '<link rel="apple-touch-icon" sizes="180x180" href="/img/apple-touch-icon.png">'
];

function identidad(redes) {
  const sameAs = Object.values(redes).map(perfil => perfil.split("?")[0]);
  return seguro({ "@context": "https://schema.org", "@graph": [
    { ...organizacion, sameAs },
    { "@type": "WebSite", "@id": sitio + "#web", name: marca, url: sitio, inLanguage: "es",
      publisher: { "@id": organizacion["@id"] } }
  ] });
}

function recomendaciones(articulos) {
  const ignorar = new Set("burgos equipo esta este para como desde tras ante sobre entre contra blanquinegro plantio".split(" "));
  const palabras = articulos.map(a => new Set((a.titulo + " " + a.resumen).toLowerCase()
    .normalize("NFD").replace(/\p{M}/gu, "").match(/[a-z]{4,}/g)?.filter(p => !ignorar.has(p))));
  const usos = articulos.map(() => 0);
  return articulos.map((art, i) => {
    const afinidad = (otro, j) => {
      const comunes = [...palabras[i]].filter(p => palabras[j].has(p)).length;
      const dias = Math.abs(Date.parse(iso(art)) - Date.parse(iso(otro))) / 86400000;
      return (art.categoria === otro.categoria ? 5 : 0) + Math.min(comunes, 4) + 2 / (1 + dias / 15) - usos[j] * 3;
    };
    const orden = articulos.map((a, j) => ({ a, j, puntos: afinidad(a, j) }))
      .filter(x => Math.abs(x.j - i) > 1).sort((a, b) => b.puntos - a.puntos);
    return orden.slice(0, 2).map(x => { usos[x.j]++; return x.a; });
  });
}

// No renovar lastmod al reconstruir la web sin cambios editoriales.
function cambios(piezas, previo, ahora = new Date()) {
  const hoy = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ahora);
  return Object.fromEntries(piezas.map(([clave, pieza]) => {
    const huella = createHash("sha256").update(JSON.stringify(pieza)).digest("hex").slice(0, 20);
    const anterior = previo[clave];
    const fecha = anterior?.huella === huella ? anterior.fecha : anterior ? hoy : iso(pieza);
    return [clave, { huella, fecha }];
  }));
}

function esquema(pieza, ruta, modificacion, video = false) {
  const url = sitio + ruta;
  const imagen = new URL(pieza.imagen, sitio).href;
  const comunes = { "@context": "https://schema.org", url, name: pieza.titulo, inLanguage: "es",
    publisher: organizacion };
  if (!video) return seguro({ ...comunes, "@type": pieza.categoria === "Noticia" ? "NewsArticle" : "Article",
    mainEntityOfPage: url, headline: pieza.titulo, datePublished: iso(pieza), dateModified: modificacion,
    image: [imagen], description: pieza.descripcion || pieza.resumen, articleSection: pieza.categoria,
    author: { "@type": "Person", name: pieza.autor } });
  const embedUrl = pieza.youtubeId ? "https://www.youtube-nocookie.com/embed/" + pieza.youtubeId :
    pieza.tiktokId ? "https://www.tiktok.com/player/v1/" + pieza.tiktokId : undefined;
  return seguro({ ...comunes, "@type": "VideoObject", thumbnailUrl: [imagen], uploadDate: iso(pieza),
    description: pieza.descripcion || pieza.titulo, embedUrl, transcript: pieza.transcripcion || undefined,
    sameAs: pieza.instagramPermalink,
    contentUrl: pieza.archivo ? new URL(pieza.archivo, sitio).href : undefined });
}

function listado(nombre, html, articulos, programas, videos, novedades, redes) {
  const inicio = nombre === "index.html";
  const titulo = html.match(/<title>(.+?)<\/title>/)[1];
  const descripcion = html.match(/<meta name="description"\s+content="([^"]+)"/)[1];
  const url = sitio + rutaPublica(nombre);
  const metas = `<link rel="canonical" href="${url}">
  <link rel="alternate" type="application/rss+xml" title="Fanáticos del Fútbol" href="/feed.xml">
  <meta property="og:site_name" content="Fanáticos del Fútbol">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${titulo}">
  <meta property="og:description" content="${descripcion}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${sitio}img/el-plantio-portada.webp">
  <meta name="twitter:card" content="summary_large_image">
  ${iconos.join("\n  ")}${inicio ? '\n  <script type="application/ld+json">' + identidad(redes) + '</script>' : ''}`;
  const insertar = (tipo, bloque) => { html = actualizarBloque(html, bloque, tipo); };
  insertar("seguridad", proteccion(nombre));
  insertar("analitica", analitica);
  insertar("redes", metas);
  if (inicio || nombre === "videos.html") insertar("videos", tarjetasVideo(videos, inicio));
  if (inicio || nombre === "articulos.html") {
    insertar("articulos", (inicio ? articulos.slice(0, 3) : articulos).map(a => articleCardHTML(a).trim()).join("\n    "));
  }
  if (inicio || nombre === "programas.html") {
    insertar("programas", (inicio ? programas.slice(0, 8) : programas).map(p => programRowHTML(p).trim()).join("\n    ") ||
      '<p class="empty-state">Todavía no hay programas publicados.</p>');
  }
  if (inicio) {
    const indice = { articulos: articulos.map(({ id, titulo, fecha, categoria }) => ({ id, titulo, fecha, categoria })),
      programas: programas.map(({ titulo, fecha, link }) => ({ titulo, fecha, link })), novedades };
    insertar("indice", '<script type="application/json" id="indice-portada">' + seguro(indice) + '</script>');
  }
  return html;
}

function rss(articulos, programas, videos) {
  // Mantener los GUID previos evita duplicar entradas en los lectores de RSS.
  const pieza = (tipo, item) => {
    const nombre = tipo + "/" + item.id + ".html";
    return { ...item, url: sitio + rutaPublica(nombre), guid: sitio + nombre };
  };
  const items = [...articulos.map(a => pieza("articulos", a)),
    ...videos.map(v => pieza("videos", v)),
    ...programas.map(p => ({ ...p, url: p.link }))].sort(recientes).slice(0, 40);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Fanáticos del Fútbol</title><link>${sitio}</link><language>es-ES</language>
<atom:link href="${sitio}feed.xml" rel="self" type="application/rss+xml"/>
<description>Actualidad, radio y vídeos del Burgos CF</description>
${items.map(item => `<item><title>${escapeHtml(item.titulo)}</title>
<link>${escapeHtml(item.url)}</link><guid>${escapeHtml(item.guid || item.url)}</guid>
<pubDate>${new Date(iso(item)).toUTCString()}</pubDate>
<description>${escapeHtml(item.resumen || item.descripcion || item.titulo)}</description></item>`).join("\n")}
</channel></rss>\n`;
}

module.exports = { sitio, rutaPublica, recientes, recomendaciones, cambios, esquema, listado, rss, iconos };
