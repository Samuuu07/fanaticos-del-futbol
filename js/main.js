/* ============================================================
   FANÁTICOS DEL FÚTBOL — Lógica compartida
   ============================================================ */

/* ---------- Escapar HTML (todo lo que viene del CMS es texto, no marcado) ---------- */
function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ---------- Iconos SVG reutilizables ---------- */
const ICONS = {
  heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21 3.8 13A5.8 5.8 0 0 1 12 4.8 5.8 5.8 0 0 1 20.2 13Z"/></svg>`,
  news: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h4v4H7zM14 9h3m-3 4h3M7 16h10"/></svg>`,
  headphones: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4.5" height="8" rx="2"/><rect x="16.5" y="12" width="4.5" height="8" rx="2"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23.3 22h-6.9l-5.4-6.6L4.8 22H1.7l8.1-9.3L1 2h7l4.9 6z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 3c.5 2.4 2 4 4.6 4.2V10c-1.6 0-3.1-.5-4.4-1.4v6.6a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v2.7a2.9 2.9 0 1 0 2 2.8V3H14z"/></svg>`,
  external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>`
};

/* ---------- Menú móvil ---------- */
function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".main-nav");
  if (!toggle || !nav) return;
  const setOpen = (isOpen) => {
    nav.classList.toggle("open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.setAttribute("aria-label", isOpen ? "Cerrar menú" : "Abrir menú");
  };
  const header = toggle.closest("header");
  header.classList.add("interactive");
  toggle.addEventListener("click", event => {
    const opening = !nav.classList.contains("open");
    setOpen(opening);
    if (opening && event.detail === 0) nav.querySelector("a")?.focus();
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (nav.classList.contains("open") && !header.contains(event.target)) setOpen(false);
  });
  header.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  window.matchMedia("(max-width: 61rem)").addEventListener("change", () => setOpen(false));
}

/* ---------- Revelado al hacer scroll ---------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (!("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("in-view"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  items.forEach(el => io.observe(el));
}

/* ---------- Año en el footer ---------- */
function initFooterYear() {
  const el = document.querySelector("[data-year]");
  if (el) el.textContent = new Date().getFullYear();
}

/* ---------- Progreso de lectura ---------- */
function initReadingProgress() {
  const content = document.querySelector(".article-layout > .article-content");
  if (!content) return;

  const article = content.parentElement;
  const bar = document.createElement("div");
  bar.className = "reading-progress";
  bar.setAttribute("aria-hidden", "true");
  article.prepend(bar);

  let frame = 0;
  function update() {
    frame = 0;
    const start = article.getBoundingClientRect().top;
    const end = content.getBoundingClientRect().bottom - window.innerHeight;
    const distance = end - start;
    const progress = distance > 0 ? Math.max(0, Math.min(1, -start / distance)) : 0;
    bar.style.transform = `scaleX(${progress})`;
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);
  if ("ResizeObserver" in window) {
    new ResizeObserver(scheduleUpdate).observe(article);
  }
  update();
}

