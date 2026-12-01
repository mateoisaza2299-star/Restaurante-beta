import * as store from "../store.js";
import * as ui from "../ui.js";
import { abrirNuevo, abrirEdicion } from "./pedido-form.js";
import { icono } from "../iconos.js";
import {
  ETIQUETA_MESA,
  ETIQUETA_METODO,
  METODOS_PAGO,
  dividirCuenta,
  duracion,
  entero,
  lineasTotal,
  money,
  numeroPedido,
  resumenCuenta,
} from "../modelo.js";

const division = new Map();

export function esqueleto() {
  return `<p class="ceja">Salón</p><h1>Mesas</h1><div class="esqueleto-salon"></div>`;
}

export function render(estado) {
  if (!Array.isArray(estado?.mesas)) return error();
  const botones = estado.mesas.map((mesa) => botonMesa(mesa, estado)).join("");
  return `<p class="ceja">Salón</p>
    <h1>Mesas</h1>
    <p class="vista-nota">El plano es de ejemplo. Toca una mesa para ver la cuenta, dividirla o cobrar.</p>
    <div class="salon">
      <p class="zona zona-horno">Horno</p>
      <p class="zona zona-jardin">Jardín</p>
      <p class="zona zona-barra">Barra</p>
      ${botones}
    </div>
    <ul class="leyenda-mesas">
      <li>${ui.insignia("libre", "Libre", "libre").raw}</li>
      <li>${ui.insignia("ocupada", "Ocupada", "personas").raw}</li>
      <li>${ui.insignia("cuenta", "Cuenta pedida", "recibo").raw}</li>
    </ul>`;
}

export function sincronizarHoja() {
  const id = ui.hojaActual();
  if (!id.startsWith("mesa:")) return;
  const mesaId = id.slice(5);
  const mesa = store.obtener().mesas.find((item) => item.id === mesaId);
  if (!mesa) {
    ui.cerrar(true);
    return;
  }
  ui.ponerHtml(htmlDetalle(mesa, store.obtener()), { sucio: false });
}

export const acciones = {
  "mesa-abrir"(el) { abrir(el.dataset.id); },
  "mesa-propina"(el) {
    const resultado = store.actualizarMesa(mesaAbierta(), { propinaPct: el.dataset.pct });
    ui.avisar(resultado, resultado.ok ? (el.dataset.pct === "0" ? "Propina quitada." : "Propina actualizada.") : "");
  },
  "mesa-guardar"() {
    const comensales = document.getElementById("comensales-mesa")?.value;
    const propinaPct = document.getElementById("propina-mesa")?.value;
    const resultado = store.actualizarMesa(mesaAbierta(), { comensales, propinaPct });
    if (!resultado.ok) {
      ui.toast(resultado.error);
      return;
    }
    ui.toast("Datos de la mesa actualizados.");
  },
  "mesa-dividir"(el) {
    const n = entero(el.value, { min: 1, max: 20 });
    const mesaId = mesaAbierta();
    if (!mesaId) return;
    division.set(mesaId, n || division.get(mesaId) || 2);
    if (n == null) return;
    const mesa = store.obtener().mesas.find((item) => item.id === mesaId);
    const cuenta = resumenCuenta(mesa, store.obtener().pedidos);
    pintarPartes(cuenta.total, n);
  },
  "mesa-pedir"() {
    ui.avisar(store.pedirCuenta(mesaAbierta()), "Cuenta pedida.");
  },
  "mesa-pedido"() {
    const mesaId = mesaAbierta();
    abrirNuevo({ mesaId });
  },
  "mesa-editar-pedido"(el) { abrirEdicion(el.dataset.id); },
  "mesa-mover"(el) {
    if (!el.value) return;
    const resultado = store.moverPedido(el.dataset.pedido, el.value);
    ui.avisar(resultado, resultado.ok ? "Pedido movido." : "");
  },
  "mesa-pagar"() {
    const boton = document.getElementById("btn-pagar");
    if (boton?.disabled) return;
    if (boton) boton.disabled = true;
    const resultado = store.registrarPago(mesaAbierta(), {
      metodo: document.getElementById("pago-metodo")?.value,
      monto: document.getElementById("pago-monto")?.value,
    });
    if (!resultado.ok && boton) boton.disabled = false;
    ui.avisar(resultado, "Pago registrado.");
    if (!resultado.ok) document.getElementById("pago-monto")?.focus();
  },
  async "mesa-liberar"() {
    const mesa = store.obtener().mesas.find((item) => item.id === mesaAbierta());
    if (!mesa) return;
    const cuenta = resumenCuenta(mesa, store.obtener().pedidos);
    if (cuenta.saldo !== 0) {
      ui.toast("Aún queda saldo. Registra el pago antes de liberar la mesa.");
      return;
    }
    const respuesta = await ui.confirmar({
      titulo: `Liberar ${mesa.nombre}`,
      mensaje: "El saldo está en cero. Los pedidos de esta cuenta quedan entregados y la mesa pasa a libre.",
      ok: "Liberar mesa",
    });
    if (!respuesta.ok) return;
    const resultado = store.liberarMesa(mesa.id);
    if (ui.avisar(resultado, `${mesa.nombre} quedó libre.`)) ui.cerrar(true);
  },
};

