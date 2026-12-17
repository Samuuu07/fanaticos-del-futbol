(() => {
  const ficha = document.querySelector(".video-story");
  if (!ficha) return;
  const barra = ficha.querySelector(".video-tools");
  const movil = matchMedia("(max-width: 49rem)");
  const params = new URLSearchParams(location.search);
  const visor = document.createElement("button");
  visor.className = "visor-toggle";
  visor.type = "button";
  if (ficha.classList.contains("reel-story")) barra.append(visor);

  function cambiar(abrir) {
    document.body.classList.toggle("visor-activo", abrir);
    visor.textContent = abrir ? "Salir del visor" : "Abrir visor";
    visor.setAttribute("aria-pressed", String(abrir));
    for (const enlace of barra.querySelectorAll("[rel]")) {
      const url = new URL(enlace.href);
      if (abrir) url.searchParams.set("modo", "visor");
      else url.searchParams.delete("modo");
      enlace.href = url.href;
    }
  }
  function modoInicial() {
    cambiar(visor.isConnected && movil.matches && params.get("modo") === "visor");
  }
  modoInicial();
  movil.addEventListener("change", modoInicial);
  visor.addEventListener("click", () => {
    const abrir = !document.body.classList.contains("visor-activo");
    if (abrir) params.set("modo", "visor");
    else params.delete("modo");
    history.replaceState(null, "", location.pathname + (params.size ? "?" + params : ""));
    cambiar(abrir);
    window.scrollTo({ top: 0, behavior: "instant" });
  });

  function ir(rel) {
    barra.querySelector('a[rel="' + rel + '"]')?.click();
  }
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat ||
        e.target.closest("input,textarea,select,iframe,video,[contenteditable]")) return;
    if (e.key === "Escape" && document.body.classList.contains("visor-activo")) visor.click();
    if (e.key === "ArrowRight") ir("next");
    if (e.key === "ArrowLeft") ir("prev");
  });

  // Los gestos se capturan fuera del iframe para conservar sus controles nativos.
  let inicio;
  ficha.addEventListener("touchstart", e => {
    inicio = e.touches.length === 1 && !e.target.closest("a,button,video,iframe") ? e.touches[0] : null;
  }, { passive: true });
  ficha.addEventListener("touchend", e => {
    if (!inicio || !movil.matches) return;
    const dx = e.changedTouches[0].clientX - inicio.clientX;
    const dy = e.changedTouches[0].clientY - inicio.clientY;
    inicio = null;
    if (Math.abs(dx) > Math.max(70, 2 * Math.abs(dy))) ir(dx < 0 ? "next" : "prev");
    else if (document.body.classList.contains("visor-activo") && Math.abs(dy) > Math.max(65, 2 * Math.abs(dx))) {
      ir(dy < 0 ? "next" : "prev");
    }
  }, { passive: true });
  ficha.addEventListener("touchcancel", () => { inicio = null; });
})();
