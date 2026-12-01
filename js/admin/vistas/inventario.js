import * as store from "../store.js";
import * as ui from "../ui.js";
import { icono } from "../iconos.js";
import {
  CATEGORIAS_INV,
  ETIQUETA_MOVIMIENTO,
  ETIQUETA_STOCK,
  TIPOS_MOVIMIENTO,
  UNIDADES,
  estadoStock,
  fechaLegible,
  money,
  pasoUnidad,
  redondear,
  sugeridoCompra,
  ymdDe,
} from "../modelo.js";

let filtros = { q: "", estado: "todos", categoria: "", orden: "nombre" };
let historial = { item: "", tipo: "", desde: "", hasta: "" };
let formulario = null;

const ESTADOS = [
  ["todos", "Todos"],
  ["ok", "Bien"],
  ["low", "Pocas"],
  ["out", "Se acabó"],
  ["soon", "Por vencer"],
];

export function esqueleto() {
  return `<p class="ceja">Bodega</p><h1>Inventario</h1><div class="esqueleto-linea"></div><div class="esqueleto-bloque"></div>`;
}

export function render(estado) {
  if (!Array.isArray(estado?.inventario)) return error();
  const items = ordenar(estado.inventario.filter(coincide));
  const valor = estado.inventario.reduce((suma, item) => suma + Math.round(item.stock * item.costo), 0);
  const compra = estado.inventario.filter((item) => ["low", "out"].includes(estadoStock(item)));
  const vacio = estado.inventario.length === 0;
  const sinResultados = !vacio && items.length === 0;
  return `<header class="cabecera-vista">
      <div>
        <p class="ceja">Bodega</p>
        <h1>Inventario</h1>
      </div>
      <button type="button" class="btn-primario" data-accion="inv-nuevo">${icono("mas")} Nuevo ítem</button>
    </header>
    <p class="venta-nota">Valor del inventario <strong class="num">${ui.esc(money(valor))}</strong>. Los pedidos no descuentan stock: eso queda para cuando haya recetas.</p>
    <div class="chips" role="group" aria-label="Filtrar por estado">${chips(estado.inventario)}</div>
    <div class="filtros">
      <div class="campo campo-buscar">
        <label for="buscar-item">Buscar ítem</label>
        <input id="buscar-item" data-foco="buscar-item" type="search" data-accion="inv-buscar" data-vivo="1" value="${ui.esc(filtros.q)}" autocomplete="off">
      </div>
      ${ui.selector({
        id: "filtro-categoria",
        etiqueta: "Categoría",
        valor: filtros.categoria,
        extra: 'data-accion="inv-categoria"',
        opciones: [{ valor: "", etiqueta: "Todas las categorías" }, ...CATEGORIAS_INV.map((cat) => ({ valor: cat, etiqueta: cat }))],
      })}
      ${ui.selector({
        id: "filtro-orden",
        etiqueta: "Orden",
        valor: filtros.orden,
        extra: 'data-accion="inv-orden"',
        opciones: [
          { valor: "nombre", etiqueta: "Nombre" },
          { valor: "stock", etiqueta: "Stock" },
          { valor: "vence", etiqueta: "Vencimiento" },
        ],
      })}
    </div>
    ${vacio ? `<p class="vacio">No hay ítems. <button type="button" data-accion="inv-nuevo">Crear el primero</button></p>` : ""}
    ${sinResultados ? `<p class="vacio">Ningún ítem coincide. <button type="button" data-accion="inv-limpiar">Limpiar filtros</button></p>` : ""}
    ${items.length ? tabla(items) : ""}
    <section>
      <h2>Para comprar</h2>
      ${compra.length ? listaCompra(compra) : `<p class="vacio-mini">No hay ítems con poco stock ni agotados.</p>`}
    </section>
    <section>
      <header class="cabecera-vista">
        <h2>Movimientos</h2>
        <button type="button" data-accion="inv-movimiento">${icono("mas")} Registrar movimiento</button>
      </header>
      ${filtrosHistorial(estado)}
      ${tablaMovimientos(estado)}
    </section>`;
}

