# Decisiones

1. Mantener Vite, React, TS y Three.js WebGL2. Pascal es viable por versiones, pero sustituiría la gestión de escenas y exigiría migrar la casa y los acabados. Los módulos puros no requieren un segundo motor, R3F ni store global adicional.
2. Una planta métrica y un único documento por proyecto. No almacenar mallas ni superficies deducidas de muros. Medir recintos a ejes. Conservar las incógnitas del levantamiento, la envolvente de la casa es referencia y no obra medida.
3. IndexedDB local y exportación portable. No hay claves ni servicios externos para editar. La versión del formato es independiente de la publicación. La importación siempre genera otra identidad.
4. Fase 1 terminada. Inventario y fotos del patio tienen procedencia previa. Ver roadmap para lo que aún no está habilitado.

5. Fase 2. Adoptar la selección CC0 de Kenney de OpenPlan3D y los mapas CC0 de ambientCG. El catálogo es local y usa carga bajo demanda. Se conserva GLTFLoader de Three.js. Las texturas personalizadas son imágenes rasterizadas y optimizadas en el equipo.
6. Separar bytes por hash del estado serializable. Guardar todos los recursos propios de la biblioteca del documento en la exportación, incluso después de quitar instancias. No publicar automáticamente recursos personales.
7. En fase 3, calcular las zonas por capa. Conservar tanto el inventario original como las propuestas opcionales. Un precio ausente queda pendiente hasta que se cotice.
8. En fase 4, reutilizar la escena interactiva para las imágenes de mayor resolución. Almacenar las cámaras en el proyecto y reservar los recursos de renderizado adicionales para la exportación.
9. En GitHub se mantiene el historial de las cuatro fases. La rama principal deja de versionar las compilaciones y los metadatos del alojamiento. La configuración del editor está en el código y en config/. Publicar el sitio se gestiona por separado.

10. En fase 5, los comandos son una capa pura sobre Project, sin un segundo almacén. Un lote es atómico y se confirma como un solo paso del historial. Las eliminaciones exigen confirmación explícita. El adaptador MCP y la IA se construirán encima de `plan()`, nunca escribiendo directamente en el documento.
