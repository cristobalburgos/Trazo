# Decisiones

1. Mantener Vite, React, TS y Three.js WebGL2. Pascal es viable por versiones, pero sustituiría la gestión de escenas y exigiría migrar la casa y los acabados. Los módulos puros no requieren un segundo motor, R3F ni store global adicional.
2. Una planta métrica y un único documento por proyecto. No almacenar mallas ni superficies deducidas de muros. Medir recintos a ejes. Conservar las incógnitas del levantamiento, la envolvente de la casa es referencia y no obra medida.
3. IndexedDB local y exportación portable. No hay claves ni servicios externos para editar. La versión del formato es independiente de la publicación. La importación siempre genera otra identidad.
4. Fase 1 terminada. Inventario y fotos del patio tienen procedencia previa. Ver roadmap para lo que aún no está habilitado.

5. Fase 2. Adoptar la selección CC0 de Kenney de OpenPlan3D y los mapas CC0 de ambientCG. El catálogo es local y usa carga bajo demanda. Se conserva GLTFLoader de Three.js. Las texturas personalizadas son imágenes rasterizadas y optimizadas en el equipo.
6. Separar bytes por hash del estado serializable. Guardar todos los recursos propios de la biblioteca del documento en la exportación, incluso después de quitar instancias. No publicar automáticamente recursos personales.