export const acciones = {
  "inv-buscar"(el) {
    filtros.q = el.value;
    ui.solicitarPintado();
  },
  "inv-categoria"(el) {
    filtros.categoria = el.value;
    ui.solicitarPintado();
  },
  "inv-orden"(el) {
    filtros.orden = el.value;
    ui.solicitarPintado();
  },
  "inv-estado"(el) {
    filtros.estado = el.dataset.estado;
    ui.solicitarPintado();
  },
  "inv-limpiar"() {
    filtros = { q: "", estado: "todos", categoria: "", orden: "nombre" };
    ui.solicitarPintado();
  },
  "inv-nuevo"() { abrirItem(null); },
  "inv-editar"(el) {
    const item = store.obtener().inventario.find((it) => it.id === el.dataset.id);
    if (item) abrirItem(item);
  },
  async "inv-eliminar"(el) {
    const item = store.obtener().inventario.find((it) => it.id === el.dataset.id);
    if (!item) return;
    const respuesta = await ui.confirmar({
      titulo: `Eliminar ${item.nombre}`,
      mensaje: "Se quita del inventario de ejemplo. Los movimientos anteriores se conservan.",
      ok: "Eliminar",
      peligro: true,
    });
    if (!respuesta.ok) return;
    ui.avisar(store.eliminarItem(item.id), "Ítem eliminado.", revertir);
  },
  "inv-sumar"(el) { moverRapido(el.dataset.id, "entrada"); },
  "inv-restar"(el) { moverRapido(el.dataset.id, "salida"); },
  "inv-movimiento"(el) { abrirMovimiento(el.dataset.id || ""); },
  "inv-guardar"(form) { guardarItem(form); },
  "inv-guardar-mov"(form) {
    const resultado = store.registrarMovimiento({
      itemId: form.querySelector("#mov-item")?.value,
      tipo: form.querySelector("#mov-tipo")?.value,
      direccion: form.querySelector("#mov-direccion")?.value,
      cantidad: form.querySelector("#mov-cantidad")?.value,
      nota: form.querySelector("#mov-nota")?.value,
    });
    if (!resultado.ok) {
      ui.toast(resultado.error);
      return;
    }
    ui.cerrar(true);
    ui.toast("Movimiento registrado.");
  },
  "inv-hist-item"(el) { historial.item = el.value; ui.solicitarPintado(); },
  "inv-hist-tipo"(el) { historial.tipo = el.value; ui.solicitarPintado(); },
  "inv-hist-desde"(el) { historial.desde = el.value; ui.solicitarPintado(); },
  "inv-hist-hasta"(el) { historial.hasta = el.value; ui.solicitarPintado(); },
  async "inv-copiar"() {
    const texto = textoCompra(store.obtener().inventario.filter((item) => ["low", "out"].includes(estadoStock(item))));
    try {
      await navigator.clipboard.writeText(texto);
      ui.toast("Lista copiada.");
    } catch {
      ui.abrirHoja({
        id: "copia",
        titulo: "Copiar lista",
        html: `<p>El navegador no dejó copiar solo. Selecciona el texto.</p><textarea id="lista-manual" readonly>${ui.esc(texto)}</textarea>`,
        vigilar: false,
      });
      window.setTimeout(() => {
        const area = document.getElementById("lista-manual");
        area?.focus();
        area?.select();
      }, 30);
    }
  },
};

function revertir(token) {
  const resultado = store.deshacerAccion(token);
  ui.toast(resultado.ok ? "Cambio deshecho." : resultado.error);
}

function moverRapido(id, tipo) {
  const item = store.obtener().inventario.find((it) => it.id === id);
  if (!item) return;
  const resultado = store.registrarMovimiento({
    itemId: id,
    tipo,
    cantidad: pasoUnidad(item.unidad),
    nota: "Ajuste rápido",
  });
  ui.avisar(resultado, resultado.ok ? `${ETIQUETA_MOVIMIENTO[tipo]} de ${item.nombre}.` : "");
}

