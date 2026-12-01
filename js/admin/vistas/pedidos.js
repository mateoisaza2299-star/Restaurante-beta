import * as store from "../store.js";
import * as ui from "../ui.js";
import { abrirEdicion, abrirNuevo } from "./pedido-form.js";
import { icono } from "../iconos.js";
import {
  ETIQUETA_METODO,
  ETIQUETA_PEDIDO,
  METODOS_PAGO,
  MOTIVOS_ANULAR_PEDIDO,
  MOTIVOS_CANCELAR_PEDIDO,
  fechaCorta,
  horaDe,
  lineasTotal,
  money,
  numeroPedido,
  ymdDe,
  ymdHoy,
} from "../modelo.js";

const ESTADOS = ["pendiente", "en_cocina", "listo", "entregado", "cancelado"];
const AVANCE = {
  pendiente: "Enviar a cocina",
  en_cocina: "Marcar listo",
  listo: "Marcar entregado",
};

let filtros = { q: "", tipo: "", estado: "todos" };

export function esqueleto() {
  return `<h1>Pedidos</h1><div class="esqueleto-bloque"></div><div class="esqueleto-linea"></div><div class="esqueleto-linea"></div>`;
}

export function render(estado) {
  if (!Array.isArray(estado?.pedidos)) return error();
  const lista = filtrar(estado);
  const filtrado = Boolean(filtros.q || filtros.tipo || (filtros.estado && filtros.estado !== "todos"));
  const columnas = ESTADOS.map((clave) => columna(clave, lista, estado)).join("");
  return `<header class="cabecera-vista">
      <div>
        <p class="ceja">Servicio</p>
        <h1>Pedidos</h1>
      </div>
      <button type="button" class="btn-primario" data-accion="pedido-nuevo">${icono("mas")} Nuevo pedido</button>
    </header>
    <div class="filtros">
      <div class="campo campo-buscar">
        <label for="buscar-pedido">Buscar pedido</label>
        <input id="buscar-pedido" data-foco="buscar-pedido" type="search" data-accion="pedido-buscar" data-vivo="1" value="${ui.esc(filtros.q)}" placeholder="Número, cliente o mesa" autocomplete="off">
      </div>
      ${ui.selector({
        id: "filtro-tipo",
        etiqueta: "Tipo",
        valor: filtros.tipo,
        extra: 'data-accion="pedido-tipo-filtro"',
        opciones: [
          { valor: "", etiqueta: "Mesa y para llevar" },
          { valor: "mesa", etiqueta: "Mesa" },
          { valor: "llevar", etiqueta: "Para llevar" },
        ],
      })}
    </div>
    <div class="chips" role="group" aria-label="Filtrar por estado">${chips(estado)}</div>
    ${lista.length || !filtrado ? "" : `<p class="vacio">Ningún pedido coincide con la búsqueda. <button type="button" data-accion="pedido-limpiar">Limpiar filtros</button></p>`}
    <div class="tablero ${filtros.estado && filtros.estado !== "todos" ? "filtrado" : ""}">${columnas}</div>`;
}