/* ---------- Foto completa y vuelta al inicio ---------- */
function initPhotoViewer() {
  const figure = document.querySelector(".article-story .article-featured-media");
  if (!figure || !window.HTMLDialogElement) return;
  const trigger = document.createElement("button");
  trigger.className = "photo-expand";
  trigger.type = "button";
  trigger.setAttribute("aria-label", "Ampliar fotografía");
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>`;
  figure.append(trigger);

  const dialog = document.createElement("dialog");
  dialog.className = "photo-viewer";
  dialog.setAttribute("aria-label", "Fotografía del artículo");
  dialog.innerHTML = '<button type="button" class="dialog-close" aria-label="Cerrar fotografía">×</button>';
  document.body.append(dialog);
  trigger.addEventListener("click", () => {
    if (!dialog.querySelector("img")) {
      const photo = new Image();
      photo.src = figure.querySelector("img").src;
      photo.alt = document.querySelector(".article-header h1").textContent;
      dialog.append(photo);
    }
    dialog.showModal();
  });
  dialog.addEventListener("click", () => dialog.close());
}

function initBackToTop() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "back-top";
  button.title = "Volver arriba";
  button.setAttribute("aria-label", button.title);
  button.innerHTML = `<svg viewBox="0 0 44 44" aria-hidden="true" fill="none" stroke-width="2">
    <circle cx="22" cy="22" r="20" pathLength="100" stroke-dasharray="100"/>
    <path d="M22 30V14m-7 7 7-7 7 7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  document.body.append(button);
  const ring = button.querySelector("circle");
  let frame;
  function update() {
    frame = null;
    const distance = document.documentElement.scrollHeight - innerHeight;
    button.classList.toggle("visible", scrollY > Math.min(540, innerHeight * .8));
    ring.style.strokeDashoffset = 100 - 100 * Math.min(1, Math.max(0, scrollY / (distance || 1)));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  for (const event of ["scroll", "resize", "pageshow"]) window.addEventListener(event, schedule, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.body);
  button.addEventListener("click", () => {
    document.querySelector(".brand")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });
  update();
}

/* Miniaturas verticales y reproductores sociales */
function initVideoCovers() {
  document.querySelectorAll(".video-card .card-media img, .reel-cover img").forEach(img => {
    function ajustar() {
      const contenedor = img.parentElement;
      if (!contenedor) return;
      const vertical = img.naturalHeight > img.naturalWidth;
      contenedor.classList.toggle("portrait-cover", vertical);
      if (vertical && contenedor.matches(".reel-cover")) {
        contenedor.style.setProperty("--portrait-ratio", Math.max(9 / 16, img.naturalWidth / img.naturalHeight));
      }
    }
    if (img.complete) ajustar();
    else img.addEventListener("load", ajustar, { once: true });
  });
}

function initTikTok() {
  const contenedor = document.querySelector(".video-tiktok");
  const plantilla = contenedor?.querySelector("template");
  if (!plantilla) return;
  const portada = contenedor.querySelector(".reel-cover");
  const reproductor = plantilla.content.querySelector("iframe").cloneNode();
  // TikTok puede esperar al primer clic para enviar onPlayerReady.
  // Mostramos los controles desde el inicio y limitamos solo la espera de carga.
  const espera = setTimeout(mostrarPortada, 15000);
  function cargado() {
    clearTimeout(espera);
  }
  function mostrarPortada() {
    clearTimeout(espera);
    window.removeEventListener("message", recibir);
    reproductor.remove();
    portada.hidden = false;
  }
  function recibir(evento) {
    if (evento.origin !== "https://www.tiktok.com" || evento.source !== reproductor.contentWindow) return;
    switch (evento.data?.type) {
      case "onPlayerReady":
      case "onStateChange":
      case "onCurrentTime":
        cargado();
        break;
      case "onPlayerError":
      case "onError":
        mostrarPortada();
        break;
    }
  }
  window.addEventListener("message", recibir);
  reproductor.addEventListener("load", cargado, { once: true });
  reproductor.addEventListener("error", mostrarPortada, { once: true });
  portada.hidden = true;
  contenedor.append(reproductor);
}

/* ---------- Compartir un artículo o Reel ---------- */
function initArticleShare() {
  const controls = document.querySelector("[data-share-controls]");
  if (!controls) return;

  const button = controls.querySelector("button");
  const status = document.querySelector("[data-share-status]");
  const url = document.querySelector('link[rel="canonical"]')?.href || location.href;
  const title = document.querySelector(".article-header h1").textContent;
  controls.hidden = false;
  button.addEventListener("click", async () => {
    status.textContent = "";
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Enlace copiado";
    } catch {
      status.textContent = "No se pudo copiar. Puedes copiarlo desde la barra del navegador.";
    }
  });
}

