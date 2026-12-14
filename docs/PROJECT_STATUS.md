# Trazo · Fase 5 en curso · Comandos tipados

11 de diciembre de 2026. Fase 1 conservada en git c6e33c3. El patio sigue siendo el primer ejemplo y conserva su levantamiento, fotos, presupuesto y acabados. No se activaron alternativas de piso. La plantilla Sala y comedor crea un proyecto independiente en el mismo editor.

## Corrección de la fase 2 · color y cotas

Materiales mantiene el selector de color al cambiar el valor. Se puede completar cada canal RGB de 0 a 255 o escribir seis dígitos HEX con o sin #. Intro, Tab o salir del campo confirma el cambio. Esc cancela la edición en curso. En el patio, Cotas muestra medidas de la pieza seleccionada y se omiten las líneas de referencia fijas. Las cotas de otros proyectos siguen funcionando como antes.

## Corrección de la fase 2 · muros del patio

La envolvente y los vanos originales se convierten al abrir un patio anterior. La plantilla sin cambios aporta ocho muros y cinco vanos. Los tramos de distinto alto se editan por separado. El selector Muros del patio permite llegar a los elementos que tapa la cámara, incluidas las dos ventanas altas. Cuando un muro anterior dibujado por el usuario cubre un tramo, se conserva y se señala en el selector. Las dimensiones de referencia siguen siendo provisionales. La prueba de navegador usa un documento de ejemplo local con un lateral dibujado en sentido inverso.

## Entregado en fase 2

- Catálogo realista: 75 GLB con materiales fotográficos (Poly Haven CC0 y Wayfair/Khronos), filtros por categoría, subcategoría, estilo y color, miniaturas renderizadas con luz de estudio y plantilla «Sala realista». Los modelos del catálogo usan Meshopt y WebP; los archivos del usuario siguen sin compresión.
- Catálogo con 43 GLB de Kenney, 6 objetos procedurales de la etapa anterior y sección de modelos propios. Búsqueda por etiquetas y filtro por estancia. Miniaturas de perspectiva y planta obtenidas de los modelos. Los GLB se solicitan solo cuando se usan. La procedencia está en THIRD_PARTY_NOTICES.md y docs/ASSET_CREDITS.md.
- Plantilla amueblada de 6 × 4 m con 12 objetos, revestimientos, ventana y puerta. Vista Interior que oculta muros cercanos según cámara. Órbita conserva los muros. Esto solo cambia la visualización.
- Selección y arrastre sobre plano o escena. En el plano hay asas para giro y escala. En el inspector se editan medidas, elevación y posición. Selección múltiple con Mayús y clic sobre muebles, agrupación, duplicación, bloqueo, ocultación, alineación y distribución. Avisos de posibles cruces por huellas y altura. Las piezas ocultas se recuperan desde Elementos.
- 25 acabados, incluidos mapas CC0. Material independiente a cada lado de los muros, superficie superior, piso del recinto o partes de un mueble según los materiales de origen. Escala métrica, repetición, giro, color, metalizado y rugosidad. Texturas propias y paleta guardada por proyecto.
- Formato v3 con migración de v1 y v2. Los archivos personales se guardan por SHA-256 en IndexedDB, fuera del historial de acciones. El JSON exportado incorpora los archivos propios y referencia por id los objetos incluidos en la aplicación. Los datos permanecen en el navegador y se importan como copia.

## Límites conocidos

