import * as store from "../store.js";
import * as ui from "../ui.js";
import { icono } from "../iconos.js";
import {
  CATEGORIAS_PLATO,
  ETIQUETA_PEDIDO,
  lineasTotal,
  money,
} from "../modelo.js";

let borrador = null;

export function abrirNuevo(opciones = {}) {
  const mesa = opciones.mesaId
    ? store.obtener().mesas.find((item) => item.id === opciones.mesaId)
    : null;
  if (mesa?.estado === "cuenta") {
    ui.toast("Esa mesa ya pidió la cuenta. No se agregan pedidos.");
    return;
  }
  borrador = vacio();
  borrador.tipo = mesa ? "mesa" : "mesa";
  borrador.mesaId = mesa?.id || "";
  borrador.mesaFija = Boolean(mesa);
  ui.abrirHoja({ id: "pedido", titulo: "Nuevo pedido", html: htmlFormulario() });
}

export function abrirEdicion(id) {
  const pedido = store.obtener().pedidos.find((item) => item.id === id);
  if (!pedido) {
    ui.toast("No encontramos ese pedido.");
    return;
  }
  borrador = {
    id: pedido.id,
    tipo: pedido.tipo,
    mesaId: pedido.mesaId || "",
    cliente: pedido.cliente || "",
    nota: pedido.nota || "",
    lineas: pedido.lineas.map((linea) => ({ ...linea })),
    busqueda: "",
    categoria: "",
    errores: {},
    mesaFija: false,
    soloNota: pedido.estado === "listo" || pedido.estado === "entregado",
    lectura: pedido.estado === "cancelado",
    estado: pedido.estado,
  };
  ui.abrirHoja({
    id: "pedido",
    titulo: `Editar pedido`,
    html: htmlFormulario(),
    vigilar: !borrador.lectura,
  });
}

export const acciones = {
  "pedido-tipo"(el) {
    if (!borrador || borrador.soloNota || borrador.lectura || borrador.mesaFija) return;
    borrador.tipo = el.value;
    const bloque = document.getElementById("bloque-mesa");
    const ayuda = document.getElementById("pedido-cliente-ayuda");
    if (bloque) bloque.hidden = borrador.tipo !== "mesa";
    if (ayuda) {
      ayuda.textContent = borrador.tipo === "llevar"
        ? "Obligatorio para pedidos para llevar."
        : "Opcional si el pedido es de una mesa.";
    }
  },
  "plato-buscar"(el) {
    if (!borrador) return;
    borrador.busqueda = el.value;
    pintarPlatos();
  },
  "plato-cat"(el) {
    if (!borrador) return;
    borrador.categoria = el.dataset.cat || "";
    document.querySelectorAll("[data-accion='plato-cat']").forEach((boton) => {
      boton.setAttribute("aria-pressed", String((boton.dataset.cat || "") === borrador.categoria));
    });
    pintarPlatos();
  },
  "plato-sumar"(el) {
    if (!borrador || borrador.soloNota || borrador.lectura) return;
    const plato = store.obtener().platos.find((item) => item.id === el.dataset.plato);
    if (!plato) return;
    const linea = borrador.lineas.find((item) => item.platoId === plato.id);
    if (linea) {
      if (linea.cantidad >= 50) {
        ui.toast("La cantidad máxima por plato es 50.");
        return;
      }
      linea.cantidad += 1;
    } else {
      borrador.lineas.push({
        platoId: plato.id,
        nombre: plato.nombre,
        precio: plato.precio,
        cantidad: 1,
        nota: "",
      });
    }
    ui.marcarSucio();
    pintarLineas();
  },
  "linea-mas"(el) { cambiarCantidad(Number(el.dataset.indice), 1); },
  "linea-menos"(el) { cambiarCantidad(Number(el.dataset.indice), -1); },
  "linea-cantidad"(el) {
    if (!borrador) return;
    const linea = borrador.lineas[Number(el.dataset.indice)];
    if (!linea) return;
    const n = Number(el.value);
    if (Number.isInteger(n) && n >= 1 && n <= 50) {
      linea.cantidad = n;
      actualizarTotal();
    }
  },
  "linea-nota"(el) {
    const linea = borrador?.lineas[Number(el.dataset.indice)];
    if (!linea) return;
    linea.nota = el.value.slice(0, 80);
  },
  "pedido-guardar"(form) {
    if (!borrador || borrador.lectura) return;
    sincronizarLineas();
    const datos = {
      tipo: form.querySelector("input[name='tipo']:checked")?.value || borrador.tipo,
      mesaId: document.getElementById("pedido-mesa")?.value || "",
      cliente: document.getElementById("pedido-cliente")?.value || "",
      nota: document.getElementById("pedido-nota")?.value || "",
      lineas: borrador.lineas,
    };
    const resultado = borrador.id
      ? store.editarPedido(borrador.id, datos)
      : store.crearPedido(datos);
    if (!resultado.ok) {
      borrador.errores = resultado.campos || {};
      if (!resultado.campos) borrador.errores.lineas = resultado.error;
      ui.ponerHtml(htmlFormulario());
      return;
    }
    borrador = null;
    ui.cerrar(true);
    ui.toast("Pedido guardado.");
  },
};

