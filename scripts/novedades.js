const fs = require("node:fs");
const path = require("node:path");

// La fecha editorial no incluye la hora. Conservar el primer registro de cada
// pieza para que las correcciones y regeneraciones no renueven la etiqueta.
function registrarNovedades(directorio, articulos, videos, ahora = Date.now()) {
  const archivo = path.join(directorio, "novedades.json");
  const anterior = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, "utf8")) : null;
  const claves = [...articulos.map(a => "a:" + a.id), ...videos.map(v => "v:" + v.id)];
  const radio = path.join(directorio, "programas.json");
  if (fs.existsSync(radio)) {
    const { programas } = JSON.parse(fs.readFileSync(radio, "utf8"));
    for (const p of programas) claves.push("p:" + p.link.split(/[?#]/)[0]);
  }
  const registro = Object.fromEntries(claves.map(clave => [
    clave, !anterior ? null : Object.hasOwn(anterior, clave) ? anterior[clave] : ahora
  ]));
  fs.writeFileSync(archivo, JSON.stringify(registro, null, 2) + "\n");
  return registro;
}

module.exports = { registrarNovedades };
