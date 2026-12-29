const { fuentes } = require("./miniaturas");
const { escapeHtml } = require("./html");
const { validarColeccion } = require("../js/validar-colecciones");
const { imagenParaWeb } = require("../js/imagenes");

const { resolverOrigen } = require("../js/origen-video");

function prepararVideos(data) {
  validarColeccion("videos", data?.videos);
  const videos = data.videos.map(video => {
    const origenData = resolverOrigen(video);

    const imagen = String(video.imagen || "").replace(/^\/?(img\/)/, "$1");
    if (!imagen.startsWith("img/") || imagen.split("/").includes("..")) {
      throw new Error("Selecciona una miniatura de la biblioteca para " + video.id);
    }

    const [day, month, year] = String(video.fecha).split("/");
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(video.fecha)) {
      throw new Error("Revisa la fecha de " + video.id);
    }

    // Formato: si el usuario lo pone a mano tiene prioridad; si no, usamos el detectado
    const formato =
      video.formato === "vertical" || video.formato === "horizontal"
        ? video.formato
        : origenData.formatoDetectado || "horizontal";

    return {
      ...video,
      imagen,
      fechaISO: [year, month, day].join("-"),
      formato,
      ...origenData
    };
  });
  return videos.sort((a, b) => b.fechaISO.localeCompare(a.fechaISO));
}

function posicionMiniatura(video) {
  return /^(?:center|left|right|\d{1,3}%)(?: (?:center|top|bottom|\d{1,3}%))?$/.test(
    video.imagen_pos
  )
    ? video.imagen_pos
    : "center center";
}

function insignia(origen) {
  const etiqueta = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" }[origen];
  return etiqueta ? '<span class="video-origen" role="img" aria-label="' + etiqueta + '" data-icon="' + origen + '"></span>' : "";
}

function tarjeta(video, portada) {
  const pos = posicionMiniatura(video);
  const filtro = portada ? "" : ` data-category="${escapeHtml(video.tipo)}" data-search-text="${escapeHtml([video.titulo, video.tipo, video.persona, video.descripcion].filter(Boolean).join(" "))}"`;
  return `<a class="card video-card" data-novedad="v:${video.id}" href="/videos/${video.id}/"${filtro}>
          <div class="card-media">
            <img ${fuentes(video.imagen, "/", "auto, (max-width: 760px) 48vw, 32vw")} loading="lazy" alt="" style="--card-focus:${pos}">
            ${insignia(video.origen)}
            <span class="video-play" aria-hidden="true"></span>
          </div>
          <div class="card-body">
            <div class="video-meta"><span>${escapeHtml(video.tipo)}</span> <time datetime="${video.fechaISO}">${escapeHtml(video.fecha)}</time></div>
            <h3>${escapeHtml(video.titulo)}</h3>
          </div>
        </a>`;
}

function tarjetasVideo(videos, portada) {
  if (!videos.length) return portada ? "" : '<div id="archivo-videos"><p class="empty-state">Todavía no hay vídeos publicados.</p></div>';
  const items = portada ? videos.slice(0, 3) : videos;
  const grid = portada ? 'class="grid video-grid"' : 'class="grid video-grid portrait-grid" id="archivo-videos"';
  const cards = `<div ${grid}>${items.map(video => tarjeta(video, portada)).join("\n        ")}</div>`;
  if (!portada) return cards;
  // El resumen semanal incluye también los vídeos que ya no están entre los tres primeros.
  const indice = videos.map(({ id, titulo, fecha, tipo }) => ({ id, titulo, fecha, formatoEditorial: tipo }));
  return `<section class="section home-videos" aria-labelledby="videos-portada" data-video-count="${videos.length}">
      <script type="application/json" id="videos-semana">${JSON.stringify(indice).replace(/</g, "\\u003c")}</script>
      <div class="wrap">
        <div class="section-head">
          <h2 id="videos-portada">Vídeos y entrevistas</h2>
          <a class="section-link" href="/videos/">Ver todos los vídeos</a>
        </div>
        ${cards}
      </div>
    </section>`;
}

