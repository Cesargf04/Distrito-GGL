# Distrito GGL — 3.5: sincronización multijugador

Esta actualización contiene archivos completos para sustituir la versión 3.4 sobre
la carpeta existente de Distrito GGL. No borra las ilustraciones, sonidos,
música, reglas, narrador, dados físicos, ni la escena de ciudad que ya tienes.

## Instalación (Windows, VS Code)

1. Cierra la partida actual. Respalda tu carpeta si lo deseas.
2. Extrae todo el ZIP directamente dentro de:
   `C:\Users\af281\Downloads\Distrito_GGL_Cinematica_v3.0`
   Acepta reemplazar los archivos existentes y combinar la carpeta `tests`.
   Los archivos `app.js`, `online.js` y `package.json` deben quedar juntos.
3. Desde la terminal de VS Code, ubicada en esa carpeta, ejecuta:

   ```powershell
   npm test
   ```

4. Para publicar en el repositorio GitHub ya configurado:

   ```powershell
   git add app.js scene.js cinema.css index.html online.js server.js package.json tests/online.test.js tests/online-app.test.js LEEME_ACTUALIZACION_3.5.md
   git commit -m "Distrito GGL 3.5 - sincronizacion multijugador"
   git push
   ```

5. Espera que el despliegue de GitHub Pages finalice correctamente en Actions.
   Los dos deben entrar a:
   https://cesargf04.github.io/Distrito-GGL/?v=35
   En computadora actualiza con Ctrl+F5. En celular, cierra la pestaña y vuelve
   a abrir el enlace. Comprueba que el encabezado diga **Ciudad Viva · 3.5**.
6. Crea una sala nueva. La versión 3.5 utiliza un identificador de red
   diferente de la 3.4 y no permite mezclar jugadores de versiones anteriores.

## Qué cambió

- El anfitrión valida las acciones según las reglas y el número de jugada, no
  según la duración de sus animaciones.
- Las acciones remotas se confirman y deduplican. Los estados viejos no
  sobrescriben un turno más reciente.
- Los mensajes grandes de una tirada física se envían por fragmentos.
- Cada invitado solicita verificación aproximadamente cada 3,5 segundos.
- Si se pierde una actualización, el invitado recupera el estado actual en vez
  de reproducir animaciones pasadas.
- El botón de sincronización ↻ solicita el estado vigente o permite al
  anfitrión reenviarlo; también termina una animación local que se quedó atrás.
- Al volver a una pestaña visible, el invitado solicita el estado actualizado.
- Si un invitado se desconecta, se conserva su identidad y su turno.
  La reconexión es automática mientras el anfitrión mantenga la sala activa.
  En la misma pestaña, una recarga y el código de sala permiten reingresar.
- Si caes en la cárcel, los dobles se anulan. Al llegar, debes terminar el turno;
  en tu siguiente turno aparecen las opciones correspondientes a la cárcel.
- Se separa el panel de acciones de las tarjetas inferiores.

## Pruebas y alcance

`npm test` ejecuta las pruebas existentes, doce pruebas específicas del protocolo
y una prueba de integración con dos instancias reales de app.js ejecutadas en
Node, con DOM y transporte PeerJS simulados. Esta última comprueba estados
perdidos, envío de acciones mientras el anfitrión anima, desconexión/reconexión
y confirmaciones perdidas sin duplicar acciones.

La arquitectura sigue siendo WebRTC/PeerJS con un anfitrión. GitHub Pages sirve
los archivos estáticos, no almacena partidas. El anfitrión debe mantener su
pestaña abierta y conexión activa. Algunas redes pueden impedir la conexión
WebRTC; esta actualización no incorpora un servidor persistente ni un servidor
TURN. La recuperación no garantiza que una partida sobreviva a que el anfitrión
cierre o recargue su pestaña. No se verificó todavía la red real de los dos
jugadores ni el diseño en todos los tamaños de celular. La versión anterior
no puede recuperar su partida dentro del nuevo protocolo.