/* ---------- Ticker de cifras (hero de inicio) ---------- */
function renderTicker() {
  const el = document.querySelector("[data-ticker]");
  if (!el) return;
  if (window.ARTICULOS_ERROR || window.PROGRAMAS_ERROR) {
    el.innerHTML = `<div class="ticker-item"><div class="ticker-label" style="color:#ff9d9d;">No se ha podido cargar el contenido. Recarga la página en un momento.</div></div>`;
    return;
  }
  const ARTICULOS = window.ARTICULOS || [];
  const PROGRAMAS = window.PROGRAMAS || [];
  const ultimoArticulo = ARTICULOS.reduce((fecha, articulo) =>
    fechaOrdenable(articulo.fecha) > fechaOrdenable(fecha) ? articulo.fecha : fecha, "");
  const ultimoPrograma = PROGRAMAS[0]?.fecha;
  const totalVideos = Number(document.querySelector("[data-video-count]")?.dataset.videoCount) || 0;
  el.innerHTML = `
    <a class="ticker-item" href="articulos.html">
      <div class="ticker-num">${String(ARTICULOS.length).padStart(2, "0")}</div>
      <div class="ticker-label">Artículos publicados</div>
      ${ultimoArticulo ? `<div class="ticker-date">Último · ${escapeHtml(ultimoArticulo)}</div>` : ""}
    </a>
    <a class="ticker-item" href="programas.html">
      <div class="ticker-num">${String(PROGRAMAS.length).padStart(2, "0")}</div>
      <div class="ticker-label">Programas</div>
      ${ultimoPrograma ? `<div class="ticker-date">Último · ${escapeHtml(ultimoPrograma)}</div>` : ""}
    </a>
    <a class="ticker-item" href="videos.html">
      <div class="ticker-num">${String(totalVideos).padStart(2, "0")}</div>
      <div class="ticker-label">Vídeos y entrevistas</div>
    </a>
    <div class="ticker-item">
      <div class="ticker-num">Martes</div>
      <div class="ticker-label">En directo cada semana</div>
      <div class="ticker-date">23:00–00:00</div>
    </div>
  `;
}

/* ---------- Tarjeta de artículo ---------- */
function articleCardHTML(a) {
  const position = value => CSS.supports("object-position", value) ? escapeHtml(value) : "center center";
  const regular = position(a.imagen_pos);
  const featured = a.imagen_pos_destacada ? position(a.imagen_pos_destacada) : regular;
  return `
    <a class="card reveal" data-novedad="a:${escapeHtml(a.id)}" data-category="${escapeHtml(a.categoria)}" href="articulos/${escapeHtml(a.id)}.html">
      <div class="card-media">
        <img src="${escapeHtml(imagenParaWeb(a.imagen))}" alt="" loading="lazy" style="--card-focus:${regular}; --featured-focus:${featured}">
        <span class="card-tag">${escapeHtml(a.categoria)}</span>
      </div>
      <div class="card-body">
        <span class="card-date">${escapeHtml(a.fecha)}</span>
        <h3>${escapeHtml(a.titulo)}</h3>
        <p class="card-excerpt">${escapeHtml(a.resumen)}</p>
        <span class="card-more">Leer artículo</span>
      </div>
    </a>
  `;
}

/* ---------- Fila de programa ---------- */
function programRowHTML(p) {
  const integrado = typeof episodioSpotify === "function" && episodioSpotify(p.link);
  const etiqueta = integrado ? "Escuchar" : "Escuchar ↗";
  return `
    <div class="program-row reveal" data-novedad="p:${escapeHtml(String(p.link || "").split(/[?#]/)[0])}">
    <div class="program-thumb"><img src="${escapeHtml(imagenParaWeb(p.imagen))}" alt="" loading="lazy" style="object-position:${escapeHtml(p.imagen_pos || 'center 20%')}"></div>
    <div class="program-date"><span class="soundwave" aria-hidden="true"></span>${escapeHtml(p.fecha)}</div>
    <h3 class="program-title">${escapeHtml(p.titulo)}</h3>
    <a class="program-listen" href="${escapeHtml(p.link)}" target="_blank" rel="noopener">${ICONS.play}<span>${etiqueta}</span><span class="sr-only"> ${escapeHtml(p.titulo)}${integrado ? " en esta página" : " (nueva pestaña)"}</span></a>
    </div>
  `;
}