function actualizarBloque(html, contenido, nombre = "videos") {
  const inicio = "<!-- " + nombre + ":inicio -->";
  const fin = "<!-- " + nombre + ":fin -->";
  const start = html.indexOf(inicio);
  const end = html.indexOf(fin);
  if (start < 0 || end < start) throw new Error("Faltan los marcadores de " + nombre);
  const indent = html.slice(html.lastIndexOf("\n", start) + 1, start);
  return (
    html.slice(0, start + inicio.length) +
    "\n" +
    (contenido ? indent + contenido + "\n" : "") +
    indent +
    html.slice(end)
  );
}

/**
 * Genera el HTML del reproductor según el origen del vídeo.
 */
function htmlReproductor(video) {
  const titulo = escapeHtml(video.titulo);
  const vertical = video.formato === "vertical";
  const clase = `video-player${vertical ? " video-vertical" : ""}`;

  switch (video.origen) {
    case "archivo": {
      const src = escapeHtml(video.enlaceExterno);
      const poster = video.imagen ? ` poster="/${escapeHtml(imagenParaWeb(video.imagen))}"` : "";
      return `<div class="${clase}${video.formato === "original" ? " video-original" : ""}">
            <video src="${src}" controls playsinline preload="metadata"${poster} title="${titulo}">
              Tu navegador no soporta la reproducción de vídeo.
            </video>
          </div>`;
    }

    case "youtube":
      return `<div class="${clase}">
            <iframe src="https://www.youtube-nocookie.com/embed/${video.youtubeId}" title="${titulo}"
              referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
          </div>`;

    case "instagram": {
      // Instagram sustituye la cita por su reproductor y ajusta la altura a la publicación.
      const reel = video.instagramPermalink.includes("/reel/");
      return `<div class="${clase} video-instagram">
            <blockquote class="instagram-media" data-instgrm-permalink="${escapeHtml(video.instagramPermalink)}" data-instgrm-version="14">
              ${reel ? portadaSocial(video) : `<a href="${escapeHtml(video.instagramPermalink)}" aria-label="Ver en Instagram: ${titulo}">
                <img ${fuentes(video.imagen, "/", "min(95vw, 540px)")} alt="">
              </a>`}
            </blockquote>
          </div>
          <script async src="https://www.instagram.com/embed.js"></script>`;
    }

    case "tiktok":
      // La portada funciona incluso sin JavaScript o si aún no se ha resuelto el enlace.
      return `<div class="${clase} video-tiktok">
            ${portadaSocial(video)}
            ${video.tiktokId ? `<template>
              <iframe src="https://www.tiktok.com/player/v1/${video.tiktokId}" title="${titulo}"
                referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>
            </template>` : ""}
          </div>`;

    default:
      return `<p class="empty-state">No se puede reproducir este vídeo.</p>`;
  }
}

function portadaSocial(video) {
  return `<a class="reel-cover" href="${escapeHtml(video.enlaceExterno)}" target="_blank" rel="noopener">
              <img ${fuentes(video.imagen, "/", "min(95vw, 512px)")} alt="" style="--card-focus:${posicionMiniatura(video)}">
              <span class="reel-open"><span data-icon="${video.origen}" aria-hidden="true"></span>${escapeHtml(video.etiquetaExterna)}<span data-icon="external" aria-hidden="true"></span></span>
            </a>`;
}

