# Levantamiento visual del patio

Se revisaron individualmente las diez fotografías originales a su resolución disponible y se cruzaron las vistas de fachada, fondo y lavandería. Las cotas de trabajo proceden de [patio.json](../config/patio.json). Las fotografías permiten establecer relaciones espaciales y acabados, con alcance limitado para alturas, distancias, tonos exactos y elementos ocultos.

## Orientación y planta

Se toma la fachada posterior como `z = 0` y el fondo como `z = 5,71 m`. `x = 0` queda a la izquierda mirando desde la casa hacia el fondo y `x = 7,90 m` a la derecha. La altura se mide en `y`. Los pasillos continúan junto a la casa hacia `z < 0`, por fuera de los 45,109 m² del patio principal.

```text
                                7,90 m de trabajo
                     ◄────────────────────────────────►
                      x = 0          +x →             x = 7,90
       z = 5,71       ┌───────────┬──────────┬─────────┐
       Muro del fondo │ F03 ↘                ↙ F05    │ Macetas y
                      │                               │ cactus
                      │                               │
         ↑ +z         │    Grava con sectores         │
                      │       de maleza               │
         5,71 m       │   F02 ↗        ↑ F01  ↖ F04  │
         de trabajo   │   Laureles      Mesa / césped  │
         ↓            │    F10 ↓                       │
       z = 0          ╎     ╔══ Ventana ═══ Puerta ╗   ╎
                      │     ║                      ║   │
        Muro gris     │ ↓   ║   Casa de dos pisos  ║   │
        ampliado      │     ║                      ║   │
        (lado izq.)   │F08 ↓║                      ║   │
                      │F09 ↑║ Puerta de servicio   ║   │
                      │ Lav.║                      ║   │ Pasillo derecho
                      └─────╨──────────────────────╨───╎ tramo no visible
```

La planta sitúa grupos y sentidos de cámara de manera esquemática. Las dos líneas interiores del muro posterior representan pilares visibles. F06 y F07 son acercamientos del muro izquierdo ampliado cuya ubicación longitudinal queda pendiente. Los límites, alturas, dimensiones de huecos y ubicaciones de objetos deben verificarse en sitio antes de usarse para calcular una intervención.

La orientación lateral se deduce de la secuencia F03 → F10 → F08 y se corrobora al invertir el punto de vista en F09. El acceso a lavandería aparece a la **derecha de la imagen cuando se mira hacia la casa**, que corresponde al **lado izquierdo mirando desde la casa hacia el fondo**. En F05 el pasillo opuesto se ve oscuro al otro lado de la corredera.

## Registro por fotografía

| Foto | Observación y relación en planta | Certeza y verificación |
| --- | --- | --- |
| [F01 · Muro del fondo](../referencias/01_patio_real/01_muro_fondo.jpg) | Cámara cerca de puerta mirando al fondo. Tres paños principales blancos, dos pilares interiores visibles, zócalo continuo, grava gris azulada irregular con manchas de maleza, mesa con mantel verde claro sobre césped y cactus al lateral derecho. Tras el muro se ven viviendas de dos pisos. | **Observado**. Medir alturas y distancias entre ejes de pilares. |
| [F02 · Fondo desde casa](../referencias/01_patio_real/02_fondo_desde_casa.jpg) | Oblicua hacia la esquina posterior derecha. El fondo remata contra otro muro blanco. La vegetación alta de hoja estrecha está junto a la fachada, con arbusto y cactus junto al perímetro. | **Observado**. Confirmar posición y tamaño de macetas y cuáles son movibles. |
| [F03 · Fachada y pasillo](../referencias/01_patio_real/03_fachada_y_pasillo.jpg) | Desde el patio hacia la casa. Corredera hacia el lado derecho de la planta, ventana baja hacia el izquierdo, dos vanos altos, aplique entre los vanos bajos y grupo de laureles ante la ventana. Muro alto con franja gris junto al pasillo a lavandería. | **Observado**. Medir anchos, alturas, antepechos y offsets desde la esquina de fachada. |
| [F04 · Fondo y esquina](../referencias/01_patio_real/04_fondo_y_esquina.jpg) | Vista oblicua desde el costado derecho de la planta. Se distingue la transición entre muro lateral izquierdo ampliado y frontal del fondo, que es más bajo y blanco. Grava de grano fino y manchas irregulares. | **Observado**. Medir cambio de altura, área gris, espesor de grava y encuentro lateral. |
| [F05 · Fachada posterior](../referencias/01_patio_real/05_fachada_posterior.jpg) | Vista desde el lado derecho de la planta hacia la casa. Se ve el otro pasillo junto a la corredera, la carpintería oscura, los vierteaguas claros, borde de cubierta ondulada y ventana superior con líneas horizontales sobre la corredera. El césped principal se sitúa frente a la fachada. | **Observado**. Confirmar largo y ancho del pasillo derecho, posición del césped y perfil de cubierta. |
| [F06 · Ampliación gris](../referencias/01_patio_real/06_muro_gris_detalle.jpg) | Detalle del enlucido gris sobre muro blanco. El pilar visible remata en el encuentro con la franja gris. El blanco presenta textura, manchas y marcas verticales. | **Observado**. Localizar pilar, medir su sección y la altura de la franja en varios puntos. |
| [F07 · Huecos del muro gris](../referencias/01_patio_real/07_muro_gris_huecos.jpg) | Acercamiento de junta entre pilar blanco y ampliación. Se ven cavidades irregulares y superficie del mortero con poros. | **Observado**. Confirmar extensión y profundidad de huecos, soporte y reparación en sitio. |
| [F08 · Lavandería](../referencias/01_patio_real/08_lavanderia.jpg) | Mira desde el patio hacia el extremo de servicio. La casa queda al lado interior del pasillo, el muro gris al exterior. Hay césped angosto antes de una tapa rectangular, lavadero claro junto a la casa y lavadora con funda bajo cubierta ondulada sencilla. | **Observado**. Medir tapa, posición del lavadero, lavadora, altura libre de cubierta y ancho de circulación. |
| [F09 · Desde lavandería](../referencias/01_patio_real/09_pasillo_desde_lavanderia.jpg) | Vista inversa hacia el patio. Puerta lateral en el muro de la casa, pilar y ampliación gris enfrente, y otro rectángulo de piso visible hacia el patio. | **Observado** para la puerta y forma del rectángulo. **Pendiente** si el rectángulo es otra tapa, un apoyo u otro elemento. Verificar posición y mantener acceso. |
| [F10 · Acceso a lavandería](../referencias/01_patio_real/10_acceso_pasillo_desde_patio.jpg) | Desde el patio hacia el pasillo izquierdo de la planta. Esquina de la casa contigua a ventana baja y macetas. Se ven unidad exterior de aire acondicionado, aplique lateral, escalón o apoyo junto a la boca del pasillo, césped angosto y lavandería al extremo. | **Observado**. Medir ancho libre respecto al pilar, abertura de puerta, escalón y saliente del equipo. |

