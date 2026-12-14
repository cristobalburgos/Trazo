# Trazo · arquitectura del núcleo

## Ejecución

Node 24 y npm. Desde la raíz, ejecutar `npm ci`, `npm run dev`. Para distribución estática, `npm run build` y servir `dist/` en la raíz de un origen HTTP. Los activos son locales. No abrir index.html por file://. Usar localhost o HTTPS para crypto.randomUUID. No se requiere cuenta del editor, API ni servidor de datos.

## Flujo

- `src/main.tsx` monta Studio. Studio es dueño del documento y de los estados efímeros de cámara, modo y selección. No hay aplicaciones embebidas. El flujo de una edición pasa por insert o change, normalized, historial, update y adaptador de persistencia. Los borradores de arrastre son transitorios. Solo soltar confirma el cambio.
- `src/studio/model.ts` define Project v3. El plano X/Z usa metros, Y vertical. El eje Z crece hacia el fondo, hacia arriba en SVG y hacia −Z en Three. Giro en radianes. Anchos y profundidades son dimensiones completas locales, el origen es el centro. Una abertura referencia el id del muro y la distancia de su centro al inicio del muro. Al actualizar se derivan posición, espesor y giro. La altura de antepecho se guarda en sill. Los extremos compartidos se propagan al editar muros.
- `actions.ts` concentra altas y ajuste. `vendor/` contiene los adaptadores MIT, independientes de sus runtimes originales. El grafo divide encuentros interiores para calcular las caras cerradas. La superficie mostrada es a ejes. Los suelos de recintos son derivados, los pisos rectangulares independientes tienen entidad propia.
- `Drawing.tsx` proyecta el plano SVG. `Viewport.tsx` carga Three bajo demanda, usa una sola escena, crea sólidos separados sobre y bajo los huecos, selecciona por raycasting y repinta con requestAnimationFrame al cambiar. La vista secundaria reutiliza estas mismas vistas. `scene.ts` mantiene la casa contextual y las piezas originales con los mapas de `sceneMaterials.ts`. Las fotos, el presupuesto y el entorno del patio se activan solo en documentos con patio. Las alturas de la casa siguen siendo visuales. En el estudio, editableWalls suprime la envolvente estática. La malla del muro se recorta entre cada par de jambas respetando la elevación de todos los vanos.
- `patioWalls.ts` convierte los ejes de la geometría anterior a piezas wall, door y window. La marca opcional patio.wallVersion del documento v3 impide regenerarlas tras una eliminación. Compara el eje de cada muro existente con el original, en ambos sentidos, con tolerancia de unos 2° y hasta 8 cm entre caras. Conserva el original del usuario y genera solo tramos libres de al menos 5 cm. Un vano sin espacio o en conflicto se omite y se indica en el inspector. Las posiciones relativas de pilares pertenecen al muro. Las medidas del terreno y los pasillos describen el levantamiento inicial. Cuando hay almacenamiento disponible, repository conserva el documento local previo en trazo-before-walls/projects antes del primer guardado.
- `repository.ts` es la frontera de IndexedDB (trazo-local/projects). El diario trazo-pending cubre un cierre antes de confirmar la transacción. No hay sincronización entre equipos. La última escritura gana entre pestañas. La exportación referencia el catálogo incorporado por clave e incluye los archivos propios en content.
- `legacy.ts` valida el antiguo patio-codex.v1 y `decode` lo convierte al documento principal de trabajo. Mantiene coordenadas de la distribución principal, cotas y presupuesto. Se conserva intacto el almacenamiento v1 y la revisión git anterior. El estudio separado de alternativas de piso, el paseo y las combinaciones de la versión anterior permanecen en código histórico. No son controles activos de Trazo.
- `decode` admite v1, v2 y v3, valida estructura con Zod y relaciones con normalized. Un formato no soportado se conserva sin sobreescribir. Para v4 añadir una función pura de migración y una prueba de ida y vuelta antes de cambiar el escritor. Nuevos adaptadores de nube o comandos deben leer y devolver Project y validar en esta frontera.

## Interiores

- collection.json y finishes.ts definen los modelos y acabados. El tamaño del catálogo es una referencia de diseño editable. El formato glTF usa metros. meshes.ts lee la caja real de cada modelo importado y lo centra sobre su base. El motor clona las geometrías y materiales de cada instancia, conserva las fuentes durante la vida de la vista y las libera al salir. Los mapas se proyectan en metros con orientación por normal al aplicar un material. Se usan canales de color y, en los mapas locales de piedra y estuco, normales y rugosidad.
- El documento v3 añade resources, floors y palette. Piece conserva la geometría de v2, y añade model, finishes, locked, hidden y group opcionales. La clave de modelo referencia el catálogo o un SHA-256. Las texturas o mallas personales se almacenan aparte en IndexedDB trazo-recursos/files para evitar duplicar binarios en las 80 instantáneas. files.ts prepara GLTF con adjuntos locales, valida el contenedor, genera el hash y exporta datos base64. Al importar vuelve a calcular cada hash antes de abrir la copia. Sin recopilación remota ni borrado automático de recursos compartidos entre proyectos.
- transforms.ts calcula selección, duplicación, transformaciones alrededor del centro del grupo y avisos de solape de huellas orientadas con separación por elevación. Interiors.tsx implementa la galería, el inspector múltiple y el panel de materiales. Las transformaciones siguen pasando por normalized e historial. Interior aplica ocultación visual de muros según posición de cámara y centro del proyecto. No altera la geometría.
- Para regenerar las vistas de los modelos, servir la raíz de desarrollo solo en 127.0.0.1:4241 y ejecutar node docs/previews.mjs con Chromium instalado. Los modelos y miniaturas ya están incluidos en el sitio. No se necesita este paso para editar.

