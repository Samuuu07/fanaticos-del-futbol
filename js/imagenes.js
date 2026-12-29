// Las fotos nuevas del CMS siguen usando su archivo original hasta tener una versión ligera.
const imagenesWebp = {
  "img/portada-d’entrevista-del-burgos-cf.png": "img/optim/charla-allegue.webp",
  "img/duelo-intenso-por-el-balón-en-laliga.png": "img/optim/duelo-laliga.webp",
  "img/dsc02393.jpg.jpeg": "img/optim/dsc02393.webp",
  "img/alberto-iribarne.jpeg": "img/optim/alberto-iribarne.webp",
  "img/fotoplantio.jpg": "img/el-plantio-portada.webp",
  "img/whatsapp-image-2026-09-02-at-13.37.21-1-.jpeg": "img/optim/estudio-vive-radio.webp"
};

function imagenParaWeb(ruta) {
  return Object.hasOwn(imagenesWebp, ruta) ? imagenesWebp[ruta] : ruta;
}

if (typeof module !== "undefined" && module.exports) module.exports = { imagenParaWeb };
