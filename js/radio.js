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

// Spotify solo se carga al pedir un episodio. Compartimos la descarga entre pulsaciones.
let apiSpotify;
function cargarSpotify(reintentar = true) {
  if (!apiSpotify) {
    apiSpotify = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      function fallo() {
        clearTimeout(espera);
        script.remove();
        reject(new Error("Spotify no está disponible"));
      }
      const espera = setTimeout(fallo, 6000);
      window.onSpotifyIframeApiReady = api => {
        clearTimeout(espera);
        resolve(api);
      };
      script.onerror = fallo;
      script.src = "https://open.spotify.com/embed/iframe-api/v1";
      document.head.append(script);
    }).catch(error => {
      apiSpotify = null;
      if (reintentar) return cargarSpotify(false);
      throw error;
    });
  }
  return apiSpotify;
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
  async function reproducir(id) {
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
    contenido.innerHTML = '<span role="status">Cargando episodio…</span><div></div>';
    try {
      const api = await cargarSpotify();
      if (actual !== episodio) return;
      const opciones = { uri: "spotify:episode:" + id, width: "100%", height: 152 };
      api.createController(contenido.lastElementChild, opciones, control => {
        if (actual !== episodio) return control.destroy();
        episodio.control = control;
        control.addListener("playback_update", ({ data }) => {
          if (actual !== episodio) return;
          const activo = data?.isPaused === false && !data.isBuffering &&
            (!data.duration || data.position < data.duration);
          indicarReproduccion(activo ? id : null);
        });
        control.addListener("ready", () => {
          if (actual !== episodio) return;
          contenido.querySelector('[role="status"]')?.remove();
          pausa.hidden = false;
          control.play();
        });
      });
    } catch {
      if (actual !== episodio) return;
      // Si falla la API, se puede seguir dando al play en el reproductor estándar.
      const marco = document.createElement("iframe");
      marco.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
      marco.src = "https://open.spotify.com/embed/episode/" + id;
      contenido.replaceChildren(marco);
    }
    contenido.querySelector("iframe")?.setAttribute("title", "Episodio de Spotify");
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

if (typeof module !== "undefined" && module.exports) module.exports = { episodioSpotify };
else iniciarRadio();