- Una planta y hasta 500 piezas. Historial de sesión de 80 pasos. Las cotas de habitaciones se miden a ejes. El techo, los equipos, las instalaciones y el suelo de referencia conservan su ubicación original. Desplazar muros no rediseña esos elementos. La planta representa los vanos inferiores y permite seleccionar los superiores desde el inspector. El recorrido histórico sigue en código, no se monta un segundo motor.
- GLB o GLTF estático 2.0 con recursos integrados o archivos locales seleccionados juntos. Sin animación, esqueletos, enlaces externos ni decodificadores Draco, Meshopt o KTX2. Modelo de hasta 16 MiB una vez integrado y máximo de 12 m por dimensión. Texturas raster de entrada hasta 8 MiB, optimizadas a 1536 px por lado mayor. Máximo 32 MiB de recursos por proyecto, JSON de importación hasta 64 MiB. No hay aún eliminación de recursos huérfanos. Conservar copias JSON antes de limpiar el navegador.
- Catálogo estilizado de referencia y dimensiones de diseño editables. La planta muestra la huella y un color orientativo de los muebles. La vista 3D refleja los materiales por componente. Las proyecciones automáticas pueden tener costuras en superficies curvas. Las colisiones son orientativas y la ocultación funciona mejor en plantas simples. No se certifican productos comerciales ni render fotorrealista.
- No se habilitaron IA, MCP, plantas múltiples ni exportaciones CAD. No hay sincronización en nube. Se mantiene el aviso de tamaño de Vite para el módulo 3D de carga diferida, unos 168 kB gzip.

## Validación de fase 2

- npm run build y npm test, 36 pruebas en cuatro suites. Geometría, migraciones, inventario, grupos, caras de muro, filtros de importación y recuperación.
- Chromium Linux con renderizado por software, escritorio 1360 × 820 y móvil simulado 390 × 844. docs/verify-studio.mjs recorre el patio, diseño, inspector, deshacer, rehacer, JSON y recarga. docs/verify-interiors.mjs recorre catálogo, colocación y movimiento 3D, cambios de tamaño, visibilidad, material, grupos, importación de GLB, GLTF con BIN, WebP y JSON. Sin errores de consola en esas pruebas. No se probó hardware móvil físico, Safari ni Edge.
- 43 modelos y 11 mapas verificados contra hashes Git de OpenPlan3D. Generación de 86 miniaturas y revisión de las vistas del ejemplo de interiores. No es una auditoría de todos los archivos GLTF posibles.

## Continuidad

Cambios en src/studio con collection.json, finishes.ts, files.ts, meshes.ts, transforms.ts, Interiors.tsx, interiors.css y sus adaptaciones en Studio, Inspector, Viewport, Drawing, LibraryPanel, model, actions y repository. Pruebas en interiors.test.ts y docs/verify-interiors.mjs. Recursos en public/models, public/thumbs y public/surfaces. Conservación de código y activos anteriores. Ver ARCHITECTURE.md y ROADMAP.md.

Usar como regresión el patio de 7,90 × 5,71 m con 10,339 m² de césped. Mantener la piedra existente y las alternativas descartadas fuera del diseño principal. No introducir precios ni alturas inventados.

## Fase 3 · Exteriores

Se añadieron polígonos libres con edición métrica de vértices, superficies, pendientes, bordes, vegetación instanciada, luces y estimación por proveedor con CSV. Outside, land, landSchema y landMeshes se integran con el documento, el inspector y ambas vistas. Se conservan las piezas de césped originales y los planos anteriores. Cada superficie se calcula por separado, sin descontar solapes de capas ni desperdicio de cortes. No hay precios comerciales precargados. El relieve es una pendiente por polígono. 39 pruebas y compilación correctas. En Chromium, verify-outside comprobó dibujo, edición de pendiente, borde, plantas, luces, precio, recuperación y exportación sin errores de consola.

## Fase 4 · Visualización

- Renderizar gestiona el sol, el ambiente, las sombras, el cielo y los reflejos de entorno en cualquier proyecto (HDRI fotográfico local CC0, cielo físico que sigue al sol o estudio neutro, con el cielo de fondo opcional), las luces, la exposición y tres operadores de tono. Se pueden ajustar los apliques originales y colocar nuevos apliques junto a los muros. El proyecto admite diez luminarias adicionales activas y 32 cámaras con posición, objetivo y óptica.
- Recorrido en primera persona con arrastre, teclado y botonera. Comprueba muros, huecos y elevación del terreno. No comprueba obstáculos de mobiliario. Exportación local PNG o JPG a 1280 × 720 o 1920 × 1080 con sobremuestreo y oclusión ambiental opcional. La luz es orientativa, sin fotometría certificada ni trazado de rayos.
- Cambios en src/studio/Visual.tsx, visual.css, views.ts, walk.ts, capture.ts, Viewport.tsx, Studio.tsx, meshes.ts, Outside.tsx, land.ts, actions.ts y model.ts. Pruebas en views.test.ts y docs/verify-visual.mjs. Se mantienen el esquema v3 y los recursos locales.
- Compilación correcta con aviso de tamaño del módulo 3D. 42 pruebas aprobadas. En Chromium Linux se probaron la cámara, el recorrido, la iluminación, la recarga y la descarga de PNG nocturno HD y JPG diurno Full HD. Se comprobaron las dimensiones de ambos archivos. Pendientes las pruebas en hardware móvil físico.
- Sigue la fase 5. Empezar por comandos tipados, validación y previsualización de los cambios antes de integrar MCP o IA. No hay automatización, importación avanzada de planos ni exportación BIM en esta entrega.

