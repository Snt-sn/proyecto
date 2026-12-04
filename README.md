# ATTAKA | Conexión Textil - Prototipo web

Prototipo de validación del pitch. **Sin backend, sin pagos, sin login.** Datos de ejemplo.

## Abrir

Doble clic en `index.html`, o arrastra el archivo a Chrome / Edge / Firefox. No necesita servidor ni internet.

## Flujo (camino feliz)

1. **Catálogo** - buscar + filtros por zona de Medellín (Guayaquil, Bolívar, San Antonio, Placita de Flórez, Mayorista), tela y talla.
2. **Detalle** - ficha técnica (composición, uso recomendado, tallas, colores, zona, vendedor); agendar cita de prueba.
3. **Cotización** - desglose **material / mano de obra / envío**, total; contraoferta; comparador.
4. **Confirmación** - resumen de talla o medidas, color y tela; costo de envío; aceptar especificaciones; medidas registradas.
5. **Posventa** - seguimiento del pedido; solicitar cambio o devolución; calificar al vendedor.

## Responsive

Mobile-first. Breakpoints: 320 px (móvil pequeño) -> 560 / 760 / 820 / 880 / 900 px -> 1280 px (16:9 escritorio) -> 1920 px.
Prueba con el modo dispositivo del navegador o `F12`. `@media (prefers-reduced-motion: reduce)` desactiva animaciones.

## Accesibilidad

HTML semántico, `lang="es-CO"`, foco visible, `aria-label`, `aria-current`, `aria-live`, skip-link, contraste AA, `alt`, objetivos táctiles >= 44 px.

## Imágenes (tú las buscas)

Coloca los archivos en `assets/img/`. Nada se rompe si faltan: hay fallback con icono. Sugeridos (`.webp`/`.jpg`, ~1600 px, con licencia):

- `assets/img/jean.webp` - jean (catálogo/detalle)
- `assets/img/buzo.webp` - buzo
- `assets/img/camisa.webp` - camisa
- `assets/img/vestido.webp` - vestido
- `assets/img/tela.webp` - primer plano de tela
- hero opcional, logo ATTAKA opcional, foto de taller opcional

## Iconos

**Lucide**, inline como SVG en `icons.js` (68 iconos, sin dependencias ni CDN). Uso:

```html
<span data-icon="shirt" aria-hidden="true"></span>
```

Lista de nombres verificados en `icons.js`. Licencia Lucide: ISC. https://lucide.dev/icons/

## Estructura

```
index.html      pantallas + landmarks
styles.css      responsive + paleta textil editorial
app.js          router por hash + render + datos de ejemplo
icons.js        iconos Lucide inline
assets/img/     tus imágenes
```

## Honestidad

Todo contenido de producto, precios, medidas y pedidos es **de ejemplo** y va marcado como tal.
Los datos del proyecto (problema, alcance, zonas, roles, lema, evidencia) provienen del
**Acta de Constitución del Proyecto** y la **Guía para construir un pitch de 15 minutos**.
