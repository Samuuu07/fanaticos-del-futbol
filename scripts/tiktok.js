const fs = require("node:fs");
const path = require("node:path");
const { enlaceCortoTikTok } = require("../js/origen-video");

// Solo se consultan rutas cortas de TikTok. La URL de destino ya contiene el ID.
async function identificar(corto, solicitar = fetch, plazo = AbortSignal.timeout(6000)) {
  let actual = new URL(corto);
  const vistos = new Set();
  for (let i = 0; i < 3; i++) {
    if (!enlaceCortoTikTok(actual) || vistos.has(actual.href)) break;
    vistos.add(actual.href);
    const respuesta = await solicitar(actual, { redirect: "manual", signal: plazo });
    await respuesta.body?.cancel();
    const destino = respuesta.headers.get("location");
    if (![301, 302, 303, 307, 308].includes(respuesta.status) || !destino) break;
    actual = new URL(destino, actual);
    if (actual.protocol !== "https:" || actual.username || actual.password || actual.port) break;
    if (["www.tiktok.com", "tiktok.com", "m.tiktok.com"].includes(actual.hostname)) {
      const match = actual.pathname.match(/^\/@[\w.]+\/video\/(\d{10,22})\/?$/);
      if (match) return match[1];
    }
  }
  throw new Error("No se encontró el vídeo de TikTok");
}

async function completarTikToks(videos, archivo, solicitar = fetch) {
  // El flujo de publicación conserva este índice junto a las páginas de vídeos.
  // Solo se guardan aciertos para volver a intentar los demás al regenerar la web.
  let cache = {};
  if (fs.existsSync(archivo)) {
    try { cache = JSON.parse(fs.readFileSync(archivo, "utf8")) || {}; }
    catch { console.warn("Se volverán a resolver los enlaces de TikTok."); }
  }
  const nuevos = new Map();
  const plazo = AbortSignal.timeout(14000);
  const pendientes = [...new Set(videos.map(v => v.cortoTikTok).filter(Boolean))];
  async function resolver() {
    while (pendientes.length) {
      const corto = pendientes.shift();
      const id = cache[corto];
      if (typeof id === "string" && /^\d{10,22}$/.test(id)) {
        nuevos.set(corto, id);
        continue;
      }
      try {
        plazo.throwIfAborted();
        const signal = AbortSignal.any([plazo, AbortSignal.timeout(6000)]);
        nuevos.set(corto, await identificar(corto, solicitar, signal));
      } catch {
        console.warn("Se conserva el enlace externo de TikTok:", corto);
      }
    }
  }
  await Promise.all([resolver(), resolver()]);
  for (const video of videos) {
    if (nuevos.has(video.cortoTikTok)) video.tiktokId = nuevos.get(video.cortoTikTok);
  }
  if (nuevos.size || fs.existsSync(archivo)) {
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    fs.writeFileSync(archivo, JSON.stringify(Object.fromEntries([...nuevos].sort()), null, 2) + "\n");
  }
}

module.exports = { identificar, completarTikToks };
