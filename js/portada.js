// Fechas de publicación sin hora. Contamos días de calendario de Madrid, incluidos los cambios de hora.
const DIA = 86400000;
function resumenPortada(articulos, programas, videos, ahora = new Date()) {
  const fechaLocal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(ahora);
  const hoy = Date.parse(fechaLocal);
  const piezas = [
    ...articulos.map(a => ({ ...a, tipo: a.categoria, href: `articulos/${a.id}.html` })),
    ...programas.map(p => ({ ...p, tipo: "Radio", href: p.link, externo: true })),
    ...videos.map(v => ({ ...v, tipo: "Vídeo", href: `videos/${v.id}.html` }))
  ].map(p => {
    const iso = String(p.fecha || "").split("/").reverse().join("-");
    return { ...p, iso, dias: (hoy - Date.parse(iso)) / DIA };
  }).filter(p => p.dias >= 0 && p.dias < 28).sort((a, b) => a.dias - b.dias);

  const titulares = piezas.filter(p => p.categoria && p.dias < 14).slice(0, 3);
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

function iniciarTitulares(items) {
  if (!items.length) return;
  const franja = document.querySelector("[data-headlines]");
  const enlace = franja.querySelector(".headline");
  const fecha = enlace.querySelector("time");
  const pausa = franja.querySelector("[data-pause]");
  const movimiento = matchMedia("(prefers-reduced-motion: reduce)");
  let indice = 0, temporizador, pausado = movimiento.matches;

  function mostrar(paso) {
    indice = (indice + paso + items.length) % items.length;
    const item = items[indice];
    enlace.href = item.href;
    enlace.querySelector("span").textContent = item.titulo;
    fecha.dateTime = item.iso;
    fecha.textContent = item.dias === 0 ? "Hoy" : item.dias === 1 ? "Ayer" : item.fecha.slice(0, 5);
    if (paso && !movimiento.matches) enlace.animate?.([{ opacity: .35 }, { opacity: 1 }], 200);
  }
  franja.hidden = false;
  mostrar(0);
  if (items.length === 1) {
    franja.querySelector(".headline-controls").hidden = true;
    return;
  }

  function sincronizar() {
    clearInterval(temporizador);
    pausa.setAttribute("aria-label", pausado ? "Reanudar titulares" : "Pausar titulares");
    pausa.classList.toggle("paused", pausado);
    if (!pausado && !document.hidden && !enlace.matches(":hover, :focus")) {
      temporizador = setInterval(() => mostrar(1), 8000);
    }
  }
  pausa.addEventListener("click", () => { pausado = !pausado; sincronizar(); });
  franja.querySelectorAll("[data-step]").forEach(boton => boton.addEventListener("click", () => {
    pausado = true;
    mostrar(Number(boton.dataset.step));
    sincronizar();
  }));
  for (const evento of ["mouseenter", "mouseleave", "focusin", "focusout"]) {
    enlace.addEventListener(evento, () => requestAnimationFrame(sincronizar));
  }
  document.addEventListener("visibilitychange", sincronizar);
  movimiento.addEventListener("change", () => { pausado = movimiento.matches; sincronizar(); });
  sincronizar();
}

function iniciarSemanas(semanas) {
  if (!semanas.length) return;
  const seccion = document.querySelector(".weekly");
  const anterior = seccion.querySelector("[data-older]");
  const siguiente = seccion.querySelector("[data-newer]");
  const lista = seccion.querySelector(".week-items");
  let indice = 0;
  function mostrar(paso) {
    indice += paso;
    const semana = semanas[indice];
    anterior.disabled = indice === semanas.length - 1;
    siguiente.disabled = indice === 0;
    seccion.querySelector("[data-range]").textContent = semana.rango;
    lista.innerHTML = semana.items.map(item => `
      <li><a href="${escapeHtml(item.href)}" data-category="${escapeHtml(item.tipo)}"
        ${item.externo ? 'target="_blank" rel="noopener"' : ""}>
        <time datetime="${item.iso}">${escapeHtml(item.fecha.slice(0, 5))}</time>
        <span class="week-kind">${escapeHtml(item.tipo)}</span>
        <strong>${escapeHtml(item.titulo)}</strong>
        <span class="week-arrow" aria-hidden="true">${item.externo ? "↗" : "→"}</span>
      </a></li>`).join("");
  }
  anterior.addEventListener("click", () => mostrar(1));
  siguiente.addEventListener("click", () => mostrar(-1));
  anterior.hidden = siguiente.hidden = semanas.length === 1;
  mostrar(0);
  seccion.hidden = false;
}

function iniciarPartidos() {
  const dialogo = document.getElementById("partidos");
  const entrada = document.querySelector(".match-trigger");
  const marco = dialogo.querySelector("iframe");
  const opciones = dialogo.querySelectorAll("[data-widget]");
  function mostrar(boton) {
    opciones.forEach(b => b.setAttribute("aria-pressed", String(b === boton)));
    const tema = document.documentElement.dataset.theme;
    const url = new URL("https://ninjascore.com/embed/" + boton.dataset.widget);
    url.searchParams.set("lang", "es");
    url.searchParams.set("theme", tema);
    url.searchParams.set("accent", tema === "dark" ? "ff8492" : "bd1933");
    url.searchParams.set("bg", tema === "dark" ? "211f22" : "ffffff");
    url.searchParams.set("text", tema === "dark" ? "f6f5f4" : "16191b");
    if (boton.dataset.widget.startsWith("league")) url.searchParams.set("team", "5719");
    marco.title = boton.textContent + " · Burgos CF";
    marco.src = url.href;
  }
  opciones.forEach(b => b.addEventListener("click", () => mostrar(b)));
  entrada.hidden = false;
  entrada.addEventListener("click", () => {
    dialogo.showModal();
    mostrar(opciones[0]);
  });
  dialogo.addEventListener("close", () => marco.removeAttribute("src"));
  dialogo.addEventListener("click", e => {
    if (e.target !== dialogo) return;
    const { left, right, top, bottom } = dialogo.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialogo.close();
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { resumenPortada };
} else {
  iniciarPartidos();
  document.addEventListener("datosListos", () => {
    const videos = JSON.parse(document.getElementById("videos-semana")?.textContent || "[]");
    const { titulares, semanas } = resumenPortada(window.ARTICULOS || [], window.PROGRAMAS || [], videos);
    iniciarTitulares(titulares);
    iniciarSemanas(semanas);
  });
}
