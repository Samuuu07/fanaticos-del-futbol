// Solo se incrustan episodios. El resto de los enlaces conserva su destino original.
function episodioSpotify(enlace) {
  try {
    const url = new URL(enlace);
    if (url.origin !== "https://open.spotify.com") return null;
    return url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?episode\/([a-zA-Z0-9]{22})\/?$/)?.[1] || null;
  } catch {
    return null;
  }
}

// Spotify se ejecuta en su propio origen. Los controles nativos siguen
// disponibles aunque cambien los mensajes del reproductor incrustado.
function conectarSpotify(marco, alPreparar, alActualizar) {
  const origen = "https://open.spotify.com";
  const enviar = command => marco.contentWindow?.postMessage({ command }, origen);
  function recibir(evento) {
    if (evento.origin !== origen || !marco.contentWindow || evento.source !== marco.contentWindow) return;
    if (evento.data?.type === "ready") {
      enviar("load_complete_ack");
      alPreparar();
      enviar("play");
    } else if (evento.data?.type === "playback_update") {
      alActualizar(evento.data.payload);
    }
  }
  window.addEventListener("message", recibir);
  return {
    play: () => enviar("play"),
    pause: () => enviar("pause"),
    destroy: () => window.removeEventListener("message", recibir)
  };
}

function iniciarRadio() {
  let origen, actual;
  const panel = document.createElement("section");
  panel.className = "radio-player";
  panel.setAttribute("aria-label", "Reproductor de radio");
  panel.innerHTML = `
    <div class="player-bar">
      <span class="soundwave" aria-hidden="true"></span>
      <strong>Vive! Radio</strong>
      <a target="_blank" rel="noopener">Abrir en Spotify ↗</a>
      <button class="player-pausa" hidden type="button" aria-label="Pausar">Ⅱ</button>
      <button class="player-mini" type="button" aria-expanded="true" aria-label="Minimizar reproductor">⌄</button>
      <button type="button" class="dialog-close" aria-label="Cerrar reproductor">×</button>
    </div>
    <div class="player-content"></div>`;
  const contenido = panel.querySelector(".player-content");
  const cerrar = panel.querySelector(".dialog-close");
  const mini = panel.querySelector(".player-mini");
  const pausa = panel.querySelector(".player-pausa");
  function compactar(activar) {
    panel.classList.toggle("compacto", activar);
    contenido.inert = activar;
    mini.setAttribute("aria-expanded", String(!activar));
    mini.setAttribute("aria-label", activar ? "Ampliar reproductor" : "Minimizar reproductor");
    mini.textContent = activar ? "⌃" : "⌄";
    panel.querySelector("strong").textContent = activar ? actual.titulo : "Vive! Radio";
  }
  mini.onclick = () => compactar(!panel.classList.contains("compacto"));
  pausa.onclick = () => sonando ? actual.control.pause() : actual.control.play();
  let sonando = null;
  function indicarReproduccion(id) {
    if (sonando === id) return;
    sonando = id;
    pausa.textContent = id ? "Ⅱ" : "▶";
    pausa.setAttribute("aria-label", id ? "Pausar" : "Reanudar");
    function actualizar(elemento, activo) {
      if (!elemento || elemento.classList.contains("is-playing") === activo) return;
      const onda = elemento.querySelector(".soundwave");
      if (activo && onda && !onda.children.length) onda.innerHTML = "<i></i>".repeat(7);
      elemento.classList.toggle("is-playing", activo);
    }
    actualizar(panel, Boolean(id));
    document.querySelectorAll(".program-listen").forEach(enlace => {
      actualizar(enlace.closest(".program-row"), Boolean(id) && episodioSpotify(enlace.href) === id);
    });
  }
  function detener() {
    const anterior = actual;
    actual = null;
    indicarReproduccion(null);
    anterior?.control?.destroy();
    contenido.replaceChildren();
  }
  function reproducir(id) {
    compactar(false);
    if (actual?.id === id) {
      actual.control?.play();
      return;
    }
    detener();
    pausa.hidden = true;
    const episodio = { id, titulo: origen.closest(".program-row")?.querySelector("h3").textContent ||
      window.PROGRAMAS?.find(p => episodioSpotify(p.link) === id)?.titulo || "Vive! Radio" };
    actual = episodio;
    panel.querySelector("a").href = "https://open.spotify.com/episode/" + id;
    if (!panel.isConnected) document.body.append(panel);
    const marco = document.createElement("iframe");
    marco.title = "Episodio de Spotify";
    marco.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    marco.src = "https://open.spotify.com/embed/episode/" + id + "?utm_source=iframe-api";
    const aviso = document.createElement("span");
    aviso.setAttribute("role", "status");
    aviso.textContent = "Cargando episodio…";
    marco.addEventListener("load", () => aviso.remove(), { once: true });
    episodio.control = conectarSpotify(marco, () => { pausa.hidden = false; }, data => {
      const activo = data?.isPaused === false && !data.isBuffering &&
        (!data.duration || data.position < data.duration);
      indicarReproduccion(activo ? id : null);
    });
    contenido.replaceChildren(aviso, marco);
  }
  function ocultar() {
    detener();
    panel.remove();
    origen?.focus({ preventScroll: true });
  }
  cerrar.addEventListener("click", ocultar);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && panel.isConnected && !document.querySelector("dialog[open]")) ocultar();
  });
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const enlace = e.target.closest(".program-listen, .hero-cta a, .headline, .week-items a");
    if (!enlace) return;
    const id = episodioSpotify(enlace.href);
    if (!id) return;
    e.preventDefault();
    origen = enlace;
    reproducir(id);
    cerrar.focus({ preventScroll: true });
    // Mantener visible el botón elegido cuando el reproductor ocupa la parte inferior.
    const solape = enlace.getBoundingClientRect().bottom + 16 - panel.getBoundingClientRect().top;
    if (solape > 0) window.scrollBy({ top: solape, behavior: "instant" });
  });
}

if (typeof module !== "undefined" && module.exports) module.exports = { episodioSpotify, conectarSpotify };
else iniciarRadio();