export const acciones = {
  "pedido-nuevo"() { abrirNuevo(); },
  "pedido-editar"(el) { abrirEdicion(el.dataset.id); },
  "pedido-buscar"(el) {
    filtros.q = el.value;
    ui.solicitarPintado();
  },
  "pedido-tipo-filtro"(el) {
    filtros.tipo = el.value;
    ui.solicitarPintado();
  },
  "pedido-estado"(el) {
    filtros.estado = el.dataset.estado;
    ui.solicitarPintado();
  },
  "pedido-limpiar"() {
    filtros = { q: "", tipo: "", estado: "todos" };
    ui.solicitarPintado();
  },
  async "pedido-avanzar"(el) {
    const pedido = store.obtener().pedidos.find((item) => item.id === el.dataset.id);
    if (!pedido) return;
    let metodo = "";
    if (pedido.estado === "listo" && pedido.tipo === "llevar") {
      const respuesta = await ui.confirmar({
        titulo: "Cobro para llevar",
        mensaje: "¿Cómo pagó este pedido?",
        ok: "Marcar entregado",
        etiquetaOpciones: "Método de pago",
        opciones: METODOS_PAGO.map((metodoId) => ({ valor: metodoId, etiqueta: ETIQUETA_METODO[metodoId] })),
      });
      if (!respuesta.ok) return;
      metodo = respuesta.valor;
    }
    const resultado = store.avanzarPedido(pedido.id, metodo);
    ui.avisar(resultado, resultado.ok ? `Pedido ${ETIQUETA_PEDIDO[resultado.dato.estado].toLowerCase()}.` : "");
  },
  async "pedido-cancelar"(el) {
    const pedido = store.obtener().pedidos.find((item) => item.id === el.dataset.id);
    if (!pedido) return;
    const respuesta = await ui.confirmar({
      titulo: `Cancelar ${numeroPedido(pedido.numero)}`,
      mensaje: "El pedido queda cancelado y sale de la cuenta de la mesa.",
      ok: "Cancelar pedido",
      peligro: true,
      etiquetaOpciones: "Motivo",
      opciones: MOTIVOS_CANCELAR_PEDIDO.map((motivo) => ({ valor: motivo, etiqueta: motivo })),
    });
    if (!respuesta.ok) return;
    const resultado = store.cancelarPedido(pedido.id, respuesta.valor);
    ui.avisar(resultado, "Pedido cancelado.", revertir);
  },
  async "pedido-eliminar"(el) {
    const pedido = store.obtener().pedidos.find((item) => item.id === el.dataset.id);
    if (!pedido) return;
    if (pedido.estado === "entregado") {
      const respuesta = await ui.confirmar({
        titulo: `Anular ${numeroPedido(pedido.numero)}`,
        mensaje: "Un pedido entregado no se borra. Se anula, deja de sumar en las ventas y conserva el motivo.",
        ok: "Anular pedido",
        peligro: true,
        etiquetaOpciones: "Motivo",
        opciones: MOTIVOS_ANULAR_PEDIDO.map((motivo) => ({ valor: motivo, etiqueta: motivo })),
      });
      if (!respuesta.ok) return;
      ui.avisar(store.eliminarPedido(pedido.id, respuesta.valor), "Pedido anulado.", revertir);
      return;
    }
    const respuesta = await ui.confirmar({
      titulo: `Eliminar ${numeroPedido(pedido.numero)}`,
      mensaje: "Se quita del tablero. Puedes deshacerlo durante unos segundos.",
      ok: "Eliminar",
      peligro: true,
    });
    if (!respuesta.ok) return;
    ui.avisar(store.eliminarPedido(pedido.id), "Pedido eliminado.", revertir);
  },
};

function revertir(token) {
  const resultado = store.deshacerAccion(token);
  ui.toast(resultado.ok ? "Cambio deshecho." : resultado.error);
}

function filtrar(estado) {
  const q = filtros.q.trim().toLowerCase();
  return estado.pedidos.filter((pedido) => {
    if (filtros.tipo && pedido.tipo !== filtros.tipo) return false;
    if (!q) return true;
    const mesa = estado.mesas.find((item) => item.id === pedido.mesaId);
    const texto = `${numeroPedido(pedido.numero)} ${pedido.cliente} ${mesa?.nombre || ""} ${pedido.tipo === "llevar" ? "llevar" : ""}`.toLowerCase();
    return texto.includes(q);
  });
}

function chips(estado) {
  const conteo = (clave) => estado.pedidos.filter((pedido) => pedido.estado === clave).length;
  const todos = estado.pedidos.length;
  const opciones = [{ id: "todos", etiqueta: "Todos", n: todos }, ...ESTADOS.map((id) => ({
    id,
    etiqueta: ETIQUETA_PEDIDO[id],
    n: conteo(id),
  }))];
  return opciones.map((op) => (
    `<button type="button" class="chip" data-foco="estado-${op.id}" data-accion="pedido-estado" data-estado="${op.id}" aria-pressed="${filtros.estado === op.id ? "true" : "false"}">${ui.esc(op.etiqueta)} <span class="num">${op.n}</span></button>`
  )).join("");
}

