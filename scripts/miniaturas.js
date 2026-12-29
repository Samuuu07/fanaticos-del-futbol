// Las cabeceras y los listados comparten copias ligeras. La vista ampliada
// y el estudio siguen usando el original.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { escapeHtml } = require("./html");
const { imagenParaWeb } = require("../js/imagenes");
const variantes = new Map();

async function prepararMiniaturas(raiz, piezas) {
  const carpeta = path.join(raiz, "miniaturas");
  let sharp;
  try { sharp = require("sharp"); } catch { /* Sin conversor se reutilizan las existentes. */ }
  for (const ruta of new Set(piezas.map(p => p.imagen).filter(Boolean))) {
    const original = path.join(raiz, ruta);
    if (!/^img\/[^\\:]+$/i.test(ruta) || ruta.split("/").includes("..") || !fs.existsSync(original)) {
      throw new Error("Falta la imagen de una publicación: " + ruta);
    }
    if (!/\.(jpe?g|jfif|png|webp)$/i.test(ruta) || fs.statSync(original).size < 100000) continue;
    const fotos = [];
    const clave = createHash("sha256").update(fs.readFileSync(original)).digest("hex").slice(0, 20);
    // Un móvil de 390 px con densidad 2x necesita unos 780 px de ancho.
    const anchos = fs.statSync(original).size > 350000 ? [480, 800, 1080] : [480, 1080];
    for (const ancho of anchos) {
      const archivo = clave + "-" + ancho + ".webp";
      const destino = path.join(carpeta, archivo);
      if (!fs.existsSync(destino) && sharp) {
        try {
          const foto = sharp(original);
          const meta = await foto.metadata();
          if (meta.pages > 1 || (meta.autoOrient?.width || meta.width) < ancho) continue;
          const copia = await foto.rotate().resize({ width: ancho, withoutEnlargement: true })
            .webp({ quality: ancho === 800 ? 84 : 91, smartSubsample: true }).toBuffer();
          if (copia.length >= fs.statSync(original).size) continue;
          fs.mkdirSync(carpeta, { recursive: true });
          fs.writeFileSync(destino, copia);
        } catch { console.warn("Se usará la foto original de", ruta); }
      }
      if (fs.existsSync(destino)) fotos.push({ ancho, url: "miniaturas/" + archivo });
    }
    if (fotos.length) variantes.set(ruta, fotos);
  }
}

function fuentes(ruta, prefijo = "", sizes = "(max-width: 760px) 96vw, 36vw") {
  const original = prefijo + escapeHtml(imagenParaWeb(ruta));
  const fotos = variantes.get(ruta);
  if (!fotos) return 'src="' + original + '"';
  const opciones = fotos.map(f => prefijo + f.url + " " + f.ancho + "w");
  // Si solo existe la pequeña, conservar resolución para pantallas grandes.
  if (fotos.at(-1).ancho < 1080) opciones.push(original.replace(/ /g, "%20") + " 1080w");
  return 'src="' + original + '" srcset="' + opciones.join(", ") + '" sizes="' + sizes + '"';
}

module.exports = { prepararMiniaturas, fuentes };
