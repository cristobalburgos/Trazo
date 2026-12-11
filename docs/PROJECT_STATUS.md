# Trazo · Fase 2 · Interiores

11 de diciembre de 2026. Fase 1 conservada en git c6e33c3. El patio sigue siendo el primer ejemplo y conserva su levantamiento, fotos, presupuesto y acabados. No se activaron alternativas de piso. La plantilla Sala y comedor crea un proyecto independiente en el mismo editor.

## Corrección de la fase 2 · color y cotas

Materiales mantiene el selector de color al cambiar el valor. Se puede completar cada canal RGB de 0 a 255 o escribir seis dígitos HEX con o sin #. Intro, Tab o salir del campo confirma el cambio. Esc cancela la edición en curso. En el patio, Cotas muestra medidas de la pieza seleccionada y se omiten las líneas de referencia fijas. Las cotas de otros proyectos siguen funcionando como antes.

## Corrección de la fase 2 · muros del patio

La envolvente y los vanos originales se convierten al abrir un patio anterior. La plantilla sin cambios aporta ocho muros y cinco vanos. Los tramos de distinto alto se editan por separado. El selector Muros del patio permite llegar a los elementos que tapa la cámara, incluidas las dos ventanas altas. Cuando un muro anterior dibujado por el usuario cubre un tramo, se conserva y se señala en el selector. Las dimensiones de referencia siguen siendo provisionales. La prueba de navegador usa un documento de ejemplo local con un lateral dibujado en sentido inverso.

## Entregado

- Catálogo con 43 GLB de Kenney, 6 objetos procedurales de la etapa anterior y sección de modelos propios. Búsqueda por etiquetas y filtro por estancia. Miniaturas de perspectiva y planta obtenidas de los modelos. Los GLB se solicitan solo cuando se usan. La procedencia está en THIRD_PARTY_NOTICES.md y docs/ASSET_CREDITS.md.
- Plantilla amueblada de 6 × 4 m con 12 objetos, revestimientos, ventana y puerta. Vista Interior que oculta muros cercanos según cámara. Órbita conserva los muros. Esto solo cambia la visualización.
- Selección y arrastre sobre plano o escena. En el plano hay asas para giro y escala. En el inspector se editan medidas, elevación y posición. Selección múltiple con Mayús y clic sobre muebles, agrupación, duplicación, bloqueo, ocultación, alineación y distribución. Avisos de posibles cruces por huellas y altura. Las piezas ocultas se recuperan desde Elementos.
- 25 acabados, incluidos mapas CC0. Material independiente a cada lado de los muros, superficie superior, piso del recinto o partes de un mueble según los materiales de origen. Escala métrica, repetición, giro, color, metalizado y rugosidad. Texturas propias y paleta guardada por proyecto.
- Formato v3 con migración de v1 y v2. Los archivos personales se guardan por SHA-256 en IndexedDB, fuera del historial de acciones. El JSON exportado incorpora los archivos propios y referencia por id los objetos incluidos en la aplicación. Los datos permanecen en el navegador y se importan como copia.

## Límites conocidos

- Una planta y hasta 500 piezas. Historial de sesión de 80 pasos. Las cotas de habitaciones se miden a ejes. El techo, los equipos, las instalaciones y el suelo de referencia conservan su ubicación original. Desplazar muros no rediseña esos elementos. La planta representa los vanos inferiores y permite seleccionar los superiores desde el inspector. El recorrido histórico sigue en código, no se monta un segundo motor.
- GLB o GLTF estático 2.0 con recursos integrados o archivos locales seleccionados juntos. Sin animación, esqueletos, enlaces externos ni decodificadores Draco, Meshopt o KTX2. Modelo de hasta 16 MiB una vez integrado y máximo de 12 m por dimensión. Texturas raster de entrada hasta 8 MiB, optimizadas a 1536 px por lado mayor. Máximo 32 MiB de recursos por proyecto, JSON de importación hasta 64 MiB. No hay aún eliminación de recursos huérfanos. Conservar copias JSON antes de limpiar el navegador.
- Catálogo estilizado de referencia y dimensiones de diseño editables. La planta muestra la huella y un color orientativo de los muebles. La vista 3D refleja los materiales por componente. Las proyecciones automáticas pueden tener costuras en superficies curvas. Las colisiones son orientativas y la ocultación funciona mejor en plantas simples. No se certifican productos comerciales ni render fotorrealista.
- No se habilitaron IA, MCP, terreno, render avanzado, plantas múltiples ni exportaciones CAD. No hay sincronización en nube. Se mantiene el aviso de tamaño de Vite para el módulo 3D de carga diferida, unos 168 kB gzip.

## Validación

- npm run build y npm test, 36 pruebas en cuatro suites. Geometría, migraciones, inventario, grupos, caras de muro, filtros de importación y recuperación.
- Chromium Linux con renderizado por software, escritorio 1360 × 820 y móvil simulado 390 × 844. docs/verify-studio.mjs recorre el patio, diseño, inspector, deshacer, rehacer, JSON y recarga. docs/verify-interiors.mjs recorre catálogo, colocación y movimiento 3D, cambios de tamaño, visibilidad, material, grupos, importación de GLB, GLTF con BIN, WebP y JSON. Sin errores de consola en esas pruebas. No se probó hardware móvil físico, Safari ni Edge.
- 43 modelos y 11 mapas verificados contra hashes Git de OpenPlan3D. Generación de 86 miniaturas y revisión de las vistas del ejemplo de interiores. No es una auditoría de todos los archivos GLTF posibles.

## Continuidad

Cambios en src/studio con collection.json, finishes.ts, files.ts, meshes.ts, transforms.ts, Interiors.tsx, interiors.css y sus adaptaciones en Studio, Inspector, Viewport, Drawing, LibraryPanel, model, actions y repository. Pruebas en interiors.test.ts y docs/verify-interiors.mjs. Recursos en public/models, public/thumbs y public/surfaces. Conservación de código y activos anteriores. Ver ARCHITECTURE.md y ROADMAP.md.

El siguiente incremento corresponde a la fase 3. Empezar con polígonos exteriores libres y estimación de superficies. Usar como regresión el patio de 7,90 × 5,71 m con 10,339 m² de césped. Mantener la piedra existente y las alternativas descartadas fuera del diseño principal. No introducir precios ni alturas inventados.

## Fase 3 · Exteriores

Se añadieron polígonos libres con edición métrica de vértices, superficies, pendientes, bordes, vegetación instanciada, luces y estimación por proveedor con CSV. Outside, land, landSchema y landMeshes se integran con el documento, el inspector y ambas vistas. Se conservan las piezas de césped originales y los planos anteriores. Cada superficie se calcula por separado, sin descontar solapes de capas ni desperdicio de cortes. No hay precios comerciales precargados. El relieve es una pendiente por polígono. 39 pruebas y compilación correctas. En Chromium, verify-outside comprobó dibujo, edición de pendiente, borde, plantas, luces, precio, recuperación y exportación sin errores de consola. Sigue la visualización de la fase 4.
