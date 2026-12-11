# Trazo

Editor de planos y escenas de una planta. Proyecto React, TypeScript, Vite y Three.js. La primera apertura muestra el patio residencial o migra el diseño principal guardado en este navegador. En adelante se recupera el proyecto más reciente.

## Uso local

Con Node 24 y npm, ejecutar desde la carpeta del proyecto:

```sh
npm ci
npm run dev
```

Abrir la dirección local que indique Vite. Para servir una compilación ya creada, ejecutar `python3 -m http.server 4213 --bind 127.0.0.1 --directory dist` y visitar http://127.0.0.1:4213/. No se necesitan claves ni llamadas a modelos de IA.

## Primer plano

1. Pulsa Trazo o el símbolo azul en móvil. Selecciona Nuevo proyecto y elige En blanco, Estudio o Patio residencial.
2. Elige Habitación. Arrastra para dibujar o escribe origen, largo, fondo, altura y espesor en el inspector. Insertar por medidas crea la habitación. El piso se forma al cerrar los muros.
3. Usa Puerta o Ventana sobre un muro dibujado. Pulsa una pieza, escribe sus medidas y confirma con Intro. Usa 2D, 3D o Dividida para revisar. Las cotas del plano están en metros y se calculan a ejes.
4. Los cambios se guardan localmente. Exportar crea un JSON que puedes importar en otro equipo. Importar genera una copia. El historial de deshacer dura la sesión del proyecto. Mantén copias antes de borrar los datos del navegador.
5. En un teléfono, usa el icono de panel superior derecho para abrir propiedades. Construir y Objetos se encuentran abajo. En el patio, Fotos y Costos contienen los datos de referencia originales.

## Validación

```sh
npm test
npm run build
python3 -m http.server 4213 --bind 127.0.0.1 --directory dist
```

En otra terminal, ejecutar `node docs/verify-studio.mjs`. El script acepta CHROME para la ruta del ejecutable Chromium y BASE_URL para el servidor de prueba. Utiliza un contexto aislado y escribe las capturas en /tmp.

## Alcance

Estado, límites y siguientes pasos en [PROJECT_STATUS](docs/PROJECT_STATUS.md). La guía anterior [Patio v7](docs/PATIO_V7.md) es histórica. El código propio se ofrece bajo MIT. Las fotos y simulaciones de la vivienda quedan excluidas de esa licencia. Antes de redistribuir el ejemplo, sustituir los recursos personales o conseguir permiso del titular. Ver [avisos](THIRD_PARTY_NOTICES.md).
