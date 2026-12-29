# Cómo seguir la posición de Fanáticos del Fútbol en Google

El objetivo es que quien busque **Fanáticos del Fútbol** reconozca la web de Burgos y llegue a ella. La primera referencia será la posición media en España para la búsqueda de marca. Guarda también impresiones, clics y CTR (porcentaje de impresiones que reciben un clic).

## 1. Antes de publicar

1. Entra en [Search Console](https://search.google.com/search-console/) y elige la propiedad de **fanaticosdelfutbol.es**.
2. Abre **Rendimiento → Resultados de búsqueda**. Si solo ves **Rendimiento**, abre esa pantalla. Selecciona el tipo **Web** y los últimos 28 días completos.
3. En los filtros, elige **País → España**. Añade **Consulta → Personalizada (expresión regular)** y pega la línea siguiente para agrupar la búsqueda con y sin tildes.

   ```text
   ^fan[aá]ticos del f[uú]tbol$
   ```

4. Activa clics, impresiones, CTR y posición media. En **Consultas** verás las variantes por separado. En **Páginas** comprueba qué URL aparece para la búsqueda. Anota si se muestra la portada u otra página.
5. Pulsa **Exportar** y guarda la fecha y el intervalo. Si no hay datos, amplía el periodo a tres meses y quita el filtro de país para comprobar el volumen. Las consultas con muy pocos datos pueden omitirse.
6. Revisa la portada local, en especial «Quiénes somos», el horario de Vive! Radio, las entrevistas y los perfiles que enlaza el sitio. Confirma los nombres de Instagram y TikTok, que terminan en tres letras ele, y el de X, que lleva dos enes. Evita editar la misma ficha en el administrador mientras se integra la versión local.

| Periodo y filtros | Clics | Impresiones | CTR | Posición media | Página principal para la consulta |
|---|---:|---:|---:|---:|---|
| 28 días antes de publicar | | | | | |
| 28 días después de publicar | | | | | |
| 28 días siguientes | | | | | |

## 2. Cuando esté publicada la nueva versión

1. Abre la [portada](https://fanaticosdelfutbol.es/) y el [icono PNG](https://fanaticosdelfutbol.es/img/favicon-192.png). Comprueba que aparecen el texto nuevo y el logo correcto antes de pedir el rastreo.
2. Pega `https://fanaticosdelfutbol.es/` en la barra superior de Search Console. Elige **Probar URL publicada** y revisa que Google pueda acceder. Si la prueba es correcta, pulsa **Solicitar indexación** una sola vez. Si falla, guarda el motivo antes de hacer cambios.
3. Abre **Sitemaps** y busca `https://fanaticosdelfutbol.es/sitemap.xml`. Si ya aparece con estado correcto, déjalo así. Si falta, envíalo usando la URL completa o solo `sitemap.xml` si la interfaz ya muestra el dominio.
4. Usa **Inspección de URLs** para la [charla con Allegue](https://fanaticosdelfutbol.es/videos/charla-con-allegue/), la [entrevista a Manolo Lama](https://fanaticosdelfutbol.es/videos/entrevista-a-manolo-lama/) y la [entrevista a Sancris y Ojeda](https://fanaticosdelfutbol.es/videos/entrevista-sancris-ojeda/). Si alguna sigue sin indexar y pasa la prueba en directo, solicita su indexación una vez. Comprueba también la URL canónica elegida por Google cuando esté disponible.
5. En la [prueba de resultados enriquecidos](https://search.google.com/test/rich-results) comprueba la portada, un artículo y un vídeo. En el [validador de Schema.org](https://validator.schema.org/) revisa **WebSite** y **Organization** en la portada. Verifica el nombre, la URL, el logo y los tres perfiles. Algunas etiquetas válidas no generan un resultado enriquecido.
6. Mide la portada y un artículo en [PageSpeed Insights](https://pagespeed.web.dev/) en móvil y escritorio. Guarda la fecha y los resultados. Si faltan datos de usuarios reales, identifica los resultados de laboratorio por separado.

El icono y el nombre pueden tardar días o semanas en actualizarse. Google decide qué muestra. No hace falta solicitar varias veces la misma URL ni validar como errores las redirecciones previstas de HTTP o de las antiguas páginas con extensión HTML.

## 3. Enlaces que puedes conseguir esta semana

1. **Instagram, X y TikTok.** Abre cada perfil oficial, pulsa **Editar perfil** y añade `https://fanaticosdelfutbol.es/` al campo de sitio web o enlaces si está disponible. Conserva los nombres de usuario actuales. Comprueba desde otro navegador que el enlace abre la portada. Puedes usar esta biografía.

   > Fanáticos del Fútbol · Burgos CF. Crónicas, entrevistas y radio desde Burgos.

2. **Vive! Radio Burgos.** Pide al responsable de la web que enlace la portada desde la ficha del programa y el archivo desde las notas de episodios relacionados. Puedes enviar este texto.

   > Hola, ¿podríais incluir un enlace a Fanáticos del Fútbol en la ficha del programa de Burgos? Nuestra web es https://fanaticosdelfutbol.es/ y reunimos los episodios en https://fanaticosdelfutbol.es/programas/. Así los oyentes podrán recuperar las tertulias y seguir las entrevistas. ¡Gracias!

3. **Spotify y pódcast.** Si gestionas la publicación, añade el enlace en la descripción del programa. En las notas de cada episodio incluye el enlace a la crónica o entrevista de la que se habla. Si la publicación depende de la emisora, incluye esta petición en el mensaje anterior.
4. **Invitados y medios locales.** Al publicar una entrevista, manda al invitado o al medio colaborador su enlace permanente. Por ejemplo, para la charla con Allegue puedes compartir este mensaje.

   > Gracias por la charla sobre el futuro del Burgos CF. Ya está disponible en https://fanaticosdelfutbol.es/videos/charla-con-allegue/. Si la compartís, este es el enlace directo a la entrevista.

   Pide enlaces cuando sean útiles para sus lectores. Evita comprar enlaces o participar en intercambios masivos.

## 4. En cada publicación

1. Abre el administrador y escribe un título que identifique al protagonista y el tema. En una crónica incluye al rival cuando resulte natural. Conserva el identificador de las piezas ya publicadas.
2. En **Descripción para buscadores y redes** resume en una o dos frases qué ocurrió y por qué interesa. Si lo dejas vacío se utilizará el primer párrafo de texto. Revisa la foto y su descripción cuando aporte información.
3. Para los vídeos, escribe una descripción específica y rellena **Transcripción** con el diálogo real revisado. Si tienes los archivos, empieza por las tres entrevistas indicadas arriba. Añade el artículo relacionado cuando exista.
4. Tras publicar, comprueba la ficha desde el móvil y comparte la URL definitiva, sin parámetros de búsqueda o filtros. Usa esa dirección también en las notas de radio.

## 5. Seguimiento

- **A la semana**, revisa la portada y los tres vídeos en Search Console. Anota la fecha del último rastreo y las incidencias concretas que sigan apareciendo.
- **Al completar 28 días**, vuelve a Rendimiento y compara con los 28 días anteriores usando los mismos filtros. Si faltan datos de los días más recientes, espera a que el periodo esté completo. Una posición media menor representa una aparición más arriba. Comprueba también si aumentan los clics y cuántas impresiones hay detrás de cada cifra.
- **Cada mes**, separa móvil y ordenador. Para descubrir oportunidades distintas de la búsqueda de marca, quita el filtro de consulta y revisa qué búsquedas llevan a crónicas y entrevistas. Una captura individual puede variar según la ubicación y el dispositivo.

### Referencias de Google

Consulta la [guía de SEO](https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=es), las indicaciones sobre [iconos](https://developers.google.com/search/docs/appearance/favicon-in-search?hl=es) y [nombre del sitio](https://developers.google.com/search/docs/appearance/site-names?hl=es), y las instrucciones sobre [rendimiento](https://support.google.com/webmasters/answer/7576553?hl=es), [sitemaps](https://support.google.com/webmasters/answer/7451001?hl=es) y [rastreo](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=es).
