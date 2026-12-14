# Trazo Originals

[Abrir el catálogo en GitHub Pages](https://cristobalburgos.github.io/Trazo/?catalogo=originals)

## Cómo usarlo

1. En **Objetos → Trazo Originals**, escribe el nombre de la pieza o un identificador como `sofa-nube-p03-f11`. Puedes combinar categoría, subcategoría, familia del material que cambia de acabado y color. El color filtra por acabados disponibles y queda seleccionado al abrir la ficha.
2. Cada ficha utiliza la miniatura original de la base. El círculo y el nombre indican el acabado elegido. Toca la ficha para girar el modelo en 3D, probar el tamaño y el acabado o introducir las medidas exactas en metros. El corazón guarda ese diseño en Favoritos.
3. Pulsa **Colocar en el proyecto** y toca el suelo en el plano o en la vista 3D. También puedes arrastrar la ficha al plano. En **Propiedades** puedes ajustar de nuevo el perfil, las dimensiones, la elevación, el giro y los materiales de cada pieza por separado.
4. **Recientes** recuerda los últimos 32 diseños colocados en este navegador. Favoritos y Recientes pertenecen a Originals y son locales. Las piezas colocadas sí viajan con el proyecto al exportar su JSON.

## Qué incluye

50 GLB originales con texturas integradas, sus 50 PNG y una vista superior derivada de cada GLB. Hay 11 categorías y 5.000 configuraciones de 5 tamaños por 20 acabados para cada diseño. El proyecto guarda la base, la receta y las medidas efectivas. La planta utiliza la proyección base, escalada y orientada. La vista 3D muestra el acabado real de la receta. Al editar una dimensión se conservan el acabado y las demás medidas.

![Revisión de los 50 modelos en WebGL. F11 identifica las seis muestras de acabado](vistas/originals.jpg)

Los archivos proceden de las dos partes de Trazo_Catalogo_5000 aportadas por el titular del proyecto. El paquete declara geometría y texturas procedurales originales y uso para Trazo. No acredita medidas de fabricación ni aporta una licencia comercial independiente. La luz de estudio y la del proyecto pueden dar un aspecto distinto a los mismos materiales. Una lámpara GLB no emite automáticamente luz en el proyecto.

## Colocación

- Las piezas de pared se orientan con el muro al acercarlas a menos de 45 cm. La altura inicial se puede editar.
- El colgante se alinea al cielo que cubre el punto de inserción. Sin cielo se toma una referencia de 2,70 m. El libro se apoya al insertar sobre la huella de un mueble.
- Puerta Horizonte se centra cerca de un vano abierto. Crea y dimensiona el vano con **Construir**. Las mallas decorativas no perforan paredes ni reemplazan escaleras, puertas o techos paramétricos. Revisa el ajuste al mover el soporte.

## Importación de nuevas familias

Conserva los archivos de autoría y los ejemplos de exportación fuera de la carpeta pública. Prepara un paquete acumulativo con los mismos identificadores ya publicados, un GLB local por geometría, un PNG y los tres manifiestos. Registra subcategoría en `subcategory` o amplía el diccionario de traducción del importador. Los perfiles y posiciones de la paleta son estables y el segundo perfil es la escala original. Cada familia de acabado debe usar una paleta coherente. Revisa procedencia y permisos antes de publicar.

```bash
node docs/tools/import-originals.mjs /ruta/Trazo_Catalogo_5000
# En otra terminal, desde la raíz del repositorio
python -m http.server 4241 --bind 127.0.0.1
# Con el servidor en marcha
node docs/previews.mjs --originals
npm test
npm run build
```

El importador coteja los IDs y datos de todas las recetas, las dimensiones, los canales de textura y los nombres de material. El resultado es un índice compacto con perfiles por modelo y paletas compartidas. El catálogo pagina 16 diseños, difiere la vista 3D y solicita el GLB solo al usarlo. En la vista previa y en el editor se reutiliza la misma fuente. Cada instancia clona sus materiales. Una personalización que cambia las UV utiliza una copia de la geometría.

Para repetir la revisión visual de esta entrega, inicia Vite en el puerto 4258 y ejecuta `node docs/check-originals.mjs /ruta/Trazo_Catalogo_5000`. Genera una hoja en /tmp y compara las seis muestras del paquete con el visor. Para la prueba del sitio compilado ejecuta `BASE_URL=http://127.0.0.1:4213/ node docs/verify-originals.mjs` usando la ruta del servidor de prueba. Hace falta Chromium con WebGL 2. Los scripts de preparación no se distribuyen en Pages.
