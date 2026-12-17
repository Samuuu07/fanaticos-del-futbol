// La descarga y la vista previa utilizan el mismo lienzo a resolución completa.
export function dibujarTarjeta(canvas, datos, foto, escudo, vertical) {
  const w = canvas.width = vertical ? 1080 : 1200;
  const h = canvas.height = vertical ? 1920 : 630;
  const c = canvas.getContext("2d");
  const granate = "#c51a37";
  const x = vertical ? 76 : 56;
  const ancho = vertical ? w - 2 * x : 624;
  function fuente(tam, tipo = "Oswald", peso = 700) {
    c.font = peso + " " + tam + "px " + tipo + ", Arial, sans-serif";
  }
  function texto(str, x, y, color = "#ffffff", max = w) {
    c.fillStyle = color;
    c.fillText(str, x, y, max);
  }
  function barra(x, y, ancho, alto, color) {
    c.fillStyle = color;
    c.fillRect(x, y, ancho, alto);
  }
  function fundido(x1, y1, x2, y2, colores) {
    const grad = c.createLinearGradient(x1, y1, x2, y2);
    for (const [pos, color] of colores) grad.addColorStop(pos, color);
    barra(0, 0, w, h, grad);
  }
  function foco(valor) {
    if (valor?.endsWith("%")) return Math.max(0, Math.min(1, parseFloat(valor) / 100));
    if (valor === "top" || valor === "left") return 0;
    if (valor === "bottom" || valor === "right") return 1;
    return .5;
  }
  const [fx, fy] = (datos.posicion || "center center").split(" ");
  const izq = vertical ? 0 : 500;
  const alto = vertical ? 1410 : h;
  const escala = Math.max((w - izq) / foto.naturalWidth, alto / foto.naturalHeight);
  const recorteX = (foto.naturalWidth - (w - izq) / escala) * foco(fx);
  const recorteY = (foto.naturalHeight - alto / escala) * foco(fy);
  barra(0, 0, w, h, "#111114");
  c.drawImage(foto, recorteX, recorteY, (w - izq) / escala, alto / escala, izq, 0, w - izq, alto);
  if (vertical) {
    fundido(0, 0, 0, alto, [[0, "#09090cce"], [.34, "#09090c00"], [.54, "#11111400"], [1, "#111114"]]);
    fundido(0, 1380, w, 1850, [[0, "#11111400"], [1, "#69152780"]]);
  } else {
    fundido(490, 0, 970, 0, [[0, "#111114"], [.28, "#111114ed"], [1, "#11111400"]]);
  }
  // Cabecera y franja de la categoría.
  const logo = vertical ? 102 : 66;
  const top = vertical ? 193 : 43;
  c.beginPath();
  c.arc(x + logo / 2, top + logo / 2, logo / 2, 0, Math.PI * 2);
  c.fillStyle = "#fff";
  c.fill();
  c.drawImage(escudo, x, top, logo, logo);
  fuente(vertical ? 46 : 31);
  const marca = "FANÁTICOS DEL FÚTBOL";
  const mx = x + logo + (vertical ? 22 : 14);
  texto(marca, mx, top + logo * .7);
  texto(".", mx + c.measureText(marca).width, top + logo * .7, "#ff465c");

  const titular = datos.texto.trim().replace(/\s+/g, " ");
  const limite = vertical ? 510 : 292;
  let tam = vertical ? 114 : 75;
  function repartir(maximo) {
    const filas = [];
    let actual = "";
    for (const palabra of titular.split(" ")) {
      const intento = actual ? actual + " " + palabra : palabra;
      if (actual && c.measureText(intento).width > maximo) {
        filas.push(actual);
        actual = palabra;
      } else actual = intento;
    }
    return [...filas, actual];
  }
  let lineas;
  do {
    fuente(tam);
    lineas = repartir(ancho);
    if (lineas.length * tam * 1.16 <= limite || tam <= 24) break;
    tam -= 2;
  } while (true);
  // Equilibrar la longitud de las líneas sin reducir el tamaño del titular.
  for (let maximo = ancho * .96; maximo >= ancho * .65; maximo -= ancho * .04) {
    const filas = repartir(maximo);
    if (filas.length > lineas.length) break;
    lineas = filas;
  }
  const paso = Math.min(tam * 1.16, limite / lineas.length);
  const fin = vertical ? 1485 : 492;
  const y = fin - paso * lineas.length;
  if (vertical) fundido(0, y - 320, 0, y + 100, [[0, "#11111400"], [1, "#111114cb"]]);
  const categoria = (datos.cita ? "Fragmento" : datos.categoria || "Artículo").toLocaleUpperCase("es");
  const etiqueta = vertical ? 32 : 20;
  fuente(etiqueta, "Inter");
  const icono = datos.video ? etiqueta * 1.24 : 0;
  const largo = Math.min(c.measureText(categoria).width + icono, ancho * .52) + etiqueta;
  const cy = y - etiqueta * 1.46;
  barra(x, cy - etiqueta * 1.33, largo, etiqueta * 1.82, granate);
  if (datos.video) {
    c.beginPath();
    c.moveTo(x + etiqueta * .5, cy - etiqueta * .88);
    c.lineTo(x + etiqueta * 1.35, cy - etiqueta * .38);
    c.lineTo(x + etiqueta * .5, cy + etiqueta * .12);
    c.fillStyle = "#fff";
    c.fill();
  }
  texto(categoria, x + etiqueta / 2 + icono, cy, "#fff", largo - etiqueta - icono);
  fuente(etiqueta * .94, "Inter", 600);
  texto(datos.fecha, x + largo + etiqueta, cy, "#fff");
  fuente(tam);
  lineas.forEach((linea, i) => texto(linea, x, y + i * paso + tam, "#fff", ancho));
  const base = vertical ? 1555 : 544;
  barra(x, base, ancho, 2, "#ffffff45");
  barra(x, base, ancho * .16, 5, granate);
  fuente(vertical ? 32 : 22, "Inter", 600);
  texto("@fanaticosdelfutbolll", x, base + (vertical ? 68 : 48), "#f6f5f4");
  c.save();
  c.translate(x + ancho - 76, base + (vertical ? 35 : 22));
  c.transform(1, 0, -.33, 1, 0, 0);
  for (let i = 0; i < 3; i++) barra(i * 28, 0, 16, vertical ? 34 : 24, i === 2 ? granate : "#fff");
  c.restore();
}