function cambiarCantidad(indice, delta) {
  const linea = borrador?.lineas[indice];
  if (!linea || borrador.soloNota || borrador.lectura) return;
  const siguiente = linea.cantidad + delta;
  if (siguiente > 50) {
    ui.toast("La cantidad máxima por plato es 50.");
    return;
  }
  if (siguiente < 1) borrador.lineas.splice(indice, 1);
  else linea.cantidad = siguiente;
  ui.marcarSucio();
  pintarLineas();
}

function sincronizarLineas() {
  document.querySelectorAll("[data-linea-cantidad]").forEach((input) => {
    const linea = borrador.lineas[Number(input.dataset.indice)];
    const n = Number(input.value);
    if (linea && Number.isInteger(n) && n >= 1 && n <= 50) linea.cantidad = n;
  });
  document.querySelectorAll("[data-linea-nota]").forEach((input) => {
    const linea = borrador.lineas[Number(input.dataset.indice)];
    if (linea) linea.nota = input.value.slice(0, 80);
  });
}

function pintarLineas() {
  const cont = document.getElementById("lineas-pedido");
  if (cont) cont.innerHTML = htmlLineas();
  actualizarTotal();
}

function pintarPlatos() {
  const cont = document.getElementById("platos-lista");
  if (cont) cont.innerHTML = htmlPlatos();
}

function actualizarTotal() {
  const nodo = document.getElementById("total-pedido");
  if (nodo) nodo.textContent = money(lineasTotal({ lineas: borrador?.lineas || [] }));
}

function vacio() {
  return {
    id: null,
    tipo: "mesa",
    mesaId: "",
    cliente: "",
    nota: "",
    lineas: [],
    busqueda: "",
    categoria: "",
    errores: {},
    mesaFija: false,
    soloNota: false,
    lectura: false,
    estado: "pendiente",
  };
}

function htmlFormulario() {
  const errores = borrador.errores || {};
  const bloqueado = borrador.soloNota || borrador.lectura;
  const mesas = store.obtener().mesas.filter((mesa) => (
    mesa.estado === "libre" || mesa.estado === "ocupada" || mesa.id === borrador.mesaId
  ));
  const aviso = borrador.lectura
    ? "Este pedido está cancelado. Solo puedes consultarlo."
    : borrador.soloNota
      ? `El pedido está ${ETIQUETA_PEDIDO[borrador.estado].toLowerCase()}. Solo puedes corregir la nota: la comanda ya salió de cocina.`
      : borrador.mesaFija
        ? "La mesa queda fija porque abriste el pedido desde el plano."
        : "";
  return `${ui.resumenErrores(errores)}
    ${aviso ? `<p class="ayuda ayuda-bloque">${ui.esc(aviso)}</p>` : ""}
    <form id="form-pedido" data-accion="pedido-guardar">
      <fieldset ${bloqueado || borrador.mesaFija ? "disabled" : ""}>
        <legend>Tipo de pedido</legend>
        <div class="radios">
          <label><input type="radio" name="tipo" value="mesa" data-accion="pedido-tipo" ${borrador.tipo === "mesa" ? "checked" : ""}> Mesa</label>
          <label><input type="radio" name="tipo" value="llevar" data-accion="pedido-tipo" ${borrador.tipo === "llevar" ? "checked" : ""}> Para llevar</label>
        </div>
      </fieldset>
      <div id="bloque-mesa" ${borrador.tipo === "mesa" ? "" : "hidden"}>
        ${ui.selector({
          id: "pedido-mesa",
          etiqueta: "Mesa",
          valor: borrador.mesaId,
          error: errores.mesaId || "",
          extra: bloqueado || borrador.mesaFija ? "disabled" : "",
          opciones: [{ valor: "", etiqueta: "Elige una mesa" }, ...mesas.map((mesa) => ({
            valor: mesa.id,
            etiqueta: `${mesa.nombre} · ${mesa.capacidad} puestos · ${mesa.estado === "libre" ? "Libre" : "Ocupada"}`,
          }))],
        })}
      </div>
      ${ui.campo({
        id: "pedido-cliente",
        etiqueta: "Cliente",
        valor: borrador.cliente,
        error: errores.cliente || "",
        ayuda: borrador.tipo === "llevar" ? "Obligatorio para pedidos para llevar." : "Opcional si el pedido es de una mesa.",
        extra: `${bloqueado ? "disabled" : ""} autocomplete="name" maxlength="80"`,
      })}
      ${bloqueado ? "" : bloqueCarta()}
      <div id="lineas-pedido">${htmlLineas()}</div>
      ${errores.lineas ? `<p class="error-campo" role="alert">${ui.esc(errores.lineas)}</p>` : ""}
      <p class="total-vivo">Total <strong id="total-pedido" class="num">${ui.esc(money(lineasTotal({ lineas: borrador.lineas })))}</strong></p>
      ${ui.area({
        id: "pedido-nota",
        etiqueta: "Nota general",
        valor: borrador.nota,
        extra: `${borrador.lectura ? "disabled" : ""} maxlength="180" data-autofoco="${borrador.soloNota ? "true" : ""}"`,
      })}
      ${borrador.lectura ? "" : '<button type="submit" class="btn-primario">Guardar pedido</button>'}
    </form>`;
}

