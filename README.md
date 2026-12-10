# WikiGames

Wiki independiente de videojuegos en español para NexoDistrito. Incluye cinco fichas, guías originales, buscador y dos videos oficiales de YouTube con carga al pulsar. El catálogo de campeones y objetos de League of Legends recupera la funcionalidad de [ysacc/League-of-legend](https://github.com/ysacc/League-of-legend) con el Data Dragon actual y datos en español.

## Uso local

Con Node.js 22 o superior, ejecuta `npm run build` y sirve la carpeta `dist/` con un servidor estático, por ejemplo `python3 -m http.server 3000 --directory dist`. Ejecuta `npm test` para validar el sitio generado.

## Publicación

Importa `ysacc/wikigames` en Vercel después de crearlo y subir este proyecto. Vercel usa `npm run build` y publica `dist`. Añade el dominio previsto `wikigames.nexodistrito.lat` al proyecto y apunta el CNAME `wikigames` al valor indicado por Vercel. Configura `SITE_URL` si usas otro dominio y vuelve a desplegar para actualizar las URLs canónicas y el sitemap.

## Edición

Edita títulos, guías, fuentes, redes y videos en `games.mjs`. Las portadas son ilustraciones editoriales generadas para el sitio y están en `static/art/`. Incluye un ID de YouTube oficial que permita inserción para añadir un reproductor. Las fichas de GTA VI se basan en Rockstar y requieren verificación editorial antes de agregar fechas o detalles de lanzamiento.

El sitio carga `nexo-common.js` desde Home para la cuenta compartida y las preferencias de privacidad, y reenvía `/identity/*` al backend de Arcade Nexus. La validación local de cuenta usa identidad sintética; no confirma autenticación real ni atribución de partidas por Playgama. Conserva los destinos y la atribución originales de los juegos embebidos.

## Script común de NexoDistrito

El sitio sirve `nexo-common-27433e28647e.js` desde su propio dominio. La fuente canónica es `backend/portal/nexo-common.js` de `ysacc/core-defense`, en el commit `0ccbffc`. Para actualizar, copia el archivo, usa los primeros 12 caracteres de su SHA-256 en el nombre y actualiza `build.mjs`.