Las pruebas de navegador verify-studio, verify-interiors, verify-walls, verify-outside y verify-patio-light pasaron en la compilación final. Se revisaron los controles de recorrido a 390 × 844, la edición de temperatura y flujo de un aplique original, su recuperación y los cambios anteriores de color y cotas. Sin errores de consola en estas pruebas. El arranque medido en esa ejecución de verify-studio fue de 3,2 s con renderizado por software. No es una referencia de rendimiento en hardware real.

## Publicación del código en GitHub

La base de la fase 4 corresponde al commit cb9d2f8. Se conservaron las 14 revisiones desde el visualizador inicial y se añadió una guía de instalación, navegación del código y validación. Se corrigieron los enlaces históricos y se incluyeron dos renders del ejemplo en docs/vistas. La rama principal ignora dist/, la configuración del alojamiento y los archivos locales de referencia. El código de la aplicación y sus recursos de ejecución siguen idénticos a los de la fase 4.

Se verificaron npm ci, las 42 pruebas, npm run build y el guion verify-studio en Chromium. La compilación generó los mismos archivos que la versión publicada. El guion comprobó el patio, la persistencia, la selección y la altura en 3D y la interfaz móvil simulada. Los proyectos personalizados guardados en el navegador requieren una exportación independiente en JSON.

## Fase 5 · Comandos tipados (primer tramo)

12 de diciembre de 2026. Primer paso de la fase 5 según la hoja de ruta: comandos con esquema, validación y vista previa antes de cualquier adaptador MCP o IA.

- `src/studio/commands.ts` define nueve comandos con Zod: addWall, addRoom, addOpening, addModel, movePiece, resizePiece, rename, removePieces y setLighting. Un lote admite hasta 200 comandos. Se aplica sobre una copia del documento con las mismas funciones del editor (line, rectangle, aperture, change y normalized). Si un comando falla, el lote entero se rechaza y el mensaje indica su número.
- Los comandos de alta aceptan un alias `ref` para encadenar pasos del mismo lote. addRoom crea los alias ref-s, ref-e, ref-n y ref-o para sus cuatro muros. Se respetan los bloqueos y la referencia fija del patio. Eliminar un muro elimina también sus huecos.
- `plan()` devuelve el proyecto resultante y la lista de piezas añadidas, modificadas y eliminadas. `destructive` se activa cuando hay eliminaciones. `commandJsonSchema()` publica el esquema JSON para el futuro adaptador.
- Panel Comandos en la barra lateral. Previsualizar muestra el resultado resaltado en el plano y en 3D sin guardar. Mientras hay vista previa, el plano no admite ediciones. Aplicar lo confirma como un único paso del historial. Si el lote elimina piezas, Aplicar exige marcar una casilla de confirmación. En móvil, la barra inferior se desplaza para mostrar el nuevo botón.
- Validación: 49 pruebas en siete suites, 7 nuevas en commands.test.ts. Compilación correcta con el mismo aviso de tamaño del módulo 3D. En Chromium Linux pasaron docs/verify-commands.mjs, verify-studio y verify-visual, sin errores de consola. No se probó hardware móvil físico.
- Pendiente en la fase 5: adaptador MCP sobre estos comandos, varias plantas con formato v4, escaleras, curvas, calibración de planos e importación y exportación IFC/DXF.

