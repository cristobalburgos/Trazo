# Trazo · Diseño arquitectónico 2D y 3D

[**Trazo Originals**](https://cristobalburgos.github.io/Trazo/?catalogo=originals) · [Guía de variantes](docs/ORIGINALS.md) · [**Juegos de patio**](https://cristobalburgos.github.io/Trazo/?catalogo=juegos) · [**Abrir el editor**](https://cristobalburgos.github.io/Trazo/) · [Ver Patio La Rioja](https://cristobalburgos.github.io/Trazo/?p=patio-la-rioja) · [Estado y límites](docs/PROJECT_STATUS.md) · [Arquitectura](docs/ARCHITECTURE.md) · [Próximas fases](docs/ROADMAP.md)

Trazo permite dibujar una planta a escala, amueblarla y recorrerla en 3D. Incluye un patio residencial de 7,90 × 5,71 m y una sala con comedor. El plano, la vista 3D y el cálculo de materiales usan el mismo documento. Funciona en el navegador con React, TypeScript y Three.js.

| Patio de ejemplo de día | Patio de ejemplo de noche |
|:--:|:--:|
| [![Fachada del fondo con luz solar, césped y macetas](docs/vistas/patio-dia.jpg)](docs/vistas/patio-dia.jpg) | [![Apliques cálidos en el muro del fondo](docs/vistas/patio-noche.png)](docs/vistas/patio-noche.png) |

Las dos imágenes se generaron con **Renderizar** en Trazo. Pulsa una imagen para verla a resolución completa.

> **Guarda una copia de tu plano.** El navegador guarda las ediciones en IndexedDB para cada dirección web. Para pasar del sitio a una instalación local, usa **Exportar** en el sitio y **Importar** en la copia local. El JSON puede contener modelos y texturas personales. Guárdalo fuera del repositorio público.

## Historial del editor

| Versión | Qué se incorporó | Revisión |
|---|---|---|
| Fase 1 | Plano métrico, escena sincronizada, historial y guardado | [c6e33c3](https://github.com/cristobalburgos/Trazo/commit/c6e33c3e47dec0454a791b43732ad968d10256fd) |
| Fase 2 | Catálogo de interiores, importación GLB y GLTF, grupos y materiales | [68ed449](https://github.com/cristobalburgos/Trazo/commit/68ed44916b092c297811c0020ff2959a58e942ee) |
| Ajustes del patio | Conversión de muros, edición RGB y HEX y limpieza de cotas | [a537a45](https://github.com/cristobalburgos/Trazo/commit/a537a4558559e3cc016ae9b951f378c778f9ee3b) · [b7b0853](https://github.com/cristobalburgos/Trazo/commit/b7b0853a191e5af098063cfec199ef969b9e2ccc) |
| Fase 3 | Vegetación, zonas de terreno, cálculos y precios por proveedor | [02ea9e3](https://github.com/cristobalburgos/Trazo/commit/02ea9e3a03e5b91067ded12d5f6568f216e71ce4) |
| Fase 4 | Iluminación, recorrido, cámaras y exportación de imágenes HD y Full HD | [cb9d2f8](https://github.com/cristobalburgos/Trazo/commit/cb9d2f85073f0c2002133dbf8e4bc6a0459b5c44) |

La fase 5 está en curso. Su primer tramo añade comandos tipados con vista previa. Faltan el adaptador MCP, la IA, varias plantas e intercambio avanzado de planos. El editor actual trabaja con una planta y renderizado WebGL 2. Ya puedes calcar planos a escala y diseñar escaleras dentro de esa planta.

## Uso local

Instala Git, Node.js 24 y npm. Para probar la vista 3D necesitas un navegador con WebGL 2.

```sh
git clone https://github.com/cristobalburgos/Trazo.git
cd Trazo
npm ci
npm run dev
```

Abre la dirección local que indique Vite. La primera apertura muestra el patio residencial. Para generar una versión estática, ejecuta `npm run build` y luego `npm run preview`. La carpeta `dist/` se genera a partir del código fuente. Sirve su contenido desde la raíz de un servidor web. No se necesitan claves de API.

## Primer plano

1. Pulsa Trazo o el símbolo azul en móvil. Selecciona Nuevo proyecto y elige En blanco, Estudio o Patio residencial.
2. Elige Habitación. Arrastra para dibujar o escribe origen, largo, fondo, altura y espesor en el inspector. Insertar por medidas crea la habitación. El piso se forma al cerrar los muros.
3. Usa Puerta o Ventana sobre un muro dibujado. Pulsa una pieza, escribe sus medidas y confirma con Intro. Usa 2D, 3D o Dividida para revisar. Las cotas del plano están en metros y se calculan a ejes.
4. Los cambios se guardan localmente. Exportar crea un JSON que puedes importar en otro equipo. Importar genera una copia. El historial de deshacer dura la sesión del proyecto. Mantén copias antes de borrar los datos del navegador.
5. En un teléfono, usa el icono de panel superior derecho para abrir propiedades. Construir y Objetos se encuentran abajo. Costos muestra las cantidades. El recorrido fotográfico solo está disponible en local.

### Calcar un plano

En Construir importa una imagen o la primera página de un PDF. Marca dos puntos de distancia conocida y escribe su medida real para calibrar la escala. Ajusta el giro y la opacidad y fija el fondo antes de trazar muros. El JSON local conserva la referencia. Al publicar se retira el plano y su imagen, salvo que también se utilice como material.

## Muros del patio

En la vista 2D o 3D pulsa directamente sobre la pared. También puedes elegirla en Inspector → Muros del patio. Ajusta la altura, el espesor, la longitud o el acabado. Las ventanas y la puerta se desplazan con su pared. Las ventanas altas aparecen en 3D y en el selector. Los patios anteriores se convierten al abrirlos en el mismo navegador o importar su JSON. Si dibujaste un muro cercano y paralelo, revisa los tramos identificados como conservados. Comprueba las medidas en obra.

El lavadero, la losa, el muro y la cubierta de la lavandería, el poste, el mueble, el registro, el aire acondicionado y el aplique de fachada pasan a ser piezas editables al abrir el patio. Una vez migrado, el proyecto recuerda las eliminaciones.

## Interiores

Para probar el catálogo sin modificar tu patio abre Trazo → Nuevo proyecto → Sala y comedor. Usa la vista Interior en 3D para despejar los muros más cercanos. Órbita devuelve la envolvente completa. Activa Solo navegar (tecla N) para girar, desplazar y acercar la vista 3D sin seleccionar ni mover piezas (la rueda presionada o el clic derecho desplazan la vista, en 3D y en el plano); V o N vuelven a editar. Para mirar techos y cielos acerca con la rueda apuntando hacia arriba y arrastra hacia arriba: la cámara puede bajar incluso del suelo, que se oculta desde abajo. Ocultar muros (activo por defecto) baja a un zócalo los muros que quedan entre la cámara y el proyecto al girar; las imágenes de Renderizar salen siempre con los muros completos.

### Catálogo 2026

[Guía, recuento y referencias del catálogo](docs/CATALOGO_2026.md). Cada diseño anterior tiene una ficha por forma. El círculo de la ficha permite cambiar el acabado antes de colocar la pieza. El panel muestra una selección curada de unas 135 piezas modernas; las 76.800 combinaciones de la colección 2026 siguen disponibles por código. Busca **Sillón Cala 0450** para probar la edición del respaldo, la base, los brazos y el asiento.

En Objetos, busca por nombre o filtra por estancia, estilo y color. El catálogo abre con las piezas modernas. Busca también en Clásico y vintage o en Básicos. Puedes modificar las medidas y los acabados de los muebles paramétricos desde Propiedades. Elige el modelo y pulsa el suelo, o arrástralo al plano o a la escena 3D. El asa circular del plano gira y la diagonal escala. Mayús + clic selecciona muebles para agrupar, alinear o distribuir. Los objetos ocultos se recuperan en Elementos.

En Materiales, selecciona primero una superficie. En muros dibujados, Cara A y Cara B corresponden a los dos lados según el sentido del trazo. En muebles se puede elegir una parte por material de origen. Puedes importar una textura JPG, PNG o WebP y guardar un acabado con nombre. El plano es una referencia simplificada del color. Usa 3D para comprobar el acabado.

Para archivos personales usa Objetos → GLB / GLTF. Elige un GLB integrado o el GLTF junto con sus archivos BIN e imágenes en la misma selección. Usa modelos estáticos sin compresión especial. El botón superior Importar acepta JSON de proyectos Trazo.

## Exteriores y presupuesto

En Exteriores, elige una superficie y marca las esquinas en 2D. Cierra pulsando el primer punto. Selecciona la zona para ajustar vértices, cotas, pendiente, espesor y borde. Gira la zona para orientar su pendiente. Coloca plantas, maceteros y luces desde el mismo panel. Acerca un aplique doble al muro para orientarlo. El ajuste se hace al colocarlo o arrastrarlo y no crea un vínculo permanente.

Para comparar el césped del patio usa Reutilizar 10,34 m². Los tres esquemas redistribuyen las piezas del ejemplo. Comprueba los cortes reales antes de ejecutarlos. El resto de superficies son alternativas añadidas por el usuario. En Costos revisa cantidades, elige proveedor, registra precios unitarios y descarga el CSV. Comprueba las capas solapadas por separado y revisa los precios pendientes.

### Cómo superponer césped, grava y pisos

1. Selecciona una superficie en el plano o en 3D. En **Propiedades → Capas del suelo** puedes pulsar el nombre de una capa cubierta para seleccionarla. El panel indica la base y el tope de cada pieza que comparte superficie con la selección. En 3D, activa **Ocultar muros** para apartar también el techo mientras editas el suelo desde arriba.
2. Elige la que deba quedar arriba y pulsa **Colocar encima**. Por ejemplo, con una grava de 4 cm que empieza en cero, el césped de 2,3 cm queda entre 4 y 6,3 cm. **Al suelo** restablece la elevación a cero. Puedes deshacer ambos cambios.
3. Si ves «Se cruzan» o «Mismo nivel», hay material que coincide en altura. El apoyo se calcula una vez sobre la zona común. Repítelo tras cambiar la pendiente, el espesor o la posición de la base. Los bordes y las hojas decorativas no forman parte del cálculo.

En los pisos rectangulares la elevación desplaza la losa completa. Se conserva el acabado original de 9 mm y el ajuste de 3 mm por piso anterior coincidente. Las zonas exteriores usan la elevación como base. La vista 2D representa el orden por altura máxima y el 3D muestra las pendientes. El nivel cero de referencia y el suelo automático de los recintos no son piezas sueltas.

## Visualización

Pulsa Renderizar. Elige Día o Noche y ajusta el sol, las luces y la exposición. En Recorrido virtual arrastra para mirar y usa WASD, flechas o botones de pantalla para moverte. Esc o Salir devuelve la órbita. Guarda una cámara con nombre para recuperar su encuadre y editarlo. La luz pertenece al proyecto, así puedes comparar día y noche con la misma cámara.

Elige PNG o JPG, HD o Full HD y pulsa Generar imagen. Descarga la imagen desde la vista previa. Usa HD si el dispositivo tiene poca memoria. Exportar en la barra principal sigue generando una copia editable del proyecto en JSON.

## Comandos

Pulsa Comandos en la barra lateral. Escribe un lote JSON o pulsa Ejemplo y luego Previsualizar. El plano y la vista 3D muestran el resultado resaltado sin guardarlo. Aplicar lo incorpora como un solo paso que se puede deshacer. Si el lote elimina piezas, marca la casilla de confirmación antes de aplicar. Las medidas van en metros, los puntos como `[x, z]` y los giros en grados. Los comandos disponibles y sus campos están en [commands.ts](src/studio/commands.ts).

```json
{ "commands": [
  { "op": "addRoom", "from": [0, 0], "to": [4, 3.5], "name": "Dormitorio", "ref": "dorm" },
  { "op": "addOpening", "kind": "door", "wall": "dorm-s", "offset": 0.8 },
  { "op": "addModel", "model": "bedDouble", "at": [2, 2.4] }
] }
```

## Validación

Desde la raíz del proyecto, después de instalar las dependencias, ejecuta lo siguiente.

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4213 --strictPort
```

Mantén el servidor activo. En otra terminal, desde el mismo directorio, ejecuta los guiones con Chromium instalado. En Linux usan `/usr/bin/chromium` y escriben capturas en `/tmp`. Puedes indicar otra ruta con la variable `CHROME` y otro servidor con `BASE_URL`.

```sh
node docs/verify-studio.mjs
node docs/verify-interiors.mjs
node docs/verify-walls.mjs
node docs/verify-outside.mjs
node docs/verify-layers.mjs
node docs/verify-rioja.mjs
node docs/verify-patio-light.mjs
node docs/verify-visual.mjs
node docs/verify-commands.mjs
node docs/verify-publish.mjs
node docs/verify-browse.mjs
node docs/verify-look-up.mjs
node docs/verify-walls-auto.mjs
node docs/verify-middle-pan.mjs
node docs/verify-patio-fixtures.mjs
node docs/verify-ceilings.mjs
node docs/verify-gizmo.mjs
node docs/verify-stairs.mjs
node docs/verify-laundry-fans.mjs
node docs/verify-patterns.mjs
npm run audit:catalog
node docs/verify-series.mjs
node docs/verify-play.mjs
node docs/verify-originals.mjs
node docs/verify-catalog.mjs
node docs/verify-underlay.mjs
node docs/verify-levels.mjs
node docs/verify-fixtures.mjs
```

## Publicación en GitHub Pages

Cada push a `main` ejecuta [el workflow de Pages](.github/workflows/pages.yml): instala dependencias, corre `npm test`, compila con la base `/Trazo/` y publica `dist/` en https://cristobalburgos.github.io/Trazo/. Los cambios hechos desde cualquier herramienta llegan al sitio al fusionarse en `main`. También se puede lanzar a mano desde la pestaña Actions.

La versión publicada no incluye las fotos de la casa: compila con `VITE_TRAZO_FOTOS=0`, borra `dist/recorrido` y el workflow falla si quedan fotos o carpetas de referencias. El recorrido fotográfico solo se ve en local. Las rutas de `public/` pasan por `asset()` en [src/asset.ts](src/asset.ts) para funcionar bajo el subdirectorio.

Para probar la versión publicada en local:

```sh
VITE_TRAZO_FOTOS=0 npm run build -- --base=/Trazo/ && rm -rf dist/recorrido
npx vite preview --base=/Trazo/
```

Los datos de cada proyecto se guardan en el navegador de quien lo abre (IndexedDB). Para compartir uno, usa **Publicar**.

## Proyectos publicados (guardados en git)

[Patio La Rioja](https://cristobalburgos.github.io/Trazo/?p=patio-la-rioja) se abre en modo de solo lectura. Pulsa **Editar una copia** para trabajar en tu dispositivo. Si conservas una versión más reciente en otro sitio, expórtala allí como JSON e impórtala en GitHub Pages. Los cambios locales no se trasladan automáticamente entre direcciones. Para editar el plano sin cambiar el archivo público, evita volver a publicar con el mismo enlace.

**Publicar** guarda el proyecto en `public/proyectos/<enlace>.json` y lo añade a `public/proyectos/index.json` con un solo commit en `main`. El workflow de Pages lo despliega en unos 2 minutos y queda en `https://cristobalburgos.github.io/Trazo/?p=<enlace>`. Quien abre el enlace lo ve en solo lectura y puede pulsar **Editar una copia** para guardarlo en su navegador. Los publicados también aparecen en Mis proyectos. Volver a publicar con el mismo enlace lo reemplaza, y **Retirar** lo borra del sitio (sigue en el historial de git).

No hay backend: el navegador escribe con la API de GitHub usando un token personal *fine-grained* limitado al repositorio Trazo con permiso **Contents: Read and write**. El token se guarda solo en el `localStorage` de ese navegador y nunca en el repositorio. Si el proyecto tiene texturas importadas, Publicar pide confirmar que no son fotos de la casa. La lógica está en [src/studio/publish.ts](src/studio/publish.ts) y la prueba con GitHub simulado en `docs/verify-publish.mjs`.

## Guía para continuar el desarrollo

- [Estado del proyecto](docs/PROJECT_STATUS.md) recoge pruebas, límites y cambios por fase. Consulta la [hoja de ruta](docs/ROADMAP.md) antes de ampliar el alcance.
- [Arquitectura](docs/ARCHITECTURE.md), [decisiones técnicas](docs/DECISIONS.md) y [comparativa de proyectos abiertos](docs/FEATURE_MATRIX.md) explican cómo se integraron los módulos.
- El [editor](src/studio/Studio.tsx) utiliza el [modelo compartido](src/studio/model.ts), el [plano SVG](src/studio/Drawing.tsx) y la [vista Three.js](src/studio/Viewport.tsx). La [persistencia](src/studio/repository.ts) conserva los datos locales.
- El ejemplo usa el [levantamiento visual](docs/LEVANTAMIENTO.md), la [configuración](config/patio.json) y el [presupuesto de referencia](config/presupuesto.csv). Verifica las dimensiones provisionales antes de construir. La [guía del patio original](docs/PATIO_V7.md) describe la interfaz histórica.
- Para contribuir, trabaja en una rama, verifica los cambios y actualiza el estado del proyecto. GitHub conserva el código y el historial. Al fusionar en `main`, el sitio se publica solo.

## Licencias y material de ejemplo

El código propio se distribuye con [licencia MIT](LICENSE). Consulta los [avisos de terceros](THIRD_PARTY_NOTICES.md) y los [créditos de modelos y texturas](docs/ASSET_CREDITS.md). Las fotografías y simulaciones de la vivienda quedan fuera de la licencia MIT. Antes de redistribuirlas, consigue permiso del titular o sustitúyelas.