## Exteriores y visualización

- `landSchema.ts` modela polígonos normalizados en la huella local, vegetación, luminarias y precios. `land.ts` transforma vértices, valida contornos y calcula superficie, perímetro, volumen y costos. `Outside.tsx`, Drawing, Inspector y `landMeshes.ts` comparten el documento. Las hojas se dibujan por instancias. El desnivel es una rampa por zona. La cota del recorrido se obtiene de la superficie superior.
- `views.ts` valida las cámaras y los parámetros de iluminación opcionales del documento. `walk.ts` gestiona eventos y desplazamientos incrementales. `Visual.tsx` accede a la cámara de Viewport a través de Bridge. `capture.ts` usa la escena WebGL existente con un destino temporal, textura de profundidad, sombreado de contacto opcional y reducción a 16:9. La cámara de edición y el estado del renderer se conservan. Los archivos de salida quedan fuera del historial y de IndexedDB.

## Comandos (fase 5)

- `commands.ts` es la frontera para automatizar. Recibe JSON (texto, lista o `{ commands }`), valida con Zod y aplica cada comando sobre una copia de Project con las funciones de model.ts. Devuelve un Plan con el proyecto resultante y el resumen de cambios. No escribe en IndexedDB ni en el historial.
- `Commands.tsx` muestra el Plan como vista previa: Studio pasa `draft.project` a Drawing y Viewport en lugar del documento real y resalta las piezas afectadas. Aplicar llama a commit, así que el lote completo queda como un paso de deshacer. Cualquier otra confirmación descarta la vista previa.
- Un adaptador MCP o un asistente debe producir lotes para `plan()` y presentar el resumen antes de aplicar. `commandJsonSchema()` genera el esquema para describir las herramientas.

## Techos y celosías

- `ceilings.ts` define los esquemas opcionales `ceiling` y `screen` de Piece, sus valores por defecto y la geometría pura compartida por plano y 3D (tablillas, módulos de pérgola, posición de luces). `ceilingMeshes.ts` arma cada techo con pocas mallas fusionadas: la madera recibe el acabado del elemento y la estructura, las lamas y las luces van marcadas como trim. `meshes.ts` orienta la veta con `userData.grain` al proyectar las UV.

## Orden de capas del suelo

El inspector LayerPanel usa layers.ts para calcular qué polígonos comparten área. Las aristas se dividen en las intersecciones y solo se conservan los tramos con interior común. Las alturas de las superficies son funciones lineales en cada zona. Sus diferencias extremas sobre el área compartida permiten distinguir contacto, separación y cruce, incluso con pendientes. Los puntos y aristas de contacto lateral se descartan.

El plano usa la cota superior máxima. En 3D se mantiene floorTop para las losas existentes y se aplica la elevación al césped y a la franja del patio. Los pisos y materiales se guardan en el mismo Project v3. Colocar encima cambia únicamente la elevación de la selección y se puede deshacer. La operación no recorta las capas ni descuenta materiales.

## Biblioteca paramétrica 2026

`series.ts` contiene los identificadores estables de las familias. Una ficha usa `fx26_<familia>_<n>`, con cuatro índices codificados en diez bits. `fixturePreset` resuelve fichas nuevas y claves antiguas. El sufijo de acabado rápido se traduce al material al insertar, sin formar parte del identificador geométrico. El documento conserva la clave en `furniture.design` y las elecciones de material en campos separados. La ausencia de esa clave sigue utilizando el renderizador original.

`structures.ts` define componentes en metros. `collectionMesh.ts` los convierte en sólidos de Three.js ajustados a las dimensiones del objeto. `SeriesPlan.tsx` proyecta símbolos simplificados y `SeriesFields.tsx` permite cambiar las elecciones sin perder acabados ni medidas. Para ampliar la biblioteca hay que conservar los identificadores e índices anteriores y verificar la geometría con `npm run audit:catalog`. El manifiesto de miniaturas se regenera con `docs/render-collection.mjs` contra un servidor de desarrollo recién iniciado.

## Trazo Originals

El registro de `src/studio/originals/catalog.ts` resuelve los identificadores de GLB y las configuraciones de `manifest.json` por demanda. El importador comprueba el paquete sin incluir las 5.000 entradas en el código del navegador. Para añadir una familia al paquete acumulativo, ver [preparación y verificación](ORIGINALS.md).

Project v3 conserva `model` como identificador de la geometría y `originalVariant` como receta opcional validada. Las dimensiones guardadas prevalecen al personalizar el tamaño. Los controles usan la misma herramienta de inserción, historial y exportación del editor. El visor de producto carga `showroom.ts` bajo demanda y llama al mismo adaptador `attach` de Three.js. La caché compartida libera modelos sin vistas activas tras 15 segundos. `tint.ts` aplica la luminancia sRGB relativa a la mediana de la textura y el factor de costura únicamente a los materiales indicados en el paquete.
