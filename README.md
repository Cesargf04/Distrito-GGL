# Distrito GGL — Edición Cinemática 3.0

Juego web original de estrategia inmobiliaria para César y Ericka. Desarrollado con HTML, CSS y JavaScript; escena tridimensional con perspectiva, modelos geométricos originales y tablero de 32 casillas con identidad visual urbana propia de Grupo González Lara.

**No es una copia de un juego comercial**: nombres, arte, tablero, valores de propiedades y eventos son propios. Conserva mecánicas conocidas de negociación, construcción, alquiler y bancarrota.

## 1. Jugar inmediatamente en la computadora

1. Detén la versión anterior si sigue abierta (Ctrl+C en su terminal). Extrae este ZIP en una carpeta nueva.
2. Abre la carpeta que creaste al extraer el ZIP en Visual Studio Code. En esta versión, index.html y package.json quedan directamente en esa carpeta; no hay que entrar en una subcarpeta.
3. En Windows puedes abrir `JUGAR.bat` (requiere Node.js). También puedes hacer doble clic en `index.html` para jugar localmente sin Internet ni Node.js.
4. Si prefieres levantarlo como tu chatbot universitario, abre una terminal dentro de la carpeta y ejecuta:

```powershell
npm start
```

Abre http://127.0.0.1:3000. No necesitas `npm install`: el servidor local usa solo Node.js. Para detenerlo, presiona Ctrl+C.

## 2. Publicarlo gratis en GitHub Pages

1. Entra en GitHub y crea un repositorio **público** con el nombre `distrito-ggl`. No agregues README al crearlo si usarás los comandos de Git.
2. Abre la terminal de VS Code dentro de la carpeta que **contiene index.html, scene.js y package.json**, no en la carpeta superior. Si ya tienes un repositorio con la versión 1, copia los archivos nuevos en la raíz de ese repositorio y utiliza git add ., git commit y git push; no vuelvas a inicializarlo.
3. Ejecuta:

```powershell
git init
git add .
git commit -m "Distrito GGL Edición Cinemática v3.0"
git branch -M main
git remote add origin https://github.com/Cesargf04/distrito-ggl.git
git push -u origin main
```

Si utilizas un nombre de usuario o repositorio distintos, sustituye la URL. Si ya existe un remoto origin, compruébalo con `git remote -v`.

**Alternativa sin terminal:** en el repositorio vacío, utiliza “Add file” → “Upload files” y arrastra los archivos de dentro de la carpeta, no el ZIP ni toda la carpeta como una subcarpeta. Asegúrate de que `index.html` quede en la raíz.

4. En GitHub, ve a **Settings → Pages**.
5. En **Build and deployment → Source**, selecciona **Deploy from a branch**.
6. Selecciona la rama **main** y carpeta **/ (root)**. Guarda.
7. Espera a que GitHub muestre la URL de publicación. Visita:

   https://cesargf04.github.io/distrito-ggl/

   Esta es la dirección que tendrá si mantienes tu usuario y el nombre sugerido; no es una publicación ya realizada.

Guía oficial: https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 3. Jugar en pareja

### En la misma computadora

Selecciona En casa → 2 jugadores, escribe César y Ericka y comienza la partida. Puedes agregar rivales automáticos hasta un total de cuatro participantes. La partida se guarda automáticamente en ese navegador. Se puede continuar desde el menú.

### Desde dos dispositivos

1. Ambos abren la misma página publicada por HTTPS.
2. César escoge Crear sala, escribe su nombre y crea la sala.
3. Copia el enlace o código de siete caracteres, y se lo manda a Ericka.
4. Ericka abre el enlace, escribe su nombre y presiona Conectar a sala.
5. César verifica que ambos aparecen en la lista de participantes y presiona Iniciar partida.
6. Cada jugador controla sus propias decisiones y la partida se sincroniza. También pueden chatear.

El juego usa PeerJS/WebRTC con el servicio público de señalización de PeerJS. No necesitas un servidor propio, credenciales ni base de datos. Sí requiere Internet, carga de la biblioteca desde CDN y que las redes permitan la conexión WebRTC. Algunas redes móviles, NAT o cortafuegos pueden impedir conexiones; en esos casos prueba otra red o el modo local. Las salas no se guardan de forma persistente. El anfitrión debe mantener abierta la pestaña; si un invitado se desconecta, se sustituye por un rival automático. Si se cierra el anfitrión, la sala termina. Los códigos son invitaciones informales, no un sistema de autenticación.

Documentación: https://peerjs.com/client/faq

## 4. Pantalla completa y secuencia cinematográfica