function abrir(id) {
  const estado = store.obtener();
  const mesa = estado.mesas.find((item) => item.id === id);
  if (!mesa) return;
  ui.abrirHoja({
    id: `mesa:${mesa.id}`,
    titulo: mesa.nombre,
    html: htmlDetalle(mesa, estado),
    vigilar: true,
  });
}

function mesaAbierta() {
  const id = ui.hojaActual();
  return id.startsWith("mesa:") ? id.slice(5) : "";
}

function botonMesa(mesa, estado) {
  const cuenta = resumenCuenta(mesa, estado.pedidos);
  const forma = mesa.forma === "redonda" ? "mesa-redonda" : "mesa-cuadrada";
  const meta = mesa.estado === "libre"
    ? `${mesa.capacidad} puestos`
    : `${mesa.comensales}/${mesa.capacidad} · ${duracion(mesa.abiertaEn)}`;
  const total = mesa.estado === "libre" ? "Sin cuenta" : money(cuenta.total);
  const etiqueta = `${mesa.nombre}. ${ETIQUETA_MESA[mesa.estado]}. ${meta}. ${total}.`;
  const iconoNombre = mesa.estado === "libre" ? "libre" : mesa.estado === "cuenta" ? "recibo" : "personas";
  return `<button type="button" class="mesa ${forma} mesa-${mesa.estado} puesto-${mesa.id}" data-accion="mesa-abrir" data-id="${ui.esc(mesa.id)}" aria-label="${ui.esc(etiqueta)}">
    <span class="mesa-nombre">${ui.esc(mesa.nombre)}</span>
    ${ui.insignia(mesa.estado, ETIQUETA_MESA[mesa.estado], iconoNombre).raw}
    <span class="num mesa-meta">${ui.esc(meta)}</span>
    <span class="num mesa-meta">${ui.esc(total)}</span>
  </button>`;
}

function htmlDetalle(mesa, estado) {
  const cuenta = resumenCuenta(mesa, estado.pedidos);
  const n = division.get(mesa.id) || 2;
  const partes = dividirCuenta(cuenta.total, n);
  const pedidos = cuenta.abiertos.map((pedido) => filaPedido(pedido, mesa, estado)).join("")
    || `<p class="vacio-mini">${mesa.estado === "libre" ? "La mesa está libre. Agrega un pedido para abrirla." : "No hay pedidos en esta cuenta."}</p>`;
  const pagos = (mesa.pagos || []).map((pago) => (
    `<li><span>${ui.esc(ETIQUETA_METODO[pago.metodo])}</span><span class="num">${ui.esc(money(pago.monto))}</span></li>`
  )).join("") || `<li>Sin pagos todavía.</li>`;
  const puedePedir = mesa.estado === "ocupada";
  const puedeAgregar = mesa.estado !== "cuenta";
  const cobro = mesa.estado === "libre" ? "" : bloqueCobro(mesa, cuenta);
  return `<p>${ui.insignia(mesa.estado, ETIQUETA_MESA[mesa.estado], mesa.estado === "cuenta" ? "recibo" : mesa.estado === "libre" ? "libre" : "personas").raw}
    ${mesa.abiertaEn ? `<span class="nota-linea">Abierta ${ui.esc(duracion(mesa.abiertaEn))}</span>` : ""}</p>
    <div class="rejilla-cuenta">
      ${ui.campo({
        id: "comensales-mesa",
        etiqueta: "Comensales",
        tipo: "number",
        valor: mesa.comensales,
        extra: `inputmode="numeric" min="0" max="${mesa.capacidad}" ${mesa.estado === "libre" ? "disabled" : ""}`,
        ayuda: mesa.estado === "libre" ? "Se anotan cuando la mesa se abre." : `Hasta ${mesa.capacidad}, que es la capacidad.`,
      })}
      ${ui.campo({
        id: "propina-mesa",
        etiqueta: "Propina voluntaria (%)",
        tipo: "number",
        valor: mesa.propinaPct,
        extra: `inputmode="numeric" min="0" max="30" ${mesa.estado === "libre" ? "disabled" : ""}`,
        ayuda: "Sugerida. Puedes dejarla en 0.",
      })}
    </div>
    <div class="acciones-inline">
      <button type="button" data-accion="mesa-propina" data-pct="10" ${mesa.estado === "libre" ? "disabled" : ""}>Sugerir 10 %</button>
      <button type="button" data-accion="mesa-propina" data-pct="0" ${mesa.estado === "libre" ? "disabled" : ""}>Sin propina</button>
      <button type="button" data-accion="mesa-guardar" ${mesa.estado === "libre" ? "disabled" : ""}>Actualizar</button>
    </div>
    <h3>Pedidos de la cuenta</h3>
    <ul class="cuenta-pedidos">${pedidos}</ul>
    <dl class="desglose">
      <div><dt>Subtotal</dt><dd class="num">${ui.esc(money(cuenta.subtotal))}</dd></div>
      <div><dt>Propina ${cuenta.pct} %</dt><dd class="num">${ui.esc(money(cuenta.propina))}</dd></div>
      <div><dt>Total</dt><dd class="num">${ui.esc(money(cuenta.total))}</dd></div>
      <div><dt>Pagado</dt><dd class="num">${ui.esc(money(cuenta.pagado))}</dd></div>
      <div><dt>Saldo</dt><dd class="num">${ui.esc(money(cuenta.saldo))}</dd></div>
    </dl>
    <div class="campo">
      <label for="dividir-cuenta">Dividir en partes iguales</label>
      <input id="dividir-cuenta" type="number" inputmode="numeric" min="1" max="20" value="${n}" data-accion="mesa-dividir" data-vivo="1">
    </div>
    <ul id="partes-cuenta" class="partes">${htmlPartes(partes)}</ul>
    ${partes.length > 1 && partes.at(-1) !== partes[0] ? `<p class="ayuda">La última parte lleva el peso que sobra.</p>` : ""}
    <h3>Pagos</h3>
    <ul class="lista-pagos">${pagos}</ul>
    ${cobro}
    <div class="acciones-inline">
      ${puedeAgregar ? `<button type="button" class="btn-primario" data-accion="mesa-pedido">${icono("mas")} Agregar pedido</button>` : `<p class="ayuda">La cuenta ya fue pedida: no se agregan pedidos.</p>`}
      ${puedePedir ? `<button type="button" data-accion="mesa-pedir">Pedir cuenta</button>` : ""}
      ${mesa.estado === "libre" ? "" : `<button type="button" data-accion="mesa-liberar">Liberar mesa</button>`}
    </div>`;
}