## Corrección · pisos superpuestos

Dos pisos sueltos a la misma altura compartían la cara superior y en 3D parpadeaban sin mostrar cuál estaba encima. Ahora cada piso tiene Elevación en el inspector (0 a 200 m) y, a igual elevación, el último dibujado queda 3 mm por encima de los anteriores con los que se solapa, igual que en el plano. El plano ordena los pisos por elevación. Sigue habiendo una sola planta: la elevación sirve para tarimas, desniveles o entrepisos sueltos, no sustituye a las plantas múltiples de la fase 5.

## Techos, cielos y celosías

12 de diciembre de 2026. Nueva sección Techos y revestimientos en Construir, pensada para terrazas cubiertas y pérgolas con acabado de madera.

- Techo o cielo (pieza `ceiling`): se dibuja como un rectángulo. Altura del cielo (cara inferior, por defecto 2,6 m) y canto de la estructura editables. Tres tipos: cielo deck en tablillas con junta (ancho y junta editables, en cualquiera de los dos sentidos), panel continuo con veta, y retícula de pérgola con módulos alternos de panel de madera y lamas de aluminio inclinadas que dejan pasar el cielo. Marco perimetral opcional en el color de estructura.
- Luces empotradas: de 0 a 24 por techo, repartidas en cuadrícula (en la pérgola, en los paneles de madera), con temperatura de color y encendido. Hasta 16 de ellas por proyecto iluminan de verdad; el resto solo brilla. Se ven en el plano como círculos.
- Celosía y panel acanalado (pieza `slats`): tramo de dos puntos con listones verticales. Ancho de listón, separación y fondo continuo editables. La celosía sale negra; el panel acanalado, en PVC roble.
- Texturas nuevas generadas por código (CC0): PVC caoba, PVC roble miel y PVC nogal, en la categoría Madera PVC. La veta sigue la dirección de las tablillas y los listones.
- En el plano el techo se dibuja con contorno discontinuo y relleno translúcido; solo el contorno captura clics, para no tapar el piso. En la vista Interior se ocultan los techos que quedan bajo la cámara.
- Comandos `addCeiling` y `addSlats` en el panel Comandos. Costos suma el cielo en m², las luces empotradas por unidad y las celosías en m².
- Formato: Project sigue en v3. Las piezas añaden los campos opcionales `ceiling` y `screen`; los documentos anteriores no cambian.
- Validación: 58 pruebas (ceilings.test.ts nuevo), compilación correcta y docs/verify-ceilings.mjs más verify-studio, verify-interiors, verify-commands, verify-visual y verify-outside en Chromium, sin errores de consola. No se probó hardware móvil físico.
- Pendiente: techos inclinados o a dos aguas, techos poligonales, ventiladores de techo y un editor de revestimiento por zonas con patrones.

## Gizmo y barra flotante en 3D

12 de diciembre de 2026. Primer punto de la comparación con Coohom: manipular objetos en la vista 3D sin pasar por el plano.

- Al seleccionar una pieza en 3D aparece un gizmo propio (sustituyó a TransformControls tras comparar con Coohom): un anillo azul de giro sobre el piso alrededor de la huella de la pieza, con marcas cada 15° (más largas cada 90°), un botón en el frente de la pieza, sector sombreado del ángulo girado y lectura en vivo junto al cursor (+13° y el ángulo absoluto). El giro va en pasos de 1° con imán a múltiplos de 45° a menos de 2°; con Mayús, en pasos de 15°.
- Flecha verde vertical sobre la pieza para la altura al suelo (Elevación) cuando la pieza la admite: pasos de 1 cm (Mayús: 10 cm) con lectura en vivo; el anillo sube con la pieza.
- Cotas en azul desde la pieza hasta el muro más cercano en cada dirección, con etiqueta en metros; se recalculan al arrastrar la pieza o girarla. Las líneas del gizmo tienen grosor en píxeles (Line2) y se resaltan al pasar el ratón.
- El cuerpo de la pieza se sigue arrastrando para moverla en planta. Los muros no muestran el anillo.
- Barra flotante sobre la pieza: Girar 90°, Duplicar, Espejo y Reemplazar modelo (solo modelos), Ocultar, Bloquear, Eliminar, y medidas con la altura al suelo.
- Reemplazar modelo abre Objetos; el siguiente modelo elegido sustituye al seleccionado conservando posición, giro y elevación. Esc cancela.
- Espejo añade el campo opcional `mirror` a la pieza (Project sigue en v3). El gizmo no sale en las imágenes de Renderizar ni en Solo navegar, Recorrido o proyectos publicados en solo lectura.
- Validación: 64 pruebas, compilación correcta, docs/verify-gizmo.mjs (anillo, flecha, cotas y barra) más verify-patterns, verify-stairs, verify-laundry-fans, verify-browse, verify-studio, verify-interiors, verify-walls, verify-visual y verify-ceilings en Chromium, sin errores de consola.