- Al comenzar, se solicita pantalla completa. Si el navegador no lo permite automáticamente, presiona el botón ⛶ de la esquina superior derecha o F11.
- El tablero utiliza todo el espacio de la ventana; los controles y jugadores se superponen a la escena. No hay barra lateral permanente.
- **Lanzar dados** activa una escena exclusiva y dos cubos 3D grandes. La secuencia dura aproximadamente 3.3 segundos: giro, resultado y total. Después se mueve la ficha con un indicador de avance y se muestra qué sucedió en la casilla. El modo reducido mantiene el resultado visible sin los giros fuertes.
- La compra, renta, multa, premio, construcción e intercambio se informan en un cuadro contextual. El cambio neto del saldo se indica cuando corresponde. Con dobles, «Lanzar otra vez» inicia el siguiente lanzamiento en una sola acción.
- «Propiedades» abre una bandeja para consultar, construir, hipotecar y rescatar; «Historial y chat» muestra las acciones de la partida. Los botones de cámara están arriba.

## 5. Controles de cámara y animaciones

- **Panorama:** regresa a la vista completa del tablero.
- **Seguir turno:** acerca la cámara a la ficha del jugador y acompaña su movimiento.
- Arrastra con el mouse o con el dedo para girar la escena; usa la rueda del mouse o + / − para acercarte o alejarte.
- Selecciona una casilla de la escena o en el menú «Ficha de propiedad». El botón «Acercar a esta casilla» permite inspeccionarla.
- Los dados tridimensionales giran al lanzarse; las fichas recorren casillas con saltos, y al comprar o construir aparecen banderas, mejoras y una celebración de partículas.
- La ciudad tiene tráfico, peatones, fuente y aerostato animados. La escena es 3D por software (mallas, proyección en perspectiva y luz direccional), con estética de maqueta 3D estilizada con texturas originales; no usa WebGL ni un motor de terceros.
- Las animaciones se reducen si el sistema tiene activada la preferencia de movimiento reducido.

## 6. Mecánicas disponibles

- Dos a cuatro jugadores locales, humanos y rivales automáticos.
- Dos a cuatro participantes en línea; anfitrión controla el estado compartido.
- 32 casillas, ocho distritos de propiedades, cuatro terminales, dos servicios, cuatro casillas de eventos, tasas, zonas de descanso y control de acceso.
- Dos dados, dobles, cobro por pasar la salida, movimiento animado y sonido original mediante Web Audio (se puede silenciar).
- Compra, subasta, alquiler, hipoteca, rescate, construcción uniforme hasta la torre, venta de mejoras, intercambio de dinero y propiedades, deuda y bancarrota.
- Pase de movilidad, salida del control y eventos aleatorios.
- Modo clásico o partida de 12/25 rondas con ganador por patrimonio.
- Diseño adaptable, chat en salas, historial y guardado local.

La banca y el inventario de edificios no tienen límites físicos; se simplifican las transferencias de hipotecas y no hay música de fondo. Los rivales siguen heurísticas sencillas, no usan servicios de IA.

## 7. Archivos y pruebas

| Archivo | Función |
|---|---|
| index.html | Interfaz y estructura |
| style.css | Estilos base de la interfaz |
| engine.js | Motor de reglas y lógica de rivales |
| style3d.css | Estilos de interfaz base |
| cinema.css | Escena a pantalla completa, HUD y animación de dados |
| cinema.js | Dirección de la secuencia de dados, traslado y resultado |
| tests/cinema.test.js | Pruebas de la secuencia cinematográfica |
| scene.js | Motor 3D por software, geometría, iluminación, cámara y animaciones |
| JUGAR.bat | Inicio rápido en Windows |
| tests/scene.test.js | Pruebas de la escena 3D |
| app.js | Interfaz, guardado, audio y salas PeerJS |
| server.js | Servidor local opcional |
| package.json | Comandos npm |
| tests/engine.test.js | Pruebas automatizadas del motor |
| .nojekyll | Publicación estática |
    
Para ejecutar pruebas: `npm test`. No es necesario instalar dependencias. Los 10 casos de reglas, 6 del motor gráfico y 7 de la secuencia cinematográfica están incluidos (23 en total). La escena se validó además con una renderización real de Canvas y una simulación de la integración de la interfaz. No se completó la prueba visual de toda la interfaz en navegador real. Las salas dependen del servicio externo PeerJS y se recomienda probar una partida entre dos dispositivos al publicar. La versión 3 utiliza un identificador de sala distinto: ambos jugadores deben abrir esta versión. 

© Grupo González Lara — Distrito GGL. Diseño provisional y original para uso personal. 