function guardarItem(form) {
  const datos = {
    id: formulario?.id || undefined,
    nombre: form.querySelector("#item-nombre")?.value,
    categoria: form.querySelector("#item-categoria")?.value,
    unidad: form.querySelector("#item-unidad")?.value,
    stock: form.querySelector("#item-stock")?.value,
    minimo: form.querySelector("#item-minimo")?.value,
    costo: form.querySelector("#item-costo")?.value,
    proveedor: form.querySelector("#item-proveedor")?.value,
    vence: form.querySelector("#item-vence")?.value,
  };
  const resultado = store.guardarItem(datos);
  if (!resultado.ok) {
    formulario = { ...datos, errores: resultado.campos || {} };
    ui.ponerHtml(htmlItem());
    return;
  }
  formulario = null;
  ui.cerrar(true);
  ui.toast("Ítem guardado.");
}

function abrirItem(item) {
  formulario = item
    ? { ...item, errores: {} }
    : { id: null, nombre: "", categoria: "Huerta", unidad: "kg", stock: 0, minimo: 0, costo: 0, proveedor: "", vence: "", errores: {} };
  ui.abrirHoja({ id: "item", titulo: item ? "Editar ítem" : "Nuevo ítem", html: htmlItem() });
}

function abrirMovimiento(itemId) {
  ui.abrirHoja({
    id: "movimiento",
    titulo: "Registrar movimiento",
    html: htmlMovimiento(itemId),
    vigilar: true,
  });
}

function htmlItem() {
  const errores = formulario.errores || {};
  return `${ui.resumenErrores(errores)}
    <form id="form-item" data-accion="inv-guardar">
      ${ui.campo({ id: "item-nombre", etiqueta: "Nombre", valor: formulario.nombre, error: errores.nombre || "", extra: 'required maxlength="80" data-autofoco="true" autocomplete="off"' })}
      ${ui.selector({ id: "item-categoria", etiqueta: "Categoría", valor: formulario.categoria, error: errores.categoria || "", opciones: CATEGORIAS_INV.map((cat) => ({ valor: cat, etiqueta: cat })) })}
      ${ui.selector({ id: "item-unidad", etiqueta: "Unidad", valor: formulario.unidad, error: errores.unidad || "", opciones: UNIDADES.map((unidad) => ({ valor: unidad, etiqueta: unidad })) })}
      ${ui.campo({ id: "item-stock", etiqueta: "Stock", tipo: "text", valor: formulario.stock, error: errores.stock || "", extra: 'inputmode="decimal" autocomplete="off"' })}
      ${ui.campo({ id: "item-minimo", etiqueta: "Mínimo", tipo: "text", valor: formulario.minimo, error: errores.minimo || "", extra: 'inputmode="decimal" autocomplete="off"' })}
      ${ui.campo({ id: "item-costo", etiqueta: "Costo", tipo: "number", valor: formulario.costo, error: errores.costo || "", ayuda: "Pesos por unidad, sin decimales.", extra: 'inputmode="numeric" min="0" autocomplete="off"' })}
      ${ui.campo({ id: "item-proveedor", etiqueta: "Proveedor", valor: formulario.proveedor || "", extra: 'maxlength="80" autocomplete="organization"' })}
      ${ui.campo({ id: "item-vence", etiqueta: "Vence", tipo: "date", valor: formulario.vence || "", error: errores.vence || "", ayuda: "Opcional." })}
      <button type="submit" class="btn-primario">Guardar ítem</button>
    </form>`;
}

function htmlMovimiento(itemId) {
  const items = store.obtener().inventario.map((item) => ({ valor: item.id, etiqueta: item.nombre }));
  return `<form id="form-mov" data-accion="inv-guardar-mov">
      ${ui.selector({ id: "mov-item", etiqueta: "Ítem", valor: itemId, opciones: [{ valor: "", etiqueta: "Elige un ítem" }, ...items], extra: 'data-autofoco="true"' })}
      ${ui.selector({
        id: "mov-tipo",
        etiqueta: "Tipo",
        valor: "entrada",
        opciones: TIPOS_MOVIMIENTO.map((tipo) => ({ valor: tipo, etiqueta: ETIQUETA_MOVIMIENTO[tipo] })),
      })}
      ${ui.selector({
        id: "mov-direccion",
        etiqueta: "Dirección del ajuste",
        valor: "sumar",
        opciones: [
          { valor: "sumar", etiqueta: "Aumentar" },
          { valor: "restar", etiqueta: "Disminuir" },
        ],
      })}
      <p class="ayuda">La dirección solo aplica al ajuste. Entrada suma; salida y merma restan.</p>
      ${ui.campo({ id: "mov-cantidad", etiqueta: "Cantidad", tipo: "text", valor: "", extra: 'inputmode="decimal" required autocomplete="off"' })}
      ${ui.area({ id: "mov-nota", etiqueta: "Nota", valor: "", extra: 'maxlength="140"' })}
      <button type="submit" class="btn-primario">Registrar</button>
    </form>`;
}