function filaPedido(pedido, mesa, estado) {
  const destinos = estado.mesas
    .filter((item) => item.id !== mesa.id && item.estado !== "cuenta")
    .map((item) => `<option value="${ui.esc(item.id)}">${ui.esc(item.nombre)} · ${item.estado === "libre" ? "Libre" : "Ocupada"}</option>`)
    .join("");
  return `<li>
    <p><span class="num">${ui.esc(numeroPedido(pedido.numero))}</span> ${ui.esc(pedido.lineas.map((linea) => `${linea.cantidad} ${linea.nombre}`).join(", "))}</p>
    <p class="num">${ui.esc(money(lineasTotal(pedido)))}</p>
    <div class="acciones-inline">
      <button type="button" data-accion="mesa-editar-pedido" data-id="${ui.esc(pedido.id)}">Editar</button>
      <label>Mover a
        <select data-accion="mesa-mover" data-pedido="${ui.esc(pedido.id)}">
          <option value="">Elegir</option>
          ${destinos}
        </select>
      </label>
    </div>
  </li>`;
}

function bloqueCobro(mesa, cuenta) {
  if (cuenta.saldo <= 0) return `<p class="ayuda">Saldo en cero. Ya puedes liberar la mesa.</p>`;
  const opciones = METODOS_PAGO.map((metodo) => (
    `<option value="${metodo}">${ui.esc(ETIQUETA_METODO[metodo])}</option>`
  )).join("");
  return `<h3>Registrar pago</h3>
    <div class="rejilla-cuenta">
      <div class="campo">
        <label for="pago-metodo">Método</label>
        <select id="pago-metodo">${opciones}</select>
      </div>
      ${ui.campo({
        id: "pago-monto",
        etiqueta: "Monto",
        tipo: "number",
        valor: cuenta.saldo,
        extra: 'inputmode="numeric" min="1" autocomplete="off"',
        ayuda: `Saldo ${money(cuenta.saldo)}. Puedes abonar una parte.`,
      })}
    </div>
    <button type="button" id="btn-pagar" class="btn-primario" data-accion="mesa-pagar">Registrar pago</button>`;
}

function htmlPartes(partes) {
  return partes.map((valor, indice) => (
    `<li><span>Parte ${indice + 1}</span><span class="num">${ui.esc(money(valor))}</span></li>`
  )).join("");
}

function pintarPartes(total, n) {
  const lista = document.getElementById("partes-cuenta");
  if (!lista) return;
  const partes = dividirCuenta(total, n);
  lista.innerHTML = htmlPartes(partes);
}

function error() {
  return `<h1>Mesas</h1><p class="alerta" role="alert">No se pudieron leer las mesas.</p><button type="button" data-accion="reiniciar">Restablecer datos de ejemplo</button>`;
}