function bloqueCarta() {
  const categorias = [{ id: "", nombre: "Todas" }, ...CATEGORIAS_PLATO.map(([id, nombre]) => ({ id, nombre }))];
  const botones = categorias.map((cat) => (
    `<button type="button" class="chip" data-accion="plato-cat" data-cat="${ui.esc(cat.id)}" aria-pressed="${borrador.categoria === cat.id ? "true" : "false"}">${ui.esc(cat.nombre)}</button>`
  )).join("");
  return `<fieldset class="carta-pedido">
    <legend>Carta</legend>
    <div class="campo">
      <label for="buscar-plato">Buscar plato</label>
      <input id="buscar-plato" type="search" data-accion="plato-buscar" data-vivo="1" value="${ui.esc(borrador.busqueda)}" data-autofoco="true" autocomplete="off">
    </div>
    <div class="chips" role="group" aria-label="Categorías">${botones}</div>
    <div id="platos-lista">${htmlPlatos()}</div>
  </fieldset>`;
}

function htmlPlatos() {
  const q = borrador.busqueda.trim().toLowerCase();
  const platos = store.obtener().platos.filter((plato) => plato.activo
    && (!borrador.categoria || plato.categoria === borrador.categoria)
    && (!q || plato.nombre.toLowerCase().includes(q)));
  if (!platos.length) return `<p class="vacio-mini">Ningún plato coincide con la búsqueda.</p>`;
  return `<ul class="lista-platos">${platos.map((plato) => `
    <li>
      <span>${ui.esc(plato.nombre)} <span class="num">${ui.esc(money(plato.precio))}</span></span>
      <button type="button" class="icono-btn" data-accion="plato-sumar" data-plato="${ui.esc(plato.id)}" aria-label="Agregar ${ui.esc(plato.nombre)}">${icono("mas")}</button>
    </li>`).join("")}</ul>`;
}

function htmlLineas() {
  if (!borrador.lineas.length) return `<p class="vacio-mini">Aún no agregas platos.</p>`;
  const disabled = borrador.soloNota || borrador.lectura ? "disabled" : "";
  return `<ul class="lineas">${borrador.lineas.map((linea, indice) => `
    <li>
      <p>${ui.esc(linea.nombre)} <span class="num">${ui.esc(money(linea.precio))}</span></p>
      <div class="cantidad">
        <button type="button" class="icono-btn" data-accion="linea-menos" data-indice="${indice}" aria-label="Quitar uno de ${ui.esc(linea.nombre)}" ${disabled}>${icono("menos")}</button>
        <input data-linea-cantidad data-accion="linea-cantidad" data-vivo="1" data-indice="${indice}" type="number" inputmode="numeric" min="1" max="50" value="${linea.cantidad}" aria-label="Cantidad de ${ui.esc(linea.nombre)}" ${disabled}>
        <button type="button" class="icono-btn" data-accion="linea-mas" data-indice="${indice}" aria-label="Agregar uno de ${ui.esc(linea.nombre)}" ${disabled}>${icono("mas")}</button>
      </div>
      <label class="campo-linea">Nota de la línea
        <input data-linea-nota data-accion="linea-nota" data-vivo="1" data-indice="${indice}" type="text" maxlength="80" value="${ui.esc(linea.nota)}" ${disabled}>
      </label>
    </li>`).join("")}</ul>`;
}
