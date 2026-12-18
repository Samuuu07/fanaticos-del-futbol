// Decap solo monta la navegación de las colecciones tras validar el acceso de
// escritura en GitHub. No leemos el token ni cambiamos su flujo de guardado.
const panel = document.getElementById("nc-root");
const barra = document.createElement("div");
barra.className = "ff-cabecera";
barra.innerHTML = `
  <img src="../img/logofanaticossinfondo.png" alt="">
  <strong>Fanáticos del Fútbol</strong>
  <button type="button" aria-haspopup="dialog">Estudio de redes</button>
  <a href="../" target="_blank" rel="noopener">Ver web ↗</a>
  <span role="status"></span>`;

const boton = barra.querySelector("button");
const aviso = barra.querySelector("[role=status]");
let dialogo;

// Aviso informativo. Una caída de la API nunca impide entrar ni guardar.
async function comprobarPublicacion() {
  try {
    const url = "https://api.github.com/repos/Samuuu07/fanaticos-del-futbol/actions/workflows/generar-articulos.yml/runs?branch=main&per_page=1";
    const respuesta = await fetch(url, { cache: "no-store", credentials: "omit" });
    if (!respuesta.ok) return;
    const ultima = (await respuesta.json()).workflow_runs?.[0];
    if (!["failure", "timed_out"].includes(ultima?.conclusion) || !barra.isConnected) return;
    const enlace = document.createElement("a");
    enlace.href = "https://github.com/Samuuu07/fanaticos-del-futbol/actions/runs/" + ultima.id;
    enlace.target = "_blank";
    enlace.rel = "noopener";
    enlace.textContent = "Falló la última publicación · Ver detalles ↗";
    aviso.replaceChildren(enlace);
  } catch { /* No hay conexión con el servicio de avisos. */ }
}

function enColecciones() {
  return panel.querySelector('header nav a[href="#/"]') &&
    panel.querySelector('a[href^="#/collections/"]');
}

function retirar() {
  dialogo?.close();
  barra.remove();
}

function sincronizar() {
  if (!enColecciones()) {
    if (barra.isConnected) retirar();
  } else if (!barra.isConnected) {
    panel.before(barra);
    comprobarPublicacion();
  }
}

boton.addEventListener("click", async () => {
  if (!enColecciones() || dialogo) return;
  boton.disabled = true;
  if (!aviso.querySelector("a")) aviso.textContent = "";
  try {
    const { plantilla } = await import("./estudio/plantilla.js");
    if (!barra.isConnected || !enColecciones()) return;
    // El marco separa los estilos del estudio y el editor. No hay otra página
    // de entrada ni se navega fuera del CMS al abrir o cerrar la vista previa.
    const marco = document.createElement("iframe");
    marco.title = "Estudio de redes";
    marco.srcdoc = plantilla;
    dialogo = document.createElement("dialog");
    dialogo.className = "ff-estudio";
    dialogo.setAttribute("aria-label", marco.title);
    dialogo.append(marco);
    dialogo.addEventListener("close", () => {
      dialogo.remove();
      dialogo = null;
      boton.focus();
    }, { once: true });
    document.body.append(dialogo);
    dialogo.showModal();
  } catch {
    dialogo?.remove();
    dialogo = null;
    aviso.textContent = "No se pudo abrir el estudio. Vuelve a intentarlo.";
  } finally {
    boton.disabled = false;
  }
});

if (panel && window.HTMLDialogElement) {
  new MutationObserver(sincronizar).observe(panel, { childList: true, subtree: true });
  sincronizar();
  window.addEventListener("storage", event => {
    if ((event.key === "decap-cms-user" || event.key === null) && event.newValue === null) {
      retirar();
      // Al salir en otra pestaña, volver al acceso sin recargar un editor abierto.
      if (enColecciones()) location.reload();
    }
  });
}