/* ---------- Render de grids en cada página ---------- */
function renderArticlesGrid(selector, limit) {
  const el = document.querySelector(selector);
  if (!el) return;
  if (window.ARTICULOS_ERROR) {
    el.innerHTML = `<p class="empty-state">No se han podido cargar los artículos. Vuelve a intentarlo en unos minutos.</p>`;
    return;
  }
  const ARTICULOS = window.ARTICULOS || [];
  const items = limit ? [...ARTICULOS].sort((a, b) => fechaOrdenable(b.fecha).localeCompare(fechaOrdenable(a.fecha))).slice(0, limit) : ARTICULOS;
  el.innerHTML = items.length ? items.map(articleCardHTML).join("") : `<p class="empty-state">Todavía no hay artículos publicados.</p>`;
}

function renderProgramsList(selector) {
  const el = document.querySelector(selector);
  if (!el) return;
  if (window.PROGRAMAS_ERROR) {
    el.innerHTML = `<p class="empty-state">No se han podido cargar los programas. Vuelve a intentarlo en unos minutos.</p>`;
    return;
  }
  const PROGRAMAS = window.PROGRAMAS || [];
  const items = el.dataset.limit ? PROGRAMAS.slice(0, Number(el.dataset.limit)) : PROGRAMAS;
  el.innerHTML = items.length ? items.map(programRowHTML).join("") : `<p class="empty-state">Todavía no hay programas publicados.</p>`;
}

function initArchiveFilters(entries, singular, plural) {
  const toolbar = document.querySelector("[data-archive-tools]");
  if (!toolbar || !entries.length) return;

  const search = toolbar.querySelector("[data-search]");
  const categories = toolbar.querySelector("[data-categories]");
  const status = document.querySelector("[data-results]");
  const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const searchable = entries.map(({ card, category, text }) => ({ card, category, text: normalize(text) }));
  const values = [...new Set(entries.map(entry => entry.category).filter(Boolean))];
  const initialParams = new URLSearchParams(location.search);
  const initialCategory = initialParams.get("categoria");
  let active = values.includes(initialCategory) ? initialCategory : "";
  search.value = initialParams.get("q") || "";

  function update() {
    const term = normalize(search.value.trim());
    let count = 0;
    searchable.forEach(({ card, category, text }) => {
      const visible = (!active || category === active) && text.includes(term);
      card.hidden = !visible;
      if (visible) count++;
    });
    status.textContent = count ? `${count} ${count === 1 ? singular : plural}`
      : `No hay ${plural} que coincidan. Prueba con otra búsqueda o categoría.`;
  }

  function updateSearchUrl() {
    const url = new URL(location.href);
    const query = search.value.trim();
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (active) url.searchParams.set("categoria", active);
    else url.searchParams.delete("categoria");
    if (url.href !== location.href) history.replaceState(history.state, "", url);
    update();
  }

  for (const category of ["", ...values.sort((a, b) => a.localeCompare(b, "es"))]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category || "Todas";
    button.setAttribute("aria-pressed", String(category === active));
    button.setAttribute("aria-controls", search.getAttribute("aria-controls"));
    button.addEventListener("click", () => {
      active = category;
      for (const item of categories.children) item.setAttribute("aria-pressed", String(item === button));
      updateSearchUrl();
    });
    categories.append(button);
  }
  search.addEventListener("input", updateSearchUrl);
  toolbar.hidden = false;
  update();
}

function initArticleFilters() {
  const articles = window.ARTICULOS || [];
  const entries = Array.from(document.querySelectorAll("#archivo .card"), (card, index) => {
    const article = articles[index];
    return {
      card,
      category: article.categoria,
      text: [article.titulo, article.autor, article.categoria, ...article.parrafos].join(" ")
    };
  });
  initArchiveFilters(entries, "artículo", "artículos");
}

function initVideoFilters() {
  const boton = document.querySelector(".gallery-toggle");
  const archivo = document.querySelector(".video-grid#archivo-videos");
  if (boton && archivo) {
    boton.hidden = false;
    function vista(vertical) {
      archivo.classList.toggle("portrait-grid", vertical);
      boton.setAttribute("aria-pressed", String(vertical));
    }
    vista(new URLSearchParams(location.search).get("vista") === "vertical");
    boton.addEventListener("click", () => {
      const vertical = !archivo.classList.contains("portrait-grid");
      vista(vertical);
      const url = new URL(location.href);
      if (vertical) url.searchParams.set("vista", "vertical");
      else url.searchParams.delete("vista");
      history.replaceState(history.state, "", url);
    });
  }
  const entries = Array.from(document.querySelectorAll("#archivo-videos .video-card"), card => ({
    card,
    category: card.dataset.category,
    text: card.dataset.searchText
  }));
  initArchiveFilters(entries, "vídeo", "vídeos");
}

