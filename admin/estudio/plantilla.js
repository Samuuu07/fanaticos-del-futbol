// Solo marcado estático. El contenido del CMS se inserta como texto en estudio.js.
export const plantilla = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Estudio de redes · Fanáticos</title>
  <link rel="stylesheet" href="./estudio/estudio.css">
  <script type="module" src="./estudio/estudio.js"></script>
</head>
<body>
  <header>
    <nav>
      <img alt="" src="../img/logofanaticossinfondo.png">
      <strong>FANÁTICOS DEL FÚTBOL<span>.</span></strong>
      <button onclick="window.frameElement.closest('dialog').close()">Volver al CMS</button>
    </nav>
  </header>
  <main>
    <section>
      <div class="intro"><span class="marca" aria-hidden="true"></span> HERRAMIENTAS DE REDACCIÓN</div>
      <h1>Estudio de redes</h1>
      <p>Prepara una imagen con el titular o destaca una frase de la pieza publicada.</p>
      <div class="card">
        <div class="tabs fuentes" role="group" aria-label="Contenido">
          <button data-tipo="articulos" aria-pressed="true">Artículos</button>
          <button data-tipo="videos" aria-pressed="false">Vídeos</button>
        </div>
        <label for="pieza">Artículo</label>
        <select id="pieza" disabled></select>
        <div class="mini"><img id="foto" alt=""><div><small id="meta"></small><h2 id="titulo"></h2></div></div>
        <div class="row">
          <label for="texto">Texto de la imagen</label>
          <button id="restaurar" class="link">Usar titular</button>
        </div>
        <textarea id="texto" rows="3" maxlength="240" spellcheck="true" disabled></textarea>
        <div id="contador"></div>
        <details open>
          <summary>Elegir una frase</summary>
          <p>Selecciona hasta 240 caracteres para verlos en la imagen.</p>
          <article tabindex="0" aria-label="Texto publicado"></article>
        </details>
      </div>
    </section>
    <aside class="card">
      <div class="row"><h2>Vista previa</h2><small id="medidas"></small></div>
      <div class="tabs" role="group" aria-label="Formato">
        <button id="historia" aria-pressed="true">Historia</button>
        <button id="horizontal" aria-pressed="false">Horizontal</button>
      </div>
      <div class="lienzo"><canvas role="img" hidden></canvas><p role="status">Preparando el estudio…</p></div>
      <a id="guardar" download>Descargar imagen · PNG</a>
      <div class="acciones">
        <button id="compartir" hidden>Compartir imagen</button>
        <button id="copiar" disabled>Copiar enlace</button>
      </div>
    </aside>
  </main>
</body>
</html>`;
