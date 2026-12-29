// La misma comprobación en Decap y en el generador, antes de publicar cambios.
function validarArticulos(articulos) {
  if (!Array.isArray(articulos) || articulos.length === 0) {
    throw new Error("Falta la lista de artículos o está vacía. Revisa los datos antes de publicar.");
  }
  const posiciones = new Map();
  articulos.forEach((articulo, indice) => {
    const id = articulo?.id;
    if (typeof id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
      throw new Error(`Identificador no válido en el artículo nº ${indice + 1}. Usa minúsculas, números y guiones.`);
    }
    if (posiciones.has(id)) {
      throw new Error(`Identificador «${id}» repetido en los artículos nº ${posiciones.get(id)} y ${indice + 1}. Cambia solo el identificador del nuevo artículo.`);
    }
    posiciones.set(id, indice + 1);
    if (articulo.descripcion != null && typeof articulo.descripcion !== "string") {
      throw new Error(`Revisa la descripción del artículo «${id}». Debe ser texto.`);
    }
    for (const campo of ["titulo", "contenido", "fecha", "imagen", "categoria"]) {
      if (typeof articulo[campo] !== "string" || !articulo[campo].trim()) {
        throw new Error(`Falta el campo «${campo}» del artículo «${id}».`);
      }
    }
  });
}

if (typeof module !== "undefined" && module.exports) module.exports = { validarArticulos };
