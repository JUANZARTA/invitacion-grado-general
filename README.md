# Invitación de Grado · plantilla general

HTML/CSS/JS estático. Se abre con doble clic en `index.html` (file://) o se publica tal cual: sin build, sin npm, sin servidor. Scripts clásicos con `defer`, rutas relativas, sin `type=module` ni `fetch`.

## Animaciones

Archivos: `js/animaciones.js`, `js/escenas.js`, `css/animaciones.css`, `css/escenas.css`. GSAP 3.12.5 + ScrollTrigger desde cdnjs (`defer` + SRI). Scroll nativo. Solo variables de `:root` (`--clr-gold`, `--clr-night`, ...), sin colores nuevos.

- **Apertura**: sobre crema con sello de cera dorado y birrete; al tocar, la solapa gira, sale un diploma azul noche y estalla confeti. Ese toque es el que ya usa `main.js` para sonar la música (no se toca su lógica). Los textos del sobre se leen de la portada (`.hero-eyebrow`, `.hero-name`, `.hero-degree`).
- **Escena fijada** (pin + scrub) en la portada: el nombre queda fijo, la foto se oscurece y entran la frase del graduado (primeras palabras), la fecha, la hora y el lugar de la ceremonia (leídos del HTML). Solo si la portada cabe en pantalla (alto >= 800 px escritorio, >= 700 px celular) y no es gama baja.
- **Parallax**: birretes, estrellas, laureles y destellos SVG detrás de cada sección (4 escritorio, 2 celular, 1 gama baja).
- **Flip**: la cuenta regresiva grande (`#cr-*`) se voltea como tablero; observa el texto que cambia `main.js`.
- **Confeti** en canvas (papel, estrellas, birretes, borlas) al abrir el sobre, al llegar a "¡GRADO!" en Camino al Título, al pie con el birrete y al tocar "Confirmar por WhatsApp" (el enlace no se bloquea).
- **Transiciones**: nombre letra por letra con destello, títulos por palabras, separadores de laurel con estrella que se dibujan, líneas de itinerario y camino ligadas al scroll, galería con profundidad, estrellitas doradas cayendo en la portada.

Si JS/GSAP no cargan, o con `prefers-reduced-motion`, no se activa nada y todo se ve completo. Un vigilante en el `<head>` quita la apertura si no arranca en 4.5 s. Modo ahorro / gama baja: menos elementos y sin desenfoque. Al girar el celular se recalcula todo.

## Interruptores

Todo: `ANIMACIONES_ACTIVAS` en `js/animaciones.js`. Por bloque, en `js/escenas.js` (`false` apaga solo ese bloque):

```js
const APERTURA = true, ESCENAS = true, PARALLAX = true, FLIP = true, CONFETI = true, TRANSICIONES = true;
```

## Reutilizar en otra invitación

1. Copia los 2 JS y 2 CSS.
2. En `index.html`: enlaza los CSS tras `styles.css`; copia el script vigilante del `<head>`, el sprite de símbolos (`i-cap`, `i-star`, `i-spark`, `i-leaf`) y el bloque `#intro`; agrega los `<script defer>` en orden: `escenas.js`, gsap, ScrollTrigger, `animaciones.js`.
3. Ajusta selectores en las funciones por sección de `animaciones.js` y en `PXD` (parallax) de `escenas.js`; las secciones que no existan se omiten.

## Notas

- Se añadió `id="frase"` a la sección de la frase (para el parallax).
- Ya existente, no tocado: `main.js` apunta la galería ampliada a `Fotos/img (n).png` (la carpeta real es `img/fotos/` y no hay `img (5).png`).
- El confeti ambiental propio de `main.js` (`#confetti-canvas`) se mantiene.
