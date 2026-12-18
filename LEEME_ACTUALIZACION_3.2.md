# Distrito GGL — Ciudad Viva 3.2

Actualización para el proyecto **v3.1**, no para v1 / v2 / v3.0.

## Instalar en Visual Studio Code
1. Detén el servidor con Ctrl+C.
2. Guarda una copia de tu carpeta del proyecto.
3. En el explorador de VS Code abre la carpeta que contiene directamente package.json, scene.js e index.html.
4. Extrae el ZIP de actualización allí, **sin crear otra subcarpeta**. Acepta reemplazar archivos. Todos contienen su código completo.
5. Verifica que assets/ contiene las imágenes WebP, y gesture.js y art.js aparecen junto a physics.js.
6. Conserva narrator.js, style.css, style3d.css, README.md, .nojekyll, .gitignore y JUGAR.bat de tu instalación.

## Ejecutar
En la terminal de VS Code:

    dir package.json
    npm test
    npm start

Abre http://127.0.0.1:3000 y pulsa Ctrl+F5. Empieza una partida nueva para comparar las mejoras.
No hay nuevos paquetes que instalar.

## Lanzamiento
- En PC: pon el puntero del mouse sobre uno de los dos dados tridimensionales del tablero, presiona, arrastra y suelta.
- En teléfono: toca y mantén uno de los dados, desplaza el dedo y suéltalo.
- Ambos dados se levantan juntos y siguen el gesto. Al soltarlos se simulan rebotes, gravedad, fricción y colisiones. La velocidad y dirección se obtienen del gesto, sin barras ni números de fuerza.
- Si prefieres, el botón Lanzar dados o la tecla Espacio con el tablero enfocado hace un lanzamiento automático.
- Tocar fuera de los dados continúa sirviendo para mirar propiedades, o girar la cámara al arrastrar. No cambies la cámara mientras tienes los dados agarrados.
- En línea el anfitrión calcula la tirada para los dos jugadores.

## Novedades gráficas
- Mallas originales de fichas con reflejos metálicos dependientes de la cámara, sin pedestal, sombras suaves e iconos ilustrados.
- Dados con bordes biselados.
- Materiales de asfalto, césped, piedra, madera, tejas, estuco y papel generados para el proyecto.
- Ilustraciones originales de tren, banco, energía, agua, cárcel, visita, salida, eventos y parque.
- Tarjetas inferiores de jugador: nombre, saldo, retrato de ficha y miniaturas en grupos de cada propiedad; colores rellenos indican propiedad adquirida, rayado indica hipoteca.
- Títulos de propiedad completos al comprar, con alquileres, construcción e hipoteca.
- La casilla 8 (antes Mirador) es ahora Cárcel / de visita; caer allí no detiene. La casilla 24 es Ve a la cárcel y envía a la casilla 8 sin cobrar salida. Si reanudas una partida 3.1, se trasladan las fichas que estaban detenidas en 24. Los precios, activos, IDs y las demás reglas originales de Distrito GGL se conservan.

## Archivos completos
Nuevos: gesture.js, art.js, assets/, tests/gesture.test.js.
Reemplazados: scene.js, physics.js, app.js, index.html, cinema.css, cinema.js, engine.js, server.js, package.json, tests/engine.test.js.

## Pruebas y alcance
36 pruebas automatizadas de lógica, física, renderizado simulado y gestos; comprobaciones adicionales del flujo con DOM simulado y eventos Pointer sobre los cubos proyectados en Canvas. Se verificó renderizado de escritorio y formato vertical con Canvas.
No se ejecutó en un teléfono físico ni dos equipos conectados. El rendimiento dependerá del navegador. El renderizador es Canvas 3D por software, no un motor PBR comercial: la reflexión metálica y las colisiones son aproximaciones. Los retratos de automóvil y sombrero son ilustraciones, no exactamente las mismas mallas del tablero.

## Publicar cuando funcione
    git add .
    git commit -m "Ciudad Viva 3.2: dados por gesto y materiales"
    git push

GitHub Pages carga todos los assets de manera relativa. Las partidas online necesitan la conexión WebRTC ya utilizada por v3.1 y que ambos jueguen con v3.2.