async function marcarNovedades() {
  const tarjetas = document.querySelectorAll("[data-novedad]");
  if (!tarjetas.length) return;
  try {
    const res = await fetch("data/novedades.json", { cache: "no-store" });
    if (!res.ok) return;
    const registro = await res.json();
    for (const tarjeta of tarjetas) {
      const inicio = registro[tarjeta.dataset.novedad];
      const falta = inicio + 86400000 - Date.now();
      if (!Number.isFinite(inicio) || falta <= 0 || falta > 86400000) continue;
      const marca = document.createElement("span");
      marca.className = "new-badge";
      marca.textContent = "Nuevo";
      const meta = tarjeta.querySelector(".card-date, .video-meta, .program-date");
      if (!meta || meta.querySelector(".new-badge")) continue;
      meta.append(marca);
      setTimeout(() => marca.remove(), falta);
    }
  } catch { /* La lista funciona también sin el índice de publicaciones. */ }
}

/* ---------- Inyectar iconos estáticos (header/footer social) ---------- */
function injectStaticIcons() {
  document.querySelectorAll("[data-icon]").forEach(el => {
    const name = el.getAttribute("data-icon");
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}

/* ---------- Init general ---------- */
document.addEventListener("DOMContentLoaded", () => {
  injectStaticIcons();
  document.querySelectorAll("[data-social]").forEach(link => {
    if (typeof REDES !== "undefined" && REDES[link.dataset.social]) link.href = REDES[link.dataset.social];
  });
  initNav();
  initFooterYear();
  initReadingProgress();
  initPhotoViewer();
  initBackToTop();
  initArticleShare();
  initVideoCovers();
  initTikTok();
  initVideoFilters();
  if (!document.querySelector("[data-articles-grid], [data-programs-list]")) marcarNovedades();
});

// Cada columna se muestra en cuanto llegan sus datos, aunque la otra siga cargando.
function alCargarLista(selector, evento, renderizar) {
  const lista = document.querySelector(selector);
  if (!lista) return;
  lista.setAttribute("aria-busy", "true");
  const espera = setTimeout(() => {
    const cantidad = lista.matches(".programs-list") ? 5 : 3;
    lista.innerHTML = '<div class="skeleton" aria-hidden="true"></div>'.repeat(cantidad);
  }, 180);
  document.addEventListener(evento, () => {
    clearTimeout(espera);
    renderizar();
    lista.removeAttribute("aria-busy");
  }, { once: true });
}

alCargarLista("[data-articles-grid]", "articulosListos", () => {
  renderArticlesGrid("[data-articles-grid]", Number(document.body.dataset.articlesLimit));
  initArticleFilters();
});
alCargarLista("[data-programs-list]", "programasListos", () => renderProgramsList("[data-programs-list]"));
document.addEventListener("datosListos", () => {
  marcarNovedades();
  renderTicker();
  initReveal();
});

// El navegador enlaza la foto pulsada con la cabecera de destino cuando admite
// transiciones entre documentos. La navegación sigue siendo un enlace normal.
function prepararTransicion(evento, destino) {
  const transicion = evento.viewTransition;
  if (!transicion || !destino || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const foto = document.querySelector(".article-featured-media img") ||
    Array.from(document.querySelectorAll(".card, .article-related-link"))
      .find(a => a.href === destino)?.querySelector("img");
  if (!foto) return;
  foto.style.viewTransitionName = "portada-articulo";
  transicion.finished.finally(() => foto.style.removeProperty("view-transition-name"));
}
window.addEventListener("pageswap", e => prepararTransicion(e, e.activation?.entry?.url));
window.addEventListener("pagereveal", e => prepararTransicion(e, window.navigation?.activation?.from?.url));