function coincide(item) {
  const q = filtros.q.trim().toLowerCase();
  if (filtros.categoria && item.categoria !== filtros.categoria) return false;
  if (filtros.estado !== "todos" && estadoStock(item) !== filtros.estado) return false;
  if (!q) return true;
  return `${item.nombre} ${item.proveedor}`.toLowerCase().includes(q);
}

function ordenar(items) {
  const copia = [...items];
  if (filtros.orden === "stock") {
    copia.sort((a, b) => a.stock - b.stock || a.nombre.localeCompare(b.nombre, "es"));
  } else if (filtros.orden === "vence") {
    copia.sort((a, b) => (a.vence || "9999-99-99").localeCompare(b.vence || "9999-99-99") || a.nombre.localeCompare(b.nombre, "es"));
  } else {
    copia.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }
  return copia;
}

function chips(items) {
  return ESTADOS.map(([id, etiqueta]) => {
    const n = id === "todos" ? items.length : items.filter((item) => estadoStock(item) === id).length;
    return `<button type="button" class="chip" data-foco="inv-${id}" data-accion="inv-estado" data-estado="${id}" aria-pressed="${filtros.estado === id ? "true" : "false"}">${ui.esc(etiqueta)} <span class="num">${n}</span></button>`;
  }).join("");
}

function tabla(items) {
  const filas = items.map((item) => {
    const estado = estadoStock(item);
    const paso = pasoUnidad(item.unidad);
    return `<tr>
      <td data-etiqueta="Ítem">${ui.esc(item.nombre)}</td>
      <td data-etiqueta="Categoría">${ui.esc(item.categoria)}</td>
      <td data-etiqueta="Stock" class="num">${ui.esc(formatoCantidad(item.stock, item.unidad))}</td>
      <td data-etiqueta="Mínimo" class="num">${ui.esc(formatoCantidad(item.minimo, item.unidad))}</td>
      <td data-etiqueta="Costo" class="num">${ui.esc(money(item.costo))}</td>
      <td data-etiqueta="Vence">${ui.esc(item.vence ? fechaLegible(item.vence) : "Sin fecha")}</td>
      <td data-etiqueta="Estado">${ui.insignia(estado, ETIQUETA_STOCK[estado], iconoStock(estado)).raw}</td>
      <td data-etiqueta="Acciones" class="acciones-tabla">
        <button type="button" class="icono-btn" data-accion="inv-sumar" data-id="${ui.esc(item.id)}" aria-label="Sumar ${paso} ${ui.esc(item.unidad)} a ${ui.esc(item.nombre)}">${icono("mas")}</button>
        <button type="button" class="icono-btn" data-accion="inv-restar" data-id="${ui.esc(item.id)}" aria-label="Restar ${paso} ${ui.esc(item.unidad)} a ${ui.esc(item.nombre)}">${icono("menos")}</button>
        <button type="button" data-accion="inv-editar" data-id="${ui.esc(item.id)}">Editar</button>
        <button type="button" class="btn-peligro-texto" data-accion="inv-eliminar" data-id="${ui.esc(item.id)}">Eliminar</button>
      </td>
    </tr>`;
  }).join("");
  return `<table class="datos">
    <caption>Inventario de ejemplo</caption>
    <thead><tr>
      <th scope="col">Ítem</th><th scope="col">Categoría</th><th scope="col">Stock</th><th scope="col">Mínimo</th>
      <th scope="col">Costo</th><th scope="col">Vence</th><th scope="col">Estado</th><th scope="col">Acciones</th>
    </tr></thead>
    <tbody>${filas}</tbody>
  </table>`;
}