function columna(clave, lista, estado) {
  const items = lista.filter((pedido) => pedido.estado === clave);
  const activa = !filtros.estado || filtros.estado === "todos" || filtros.estado === clave;
  const cuerpo = items.length
    ? items.map((pedido) => tarjeta(pedido, estado)).join("")
    : `<p class="vacio-mini">No hay pedidos en este estado.</p>`;
  return `<section class="columna ${activa ? "activa" : ""}" data-estado="${clave}">
    <h2>${ui.esc(ETIQUETA_PEDIDO[clave])} <span class="num">${items.length}</span></h2>
    <div class="columna-cuerpo">${cuerpo}</div>
  </section>`;
}

function tarjeta(pedido, estado) {
  const mesa = estado.mesas.find((item) => item.id === pedido.mesaId);
  const quien = pedido.tipo === "llevar" ? (pedido.cliente || "Para llevar") : (mesa?.nombre || "Mesa");
  const cuando = ymdDe(pedido.creadoEn) === ymdHoy()
    ? horaDe(pedido.creadoEn)
    : `${fechaCorta(ymdDe(pedido.creadoEn))} · ${horaDe(pedido.creadoEn)}`;
  const tipo = pedido.tipo === "llevar" ? "Para llevar · " : "";
  const lineas = pedido.lineas.map((linea) => `<li>${linea.cantidad} × ${ui.esc(linea.nombre)}${linea.nota ? ` <span class="nota-linea">${ui.esc(linea.nota)}</span>` : ""}</li>`).join("");
  const avanzar = AVANCE[pedido.estado]
    ? `<button type="button" class="btn-primario" data-accion="pedido-avanzar" data-id="${ui.esc(pedido.id)}">${ui.esc(AVANCE[pedido.estado])}</button>`
    : "";
  const cancelar = ["pendiente", "en_cocina", "listo"].includes(pedido.estado)
    ? `<button type="button" data-accion="pedido-cancelar" data-id="${ui.esc(pedido.id)}">Cancelar</button>`
    : "";
  const motivo = pedido.motivoAnulacion || pedido.motivoCancelacion;
  return `<article class="ticket">
    <header>
      <span class="num ticket-num">${ui.esc(numeroPedido(pedido.numero))}</span>
      ${ui.insignia(pedido.estado, ETIQUETA_PEDIDO[pedido.estado], iconoEstado(pedido.estado)).raw}
    </header>
    <p class="ticket-quien">${ui.esc(quien)} <span class="nota-linea">${tipo}${ui.esc(cuando)}</span></p>
    <ul>${lineas}</ul>
    ${pedido.nota ? `<p class="nota-linea">${ui.esc(pedido.nota)}</p>` : ""}
    ${motivo ? `<p class="nota-linea">Motivo: ${ui.esc(motivo)}</p>` : ""}
    <p class="ticket-total num">${ui.esc(money(lineasTotal(pedido)))}</p>
    <div class="ticket-acciones">
      ${avanzar}
      ${pedido.estado === "cancelado" ? "" : `<button type="button" data-accion="pedido-editar" data-id="${ui.esc(pedido.id)}">Editar</button>`}
      ${cancelar}
      <button type="button" class="btn-peligro-texto" data-accion="pedido-eliminar" data-id="${ui.esc(pedido.id)}">${pedido.estado === "entregado" ? "Anular" : "Eliminar"}</button>
    </div>
  </article>`;
}

function iconoEstado(estado) {
  return {
    pendiente: "reloj",
    en_cocina: "fuego",
    listo: "cheque",
    entregado: "cheque",
    cancelado: "cerrar",
  }[estado] || "alerta";
}

function error() {
  return `<h1>Pedidos</h1><p class="alerta" role="alert">No se pudieron leer los pedidos.</p><button type="button" data-accion="reiniciar">Restablecer datos de ejemplo</button>`;
}