## Revestimientos con patrón

12 de diciembre de 2026. Segundo punto de la comparación con Coohom.

- Nueve revestimientos nuevos generados en local con docs/tools/patterns.py: espiga de roble y de nogal, porcelanato 60×60 y 120×60, mármol calacatta, damero de mármol, hexágono blanco y terracota, y azulejo metro blanco. La espiga se comprueba píxel a píxel (cada píxel cubierto una sola vez) para que repita sin costuras.
- Materiales filtra por familia: Madera, Porcelanato, Mármol, Cerámica, Piedra, Pintura y Madera PVC. El antiguo «porcelanato» azul pasa a llamarse Azulejo azul.
- Validación: docs/verify-patterns.mjs.

## Escaleras

- Pieza `stair` en Construir > Estructura. Se dibuja con dos puntos en el sentido de subida (un clic deja una recta de 3 m) o por medidas con Altura total. Tipos recta, en L y en U, giro a izquierda o derecha, ancho de paso, estilo macizo o de peldaños abiertos con zancas, y pasamanos con barrotes.
- Contrahuellas de unos 17,5 cm repartidas para terminar exactamente en la altura total; el inspector muestra peldaños, contrahuella, huella y avisa si 2C + H sale de 60 a 66 cm. En planta se dibujan peldaños, meseta y flecha de subida.
- Formato: campo opcional `stair` (Project sigue en v3). Pruebas en stairs.test.ts y docs/verify-stairs.mjs. Aún no conecta plantas: eso llega con las plantas múltiples.

## Lavandería y ventiladores de techo

- Cinco modelos propios generados con primitivas de Three.js (docs/tools/models.js, `node docs/tools/models.mjs`, licencia MIT del repositorio): lavadero de granito con restregadero, lavadero con mueble, secadora, ventilador de techo con luz y ventilador industrial. Categorías nuevas Lavandería y Ventilación; el catálogo pasa de 43 a 48 modelos.
- El catálogo admite `elevation`: los ventiladores se colocan colgados de un techo de 2,70 m. Prueba docs/verify-laundry-fans.mjs.

## Calcar un plano 2D

12 de diciembre de 2026. Tercer punto de la comparación con Coohom.

- En Construcción, «Calcar un plano» importa una imagen (JPG, PNG o WebP hasta 25 MB) o un PDF (primera página, hasta 40 MB) como fondo del plano 2D. Se guarda como recurso local del proyecto (WebP de hasta 3072 px) y viaja en el JSON exportado.
- Al importar se activa Calibrar escala: se marcan los dos extremos de una medida conocida (sin imán a la cuadrícula) y se escribe la medida real; el plano se escala sin mover el primer punto.
- Mover plano (arrastrar), Giro en grados, Ancho en metros, Opacidad, Ocultar, Bloquear y Quitar. Bloqueado no se mueve y se dibuja encima con normalidad.
- Formato: Project sigue en v3 con el campo opcional `underlay` (src/studio/underlay.ts). No sale en 3D, en las imágenes de Renderizar ni en la lista de texturas, y nunca se publica: Publicar quita el plano y su imagen.
- Los PDF se leen con pdfjs-dist (Apache-2.0, empaquetado en local y cargado solo al importar un PDF).
- Validación: 69 pruebas (underlay.test.ts nuevo), compilación correcta, docs/verify-underlay.mjs más verify-studio, verify-interiors, verify-walls, verify-gizmo, verify-publish, verify-patterns, verify-catalog, verify-ceilings, verify-stairs, verify-visual, verify-browse, verify-middle-pan, verify-commands y verify-outside en Chromium, sin errores de consola.
## Muebles paramétricos modernos (línea 2026)

