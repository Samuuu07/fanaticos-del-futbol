// Fechas de publicación sin hora. Contamos días de calendario de Madrid, incluidos los cambios de hora.
const DIA = 86400000;
function resumenPortada(articulos, programas, videos, ahora = new Date(), registro = {}) {
  const fechaLocal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ahora);
  const hoy = Date.parse(fechaLocal);
  const piezas = [
    ...articulos.map(a => ({ ...a, tipo: a.categoria, href: `articulos/${a.id}.html` })),
    ...programas.map(p => ({ ...p, tipo: "Radio", href: p.link, externo: true })),
    ...videos.map(v => ({ ...v, tipo: "Vídeo", href: `videos/${v.id}.html` }))
  ].map(p => {
    const iso = String(p.fecha || "").split("/").reverse().join("-");
    const clave = p.externo ? "p:" + p.link.split(/[?#]/)[0] : (p.tipo === "Vídeo" ? "v:" : "a:") + p.id;
    return { ...p, iso, momento: registro[clave] || 0, dias: (hoy - Date.parse(iso)) / DIA };
  }).filter(p => p.dias >= 0 && p.dias < 28).sort((a, b) => a.dias - b.dias || b.momento - a.momento);

  const titulares = piezas.filter(p => p.dias < (p.categoria ? 14 : 7)).slice(0, 3);
  const semanas = [];
  for (let inicio = 0; inicio < 28; inicio += 7) {
    const items = piezas.filter(p => p.dias >= inicio && p.dias < inicio + 7);
    if (!items.length) continue;
    const fecha = dias => new Date(hoy - dias * DIA).toLocaleDateString("es-ES", {
      timeZone: "UTC", day: "numeric", month: "short"
    });
    semanas.push({ rango: fecha(inicio + 6) + " – " + fecha(inicio), items });
  }
  return { titulares, semanas };
}

if (typeof module !== "undefined" && module.exports) module.exports = { resumenPortada };
