# Pruebas en navegador del patio original

> Estas capturas corresponden al prototipo. Las [pruebas vigentes de Trazo](../README.md#validación) usan los guiones verify.

Las capturas corresponden a la compilación local servida por Vite en el puerto 3000. Se usó Chromium 156.0.8078.79 controlado por Playwright, con WebGL 2 por SwiftShader. Se probó un viewport de escritorio de 1440 × 1050 y un viewport táctil emulado de 390 × 844, con cambio a 844 × 390.

## Reproducir

Desde la carpeta del proyecto:

```bash
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 3000 --strictPort
```

En otra terminal, instala Chromium para Playwright y ejecuta los guiones.

```bash
npx playwright install chromium
node docs/pruebas-recorrido.mjs
node docs/pruebas-navegador.cjs
node docs/pruebas-edicion.mjs
```

También puedes usar un Chromium instalado pasando `PATIO_CHROMIUM=/ruta/al/chromium`. Los guiones admiten `PATIO_TEST_URL` si la compilación se sirve en otro puerto. El guion pruebas-navegador.cjs guarda las capturas en [capturas](capturas/).

## Comprobaciones

El guion de recorrido prueba las seis fotos, las dos simulaciones de pintura, ambas etapas y el presupuesto a 1280 y 390 píxeles. Las capturas de las alternativas de piso corresponden al estudio posterior.

Se verificaron el recorrido fotográfico, la edición y los controles del modelo en escritorio y móvil emulado. La ejecución final del visualizador terminó sin errores de JavaScript o de red.

- Vista 3D inicial, alternativas A, B y C, estado actual y retorno al diseño A con el mismo encuadre.
- Cambios entre las seis posiciones de cámara, vista de noche y vuelta a día, reinicio después de orbitar con el ratón y recorrido con teclado.
- Arrastre y guardado del plano, ajuste por teclado, aviso de colocación, edición de cotas e importación y exportación JSON.
- Diseño móvil sin desbordamiento horizontal, arrastre táctil para orbitar, pinza, avance con botones y redimensionamiento al girar el viewport.
- Diagnóstico y plano 2D al simular el bloqueo de WebGL 2 y al forzar la pérdida de contexto. Recuperación mediante el botón de reintento.
- Bloqueo y pérdida de WebGL con recuperación también comprobados en una ejecución móvil de 390 × 844.
- Sin peticiones a las referencias privadas ni al historial de prototipos. El guion de edición comprueba también que esas rutas no sirven sus archivos.

## Resultados de la entrega

- Instalación limpia desde `package-lock.json`, comprobación de TypeScript, compilación y 20 pruebas unitarias aprobadas.
- Pruebas automatizadas de escritorio y móvil emulado aprobadas. En el presupuesto se comprobó la edición de precio, cambio de cantidad de losetas, marcado de compra, cálculo de malla y persistencia al recargar en 1280 × 900 y 390 × 844.
- La compilación carga la vista 3D aparte. Vite informa un aviso de tamaño para ese bloque de Three.js, de aproximadamente 154 kB comprimido con gzip.

## Capturas

- [Aérea A](capturas/01-desktop-aerea-A.jpg), [estado actual](capturas/02-desktop-estado-actual.jpg), [aérea B](capturas/03-desktop-aerea-B.jpg) y [aérea C](capturas/04-desktop-aerea-C.jpg)
- [Desde puerta](capturas/05-desktop-desde-puerta.jpg), [desde fondo](capturas/06-desktop-desde-fondo.jpg), [lavandería](capturas/07-desktop-lavanderia.jpg) y [noche](capturas/08-desktop-noche.jpg)
- [Móvil en vertical](capturas/09-movil-390x844.jpg), [recorrido táctil](capturas/10-movil-recorrido.jpg) y [respaldo 2D](capturas/11-respaldo-plano-2d.jpg)

La prueba móvil se hizo con emulación táctil de Chromium. Quedan pendientes Safari en un iPhone físico y la revisión visual de la geometría con el propietario. SwiftShader permite probar las funciones 3D y las recuperaciones. El rendimiento en el teléfono debe medirse en el dispositivo.
