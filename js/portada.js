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

// El acceso destacado caduca a los siete días. El resto de la cabecera permanece estable.
function accesoReciente(item) {
  if (!item || item.dias >= 7) return null;
  if (item.tipo === "Crónica") return { texto: "Leer la crónica", icono: "news" };
  if (item.tipo === "Radio") return { texto: "Escuchar último programa", icono: "headphones" };
  if (item.tipo === "Vídeo") return { texto: "Ver último vídeo", icono: "play" };
  return null;
}

function destacarPortada(item) {
  const acceso = accesoReciente(item);
  if (!acceso) return;
  const boton = document.querySelector(item.externo ? ".hero-cta .btn-ghost-light" : ".hero-cta .btn-primary");
  boton.href = item.href;
  boton.innerHTML = ICONS[acceso.icono] + acceso.texto;
  boton.title = item.titulo;
  if (item.externo) {
    boton.target = "_blank";
    boton.rel = "noopener";
  }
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
    franja.querySelector(".headlines-label").textContent = item.categoria ? "Titulares" : item.tipo;
    enlace.href = item.href;
    enlace.target = item.externo ? "_blank" : "_self";
    enlace.rel = item.externo ? "noopener" : "";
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
  const videos = document.querySelector(".home-videos");
  const tarjetas = Array.from(videos?.querySelectorAll(".video-card") || []);
  const portada = document.createElement("div");
  if (tarjetas.length) {
    // Reutilizar las tarjetas y sus encuadres generados. Sin JS siguen en la sección original.
    seccion.classList.add("weekly-media");
    portada.className = "week-video";
    lista.before(portada);
    seccion.querySelector(".eyebrow").textContent = "Vídeos y actualidad";
    seccion.querySelector(".weekly-layout").append(videos.querySelector(".section-link"));
    videos.hidden = true;
  }
  let indice = 0;
  function mostrar(paso) {
    indice += paso;
    const semana = semanas[indice];
    anterior.disabled = indice === semanas.length - 1;
    siguiente.disabled = indice === 0;
    seccion.querySelector("[data-range]").textContent = semana.rango;
    let items = semana.items;
    if (tarjetas.length) {
      // Priorizar el vídeo de esa semana. Si no lo hay, separar el último por su fecha.
      const deLaSemana = tarjetas.find(t => items.some(item => item.href === t.getAttribute("href")));
      const destacado = deLaSemana || tarjetas[0];
      const enlace = destacado.getAttribute("href");
      portada.replaceChildren(destacado);
      if (!deLaSemana) {
        const aviso = document.createElement("span");
        aviso.className = "week-latest";
        aviso.textContent = "Último vídeo";
        portada.append(aviso);
      }
      items = items.filter(item => item.href !== enlace);
      seccion.classList.toggle("week-single", !items.length);
      lista.hidden = !items.length;
    }
    lista.innerHTML = items.map(item => `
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
  marco.addEventListener("load", () => marco.parentElement.removeAttribute("aria-busy"));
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
    marco.title = boton.textContent + " · " + boton.parentElement.getAttribute("aria-label");
    marco.parentElement.setAttribute("aria-busy", "true");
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
  module.exports = { resumenPortada, accesoReciente };
} else {
  iniciarPartidos();
  document.addEventListener("datosListos", () => {
    const videos = JSON.parse(document.getElementById("videos-semana")?.textContent || "[]");
    const { titulares, semanas } = resumenPortada(window.ARTICULOS || [], window.PROGRAMAS || [], videos);
    iniciarTitulares(titulares);
    destacarPortada(titulares[0]);
    iniciarSemanas(semanas);
  });
}
