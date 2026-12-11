# Estado · Trazo · Fase 1

11 de diciembre de 2026. Base anterior de Patio en estudio en git 7a3e2c4, que se conserva como antecesora. Se trabaja en el mismo sitio y origen. Los archivos de usuario no se escriben en el servidor.

## Disponible

- Una aplicación con proyectos locales. El primer inicio abre el ejemplo o migra el diseño principal v1. El logotipo abre recientes y las plantillas de patio, estudio y proyecto en blanco. El título permite renombrar. La lista permite duplicar. JSON v2 editable, importación como copia y autoguardado con diario de recuperación.
- Plano SVG, escena Three.js, vista dividida y previsualización recíproca. Selección, arrastre, inspección numérica, ajuste, cotas, regla, zoom y acciones de historial en memoria. Hasta 80 pasos dentro del proyecto actual.
- Muros rectos, habitaciones rectangulares, detección de recintos, suelo de recinto y pisos rectangulares, columnas, vigas, puertas, ventanas y aberturas. Medición a ejes. Separación física de los sólidos en los huecos de muros dibujados. Inspector en m, cm y mm.
- Patio editable con casa y pasillos contextuales, plantas, césped, franja de chispa reutilizada con borde bajo, apliques y mesa. El ejemplo de fábrica usa el paño principal de 4,22 × 2,11 m y el adicional de 2,11 × 0,68 m. Sin alternativas de piso activas. 45,109 m² principales y 10,339 m² de césped, redondeados solo al mostrar. Se conservan escenas, fotos, acabados y presupuesto específico. Herramientas simples de objetos en el catálogo, sin anunciar el catálogo de fase 2 como terminado.

## Límites actuales

Una planta, 500 piezas por proyecto y 5 MB por JSON importado. Recintos simples a ejes, sin garantía de uniones constructivas a inglete ni de colisiones generales. Las caras de polígonos complejos y salas anidadas requieren más validación. No es documentación ejecutiva. La casa de referencia se conserva como contexto del patio, con cotas provisionales editables. No se convierten sus ventanas en huecos de un levantamiento BIM. Las demás variantes y el recorrido antiguo se mantienen en el código histórico, no se migran al editor activo. La simulación 3D usa rasterización. Los proyectos personales son locales por navegador. Ver ROADMAP para las capacidades no activas.

## Comprobaciones

- npm run build, TypeScript y npm test, 26 pruebas en 3 suites. El bundle 3D cargado aparte supera la advertencia de 500 kB (aprox. 165 kB gzip). El sitio sirve sus propios assets.
- Chromium con SwiftShader en Linux, escritorio 1360 × 820 y ventana móvil 390 × 844. Arrastre de mesa, historial, recinto 5 × 4 m con 20 m², puerta y ventana, vista dividida, recuperación tras recarga inmediata, selección y cambio de altura desde 3D, exportación e importación como copia, inspector móvil e inserción de columna. Cero errores de consola JS en la ejecución con WebGL. Revisión adicional visual a 1440 × 900. No se probó hardware móvil, Safari ni Edge.
- Con WebGL desactivado apareció el aviso y se dibujó un recinto de 4,30 × 3,60 m (15,48 m²) con el ratón. El repintado 3D es bajo demanda. Al diferir el entorno HDR hasta ampliar el visor, el tiempo observado hasta la vista previa y el estado guardado pasó de unos 8,5 s a 2,6–3,3 s en este entorno de renderizado por software. No es una garantía de rendimiento.

## Cambios y siguiente paso

Entrada y migración en src/main.tsx, src/App.tsx, src/legacy.ts y src/model.ts. Se mantienen los archivos originales de visualización. La escena admite vista compacta. El núcleo nuevo está en src/studio, con vendor, modelo, acciones, persistencia, vistas, inspector, biblioteca y pruebas. También cambiaron src/PhotoTour.tsx, catálogo, permisos de distribución, manifiestos, HTML, recursos de marca, docs y guía de agentes. docs/verify-studio.mjs reproduce el recorrido del navegador. El historial anterior se identifica en docs/PATIO_V7.md.

Siguiente paso de fase 2: normalizar metadatos, procedencia y dimensiones del catálogo de src/catalog.ts y conectar la importación local de un GLB validado con pruebas de escala, caché y recuperación. Mantener el patio como fixture de regresión. No iniciar IA ni exportaciones BIM en esa entrega.
