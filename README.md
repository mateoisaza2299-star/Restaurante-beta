# Casa Lumbre

Landing de una sola página. HTML, CSS y JavaScript, sin frameworks.

## Dónde editar

Textos, carta, horarios y contacto viven en [`js/datos.js`](js/datos.js).

La carta que ves es un ejemplo: `ejemplo: true` y `precio: null` se muestran como «Consultar». Cuando haya platos reales, quita `ejemplo` y escribe el precio en pesos, sin puntos.

Las fotos publicadas están en `img/` (WebP). La portada es el comedor.

El horario, la dirección y los teléfonos también están en `index.html`, para que sigan visibles si el JavaScript no carga.

```bash
python3 -m http.server 8765
```

Abre `http://localhost:8765`.