12 de diciembre de 2026. Cristobal pidió un catálogo actual, no retro: diseños propios de Trazo generados con Three.js a partir de una especificación, sin copiar marcas ni activos.

- Campo opcional `furniture` en piezas `asset` (Project sigue en v3), herramienta `fx:<clave>`. src/studio/fixtures.ts define 38 tipos y ~1650 variantes; fixtureMeshes.ts (cocina, closets, baño) y modernMeshes.ts (sala, comedor, dormitorio, electrónica, electrohogar, luces) construyen la geometría a la medida de la pieza; FixturePlan.tsx dibuja el símbolo en planta y FixtureFields.tsx los ajustes (forma, frente, panel, tirador, encimera, tapiz, metal).
- Acabados: chapas de roble, nogal, roble ahumado y fresno; mármoles, granito, terrazo y travertino; bouclé, lino, terciopelo y cuero; frentes lisos, acanalados, de listones, shaker y vitrina con perfil fino. Texturas en public/fixtures (CC0, ver ASSET_CREDITS), miniaturas del catálogo renderizadas en el navegador al verse.
- El catálogo abre con lo moderno: los modelos clásicos o antiguos pasan a la categoría «Clásico y vintage» y el kit low-poly a «Básicos»; ambos salen al buscar o al elegir su categoría.
- Plantillas nuevas: Sala moderna (reemplaza a Sala realista), Cocina realista, Baño realista y Dormitorio moderno.
- Validación: 69 pruebas (fixtures.test.ts nuevo), compilación correcta y los 18 recorridos de navegador, incluido docs/verify-fixtures.mjs nuevo. docs/tools/muebles-hoja.html muestra todas las variantes de un tipo para revisión visual.

## Integración en GitHub Pages · 12 de diciembre de 2026

