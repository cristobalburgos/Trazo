# Trazo · continuidad

Leer primero docs/PROJECT_STATUS.md y docs/ARCHITECTURE.md. La matriz y las decisiones ya documentan las revisiones externas. Consultar solo el código afectado. Mantener Project como único documento, Three.js como único motor e IndexedDB detrás de repository. Conservar importación v1, avisos MIT y activos locales. No publicar claves ni subir archivos personales. No reintroducir dependencias de servicios de pago. No habilitar controles pendientes.

Guardar el estado al cerrar cada fase. Validar con npm test, npm run build y el script de navegador indicado en README. No reemplazar el historial git. No leer recursos voluminosos ni compilados para reconstruir el contexto. La versión anterior de la interfaz queda en git y en src/App.tsx como referencia, sin montarla junto al estudio.

## Reglas originales para intervenciones en la vivienda

Las referencias completas se encuentran en el paquete privado original. Para cambios en la vivienda consultar las fuentes disponibles que afecten esa intervención, manteniendo las siguientes reglas.


- Leer `PROMPT_CODEX.md`, `docs/CONTEXTO.md`, `docs/INDICE_REFERENCIAS.md`, `docs/VALIDACION.md`, `config/patio.json` y `config/presupuesto.csv` antes de construir.
- Abrir e inspeccionar todas las fotos de `referencias/01_patio_real/` y las fichas pertinentes. Las fotos reales mandan sobre cualquier render, dibujo o prototipo anterior.
- No inventar medidas: conservar los valores nulos de la configuración como desconocidos; si se necesitan para visualizar, registrar un valor provisional separado, fuente, confianza y cómo verificarlo. No convertirlo en medida confirmada.
- Los archivos `archivo_no_usar_como_modelo/` son historial de fallos y no deben importarse como geometría, texturas ni activos de producción. No publicar fotos de la casa sin autorización.
- No crear elementos ajenos al presupuesto ni añadir césped. Las mejoras opcionales empiezan apagadas y no se cobran como confirmadas.
- Mantener el sitio en español, optimizado para móvil y escritorio. Usar dependencias locales, sin CDN en tiempo de ejecución. Nunca ocultar un fallo WebGL tras un canvas negro.
- Hacer cambios comprobables: instalar dependencias, ejecutar build, tests y navegador cuando estén disponibles. Reportar resultados reales y limitaciones, sin afirmar haber probado iPhone físico si no se hizo.
- Si faltan datos, avanzar con un modelo provisional editable; no bloquear todo el proyecto. No ejecutar compras, publicar ni desplegar sin autorización.
