// Las políticas se aplican desde que el navegador lee la etiqueta meta.
// Insertarlas antes del primer recurso, también al generar fichas nuevas.
const contador = "https://fanaticosdelfutbol.goatcounter.com/count";
const scriptContador = "https://gc.zgo.at/count.v5.js";
const integridad = "sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ";
const analitica = `<script data-goatcounter="${contador}" async src="${scriptContador}" crossorigin="anonymous" integrity="${integridad}"></script>`;

function proteccion(pagina, origenVideo) {
  const scripts = ["'self'", scriptContador];
  const marcos = [];
  if (pagina === "index.html") marcos.push("https://ninjascore.com");
  if (pagina === "index.html" || pagina === "programas.html") {
    marcos.push("https://open.spotify.com");
  }
  if (origenVideo === "instagram") {
    scripts.push("https://www.instagram.com/embed.js");
    marcos.push("https://www.instagram.com");
  }
  if (origenVideo === "tiktok") marcos.push("https://www.tiktok.com");
  if (origenVideo === "youtube") marcos.push("https://www.youtube-nocookie.com");

  const politica = [
    "default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'",
    "script-src " + scripts.join(" "), "script-src-attr 'none'",
    // Los encuadres de las fotos usan atributos style.
    "style-src 'self' 'unsafe-inline'", "font-src 'self'",
    "img-src 'self' " + contador, "connect-src 'self' " + contador,
    "frame-src " + (marcos.join(" ") || "'none'"),
    origenVideo === "archivo" ? "media-src 'self'" : "media-src 'none'"
  ];
  const sangria = pagina === "detalle" ? "    " : "  ";
  return `<meta http-equiv="Content-Security-Policy" content="${politica.join("; ")}">
${sangria}<meta name="referrer" content="strict-origin-when-cross-origin">`;
}

module.exports = { proteccion, analitica };
