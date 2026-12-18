// Solo marcado estático. El contenido del CMS se inserta como texto en estudio.js.
export const plantilla = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Estudio de redes · Fanáticos</title>
  <link rel="stylesheet" href="./estudio/estudio.css">
  <script src="../js/resumen.js"></script>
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
          <button data-tipo="programas" aria-pressed="false">Radio</button>
          <button data-tipo="semana" aria-pressed="false">Semana</button>
        </div>
        <label for="pieza">Artículo</label>
        <select id="pieza" disabled></select>
        <div class="mini"><img id="foto" alt=""><div><small id="meta"></small><h2 id="titulo"></h2></div></div>
        <label for="tema">Temática</label>
        <select id="tema">
          <option value="auto">Automática</option>
          <option value="blanquinegra">Blanquinegra</option>
          <option value="cita">Declaraciones</option>
        </select>
        <details id="encuadre">
          <summary>Ajustar fotografía</summary>
          <p>Arrastra la foto en la vista previa o usa los controles. Solo cambia la imagen que vas a descargar.</p>
          <label>Zoom <input id="zoom" type="range" min="100" max="300" value="100"></label>
          <label>Horizontal <input id="x" type="range" min="0" max="100" value="50"></label>
          <label>Vertical <input id="y" type="range" min="0" max="100" value="50"></label>
          <button class="link" id="centrar">Recuperar encuadre</button>
        </details>
        <div class="row">
          <label for="texto">Texto de la imagen</label>
          <button id="restaurar" class="link">Usar titular</button>
        </div>
        <textarea id="texto" rows="3" maxlength="240" spellcheck="true" disabled></textarea>
        <div id="contador"></div>
        <ul id="resumen" hidden></ul>
        <details id="frases" open>
          <summary>Elegir una frase</summary>
          <p>Selecciona hasta 240 caracteres para verlos en la imagen.</p>
          <article tabindex="0" aria-label="Texto publicado"></article>
        </details>
      </div>
    </section>
    <aside class="card">
      <div class="row"><h2>Vista previa</h2><small id="medidas"></small></div>
      <div class="tabs" role="group" aria-label="Formato">
        <button data-formato="historia" aria-pressed="true">Historia</button>
        <button data-formato="vertical" aria-pressed="false">Vertical</button>
        <button data-formato="cuadrada" aria-pressed="false">Cuadrada</button>
        <button data-formato="horizontal" aria-pressed="false">Horizontal</button>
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