La rama principal publica [el editor](https://cristobalburgos.github.io/Trazo/) y [Patio La Rioja](https://cristobalburgos.github.io/Trazo/?p=patio-la-rioja) con el flujo de GitHub Actions. Se integraron las piezas editables del patio (#14), la cámara bajo el suelo (#15), el calco de imágenes y PDF a escala (#16) y el catálogo de muebles paramétricos (#17). Se mantuvo el JSON publicado. Para trasladar un proyecto guardado únicamente en otro dominio, expórtalo allí e importa ese archivo en Pages.

**Capas del suelo** muestra base, tope y posición relativa de las superficies que se superponen. «Colocar encima» determina la elevación en la posición actual. Al cambiar la base o desplazar una pieza hay que revisar el apoyo. Desde arriba, «Ocultar muros» también aparta los techos del editor mientras está seleccionada una superficie. En suelos con pendientes diferentes puede quedar espacio entre capas.

En la versión revisada de Patio La Rioja hay una alternativa de césped sintético de 5 × 1,90 m con centro X en −3,80 m, fuera del área principal. Para probarla en el centro, pulsa «Editar una copia», selecciona la zona en el plano y escribe 3,95 m en Centro X. Comprueba el solape con la tira pequeña. Esa alternativa de 9,50 m² se debe evaluar como sustitución si solo se cuenta con los 10,34 m² originales.

Pruebas de referencia en Chromium con la ruta base de Pages y sin recorrido fotográfico. `docs/verify-layers.mjs` comprueba el apoyo, la selección y el historial. `docs/verify-rioja.mjs` abre la publicación local, crea una copia y comprueba la superposición en el plano y en 3D. `docs/verify-publish.mjs` usa GitHub simulado para comprobar publicación, copia y retirada sin escribir en el repositorio real.

## Varias plantas

12 de diciembre de 2026. Cuarto punto de la comparación con Coohom.

- Selector de plantas en la barra inferior (1F, 2F…): cambiar de planta, «Nueva planta superior», nombre, altura de planta (de piso a piso) y espesor de forjado, «Copiar muros de la planta de abajo» en una planta vacía y «Eliminar esta planta» (Ctrl+Z la recupera).
- Al crear la primera planta alta, la planta baja toma la altura de sus muros más el forjado (2,70 + 0,12 = 2,82 m). Los muros nuevos de una planta llegan hasta la losa de arriba; las escaleras nuevas suben una planta completa.
- El plano 2D muestra solo la planta activa, con muros, columnas y escaleras de la planta de abajo en gris como guía. Lo que se dibuja o coloca va a la planta activa; las puertas y ventanas siempre están en la planta de su muro.
- En 3D cada planta es un grupo `level/<id>` a su altura, con losa del espesor del forjado bajo sus habitaciones y hueco donde llega una escalera de la planta de abajo. Se ven las plantas hasta la activa; al cambiar de planta la cámara sube o baja con ella. Arrastrar en 3D usa el suelo de la planta de la pieza.
- Habitaciones, choques entre muros y entre muebles y cotas del gizmo se calculan por planta.
- Formato: Project sigue en v3 con los campos opcionales `levels` (2 a 12 plantas) y `level` en las piezas (src/studio/levels.ts). Sin `levels` todo sigue como antes. Los comandos tipados colocan en la planta baja.
- Validación: 84 pruebas (levels.test.ts nuevo), compilación correcta, docs/verify-levels.mjs y los otros 23 scripts de navegador en Chromium, sin errores de consola.

## Catálogo 2026 · 12 de diciembre

Las 1.653 recetas anteriores se conservan por compatibilidad y se muestran como 71 fichas paramétricas por forma. Los GLB existentes mantienen sus claves. El selector rápido de la ficha cambia el acabado del artículo antes de insertarlo. Las formas nuevas se modifican en Propiedades. El catálogo muestra una selección curada (`src/studio/curation.ts`), carga fichas por tandas al desplazarse y genera vistas previas a demanda.

La [guía de la colección](CATALOGO_2026.md) describe las 75 familias, las 15 categorías, las pruebas, las fuentes y los límites del recuento. La comprobación de geometría encontró 76.800 configuraciones con huellas distintas. La revisión visual fue por muestras. Las cifras corresponden a posibilidades del generador paramétrico. La distribución guardada de Patio La Rioja no se modificó.

## Equipamiento exterior · 14 de diciembre

Doce artículos nuevos en Exteriores con plano, volumen, miniatura y acabados. El acceso rápido `?catalogo=juegos` abre la biblioteca también en móvil. El patio y su presupuesto se conservan sin insertar ningún artículo. Estos 12 modelos no forman parte del conteo de 76.800 configuraciones. Ver la [galería y las limitaciones de escala](CATALOGO_2026.md#juegos-y-descanso-al-aire-libre).

## Trazo Originals · 13 de diciembre de 2026

Integración aditiva de las dos partes de Trazo_Catalogo_5000. [Catálogo](https://cristobalburgos.github.io/Trazo/?catalogo=originals) y [guía técnica con la hoja de revisión](ORIGINALS.md). Los 50 modelos y 50 PNG conservan los bytes de los ZIP. Las 5.000 configuraciones se resuelven mediante 5 perfiles por modelo y 20 acabados por paleta. Las miniaturas de planta se generaron en local con Three.js. Se conservan el catálogo anterior, los documentos v3 y el JSON de Patio La Rioja.

Validación de la entrega en Chromium Linux con WebGL por software. Se revisó una vista de cada una de las 50 familias. Las seis muestras de referencia coincidieron en dimensiones y en los píxeles de las texturas objetivo. La prueba de navegador cubre búsqueda, filtros, favoritos, recientes, tamaño personalizado, cambio de acabado, duplicación, giro, recarga, intercambio JSON, vista 3D y una pantalla móvil simulada de 390 × 844. Se verificó que el listado no descargara GLB y que el visor y el editor compartieran la descarga. No se ensayaron las 5.000 combinaciones visualmente ni en dispositivos físicos. Los favoritos y recientes de esta colección se almacenan por navegador.
