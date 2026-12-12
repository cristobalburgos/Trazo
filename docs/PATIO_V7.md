# Patio en estudio

> Guía histórica. Para la versión actual consulta el [README de Trazo](../README.md).

Proyecto público y editable de la remodelación del patio posterior de una casa en Guayaquil. Permite comparar el estado actual con tres distribuciones, recorrer los laterales, editar la planta y calcular materiales. El modelo parte de diez fotografías y de las cotas de trabajo de **7,90 × 5,71 m** para el patio principal. Los pasillos se calculan aparte.

## Arranque

Con Node.js 22.12 o posterior y npm, desde esta carpeta:

```sh
npm ci
npm run dev
```

Abre la URL que muestra Vite. Para probar en un iPhone en la misma red Wi‑Fi que el ordenador, inicia con `npm run dev -- --host 0.0.0.0` y abre la IP local y el puerto indicados en Safari. La vista 3D requiere WebGL 2. El plano interactivo sigue disponible si esa función falla.

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

La compilación queda en `dist/`. La aplicación funciona servida por HTTP con sus dependencias incluidas y guarda las preferencias en el navegador. **Exportar proyecto** descarga un JSON con las cotas, posiciones y partidas editadas. **Importar proyecto** lo recupera en otro navegador o sesión.

Las pruebas de navegador y las capturas se describen en [Pruebas de navegador](PRUEBAS_NAVEGADOR.md).

## Uso

- **Recorrido**. La pestaña Recorrido reúne las fotos del patio. Hay seis puntos de vista. En el muro del fondo y en la fachada, alterna **Actual** y **Pintado** para ver una simulación de pintura generada a partir de la foto original. Las otras cuatro estaciones documentan el estado actual. La simulación sirve de referencia de acabado. La luz y el color de pantalla pueden cambiar la percepción del tono.
- **Diseño principal**. La distribución B junta dos cuadrados de 2,11 m y coloca la tira de 2,11 × 0,68 m ante la corredera. Se puede dejar la pieza de 4,22 m entera. La franja reutiliza unos 116 L de chispa en 7,50 × 0,468 × 0,033 m. Se propone comparar un borde bajo de concreto, bloques bajos o ningún borde. El borde simulado mide 7,40 m y deja 5 cm libres en cada extremo. Validar drenaje en sitio. Las losetas y la jardinera adicional están en Alternativas futuras.
- **Modelo 3D**. Cambia entre antes y después con la misma cámara. Elige una vista predefinida y usa Órbita o Recorrer. En escritorio puedes caminar con las teclas WASD o flechas al enfocar el visor. En móvil, usa las flechas en pantalla y arrastra para mirar.
- **Plano 2D**. Arrastra césped, losetas, macetas y mesa en las propuestas, o selecciona y mueve con las flechas del teclado. El ajuste de arrastre y la restauración están en **Editor de planta**. Las zonas rayadas mantienen visibles los accesos y el registro. Los avisos señalan elementos fuera de límites o que se solapan.
- **Medidas**. Edita los valores de visualización. Las cotas de trabajo del rectángulo principal se conservan en `config/patio.json`. La fachada, muros, pasillos y registro usan valores provisionales editables, basados en las relaciones espaciales de las fotografías.
- **Presupuesto**. Cambia unidades, precios, estados y el objetivo. Se distingue entre importes de referencia y pagos registrados. Falta confirmar el importe de Enlumax y de la pintura de la franja. Las partidas sin cotización se identifican como pendientes.

## Estudio futuro del piso

| Distribución | Césped reutilizado | Circulación con 12 losetas |
| --- | --- | --- |
| A · Césped entero | Principal y tira secundaria intactos | Tramo frontal hacia lavandería. El acceso del otro lado queda libre por la grava. |
| B · Dos cuadrados | Dos cuadrados de 2,11 × 2,11 m y tira intacta | Recorrido en L desde la corredera hacia la zona social. |
| C · Verde asimétrico | Piezas de 2,80 × 2,11 m y 1,42 × 2,11 m, más tira intacta | Ramales hacia los accesos laterales. |

Las tres propuestas asignan 10,339 m² de césped. B y C representan cortes sin merma teórica. En sitio hay que verificar bordes, daño existente y orientación de la fibra. Las 12 losetas Español regular de 60 × 30 × 8 cm suman 2,16 m² y aproximadamente 367,2 kg. Separadas 15 cm, cubren 5,25 m en una fila recta. La ficha técnica describe una instalación con junta convencional. La colocación individual sobre base granular queda pendiente de confirmación de Hormipisos.

## Estructura

- [Modelo y distribuciones](../src/model.ts). Sistema de coordenadas, cotas provisionales, rutas, posiciones y validaciones.
- [Escena](../src/scene.ts) y [visor](../src/Viewer.tsx). Three.js, controles, materiales fotografiados, iluminación ambiental y manejo de pérdida de contexto.
- [Plano](../src/Plan.tsx) y [presupuesto](../src/Budget.tsx). Edición de posiciones y cantidades. Los cálculos del presupuesto viven en [budget-data.ts](../src/budget-data.ts).
- [Levantamiento visual](LEVANTAMIENTO.md). Croquis, registro de cada foto y verificaciones de campo.
- [Fuentes del proyecto](CONTEXTO.md). Preferencias, fichas y alcance de la remodelación.

El modelo y el plano comparten coordenadas métricas. El recorrido carga seis imágenes optimizadas del patio y dos simulaciones de pintura desde `public/recorrido/`. Los archivos originales de trabajo están en `referencias/`, fuera de la compilación.

La piedra y el estuco usan texturas locales derivadas de [Gravel Floor](https://polyhaven.com/a/gravel_floor) y [White Plaster 02](https://polyhaven.com/a/white_plaster_02). La iluminación de día usa [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky). Los tres activos son CC0. La cortina del ventanal proviene de un recorte de la fotografía 05 del patio. El recorrido 3D es una reconstrucción de escala y distribución a partir de las cotas y las fotografías.

El primer ajuste de fidelidad consiste en verificar anchos libres de ambos pasillos, offsets de los huecos de fachada y posición del registro respecto a la esquina. Los colores de pantalla, el vecindario, macetas y acabados son aproximaciones visuales. El diseño principal muestra dos apliques solares propuestos y una franja de chispa reutilizada pintada de blanco. La pendiente, estabilidad de la grava y reparación de la mampostería requieren revisión en sitio.
