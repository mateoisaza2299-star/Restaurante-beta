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

## Panel de prueba

Hay un panel interno para mostrar operación de sala y cocina. En la landing, el botón **Acceso de equipo** (menú y pie de página) abre `admin.html`, así se llega desde el teléfono o el computador. Sigue sin login: no es el sitio público.

```bash
python3 -m http.server 8765
```

Abre `http://localhost:8765/admin.html`.

Secciones, por el hash de la URL: Resumen (`#resumen`), Pedidos, Mesas, Reservas e Inventario.

Todo vive en este navegador, en `localStorage`, con la clave `casalumbre-panel-v1`. No hay login ni base de datos. El botón **Restablecer datos de ejemplo** del encabezado vuelve a la semilla. Si el navegador bloquea el almacenamiento, el panel sigue en memoria y avisa.

Un pedido **entregado no se borra**. Al eliminarlo hay que elegir un motivo: pasa a `cancelado`, guarda `motivoAnulacion` y deja de contar en las ventas. Los demás estados sí se quitan del listado, con **Deshacer** durante 6 segundos. Cancelar un pedido abierto y marcar una reserva como completada o no asistió también se pueden deshacer en ese lapso.

No incluye:

- autenticación ni autorización
- base de datos ni backend
- descuento automático de inventario al vender (haría falta una receta por plato)
- impresión de comandas
- unir dos cuentas en una

Sí se puede mover un pedido de una mesa a otra.

### Archivos

`admin.html` arranca el panel. `css/admin.css` es la interfaz. `js/datos.js` solo se lee (nombre, WhatsApp y horarios); no se modifica.

| Módulo | Para qué |
| --- | --- |
| `js/admin/app.js` | Rutas por hash y eventos delegados |
| `js/admin/store.js` | Estado, validación y `localStorage` |
| `js/admin/modelo.js` | Dinero, fechas de Bogotá, cuentas y métricas |
| `js/admin/semilla.js` | Datos de ejemplo, relativos a hoy |
| `js/admin/ui.js` | Texto escapado, hojas, confirmaciones y toasts |
| `js/admin/graficos.js` | Gráficos SVG |
| `js/admin/vistas/` | Una vista por sección |

`robots.txt` pide no indexar `/admin.html` ni `/js/admin/`. También incluye la ruta del proyecto en GitHub Pages. Eso **no es un control de acceso**: el panel es público y no tiene protección porque es una demo. Antes de usarlo con datos reales hay que agregar autenticación y autorización en el servidor (por ejemplo Supabase Auth y RLS).
