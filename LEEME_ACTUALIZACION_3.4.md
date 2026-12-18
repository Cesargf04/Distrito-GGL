# Distrito GGL — Ciudad Viva 3.4 | Música ambiental

Esta actualización se instala sobre Ciudad Viva 3.3. Conserva los gráficos, dados, física, intercambio, subastas y voz existentes.

## 1. Actualizar el juego

1. En Visual Studio Code, detén el servidor con Ctrl+C.
2. Guarda una copia de seguridad del proyecto.
3. Extrae este ZIP directamente en la carpeta que contiene package.json. Acepta reemplazar archivos.
4. Conserva el directorio assets/ y los demás archivos existentes.

## 2. Importar el RAR de música localmente (Windows)

Los cinco MP3 de origen son grabaciones de la banda sonora comercial identificada en los metadatos del RAR. No se incluyen en el ZIP de actualización ni se publica ninguna pista.

Opción automática:
- Conserva el RAR original (musica monopoly.rar), por ejemplo en Descargas.
- Ejecuta IMPORTAR_MUSICA.bat con doble clic. Busca automáticamente el RAR en el proyecto y en Descargas; si no lo encuentra pregunta la ruta.
- También puedes arrastrar el RAR sobre IMPORTAR_MUSICA.bat.
- Si el extractor de Windows no puede abrir el RAR, extráelo con WinRAR y arrastra la carpeta que contiene los MP3 sobre el mismo BAT.
- El instalador copia los archivos, sin modificar los originales, a assets/music/ con estos nombres:

| MP3 original | Nombre local | Momento |
|---|---|---|
| Main Menu.mp3 | inicio.mp3 | Menú y retorno al menú; victoria personal en línea |
| Freeway Version 1.mp3 | ciudad.mp3 | Compra, administración, intercambio y ambiente habitual |
| Roll The Dice.mp3 | dados.mp3 | Preparación, lanzamiento y recorrido de la ficha |
| Beach Version 2 (Intense).mp3 | tension.mp3 | Subastas, cárcel y deuda |
| Game Over.mp3 | derrota.mp3 | Final de partida / derrota |

Si prefieres hacerlo sin script, crea assets/music/ y copia cinco pistas adecuadas con los nombres de la columna Nombre local.

## 3. Ejecutar
    npm test
    npm start

Abre http://127.0.0.1:3000 y presiona Ctrl+F5. Los navegadores pueden exigir una interacción (clic o toque) antes de reproducir música. Pulsa Música o interactúa con el menú.

El botón Música permite modificar el volumen (30% inicial), activar o desactivar la música y cargar MP3 directamente. Los botones Voz y Sonido siguen separados.

Las pistas se cruzan con una transición breve. Durante la voz, la música baja y recupera el volumen al finalizar. La música de derrota temporal durante una quiebra de una partida que continúa dura unos 12 segundos; al final de la partida no se repite automáticamente. El jugador que gana una partida en línea escucha la pista de menú; en una partida local compartida se utiliza Game Over al finalizar.

## 4. Ericka / GitHub Pages

El juego funciona sin archivos MP3. En una página publicada, cada persona puede abrir Música > Cargar tus cinco MP3, seleccionar los archivos ya extraídos y escucharlos localmente. Los archivos se leen desde el dispositivo, no se envían al servidor ni al otro jugador, y deben seleccionarse de nuevo si se recarga la página.

El .gitignore excluye los MP3 de assets/music/ para evitar subir los archivos comerciales por accidente. La música que publiques junto a un juego debe ser original o contar con los permisos apropiados. Con archivos autorizados puedes adaptar la publicación usando los cinco nombres de arriba y cambiar el .gitignore de manera consciente.

## 5. Archivos modificados/nuevos completos

Reemplazados: app.js, narrator.js, server.js, index.html, cinema.css, package.json, .gitignore.
Nuevos: music.js, Importar-Musica.ps1, IMPORTAR_MUSICA.bat, assets/music/LEEME.md, tests/music.test.js, tests/music-server.test.js.

## 6. Verificación

44 pruebas previas y 11 comprobaciones nuevas de música y servidor superadas, además de flujo integrado en un DOM y Audio simulados y verificación de los cinco nombres y metadatos del RAR.
No se reprodujo sonido en un navegador o teléfono real ni se ejecutó PowerShell en Windows. Si el extractor tar integrado no admite RAR5, la alternativa es extraer con WinRAR e indicar la carpeta. La reproducción automática, el volumen y la síntesis de voz dependen del navegador.

No requiere npm install ni dependencias nuevas.
