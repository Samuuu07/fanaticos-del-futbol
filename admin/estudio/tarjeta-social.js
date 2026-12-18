export const medidas = {
  historia: [1080, 1920], vertical: [1080, 1350], cuadrada: [1080, 1080], horizontal: [1200, 630]
};

export function dibujarTarjeta(canvas, datos, foto, escudo, formato) {
  const [w,h] = medidas[formato];
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  const historia = formato === "historia";
  const horizontal = formato === "horizontal";
  const editorial = datos.tema === "editorial";
  const cita = datos.tema === "cita";
  const radio = datos.tema === "radio";
  const entrevista = datos.tema === "entrevista";
  const blancoNegro = datos.tema === "blanquinegra";
  const fondo = editorial ? "#f5f2eb" : radio ? "#190c1b" : "#101015";
  const papel = editorial || (datos.manual && blancoNegro);
  const tinta = papel ? "#181820" : "#fff";
  const acento = papel ? "#aa1632" : "#ff536d";
  const margen = horizontal ? 54 : 70;
  const ancho = horizontal ? 590 : w - margen * 2;
  const inicio = historia ? 196 : horizontal ? 48 : 59;
  const base = historia ? 1555 : h - (horizontal ? 86 : 122);
  const logo = horizontal ? 64 : historia ? 102 : 80;
  const familia = (px, fuente = "Oswald", peso = 700) => { c.font = peso + " " + px + "px " + fuente + ", Arial, sans-serif"; };
  function rect(x,y,b,a,color) {
    c.fillStyle = color;
    c.fillRect(x,y,b,a);
  }
  function escribir(t,x,y,color = tinta,maximo = ancho) {
    c.fillStyle = color;
    c.fillText(t,x,y,maximo);
  }
  function ajustarTexto(t,largo,altura,tam,fuente) {
    let lineas;
    do {
      familia(tam, fuente);
      lineas = [""];
      for (const palabra of t.trim().split(/\s+/)) {
        const i = lineas.length - 1;
        const siguiente = (lineas[i] + " " + palabra).trim();
        if (lineas[i] && c.measureText(siguiente).width > largo) lineas.push(palabra);
        else lineas[i] = siguiente;
      }
      if (lineas.length * tam * 1.18 <= altura) break;
      tam -= 2;
    } while (tam > 12);
    const paso = Math.min(altura / lineas.length, tam * 1.18);
    return { lineas, paso, tam, fuente, largo, alto: paso * lineas.length };
  }
  function imprimir({ lineas, paso, tam, fuente, largo }, x, arriba) {
    familia(tam, fuente);
    lineas.forEach((l,i) => escribir(l,x,arriba + i * paso + paso * .82,tinta,largo));
  }
  function bloque(t,x,fin,largo,altura,tam,fuente = "Oswald") {
    const texto = ajustarTexto(t,largo,altura,tam,fuente);
    imprimir(texto,x,fin-texto.alto);
    return fin-texto.alto;
  }

  const semanal = datos.destacados?.length;
  const fin = semanal ? Math.round(base * (horizontal ? .44 : .55)) : base - (horizontal ? 37 : 61);
  const tipo = (datos.cita ? "Fragmento" : datos.categoria || "Artículo").toLocaleUpperCase("es");

  // Ajustar siempre desde la imagen original, con las proporciones intactas.
  function fotografia(izq,alto) {
    const escala = Math.max((w-izq)/foto.naturalWidth, alto/foto.naturalHeight) * datos.zoom;
    const [fx,fy] = datos.posicion.split(" ").map(p => parseFloat(p)/100);
    const dx = Math.max(0, foto.naturalWidth * escala - (w-izq));
    const dy = Math.max(0, foto.naturalHeight * escala - alto);
    canvas.dataset.margen = [dx,dy].join(",");
    c.save();
    if (blancoNegro) c.filter = "grayscale(100%) contrast(110%)";
    c.drawImage(foto,dx*fx/escala,dy*fy/escala,(w-izq)/escala,alto/escala,izq,0,w-izq,alto);
    c.restore();
  }
  function marca(color) {
    c.fillStyle="#fff";
    c.beginPath();
    c.arc(margen+logo/2,inicio+logo/2,logo/2,0,Math.PI*2);
    c.fill();
    c.drawImage(escudo,margen,inicio,logo,logo);
    familia(horizontal ? 31 : 44);
    const mx=margen+logo+18;
    escribir("FANÁTICOS DEL FÚTBOL",mx,inicio+logo*.7,color);
    escribir(".",mx+c.measureText("FANÁTICOS DEL FÚTBOL").width,inicio+logo*.7,acento);
  }
  function automatica() {
    const izq = horizontal ? 500 : 0;
    const alto = horizontal ? h : fin + 40;
    rect(0,0,w,h,fondo);
    fotografia(izq,alto);
    const grad = horizontal ? c.createLinearGradient(izq,0,w,0) : c.createLinearGradient(0,0,0,alto);
    if (horizontal) {
      grad.addColorStop(0,fondo);
      grad.addColorStop(.24,fondo+"ed");
      grad.addColorStop(.9,fondo+"00");
    } else {
      grad.addColorStop(0,fondo+"ef");
      grad.addColorStop(historia ? .18 : .12,fondo+"bc");
      grad.addColorStop(.36,fondo+(semanal ? "72" : "05"));
      grad.addColorStop(.83,fondo+"ee");
      grad.addColorStop(1,fondo);
    }
    rect(izq,0,w-izq,alto,grad);
    if (blancoNegro) {
      c.save();
      c.transform(1,0,-.26,1,0,0);
      for(let i=0;i<3;i++) rect(w-95+i*34,0,18,h,"#bc1935b0");
      c.restore();
    }
    if (entrevista) {
      c.save();
      c.translate(w-margen-50, horizontal ? h-98 : inicio+logo/2);
      c.fillStyle="#be1637";
      c.beginPath(); c.arc(0,0,44,0,2*Math.PI); c.fill();
      c.fillStyle="#fff"; c.beginPath(); c.moveTo(-11,-17); c.lineTo(17,0); c.lineTo(-11,17); c.fill();
      c.restore();
    }
    marca(tinta);
    const etiqueta = horizontal ? 20 : 29;
    const titulo = cita ? "«" + datos.texto.replace(/^[«“]|[»”]$/g,"") + "»" : datos.texto;
    const espacio = Math.min(historia ? 540 : horizontal ? 290 : 365, fin-inicio-logo-3*etiqueta-15);
    const arriba = bloque(titulo,margen,fin,ancho,espacio,horizontal ? 73 : historia ? 112 : 93,editorial || cita ? "Georgia" : "Oswald");
    familia(etiqueta,"Inter");
    const largo = Math.min(c.measureText(tipo).width,ancho*.52)+etiqueta;
    const cy = arriba - etiqueta*1.35;
    rect(margen,cy-etiqueta*1.28,largo,etiqueta*1.8,"#bd1933");
    escribir(tipo,margen+etiqueta/2,cy,"#fff",largo-etiqueta);
    escribir(datos.fecha,margen+largo+etiqueta,cy,tinta,ancho-largo-etiqueta);
  }

  // Repartir los titulares cortos sin dejar una palabra sola al final.
  function equilibrar(lineas) {
    if (lineas.length > 4) return;
    const anchoDe = t => c.measureText(t).width;
    for (let i = lineas.length-1; i > 0; i--) {
      const palabras = lineas[i-1].split(" ");
      while (palabras.length > 1) {
        const siguiente = palabras.pop() + " " + lineas[i];
        if (anchoDe(siguiente) >= anchoDe(lineas[i-1])) break;
        lineas[i-1] = palabras.join(" ");
        lineas[i] = siguiente;
      }
    }
  }

  function manual() {
    const crema = "#f7f5ef", vino = "#390c1c";
    const corte = margen + ancho + 42;
    const etiqueta = horizontal ? 19 : 29;
    const titulo = blancoNegro ? datos.texto.toLocaleUpperCase("es") : datos.texto.replace(/^[«“"](.+)[»”"]$/s,"$1");
    const maxAlto = horizontal ? (semanal ? 72 : 268) : Math.min(h*.32,fin-inicio-logo-180);
    const tam = horizontal ? 66 : historia ? 114 : 94;
    const texto = ajustarTexto(titulo,ancho,maxAlto,cita ? tam*.86 : tam,cita ? "Georgia" : "Oswald");
    equilibrar(texto.lineas);
    const arriba = horizontal ? (inicio+logo+fin-texto.alto)/2+34 : fin-texto.alto;
    const linea = arriba - (horizontal ? 20 : 34);
    const alto = horizontal ? h : linea - 68;
    const izq = horizontal ? corte : 0;
    rect(0,0,w,h,blancoNegro ? crema : vino);
    fotografia(izq,alto);
    if (!horizontal) {
      const sombra = c.createLinearGradient(0,0,0,inicio+logo+150);
      sombra.addColorStop(0,"#08070bee");
      sombra.addColorStop(.64,"#08070b88");
      sombra.addColorStop(1,"#08070b00");
      rect(0,0,w,alto,sombra);
    }
    if (blancoNegro) {
      // Franja de la camiseta en la unión de la foto con el titular.
      if (horizontal) rect(corte,0,9,h,acento);
      else rect(0,alto-9,w,9,acento);
      for (let i=0;i<5;i++) {
        const color = i%2 ? crema : "#111115";
        if (horizontal) rect(corte-35+i*14,h-105,14,105,color);
        else rect(w-margen-150+i*30,alto-55,30,55,color);
      }
    } else {
      const grad = horizontal ? c.createLinearGradient(izq,0,w,0) : c.createLinearGradient(0,alto*.42,0,alto);
      grad.addColorStop(0,horizontal ? vino : vino+"00");
      grad.addColorStop(1,horizontal ? vino+"00" : vino);
      rect(izq,0,w-izq,alto,grad);
    }
    marca(horizontal ? tinta : "#fff");
    const offset = cita ? etiqueta*3.4 : etiqueta*.85;
    if (cita) {
      c.font = "bold "+etiqueta*6+"px Georgia, serif";
      escribir("“",margen-4,linea+etiqueta*2.7,"#ff8595",offset-12);
    } else {
      rect(margen,linea-etiqueta,etiqueta*.31,etiqueta*1.1,acento);
    }
    familia(etiqueta,"Inter");
    const largo = Math.min(c.measureText(tipo).width,ancho*.51);
    escribir(tipo,margen+offset,linea,blancoNegro ? acento : "#ffadba",largo);
    const fechaX = offset+largo+etiqueta;
    escribir(datos.fecha,margen+fechaX,linea,tinta,ancho-fechaX);
    imprimir(texto,margen,arriba);
  }
  // Automática conserva sus variantes originales, también para Análisis y citas.
  if (datos.manual) manual();
  else automatica();
  if (semanal) {
    const paso=(base-fin-14)/3;
    datos.destacados.forEach((item,i)=>{
      const y=fin+paso*i+10;
      rect(margen,y,ancho,2,papel?"#1113":"#fff4");
      familia(horizontal?16:24,"Inter");
      escribir("0"+(i+1)+"   /   "+item.tipo.toLocaleUpperCase("es"),margen,y+paso*.29,acento);
      bloque(item.titulo,margen,y+paso*.89,ancho,paso*.53,horizontal?26:44);
    });
  }
  rect(margen,base,ancho,2,papel?"#1113":"#fff5");
  rect(margen,base,ancho*.16,6,"#c51634");
  familia(horizontal?22:30,"Inter",600);
  escribir("@fanaticosdelfutbolll",margen,base+(horizontal?49:66));
  const final=margen+ancho;
  if(radio){
    for(let i=0;i<32;i++){
      const largo=7+Math.abs(Math.sin(i*1.74)*Math.cos(i*.32))*(horizontal?30:55);
      rect(final-i*6,base+(horizontal?40:54)-largo/2,3,largo,i%3?acento:tinta);
    }
  } else {
    c.save();
    c.translate(final-76,base+(horizontal?22:34));
    c.transform(1,0,-.33,1,0,0);
    for(let i=0;i<3;i++)rect(i*28,0,16,horizontal?24:34,i===2?acento:tinta);
    c.restore();
  }
}