## Cotas y verificaciones

| Elemento | Dato inicial | Certeza | Verificación |
| --- | --- | --- | --- |
| Patio principal | 7,90 × 5,71 m. Área calculada 45,109 m². | **Cotas de trabajo aportadas**. | Medir ancho en ambos extremos, profundidad en ambos costados y diagonales. |
| Césped existente | Principal 4,22 × 2,11 m y secundaria 2,11 × 0,68 m. Superficies 8,9042 y 1,4348 m², total 10,339 m². | **Cotas de trabajo aportadas**. Ubicaciones actuales **observadas o interpretadas** según vista. | Medir piezas libres y comprobar sentido de fibra, orientación y estado de los bordes antes de elegir cortes. |
| Laterales y lavandería | Dos pasillos. Lado izquierdo con acceso de servicio y cubierta en el extremo. | **Observado**. Anchos, longitudes y posición de registros **desconocidos**. | Medir cada pasillo entre caras y descontar pilares, salientes y barrido de puerta. Medir tapa desde la esquina de fachada. |
| Muros y pilares | Blanco más bajo al fondo y lateral derecho, ampliación gris hacia lavandería. Dos pilares interiores en el fondo y separaciones visibles en laterales. | **Observado**. Alturas, espesor, tamaño de pilares, área gris y separaciones **desconocidos**. | Medir altos y espesores por tramo, además de posición de pilares y extensión del gris. |
| Fachada y cubierta | Dos plantas, tres ventanas visibles, corredera y borde ondulado. | **Observado**. Ancho total, altura, profundidad y dimensiones de huecos **desconocidos**. | Medir desde una misma esquina. Registrar alturas de dinteles, antepechos, remate de cubierta y saliente del equipo. |
| Grava, drenaje y pendiente | Piedra chispa gris azulada, irregular y fina. Se observan maleza, manchas y una tapa en lavandería. | **Observado**. Profundidad, granulometría y pendiente **desconocidas**. | Medir espesor en varios puntos y revisar escorrentía antes de nivelar o estimar un relleno. |
| Placas propuestas | 0,60 × 0,30 × 0,08 m. 170 kg/m² aprox. 12 piezas proyectadas. | **Ficha y propuesta**. Precio y método aislado **pendientes**. | Confirmar uso como pasos separados sobre base granular con Hormipisos. |

Las posiciones de referencia para visualizar muros, huecos, registros, plantas y cámaras son **estimaciones**, con confianza mayor en el orden de elementos que en sus dimensiones. Los campos desconocidos del archivo de configuración conservan su valor pendiente. Para actualizar el modelo, conservar esta orientación y registrar la medida real junto con su punto de referencia.

## Materiales observados y referenciados

- La grava original se reconoce por el aspecto angular fino gris azulado de F01, F02 y F04. La iluminación nocturna de las fotos afecta la lectura de tonos.
- La fachada clara y los muros blancos se representan con variación sutil. Para la propuesta, el blanco puro de la [pintura de referencia](../referencias/02_materiales/02_latex_blanco.jpg) y el gris Búho Nocturno de la [carta de color](../referencias/02_materiales/01_carta_colores.jpg) conservan valores de pantalla aproximados.
- Las macetas existentes tienen forma redondeada y colores variados. El [Evans gris oscuro](../referencias/02_materiales/06_evans_gris_oscuro.jpg) simula la propuesta cromática sobre ellas. La compatibilidad con los plásticos queda pendiente.
- La [placa Español regular](../referencias/02_materiales/14_espanol_regular_producto.png) es rectangular, gris natural y de acabado mate. Su [ficha](../referencias/02_materiales/15_espanol_regular_ficha.png) describe tráfico peatonal y arena en la junta convencional. La vista 3D representa la separación propuesta entre piezas.
- La [inspiración](../referencias/03_inspiracion/01_estilo_preferido.jpg) orienta la composición con muros claros y pasos rectangulares. La planta y los materiales se toman del patio y su presupuesto.