function fichaSocial(video, perfil) {
  const plataforma = video.origen === "instagram" ? "Instagram" : "TikTok";
  return `<div class="reel-feature">
            <header class="article-header">
              <div class="reel-meta">
                <span class="eyebrow">${escapeHtml(video.tipo)}</span>
                <time datetime="${video.fechaISO}">${escapeHtml(video.fecha)}</time>
              </div>
              <h1>${escapeHtml(video.titulo)}</h1>
              ${video.persona ? `<p class="reel-guest">Con <strong>${escapeHtml(video.persona)}</strong></p>` : ""}
            </header>
            <div class="reel-stage">${htmlReproductor(video)}</div>
            <div class="reel-details">${video.descripcion ? `\n              <p class="video-description">${escapeHtml(video.descripcion)}</p>` : ""}
              <div class="reel-actions">
                <a href="${escapeHtml(video.enlaceExterno)}" target="_blank" rel="noopener" aria-label="Ver Me gusta y comentarios en ${plataforma}">
                  <span data-icon="heart" aria-hidden="true"></span>Me gusta y comentarios <span data-icon="external" aria-hidden="true"></span>
                </a>
                <span data-share-controls hidden><button type="button"><span data-icon="share" aria-hidden="true"></span>Compartir</button></span>
                <span class="share-status" data-share-status role="status"></span>
              </div>
              ${perfil ? `<a class="reel-profile" href="${escapeHtml(perfil)}" target="_blank" rel="noopener" aria-label="Seguir a Fanáticos del Fútbol en ${plataforma}">
                <img src="/img/fanaticos-marca.webp" width="40" height="40" alt="">
                <strong>Fanáticos del Fútbol</strong>
                <span><span data-icon="${video.origen}" aria-hidden="true"></span>Seguir</span>
              </a>` : ""}
            </div>
          </div>`;
}

function navegacionVideos(videos, indice) {
  if (videos.length < 2) return "";
  const enlace = (item, dir, label) => item
    ? `<a rel="${dir}" href="/videos/${item.id}/" title="${escapeHtml(item.titulo)}">${dir === "prev" ? "← " : ""}${label}${dir === "next" ? " →" : ""}</a>`
    : `<span aria-hidden="true"></span>`;
  return `<nav class="video-pager" aria-label="Navegar por los vídeos">
            ${enlace(videos[indice - 1], "prev", "Anterior")}
            <span class="pager-count">${indice + 1} / ${videos.length}</span>
            ${enlace(videos[indice + 1], "next", "Siguiente")}
          </nav>`;
}

function contenidoVideo(video, articulo, redes = {}, videos = [], indice = 0) {
  const titulo = escapeHtml(video.titulo);
  const enlace =
    video.enlaceExterno && video.etiquetaExterna
      ? `<a class="section-link" href="${escapeHtml(video.enlaceExterno)}" target="_blank" rel="noopener">${escapeHtml(video.etiquetaExterna)}</a>`
      : "";

  const ficha = video.formato === "vertical" && (video.origen === "tiktok" ||
    (video.origen === "instagram" && video.instagramPermalink.includes("/reel/")));
  const principal = ficha ? fichaSocial(video, redes[video.origen]) : `
          <header class="article-header">
            <span class="eyebrow">${escapeHtml(video.tipo)}</span>
            <h1>${titulo}</h1>
            <div class="article-meta"><time datetime="${video.fechaISO}">${escapeHtml(video.fecha)}</time>
              ${video.persona ? `<span>Con <strong>${escapeHtml(video.persona)}</strong></span>` : ""}
            </div>
          </header>
          ${htmlReproductor(video)}
          ${enlace}
          ${video.descripcion ? `<p class="video-description">${escapeHtml(video.descripcion)}</p>` : ""}`;

  return `<article class="article-layout video-story${ficha ? " reel-story" : ""}">
          <div class="video-tools">
            <a class="back-link" href="/videos/">← Vídeos y entrevistas</a>
            ${navegacionVideos(videos, indice)}
          </div>
          ${principal}
${video.transcripcion ? `          <details class="video-transcript"><summary>Leer la transcripción</summary><p>${escapeHtml(video.transcripcion)}</p></details>` : ""}
${articulo ? `          <p class="video-related">Artículo relacionado · <a class="section-link" href="/articulos/${articulo.id}/">${escapeHtml(articulo.titulo)}</a></p>` : ""}
        </article>`;
}

module.exports = { prepararVideos, contenidoVideo, tarjetasVideo, actualizarBloque };
