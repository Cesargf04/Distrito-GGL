# Distrito GGL — actualización 3.1
Para la versión 3.0 Cinemática, no para las versiones 1.0 ni 2.0.

## 1. Visual Studio Code
1. Detén el servidor con Ctrl+C en la terminal.
2. Haz una copia de seguridad de tu carpeta del juego.
3. Abre con Archivo > Abrir carpeta la carpeta que contiene directamente index.html, app.js y package.json.
4. Extrae el ZIP de actualización en esa carpeta, no en otra subcarpeta. Acepta reemplazar los archivos que coincidan.
   Cada archivo del ZIP ya contiene el código completo. No hay que mezclar fragmentos.
5. Deja intactos style.css, style3d.css, JUGAR.bat, README.md, .gitignore y .nojekyll de tu proyecto.
6. Comprueba que physics.js y narrator.js aparecen junto a scene.js y que tests/physics.test.js aparece dentro de tests/.

## 2. Probar
En la terminal integrada, situada en la carpeta que contiene package.json:

    npm test
    npm start

Abre http://127.0.0.1:3000 y presiona Ctrl+F5 para renovar los scripts.
No necesitas npm install ni una librería adicional.

Empieza una partida nueva. Ajusta Fuerza y Dirección y pulsa Lanzar dados.
La cámara sigue los dos cubos sobre la ciudad. El resultado aparece al detenerse y
después avanza la ficha. Prueba otra fuerza o dirección en tu siguiente turno.

## 3. Qué cambia
- physics.js: simulación de cuerpos rígidos, gravedad, fricción, rebotes y contactos.
- scene.js: edificios e inmuebles con volúmenes de colisión, dados tridimensionales y cámara de seguimiento; cuatro fichas de colección de diseño propio.
- cinema.js / cinema.css: HUD transparente de lanzamiento y resultado, sin ocultar el tablero.
- narrator.js: voz sintetizada en español para momentos importantes.
- app.js: controla fuerza/dirección, procesa la cara superior en el motor de reglas, reproduce impactos y narración.
- engine.js: actualiza los iconos de las fichas.
- index.html: carga los nuevos módulos y agrega el botón Voz.
- server.js: sirve los dos módulos adicionales.
- package.json / tests/physics.test.js: agrega pruebas de física, lógica y narración.

## 4. Voz
El navegador selecciona primero una voz de Nicaragua o de México y después otras voces latinoamericanas.
Si no existe una voz latina, intenta con cualquier voz en español.
El botón Voz activa/desactiva el narrador. La calidad depende de las voces de Windows y del navegador.
En algunas condiciones, el navegador requiere una interacción antes de hablar.

## 5. Publicación
Una vez comprobado, confirma los cambios en tu repositorio:

    git add .
    git commit -m "Dados con fisica, narrador y fichas metalicas"
    git push

GitHub Pages sirve los archivos estáticos como antes. Para partidas en línea continúa siendo necesario el servicio WebRTC de la versión 3.0 y que todos los participantes usen la misma versión.

## Alcance
Es un motor 3D propio para navegador, no un juego comercial ni una réplica. Los edificios usan volúmenes de colisión aproximados, no cada detalle decorativo. El resultado se deriva de la orientación física y se alinea al terminar para evitar que un dado quede inclinado. Las fichas se modelan mediante mallas originales y sombreado metálico aproximado, sin modelos comerciales. Se probaron reglas, simulación, renderizado mediante Canvas y flujo con DOM simulado; falta verificar en tu navegador el rendimiento, la voz instalada y las salas entre dos equipos.
