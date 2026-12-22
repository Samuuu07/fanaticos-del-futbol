// Los enlaces antiguos pueden llevar filtros, el modo visor o un ancla.
const destino = new URL(document.querySelector('link[rel="canonical"]').href);
location.replace(destino.pathname + location.search + location.hash);