function listaCompra(items) {
  const filas = items.map((item) => {
    const { objetivo, falta } = sugeridoCompra(item);
    return `<li><span>${ui.esc(item.nombre)}</span><span class="num">Pedir ${ui.esc(formatoCantidad(falta, item.unidad))} · hay ${ui.esc(formatoCantidad(item.stock, item.unidad))} · objetivo ${ui.esc(formatoCantidad(objetivo, item.unidad))}</span></li>`;
  }).join("");
  return `<ul class="lista-compra">${filas}</ul><button type="button" data-accion="inv-copiar">${icono("copiar")} Copiar lista</button>`;
}

function textoCompra(items) {
  const lineas = ["Lista de compra · Casa Lumbre (ejemplo)", ""];
  for (const item of items) {
    const { objetivo, falta } = sugeridoCompra(item);
    lineas.push(`- ${item.nombre}: ${falta} ${item.unidad} (hay ${item.stock}, objetivo ${objetivo})`);
  }
  return lineas.join("\n");
}

function filtrosHistorial(estado) {
  return `<div class="filtros">
    ${ui.selector({
      id: "hist-item",
      etiqueta: "Ítem",
      valor: historial.item,
      extra: 'data-accion="inv-hist-item"',
      opciones: [{ valor: "", etiqueta: "Todos" }, ...estado.inventario.map((item) => ({ valor: item.id, etiqueta: item.nombre }))],
    })}
    ${ui.selector({
      id: "hist-tipo",
      etiqueta: "Tipo",
      valor: historial.tipo,
      extra: 'data-accion="inv-hist-tipo"',
      opciones: [{ valor: "", etiqueta: "Todos" }, ...TIPOS_MOVIMIENTO.map((tipo) => ({ valor: tipo, etiqueta: ETIQUETA_MOVIMIENTO[tipo] }))],
    })}
    ${ui.campo({ id: "hist-desde", etiqueta: "Desde", tipo: "date", valor: historial.desde, extra: 'data-accion="inv-hist-desde"' })}
    ${ui.campo({ id: "hist-hasta", etiqueta: "Hasta", tipo: "date", valor: historial.hasta, extra: 'data-accion="inv-hist-hasta"' })}
  </div>`;
}

function tablaMovimientos(estado) {
  const lista = estado.movimientos.filter((mov) => {
    if (historial.item && mov.itemId !== historial.item) return false;
    if (historial.tipo && mov.tipo !== historial.tipo) return false;
    const diaMov = ymdDe(mov.en);
    if (historial.desde && diaMov < historial.desde) return false;
    if (historial.hasta && diaMov > historial.hasta) return false;
    return true;
  });
  if (!lista.length) return `<p class="vacio-mini">No hay movimientos con ese filtro.</p>`;
  const visibles = lista.slice(0, 50);
  const filas = visibles.map((mov) => `<tr>
    <td data-etiqueta="Cuándo">${ui.esc(fechaLegible(ymdDe(mov.en)))}</td>
    <td data-etiqueta="Ítem">${ui.esc(mov.itemNombre)}</td>
    <td data-etiqueta="Tipo">${ui.esc(ETIQUETA_MOVIMIENTO[mov.tipo])}</td>
    <td data-etiqueta="Cantidad" class="num">${mov.signo < 0 ? "−" : "+"}${ui.esc(formatoCantidad(mov.cantidad, mov.unidad))}</td>
    <td data-etiqueta="Nota">${ui.esc(mov.nota || "—")}</td>
  </tr>`).join("");
  return `<table class="datos">
    <caption>Movimientos de inventario${lista.length > 50 ? ". Mostramos los 50 más recientes del filtro" : ""}</caption>
    <thead><tr>
      <th scope="col">Cuándo</th><th scope="col">Ítem</th><th scope="col">Tipo</th><th scope="col">Cantidad</th><th scope="col">Nota</th>
    </tr></thead>
    <tbody>${filas}</tbody>
  </table>`;
}

function formatoCantidad(valor, unidad) {
  return `${redondear(valor)} ${unidad}`;
}

function iconoStock(estado) {
  return { ok: "cheque", low: "alerta", out: "cerrar", soon: "reloj" }[estado] || "alerta";
}

function error() {
  return `<h1>Inventario</h1><p class="alerta" role="alert">No se pudo leer el inventario.</p><button type="button" data-accion="reiniciar">Restablecer datos de ejemplo</button>`;
}
