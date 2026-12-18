const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { resumenPortada } = require("../js/resumen");
const { validarFecha, validarColeccion } = require("../js/validar-colecciones");
const { recientes, recomendaciones, cambios, esquema } = require("../scripts/editorial");

test("en igualdad de fecha se destaca la última publicación y se mantiene el orden si no hay hora", () => {
  const fecha = "09/12/2026";
  const a = [{ fecha, id: "uno", categoria: "Opinión" }];
  const p = [{ fecha, link: "https://radio.es/1?ref=test" }];
  const v = [{ fecha, id: "dos" }];
  const ahora = new Date("2026-12-09T14:00Z");
  const orden = registro => resumenPortada(a, p, v, ahora, registro).titulares.map(x => x.tipo);
  assert.deepEqual(orden({}), ["Opinión", "Radio", "Vídeo"]);
  assert.deepEqual(orden({ "v:dos": 10, "p:https://radio.es/1": 20 }), ["Radio", "Vídeo", "Opinión"]);
  assert.deepEqual(orden({ "a:uno": 30, "v:dos": 40 }), ["Vídeo", "Opinión", "Radio"]);
});

test("se valida el calendario, los enlaces HTTPS y los episodios de Spotify", () => {
  validarFecha("29/02/2024");
  for (const mal of ["31/04/2026", "29/02/2026", "15/13/2025", "2026-04-04"]) assert.throws(() => validarFecha(mal));
  for (const link of ["texto", "https://open.spotify.com/show/prueba", "http://radio.es/1"]) {
    assert.throws(() => validarColeccion("programas", [{ link, fecha: "01/02/2025", titulo: "Programa" }]), /enlace/);
  }
});

test("las recomendaciones reparten lecturas sin repetir la pieza ni sus vecinas", () => {
  const piezas = Array.from({ length: 16 }, (_,i) => ({
    fecha: String(i+1).padStart(2,"0") + "/12/2026", categoria: "Crónica", titulo: "Partido", resumen: "Jornada"
  })).sort(recientes);
  assert.equal(piezas[0].fecha, "16/12/2026");
  const grupos = recomendaciones(piezas);
  grupos.forEach((g,i) => {
    assert.equal(new Set(g).size, 2);
    for(const pieza of g) assert.ok(Math.abs(piezas.indexOf(pieza)-i)>1);
  });
  assert.equal(new Set(grupos.flat()).size, piezas.length);
});

test("las ediciones se fechan sin renovar las fichas que no han cambiado", () => {
  const pieza = { titulo: "Prueba </script>", fecha: "09/12/2026", imagen: "img/test.jpg" };
  const registro = cambios([["a",pieza]], {});
  const fecha = new Date("2026-12-14T12:00Z");
  assert.deepEqual(cambios([["a",pieza]], registro, fecha), registro);
  assert.equal(cambios([["a",{...pieza,titulo:"Edición"}]],registro,fecha).a.fecha,"2026-12-14");
  const ficha = esquema(pieza, "articulos/prueba.html", registro.a.fecha);
  assert.doesNotMatch(ficha, /<\/script>/);
  assert.equal(JSON.parse(ficha).headline, pieza.titulo);
});

test("el estudio solo ofrece Automática, Blanquinegra y Declaraciones", () => {
  const plantilla = fs.readFileSync(path.join(__dirname, "../admin/estudio/plantilla.js"), "utf8");
  const menu = plantilla.match(/<select id="tema">([\s\S]*?)<\/select>/)[1];
  assert.deepEqual(Array.from(menu.matchAll(/<option value="(.*?)">(.*?)<\/option>/g), m => m.slice(1)),
    [["auto","Automática"], ["blanquinegra","Blanquinegra"], ["cita","Declaraciones"]]);
});

test("el estudio dibuja todas las medidas, temáticas y la semana con recortes válidos", async () => {
  const codigo = fs.readFileSync(path.join(__dirname, "../admin/estudio/tarjeta-social.js"), "utf8");
  const { medidas, dibujarTarjeta } = await import("data:text/javascript;base64," + Buffer.from(codigo).toString("base64"));
  const formas = { historia:[1080,1920], vertical:[1080,1350], cuadrada:[1080,1080], horizontal:[1200,630] };
  assert.deepEqual(medidas, formas);
  const textos = [];
  const ctx = new Proxy({
    measureText: t => ({width:t.length*23}),
    createLinearGradient: () => ({addColorStop(){}}),
    fillText: t => textos.push(t),
    drawImage(f,x,y,w,h) {
      assert.ok(x>=0 && y>=0);
      if (f.naturalWidth) assert.ok(x+w<=f.naturalWidth+.001 && y+h<=f.naturalHeight+.001);
    }
  }, { get: (o,k) => o[k] ?? (()=>{}) });
  const canvas = { getContext:()=>ctx, dataset:{} };
  const variantes = ["clasica","radio","blanquinegra","editorial","cita","entrevista"].map(tema => ({tema}));
  variantes.push({tema:"blanquinegra", manual:true}, {tema:"cita", manual:true});
  for (const variante of variantes) {
    for (const formato of Object.keys(formas)) {
      dibujarTarjeta(canvas, {...variante, posicion:"100% 20%", zoom:1.6, texto:"Fanáticos en un minuto",
        fecha:"17/12/2026", destacados:[{tipo:"Radio",titulo:"Pódcast"}] },
        { naturalWidth:1080, naturalHeight:1920 }, {}, formato);
      assert.deepEqual([canvas.width,canvas.height], formas[formato]);
    }
  }
  assert.equal(textos.filter(t=>t==="Pódcast").length,variantes.length * Object.keys(formas).length);
  assert.equal(textos.filter(t=>t==="“").length,4);
  assert.ok(textos.includes("FANÁTICOS EN UN MINUTO"));
  assert.ok(textos.includes("«Fanáticos en un minuto»"));
});
