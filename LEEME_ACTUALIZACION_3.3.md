# Distrito GGL — Ciudad Viva 3.3 | Dados, intercambios y subastas

Actualización para la versión 3.2. No es un proyecto independiente; se instala sobre la carpeta que ya contiene assets/, server.js, gesture.js y package.json.

## Instalar desde Visual Studio Code
1. Detén el servidor con Ctrl+C en la terminal.
2. Guarda una copia de tu proyecto 3.2.
3. En VS Code abre la carpeta que contiene directamente package.json.
4. Extrae este ZIP en esa misma carpeta, sin crear otra subcarpeta. Confirma el reemplazo de los archivos. Cada archivo contiene su código completo, no fragmentos.
5. Conserva todos los archivos y el directorio assets/ de la versión anterior.

Archivos que se reemplazan:
- gesture.js: movimiento tridimensional continuo de los dados al sostenerlos.
- scene.js: muestra y proyecta los dados mientras gira cada uno; usa Pointer Events en PC y móvil.
- physics.js: inicia la simulación desde la orientación de los dados sostenidos.
- engine.js: registra las pujas y retiros y el resultado real de cada subasta, sin cambiar sus reglas.
- app.js: interfaz completa de escrituras, selección, resumen, subasta, efectos de sonido y conexión entre el gesto y la física.
- narrator.js: anuncia inicio, ofertas, retiro, adjudicación y cierre sin ofertas.
- cinema.css: tarjetas con color, selección, animaciones del martillo y precio, panel adaptable a pantallas pequeñas.
- index.html: carga los recursos con la versión 3.3 para evitar archivos antiguos en caché.
- package.json: versión y comandos de pruebas.

Archivos nuevos: tests/auction.test.js y esta guía.
No se requieren dependencias nuevas ni cambios en server.js o assets/.

## Ejecutar
Desde la terminal PowerShell de VS Code:

    dir package.json
    npm test
    npm start

Abre http://127.0.0.1:3000 y presiona Ctrl+F5. Si dir package.json no encuentra el archivo, entra primero a la carpeta correcta con cd nombre-de-tu-carpeta. Las partidas anteriores se pueden reanudar, aunque conviene probar una nueva para comparar.

## Cómo se usa
- Ratón: mantén presionado uno de los dados. Los dos giran en el aire aun con el puntero quieto. Desplázalos y suéltalos; la trayectoria comienza desde la orientación mostrada.
- Celular: mantén el dedo sobre un dado, muévelo y levántalo para lanzar. No hay controles de fuerza visibles.
- Intercambio: pulsa las escrituras completas de los activos que quieras entregar y recibir. El contorno dorado y el texto Seleccionada confirman cada elección. Se muestran valor, alquiler y tipo de propiedad. La otra persona ve las mismas tarjetas al aceptar o rechazar.
- Subasta: se abre una sala con martillo animado, escritura, importe, pujas recientes y participantes. Selecciona un monto sugerido o escribe el tuyo y pulsa Hacer oferta. Al final aparece la propiedad y el ganador real. Pulsa Continuar para volver al turno. Si no hubo ninguna puja, la propiedad queda libre.
- Sonido y Voz conservan los controles de la versión anterior. La voz depende de las voces en español que tenga instaladas el navegador.

## Pruebas y alcance
44 pruebas automatizadas correctas de reglas, física, narración, escena y gestos. Se verificaron además los eventos Pointer en Canvas y el flujo de inicio, subasta, selección visual de escrituras y aceptación mediante DOM simulado. No se verificó el diseño CSS en un navegador real en esta ejecución ni se probó en un teléfono físico o en una sala de dos dispositivos conectados.
El martillo y las transiciones se crean con CSS, los sonidos son originales y sintetizados y la voz se reproduce mediante síntesis de voz del navegador. No se agrega cronómetro ni se modifican reglas económicas.
Los dos participantes de una sala online deben abrir la misma versión 3.3.

## Subir a GitHub cuando todo esté probado
    git add .
    git commit -m "Ciudad Viva 3.3: giro de dados, escrituras y subastas"
    git push

En GitHub Pages conserva los archivos en la estructura actual, incluyendo todos los assets y .nojekyll, si ya lo tienes configurado.
