# Biblioteca de objetos 2026

## Elegir y cambiar una pieza

1. En **Objetos**, elige una categoría y una subcategoría o busca por nombre. La rejilla carga más fichas al bajar. Para abrir una variante concreta de la colección 2026, escribe su código, por ejemplo «Sillón Cala 0450».
2. Usa el círculo de la esquina de una ficha paramétrica para probar un acabado antes de colocarla. Las muestras superiores filtran la biblioteca. Pulsa la ficha y luego el suelo, o arrástrala al diseño.
3. Selecciona el artículo en el plano o en 3D. En el teléfono abre **Inspector**. En **Propiedades** puedes cambiar las dimensiones, los acabados y, en las familias nuevas, cuatro componentes independientes. Por ejemplo, cambia el respaldo, las patas, los brazos o la división del asiento. Puedes deshacer por separado cada cambio.
4. Para llevar una copia a otro equipo, usa **Exportar** y luego **Importar**. Los proyectos anteriores conservan sus telas, tamaños, modelos y materiales. Elige una versión actual de Trazo para importar diseños de esta colección.

## Juegos y descanso al aire libre

[Ver directamente los 12 artículos en Trazo](https://cristobalburgos.github.io/Trazo/?catalogo=juegos). En el editor también se encuentran buscando «juegos de patio» en **Objetos → Exteriores**.

| Columpio y resbaladera | Trampolín con canasta | Balancín con toldo |
|---|---|---|
| ![Juego compacto](../public/preview26/play_mini.webp) | ![Trampolín con red](../public/preview26/play_hoop.webp) | ![Asiento con toldo](../public/preview26/play_shade.webp) |
| ![Torre doble](../public/preview26/play_double.webp) | ![Torre con espiral](../public/preview26/play_spiral.webp) | ![Puente y túneles](../public/preview26/play_tube.webp) |
| ![Columpio doble](../public/preview26/play_pair.webp) | ![Columpio triple](../public/preview26/play_triple.webp) | ![Columpio nido](../public/preview26/play_nest.webp) |
| ![Banca suspendida](../public/preview26/play_garden.webp) | ![Trampolín circular](../public/preview26/play_junior.webp) | ![Balancín con pérgola](../public/preview26/play_pergola.webp) |

Son modelos ilustrativos creados a partir de referencias visuales. Sus medidas iniciales son estimaciones editables. La huella del plano representa únicamente el equipo. Para decidir si cabe en una vivienda hay que comprobar el modelo real, las holguras, la trayectoria de los asientos, las zonas de caída y las instrucciones del fabricante. La instalación y la seguridad quedan fuera del alcance de esta simulación.

## Cómo se cuentan los objetos

Las 1.653 recetas paramétricas anteriores se agrupan en 71 fichas por tipo y forma. Las claves anteriores se mantienen para las plantillas. Los GLB independientes y los modelos propios quedan disponibles aparte.

## Selección visible (curaduría de diciembre de 2026)

El panel ya no ofrece las 76.800 combinaciones una por una. Muchas eran casi iguales o se veían de juguete: muebles con nichos cuadrados, aparatos metidos en cajas de madera marrón, macetas y lavabos con formas grumosas. Al navegar se muestran unas 135 piezas escogidas en `src/studio/curation.ts`:

- las 71 fichas paramétricas por forma (sala, comedor, dormitorio, cocina, baño, electrónica, electrohogar e iluminación);
- 41 variantes elegidas a mano de la colección 2026, con nombre y acabado («Sofá Brisa · bouclé crema») en lugar de un número;
- los modelos importados que se ven actuales. Se retiraron 14 que parecían antiguos o de dibujo (puf morado, estanterías de pino, cojines zigzag, juego plegable, etc.), además del kit low-poly de Kenney y las series «Básicos».

Lo retirado sigue existiendo: los proyectos guardados lo abren igual y el código de serie lo encuentra. Los juegos infantiles se ven en **Exteriores** y lo vintage en su propia categoría.

## Colección paramétrica 2026

La nueva colección contiene 75 familias originales distribuidas en 15 categorías. Cada familia admite 8 × 8 × 4 × 4 combinaciones de componentes. Eso da **5.120 configuraciones 3D por categoría** y **76.800 en total**. Las opciones del catálogo permiten colocar cada combinación directamente. Son diseños paramétricos. No representan 76.800 referencias de fabricantes ni objetos escaneados. Las medidas son orientativas y las miniaturas proceden del mismo modelo 3D. No se ha validado la viabilidad constructiva de cada combinación.

| Categoría | Ejemplos |
|---|---|
| Sala y comedor | Sofá Brisa, sillón Cala, aparador Siena |
| Decoración | Jarrón Onda, cuenco Luna, farol Halo |
| Iluminación | Colgantes, apliques y lámparas |
| Cocina | Islas, despensas, taburetes y vitrinas |
| Dormitorio | Camas, veladores y closets |
| Baño | Lavabos, vanitorios y botiquines |
| Exteriores | Sofás de terraza, bancas, balizas y macetas |
| Plantas | Palmeras, agaves, ficus y otras composiciones en maceta |
| Ventilación | Ventiladores de techo, pie, mesa y pared |
| Electrónica | Estaciones de pantalla, audio y escritorio |
| Electrohogar | Estaciones integradas de café, frío y cocción |
| Lavandería | Torres de lavado, lavaderos y armarios |
| Oficina | Escritorios, sillas y libreros |
| Clásico y vintage | Aparadores, sofás y lámparas |
| Básicos | Muebles infantiles y almacenaje |

El inicio de «Todos» conserva la selección contemporánea. Usa la categoría específica para ver «Clásico y vintage» y «Básicos» o busca por texto en toda la biblioteca. Escribe «2026» para consultar solo las configuraciones nuevas. Los aparatos integrados incluyen el mueble completo. Los mecanismos y las luces de esos objetos son representaciones decorativas.

## Criterio visual y referencias

Se consultaron la [colección 2026 de Poliform](https://www.poliform.it/en/lp/collection-2026/) y [B&B Italia](https://www.bebitalia.com/en-us/) como referencias para proporciones, curvas suaves, formas de exterior, iluminación y mobiliario modular. La geometría de las series se genera localmente. No se incluyen fotos ni modelos de esas marcas. Se reutilizan las texturas locales del proyecto. Véanse los créditos en [ASSET_CREDITS.md](ASSET_CREDITS.md) y [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Verificación

- `npm run audit:catalog` recorre todas las combinaciones nuevas. Calcula huellas SHA-256 de las posiciones de los vértices de cada componente de Three.js, normalizadas por las dimensiones nominales de la familia y redondeadas a cuatro decimales. Ordena los componentes y omite los repetidos antes de comparar. No incluye nombres, identificadores, colores, textura ni UV. Esta prueba detecta coincidencias geométricas exactas según esa representación. No mide semejanza visual ni garantiza que dos combinaciones sean fáciles de distinguir en miniatura.
- `npm test` comprueba también el guardado, la recuperación de claves antiguas y las medidas de tres configuraciones por familia. `node docs/verify-series.mjs` comprueba el catálogo en Chromium contra la URL local de `BASE_URL`, con la barra final.
- El panel dibuja 36 fichas y carga 36 más al llegar al final. Las miniaturas visibles se generan bajo demanda. Para regenerar las 168 vistas de inicio, inicia un proceso nuevo de Vite con `npm run dev -- --port 4215` y `node docs/render-collection.mjs` en otra terminal. Requiere Chromium. No se necesita una cuenta externa ni un servicio de imágenes.
