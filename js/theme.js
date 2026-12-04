(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const storageKey = "fanaticos-theme";
  const moon = '<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.2 10.2Z"/>';
  const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>';
  let choice;
  let button;
  let transitionTimeout;

  try { choice = localStorage.getItem(storageKey); } catch { /* Almacenamiento deshabilitado. */ }

  function applyTheme() {
    const dark = choice === "dark" || (choice !== "light" && systemTheme.matches);
    root.dataset.theme = dark ? "dark" : "light";
    if (button) {
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? "Activar modo claro" : "Activar modo oscuro";
      button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${dark ? sun : moon}</svg>`;
    }
  }

  applyTheme();
  systemTheme.addEventListener("change", applyTheme);
  window.addEventListener("storage", event => {
    if (event.key === storageKey || event.key === null) {
      choice = event.newValue;
      applyTheme();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    const menuButton = document.querySelector(".nav-toggle");
    if (!menuButton) return;

    const actions = document.createElement("div");
    actions.className = "header-actions";
    button = document.createElement("button");
    button.className = "theme-toggle";
    button.type = "button";
    button.setAttribute("aria-label", "Modo oscuro");
    button.addEventListener("click", () => {
      root.classList.add("theme-changing");
      choice = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(storageKey, choice); } catch { /* La elección funciona en esta página. */ }
      applyTheme();
      clearTimeout(transitionTimeout);
      transitionTimeout = setTimeout(() => root.classList.remove("theme-changing"), 240);
    });

    menuButton.before(actions);
    actions.append(button, menuButton);
    applyTheme();
  });
})();
