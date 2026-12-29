const { escapeHtml } = require("./html");
const { fuentes } = require("./miniaturas");
const { episodioSpotify } = require("../js/radio");

/* ---------- Tarjeta de artículo ---------- */
function articleCardHTML(a) {
  const position = value => /^(left|center|right|\d{1,3}%) (top|center|bottom|\d{1,3}%)$/.test(value) ? escapeHtml(value) : "center center";
  const regular = position(a.imagen_pos);
  const featured = a.imagen_pos_destacada ? position(a.imagen_pos_destacada) : regular;
  return `
    <a class="card reveal" data-novedad="a:${escapeHtml(a.id)}" data-category="${escapeHtml(a.categoria)}" href="/articulos/${escapeHtml(a.id)}/">
      <div class="card-media">
        <img ${fuentes(a.imagen, "/", "auto, (max-width: 760px) 96vw, 48vw")} alt="" loading="lazy" style="--card-focus:${regular}; --featured-focus:${featured}">
        <span class="card-tag">${escapeHtml(a.categoria)}</span>
      </div>
      <div class="card-body">
        <span class="card-date">${escapeHtml(a.fecha)}</span>
        <h3>${escapeHtml(a.titulo)}</h3>
        <p class="card-excerpt">${escapeHtml(a.resumen)}</p>
        <span class="card-more">Leer artículo</span>
      </div>
    </a>
  `;
}

/* ---------- Fila de programa ---------- */
function programRowHTML(p) {
  const integrado = episodioSpotify(p.link);
  const etiqueta = integrado ? "Escuchar" : "Escuchar ↗";
  return `
    <div class="program-row reveal" data-novedad="p:${escapeHtml(String(p.link || "").split(/[?#]/)[0])}">
    <div class="program-thumb"><img ${fuentes(p.imagen || "img/whatsapp-image-2026-09-30-at-22.09.15.jpeg", "/", "80px")} alt="" loading="lazy" style="object-position:${escapeHtml(p.imagen_pos || 'center 20%')}"></div>
    <div class="program-date"><span class="soundwave" aria-hidden="true"></span>${escapeHtml(p.fecha)}</div>
    <h3 class="program-title">${escapeHtml(p.titulo)}</h3>
    <a class="program-listen" href="${escapeHtml(p.link)}" target="_blank" rel="noopener"><i data-icon="play" aria-hidden="true"></i><span>${etiqueta}</span><span class="sr-only"> ${escapeHtml(p.titulo)}${integrado ? " en esta página" : " (nueva pestaña)"}</span></a>
    </div>
  `;
}

module.exports = { articleCardHTML, programRowHTML };
