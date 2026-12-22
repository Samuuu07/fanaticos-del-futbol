# Seguridad de Fanáticos del Fútbol

Revisión del 22 de diciembre de 2026 sobre el código del sitio y las respuestas públicas de la portada. Las medidas del repositorio entran en vigor al desplegar los cambios.

## Prioridades para los responsables de la web

1. **Proteger las cuentas que pueden publicar.** Revisar quién tiene escritura en GitHub y quién administra DNS y Vercel. Activar [segundo factor en GitHub](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication) y en los demás servicios. Guardar códigos de recuperación fuera del repositorio. Antes de exigir revisiones en `main`, comprobar que Decap y el generador podrán seguir publicando.
2. **Confirmar la propiedad del dominio.** Hay un TXT de verificación de Pages para el propietario del repositorio y `www` apunta a su dominio de GitHub Pages. Confirmar que aparece como verificado en [Pages del perfil](https://github.com/settings/pages), conservar el TXT y evitar registros DNS comodín. Si se retira la web, retirar también los registros que apuntan a Pages. [Guía de GitHub sobre verificación](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).
3. **Revisar el inicio de sesión del editor.** El servicio de OAuth en Vercel se gestiona fuera de este repositorio. Verificar allí que los secretos estén solo en el servidor, que se compruebe el parámetro `state` en la respuesta, que la URL de retorno sea la registrada y que los mensajes con credenciales tengan como destino el origen exacto del editor. Revisar los permisos concedidos a la aplicación. [Flujo OAuth de GitHub](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
4. **Separar la sesión editorial.** El panel comparte origen con la web. Usar un perfil de navegador exclusivo para editar y cerrar la sesión al terminar. Como mejora posterior, alojar el panel en un origen propio y actualizar antes el flujo OAuth y las rutas de recursos. El código de Instagram se carga solo en las fichas que lo necesitan, pero sigue teniendo los permisos de un script de esa página.

## Qué ve un visitante

| Comprobación | Resultado antes del despliegue |
| --- | --- |
| HTTP del dominio raíz y HTTPS de `www` | Redirección 301 a `https://fanaticosdelfutbol.es/`. HTTPS del dominio raíz devuelve 200. |
| Servidor y caché | Aparecen GitHub, Varnish, identificadores de peticiones y nodos de caché. No se observó una versión del sistema operativo. Las conexiones de los visitantes terminan en la infraestructura del alojamiento. |
| Estructura | El navegador recibe HTML, CSS, JS y datos publicados. El repositorio público incluye también los originales y su historial. Cualquier dato confidencial debe permanecer fuera de ambos. |
| Fotografías | Se retiraron metadatos técnicos en 36 JPEG. En 20 había campos de serie de cámara u objetivo. Se comprobó que coinciden los datos de imagen, orientación y créditos antes y después. Los commits anteriores y posibles copias de caché conservan las versiones previas. |

El panel requiere autorización de GitHub para escribir. Su URL y configuración son públicas. Las instrucciones para robots y `noindex` sirven para buscadores y no conceden ni revocan permisos. La búsqueda de patrones comunes en los archivos actuales no detectó claves privadas ni tokens reconocibles de GitHub. Quedan fuera de esta revisión el historial completo, la configuración privada de las cuentas, el servidor OAuth y la resistencia ante ataques de volumen.

## Medidas del repositorio

- [Jekyll en Pages](https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll) lee `_config.yml` para excluir del sitio pruebas, scripts de construcción, JSON de edición y datos auxiliares. La web y el estudio consumen las versiones publicadas. Decap accede a los originales mediante GitHub. Si se cambia a un despliegue que copia archivos sin Jekyll, aplicar las exclusiones también al artefacto.
- La [política de seguridad de contenido](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) se carga antes de los recursos. Restringe scripts, conexiones y marcos según la página. Los estilos en línea permiten encuadrar las fotos. Spotify se carga en su propio marco y conserva sus controles si deja de comunicar el estado al minirreproductor.
- Decap y [GoatCounter](https://www.goatcounter.com/help/countjs-versions) usan versiones fijas y [verificación de integridad](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity). Al actualizar, comprobar origen, versión y hash juntos. Decap omite su comprobación opcional del esquema de configuración cuando el navegador bloquea `eval`. Las validaciones editoriales del proyecto siguen activas.
- El generador usa Node 24, acciones [fijadas por commit](https://docs.github.com/en/actions/reference/security/secure-use), dependencias de miniaturas bloqueadas y descarga sin persistir credenciales de Git. El trabajo requiere escritura para subir los ficheros generados a `main`. Revisar periódicamente las versiones fijadas.

## Cabeceras que dependen del alojamiento

La respuesta HTTPS observada carecía de HSTS, CSP HTTP, protección frente a marcos externos y `X-Content-Type-Options`. Mantener [Enforce HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) en Pages. El HTML no puede modificar `Server` ni los paquetes de la red. Para controlar las cabeceras hace falta un servicio que permita configurarlas en la respuesta HTTP.

Si se adopta ese servicio, comenzar por [`X-Content-Type-Options: nosniff`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options) y [`Content-Security-Policy: frame-ancestors 'none'`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) para el panel. Esta última directiva no funciona en una etiqueta meta. Probar [HSTS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security) con una duración corta tras comprobar la renovación HTTPS. Evitar extenderlo a todos los subdominios hasta verificar que todos funcionan por HTTPS.

## Antes de subir nuevas fotos

Trabajar con copias fuera del repositorio. Con ExifTool instalado, desde la raíz del proyecto y sustituyendo la ruta, ejecutar

```powershell
exiftool -@ scripts/privacidad-fotos.args -ext jpg -ext jpeg -ext jfif "D:\FotosParaWeb"
```

Revisar créditos y ubicación y subir solo las copias procesadas. ExifTool conserva los originales con sufijo `_original`. Este paso es manual porque una foto subida al CMS ya podría quedar registrada en Git.

## Comprobación tras publicar

- Revisar en Actions la generación y el despliegue. Comprobar que `/scripts/generar-articulos.js` y `/data/ediciones.json` devuelven 404, y que `/data/articulos-publicados.json`, el RSS y el sitemap siguen accesibles.
- Comprobar la política en el HTML de la portada, un artículo, un vídeo y el panel. Probar un episodio y sus controles, el centro de partidos y los vídeos. Verificar con una cuenta autorizada el acceso, la vista previa y el siguiente guardado editorial.
- Para comprobar cambios locales ejecutar `node --test`. Las pruebas de publicación generan las fichas en directorios temporales.
