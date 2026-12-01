/**
 * Estado del panel. Las vistas no tocan localStorage:
 * toda mutación pasa por aquí y responde { ok, error?, dato? }.
 *
 * Un pedido entregado no se borra: se anula (pasa a cancelado con motivo).
 * Así las ventas dejan de contarlo y queda el rastro. Los demás estados
 * sí se eliminan, con deshacer durante 6 segundos.
 */

import { crearSemilla } from "./semilla.js";
import {
  CATEGORIAS_INV,
  ESTADOS_MESA,
  ESTADOS_PEDIDO,
  ESTADOS_RESERVA,
  METODOS_PAGO,
  MOTIVOS_ANULAR_PEDIDO,
  MOTIVOS_CANCELAR_PEDIDO,
  MOTIVOS_CANCELAR_RESERVA,
  SERVICIO_RESPALDO,
  TIPOS_MOVIMIENTO,
  UNIDADES,
  aMinutos,
  ahoraISO,
  decimalStock,
  entero,
  fechaValida,
  horaEnServicio,
  horaValida,
  lineasTotal,
  minutosHasta,
  money,
  normalizarTelefono,
  redondear,
  resumenCuenta,
  turnosDelDia,
  uid,
  ymdHoy,
} from "./modelo.js";

export const CLAVE = "casalumbre-panel-v1";

let estado = null;
let casa = { nombre: "Casa Lumbre", whatsapp: "573103218845", servicio: SERVICIO_RESPALDO };
let memoria = false;
let aviso = null;
let deshacer = null;
let oyentes = new Set();
const cobrando = new Set();

export function iniciar(casaConfig) {
  if (casaConfig) {
    casa = {
      nombre: casaConfig.nombre || casa.nombre,
      whatsapp: casaConfig.whatsapp || casa.whatsapp,
      servicio: casaConfig.servicio || SERVICIO_RESPALDO,
    };
  }
  const leido = leerDisco();
  memoria = Boolean(leido.memoria);
  aviso = leido.aviso;
  estado = leido.estado || crearSemilla(casa);
  if (!leido.estado && !leido.corrupto && !memoria) guardar();
  escucharOtrasPestanas();
  return { aviso, memoria };
}

export function obtener() {
  return estado;
}

export function casaActual() {
  return casa;
}

export function tomarAviso() {
  const actual = aviso;
  aviso = null;
  return actual;
}

export function suscribir(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}

export function reiniciarDemo() {
  estado = crearSemilla(casa);
  deshacer = null;
  memoria = false;
  const disco = almacenamiento();
  if (!disco) {
    memoria = true;
    aviso = "Volvieron los datos de ejemplo en esta pestaña, pero el navegador no dejó guardarlos.";
  } else {
    try {
      disco.setItem(CLAVE, JSON.stringify(estado));
    } catch {
      memoria = true;
      aviso = "Volvieron los datos de ejemplo en esta pestaña, pero el navegador no dejó guardarlos.";
    }
  }
  notificar();
  return exito(estado);
}

export function deshacerAccion(token) {
  if (!deshacer || deshacer.token !== token || Date.now() > deshacer.hasta) {
    return fallo("Ya no se puede deshacer.");
  }
  const aplicar = deshacer.aplicar;
  deshacer = null;
  aplicar();
  guardar();
  notificar();
  return exito(null);
}

export function guardarItem(datos) {
  const normal = normalizarItem(datos);
  if (!normal.ok) return normal;
  const existente = datos.id ? estado.inventario.find((it) => it.id === datos.id) : null;
  if (datos.id && !existente) return fallo("No encontramos ese ítem.");
  const duplicado = estado.inventario.some((it) => (
    it.id !== existente?.id && it.nombre.toLowerCase() === normal.item.nombre.toLowerCase()
  ));
  if (duplicado) return fallo("Ya hay un ítem con ese nombre.", { nombre: "Ya hay un ítem con ese nombre." });
  if (!existente) {
    estado.inventario.push(normal.item);
    if (normal.item.stock > 0) {
      estado.movimientos.unshift(movimientoDe(normal.item, "entrada", normal.item.stock, 1, "Stock inicial"));
    }
    mutar();
    return exito(normal.item);
  }
  const delta = redondear(normal.item.stock - existente.stock);
  Object.assign(existente, normal.item, { id: existente.id });
  if (delta !== 0) {
    estado.movimientos.unshift(movimientoDe(
      existente,
      "ajuste",
      Math.abs(delta),
      delta > 0 ? 1 : -1,
      "Ajuste al editar el ítem",
    ));
  }
  mutar();
  return exito(existente);
}

export function eliminarItem(id) {
  const indice = estado.inventario.findIndex((it) => it.id === id);
  if (indice < 0) return fallo("No encontramos ese ítem.");
  const copia = clonar(estado.inventario[indice]);
  estado.inventario.splice(indice, 1);
  const token = prepararDeshacer(() => {
    estado.inventario.splice(Math.min(indice, estado.inventario.length), 0, copia);
  });
  mutar(token);
  return exito(null, token);
}

export function registrarMovimiento(datos) {
  const item = estado.inventario.find((it) => it.id === datos.itemId);
  if (!item) return fallo("No encontramos ese ítem.", { itemId: "Elige un ítem." });
  if (!TIPOS_MOVIMIENTO.includes(datos.tipo)) return fallo("El tipo de movimiento no es válido.");
  const cantidad = decimalStock(datos.cantidad);
  if (cantidad == null || cantidad <= 0) {
    return fallo("La cantidad debe ser mayor que 0.", { cantidad: "Escribe una cantidad mayor que 0." });
  }
  const signo = signoDe(datos);
  const siguiente = redondear(item.stock + signo * cantidad);
  if (siguiente < 0) return fallo("No hay suficiente stock.", { cantidad: "No hay suficiente stock." });
  item.stock = siguiente;
  const mov = movimientoDe(item, datos.tipo, cantidad, signo, textoCorto(datos.nota, 140));
  estado.movimientos.unshift(mov);
  mutar();
  return exito(mov);
}

export function crearPedido(datos) {
  const armado = armarPedido(datos, null);
  if (!armado.ok) return armado;
  estado.pedidos.push(armado.pedido);
  if (armado.pedido.mesaId) enlazarMesa(armado.pedido.mesaId, armado.pedido.creadoEn);
  mutar();
  return exito(armado.pedido);
}

export function editarPedido(id, datos) {
  const existente = estado.pedidos.find((p) => p.id === id);
  if (!existente) return fallo("No encontramos ese pedido.");
  const armado = armarPedido(datos, existente);
  if (!armado.ok) return armado;
  if (armado.soloNota) {
    existente.nota = armado.nota;
    existente.actualizadoEn = ahoraISO();
    mutar();
    return exito(existente);
  }
  const creadoEn = existente.creadoEn;
  const numero = existente.numero;
  const estadoPrevio = existente.estado;
  Object.assign(existente, armado.pedido, {
    id,
    numero,
    creadoEn,
    estado: estadoPrevio,
    pagado: existente.pagado,
    cierrePagos: existente.cierrePagos,
  });
  existente.actualizadoEn = ahoraISO();
  if (existente.mesaId) enlazarMesa(existente.mesaId, existente.creadoEn);
  mutar();
  return exito(existente);
}

export function eliminarPedido(id, motivo) {
  const pedido = estado.pedidos.find((p) => p.id === id);
  if (!pedido) return fallo("No encontramos ese pedido.");
  if (!saldoPermiteQuitar(pedido)) {
    return fallo("La mesa ya tiene pagos que cubren este pedido. Ajusta el pago antes de quitarlo.");
  }
  if (pedido.estado === "entregado") {
    if (!MOTIVOS_ANULAR_PEDIDO.includes(motivo)) {
      return fallo("Elige un motivo para anular un pedido entregado.", { motivo: "Elige un motivo." });
    }
    const copia = clonar(pedido);
    pedido.estado = "cancelado";
    pedido.motivoAnulacion = motivo;
    pedido.anuladoEn = ahoraISO();
    pedido.actualizadoEn = pedido.anuladoEn;
    pedido.pagado = false;
    pedido.cierrePagos = [];
    const token = prepararDeshacer(() => reemplazarPedido(copia));
    mutar(token);
    return exito(pedido, token);
  }
  const copia = clonar(pedido);
  const indice = estado.pedidos.findIndex((p) => p.id === id);
  estado.pedidos.splice(indice, 1);
  const token = prepararDeshacer(() => {
    estado.pedidos.splice(Math.min(indice, estado.pedidos.length), 0, copia);
  });
  mutar(token);
  return exito(null, token);
}

export function avanzarPedido(id, metodoPago) {
  const pedido = estado.pedidos.find((p) => p.id === id);
  if (!pedido) return fallo("No encontramos ese pedido.");
  const siguiente = { pendiente: "en_cocina", en_cocina: "listo", listo: "entregado" }[pedido.estado];
  if (!siguiente) return fallo("Este pedido no puede avanzar.");
  if (siguiente === "entregado" && pedido.tipo === "llevar") {
    if (!METODOS_PAGO.includes(metodoPago)) return fallo("Elige cómo se pagó el pedido para llevar.");
    pedido.pagado = true;
    pedido.cierrePagos = [{ metodo: metodoPago, monto: lineasTotal(pedido), en: ahoraISO() }];
  }
  pedido.estado = siguiente;
  pedido.actualizadoEn = ahoraISO();
  mutar();
  return exito(pedido);
}

export function cancelarPedido(id, motivo) {
  const pedido = estado.pedidos.find((p) => p.id === id);
  if (!pedido) return fallo("No encontramos ese pedido.");
  if (!["pendiente", "en_cocina", "listo"].includes(pedido.estado)) {
    return fallo("Este pedido ya no se puede cancelar.");
  }
  if (!MOTIVOS_CANCELAR_PEDIDO.includes(motivo)) {
    return fallo("Elige un motivo para cancelar.", { motivo: "Elige un motivo." });
  }
  if (!saldoPermiteQuitar(pedido)) {
    return fallo("La mesa ya tiene pagos que cubren este pedido.");
  }
  const copia = clonar(pedido);
  pedido.estado = "cancelado";
  pedido.motivoCancelacion = motivo;
  pedido.actualizadoEn = ahoraISO();
  const token = prepararDeshacer(() => reemplazarPedido(copia));
  mutar(token);
  return exito(pedido, token);
}

export function actualizarMesa(id, datos) {
  const mesa = estado.mesas.find((m) => m.id === id);
  if (!mesa) return fallo("No encontramos esa mesa.");
  if (mesa.estado === "libre") return fallo("Esta mesa está libre. Abre un pedido para llevar la cuenta.");
  const campos = {};
  let comensales = mesa.comensales;
  let propinaPct = mesa.propinaPct;
  if (datos.comensales != null && datos.comensales !== "") {
    const n = entero(datos.comensales, { min: 0, max: mesa.capacidad });
    if (n == null) campos.comensales = `Los comensales deben estar entre 0 y ${mesa.capacidad}.`;
    else comensales = n;
  }
  if (datos.propinaPct != null && datos.propinaPct !== "") {
    const pct = entero(datos.propinaPct, { min: 0, max: 30 });
    if (pct == null) campos.propinaPct = "La propina debe estar entre 0 % y 30 %.";
    else propinaPct = pct;
  }
  if (Object.keys(campos).length) return fallo("Revisa los campos marcados.", campos);
  const proyectada = resumenCuenta({ ...mesa, propinaPct }, estado.pedidos);
  if (proyectada.pagado > proyectada.total) {
    return fallo("Esa propina dejaría el total por debajo de lo ya pagado.", {
      propinaPct: "El total quedaría por debajo de lo pagado.",
    });
  }
  mesa.comensales = comensales;
  mesa.propinaPct = propinaPct;
  mutar();
  return exito(mesa);
}

export function pedirCuenta(id) {
  const mesa = estado.mesas.find((m) => m.id === id);
  if (!mesa) return fallo("No encontramos esa mesa.");
  if (mesa.estado === "cuenta") return fallo("La cuenta ya fue pedida.");
  if (mesa.estado !== "ocupada") return fallo("La mesa no tiene una cuenta abierta.");
  if (!resumenCuenta(mesa, estado.pedidos).abiertos.length) return fallo("No hay pedidos para cobrar.");
  mesa.estado = "cuenta";
  mutar();
  return exito(mesa);
}

export function registrarPago(id, datos) {
  if (cobrando.has(id)) return fallo("Ya se está registrando un pago en esta mesa.");
  cobrando.add(id);
  try {
    const mesa = estado.mesas.find((m) => m.id === id);
    if (!mesa || mesa.estado === "libre") return fallo("Esta mesa no tiene cuenta abierta.");
    if (!METODOS_PAGO.includes(datos.metodo)) {
      return fallo("Elige un método de pago.", { metodo: "Elige efectivo, tarjeta o transferencia." });
    }
    const monto = entero(datos.monto, { min: 1, max: 50_000_000 });
    if (monto == null) return fallo("El monto debe ser un entero en pesos.", { monto: "Escribe el valor en pesos, sin decimales." });
    const cuenta = resumenCuenta(mesa, estado.pedidos);
    if (cuenta.saldo <= 0) return fallo("Esta mesa no tiene saldo pendiente.");
    if (monto > cuenta.saldo) {
      return fallo(`El monto supera el saldo de ${money(cuenta.saldo)}.`, { monto: `El saldo es ${money(cuenta.saldo)}.` });
    }
    mesa.pagos.push({ metodo: datos.metodo, monto, en: ahoraISO() });
    mutar();
    return exito(mesa);
  } finally {
    cobrando.delete(id);
  }
}

export function liberarMesa(id) {
  const mesa = estado.mesas.find((m) => m.id === id);
  if (!mesa) return fallo("No encontramos esa mesa.");
  if (mesa.estado === "libre") return fallo("La mesa ya está libre.");
  const cuenta = resumenCuenta(mesa, estado.pedidos);
  if (cuenta.saldo !== 0) return fallo("Aún queda saldo. Registra el pago antes de liberar la mesa.");
  const ahora = ahoraISO();
  const pagos = clonar(mesa.pagos);
  cuenta.abiertos.forEach((pedido, indice) => {
    pedido.estado = "entregado";
    pedido.pagado = true;
    pedido.actualizadoEn = ahora;
    pedido.cierrePagos = indice === cuenta.abiertos.length - 1 ? pagos : [];
  });
  mesa.estado = "libre";
  mesa.pagos = [];
  mesa.abiertaEn = null;
  mesa.comensales = 0;
  mesa.propinaPct = 10;
  mutar();
  return exito(mesa);
}

export function moverPedido(pedidoId, mesaDestinoId) {
  const pedido = estado.pedidos.find((p) => p.id === pedidoId);
  if (!pedido || pedido.tipo !== "mesa") return fallo("Ese pedido no está en una mesa.");
  if (pedido.pagado || pedido.estado === "cancelado") return fallo("Ese pedido ya no se puede mover.");
  const destino = estado.mesas.find((m) => m.id === mesaDestinoId);
  if (!destino) return fallo("Elige la mesa de destino.");
  if (destino.id === pedido.mesaId) return fallo("El pedido ya está en esa mesa.");
  if (destino.estado === "cuenta") return fallo("La mesa de destino ya pidió la cuenta.");
  if (!saldoPermiteQuitar(pedido)) return fallo("Quita los pagos de la mesa actual antes de mover el pedido.");
  pedido.mesaId = destino.id;
  pedido.actualizadoEn = ahoraISO();
  enlazarMesa(destino.id, pedido.creadoEn);
  mutar();
  return exito(pedido);
}

export function guardarReserva(datos, opciones = {}) {
  const existente = datos.id ? estado.reservas.find((r) => r.id === datos.id) : null;
  if (datos.id && !existente) return fallo("No encontramos esa reserva.");
  if (existente && (existente.estado === "completada" || existente.estado === "no_asistio")) {
    return fallo("Las reservas completadas o de no asistió no se editan. Puedes eliminarlas.");
  }
  const validado = validarReserva(datos, existente);
  if (!validado.ok) return validado;
  if (validado.avisos.length && !opciones.ignorarAvisos) {
    return { ok: false, requiereConfirmacion: true, avisos: validado.avisos, error: validado.avisos[0] };
  }
  const ahora = ahoraISO();
  if (existente) {
    Object.assign(existente, validado.reserva, {
      id: existente.id,
      estado: existente.estado,
      recordatorioEn: existente.recordatorioEn,
      creadoEn: existente.creadoEn,
      actualizadoEn: ahora,
    });
    mutar();
    return exito(existente);
  }
  const reserva = {
    ...validado.reserva,
    id: uid("res"),
    estado: "pendiente",
    recordatorioEn: null,
    creadoEn: ahora,
    actualizadoEn: ahora,
  };
  estado.reservas.push(reserva);
  mutar();
  return exito(reserva);
}

export function confirmarReserva(id) {
  const reserva = estado.reservas.find((r) => r.id === id);
  if (!reserva) return fallo("No encontramos esa reserva.");
  if (reserva.estado !== "pendiente") return fallo("Solo se confirma una reserva pendiente.");
  reserva.estado = "confirmada";
  reserva.actualizadoEn = ahoraISO();
  mutar();
  return exito(reserva);
}

export function completarReserva(id, abrirMesa) {
  const reserva = estado.reservas.find((r) => r.id === id);
  if (!reserva) return fallo("No encontramos esa reserva.");
  if (!["pendiente", "confirmada"].includes(reserva.estado)) {
    return fallo("Esta reserva no se puede marcar como completada.");
  }
  const copiaReserva = clonar(reserva);
  let copiaMesa = null;
  if (abrirMesa) {
    const mesa = estado.mesas.find((m) => m.id === reserva.mesaId);
    if (!mesa) return fallo("Esta reserva no tiene mesa sugerida para abrir.");
    if (mesa.estado !== "libre") return fallo(`${mesa.nombre} no está libre.`);
    if (reserva.comensales > mesa.capacidad) {
      return fallo(`${mesa.nombre} no alcanza para ${reserva.comensales} personas.`);
    }
    copiaMesa = clonar(mesa);
    mesa.estado = "ocupada";
    mesa.abiertaEn = ahoraISO();
    mesa.comensales = reserva.comensales;
    mesa.pagos = [];
    mesa.propinaPct = 10;
  }
  reserva.estado = "completada";
  reserva.actualizadoEn = ahoraISO();
  const token = prepararDeshacer(() => {
    reemplazarReserva(copiaReserva);
    if (copiaMesa) reemplazarMesa(copiaMesa);
  });
  mutar(token);
  return exito(reserva, token);
}

export function noAsistioReserva(id) {
  const reserva = estado.reservas.find((r) => r.id === id);
  if (!reserva) return fallo("No encontramos esa reserva.");
  if (!["pendiente", "confirmada"].includes(reserva.estado)) {
    return fallo("Esta reserva no se puede marcar como no asistió.");
  }
  const falta = minutosHasta(reserva.fecha, reserva.hora);
  if (falta == null || falta > 15) {
    return fallo("No asistió se puede marcar cuando falten 15 minutos o la hora ya haya pasado.");
  }
  const copia = clonar(reserva);
  reserva.estado = "no_asistio";
  reserva.actualizadoEn = ahoraISO();
  const token = prepararDeshacer(() => reemplazarReserva(copia));
  mutar(token);
  return exito(reserva, token);
}

export function cancelarReserva(id, motivo) {
  const reserva = estado.reservas.find((r) => r.id === id);
  if (!reserva) return fallo("No encontramos esa reserva.");
  if (!["pendiente", "confirmada"].includes(reserva.estado)) return fallo("Esta reserva ya está cerrada.");
  if (!MOTIVOS_CANCELAR_RESERVA.includes(motivo)) {
    return fallo("Elige un motivo para cancelar.", { motivo: "Elige un motivo." });
  }
  reserva.estado = "cancelada";
  reserva.motivoCancelacion = motivo;
  reserva.actualizadoEn = ahoraISO();
  mutar();
  return exito(reserva);
}

export function eliminarReserva(id) {
  const indice = estado.reservas.findIndex((r) => r.id === id);
  if (indice < 0) return fallo("No encontramos esa reserva.");
  const copia = clonar(estado.reservas[indice]);
  estado.reservas.splice(indice, 1);
  const token = prepararDeshacer(() => {
    estado.reservas.splice(Math.min(indice, estado.reservas.length), 0, copia);
  });
  mutar(token);
  return exito(null, token);
}

export function marcarRecordatorio(id) {
  const reserva = estado.reservas.find((r) => r.id === id);
  if (!reserva) return fallo("No encontramos esa reserva.");
  if (!normalizarTelefono(reserva.telefono)) return fallo("El teléfono no sirve para WhatsApp.");
  if (["cancelada", "completada", "no_asistio"].includes(reserva.estado)) {
    return fallo("Esta reserva ya está cerrada.");
  }
  reserva.recordatorioEn = ahoraISO();
  mutar();
  return exito(reserva);
}

function enlazarMesa(mesaId, creadoEn) {
  const mesa = estado.mesas.find((m) => m.id === mesaId);
  if (!mesa || mesa.estado === "cuenta") return;
  if (mesa.estado === "libre") {
    mesa.estado = "ocupada";
    mesa.abiertaEn = creadoEn;
    mesa.pagos = [];
  } else if (mesa.abiertaEn && creadoEn < mesa.abiertaEn) {
    mesa.abiertaEn = creadoEn;
  }
}

function armarPedido(datos, existente) {
  if (existente?.estado === "cancelado") return fallo("Un pedido cancelado solo se puede consultar.");
  if (existente && (existente.estado === "listo" || existente.estado === "entregado")) {
    return { ok: true, soloNota: true, nota: textoCorto(datos.nota, 180) };
  }
  const campos = {};
  const tipo = datos.tipo === "llevar" || datos.tipo === "mesa" ? datos.tipo : "";
  if (!tipo) campos.tipo = "Elige si es mesa o para llevar.";
  let mesaId = null;
  if (tipo === "mesa") {
    const mesa = estado.mesas.find((m) => m.id === datos.mesaId);
    if (!mesa) campos.mesaId = "Elige una mesa.";
    else if (mesa.estado === "cuenta" && mesa.id !== existente?.mesaId) {
      campos.mesaId = "Esa mesa ya pidió la cuenta.";
    } else mesaId = mesa.id;
  }
  const cliente = textoCorto(datos.cliente, 80);
  if (tipo === "llevar" && cliente.length < 2) campos.cliente = "Para llevar, escribe el nombre de quien recoge.";
  const lineas = normalizarLineas(datos.lineas, existente);
  if (!lineas.ok) campos.lineas = lineas.error;
  if (Object.keys(campos).length) return fallo("Revisa los campos marcados.", campos);
  const ahora = ahoraISO();
  return {
    ok: true,
    pedido: {
      id: existente?.id || uid("ped"),
      numero: existente?.numero || siguienteNumero(ymdHoy()),
      mesaId: tipo === "mesa" ? mesaId : null,
      tipo,
      cliente,
      lineas: lineas.lineas,
      estado: existente?.estado || "pendiente",
      nota: textoCorto(datos.nota, 180),
      creadoEn: existente?.creadoEn || ahora,
      actualizadoEn: ahora,
      pagado: Boolean(existente?.pagado),
      cierrePagos: existente?.cierrePagos ? clonar(existente.cierrePagos) : [],
    },
  };
}

function normalizarLineas(lineas, existente) {
  if (!Array.isArray(lineas) || lineas.length === 0) return { ok: false, error: "Agrega al menos un plato." };
  if (lineas.length > 40) return { ok: false, error: "El pedido tiene demasiadas líneas." };
  const salida = [];
  for (const linea of lineas) {
    const plato = estado.platos.find((p) => p.id === linea?.platoId && p.activo);
    if (!plato) return { ok: false, error: "Hay un plato que no está en la carta." };
    const cantidad = entero(linea.cantidad, { min: 1, max: 50 });
    if (cantidad == null) return { ok: false, error: "Las cantidades deben ser enteros entre 1 y 50." };
    const previa = existente?.lineas?.find((l) => l.platoId === plato.id);
    const precio = previa ? Math.round(previa.precio) : plato.precio;
    salida.push({
      platoId: plato.id,
      nombre: plato.nombre,
      precio,
      cantidad,
      nota: textoCorto(linea.nota, 80),
    });
  }
  return { ok: true, lineas: salida };
}

function siguienteNumero(ymd) {
  let maximo = 0;
  for (const pedido of estado.pedidos) {
    if (String(pedido.creadoEn).slice(0, 10) === ymd) maximo = Math.max(maximo, pedido.numero || 0);
  }
  return maximo + 1;
}

function saldoPermiteQuitar(pedido) {
  const mesa = estado.mesas.find((m) => m.id === pedido.mesaId);
  if (!mesa || mesa.estado === "libre") return true;
  const cuenta = resumenCuenta(mesa, estado.pedidos);
  if (!cuenta.abiertos.some((p) => p.id === pedido.id)) return true;
  const subtotal = cuenta.subtotal - lineasTotal(pedido);
  const propina = Math.round(subtotal * cuenta.pct / 100);
  return cuenta.pagado <= subtotal + propina;
}

function validarReserva(datos, existente) {
  const campos = {};
  const nombre = textoCorto(datos.nombre, 80);
  if (nombre.length < 2) campos.nombre = "Escribe el nombre de quien reserva.";
  const telefono = normalizarTelefono(datos.telefono);
  if (!telefono) campos.telefono = "El celular debe tener 10 dígitos y empezar por 3.";
  const comensales = entero(datos.comensales, { min: 1, max: 20 });
  if (comensales == null) campos.comensales = "Los comensales deben estar entre 1 y 20.";
  const fecha = String(datos.fecha || "");
  if (!fechaValida(fecha)) campos.fecha = "Elige una fecha válida.";
  else if (fecha < ymdHoy() && fecha !== existente?.fecha) campos.fecha = "La fecha no puede ser pasada.";
  const turnos = fechaValida(fecha) ? turnosDelDia(casa.servicio, fecha) : [];
  if (fechaValida(fecha) && fecha >= ymdHoy() && turnos.length === 0) {
    campos.fecha = "Ese día la casa está cerrada.";
  }
  const hora = String(datos.hora || "");
  if (!horaValida(hora)) campos.hora = "Elige una hora.";
  else if (turnos.length && !horaEnServicio(hora, turnos)) {
    campos.hora = `La hora debe caer en un turno: ${turnos.map((t) => t.join("–")).join(" o ")}.`;
  }
  let mesaId = null;
  if (datos.mesaId) {
    const mesa = estado.mesas.find((m) => m.id === datos.mesaId);
    if (!mesa) campos.mesaId = "Esa mesa no existe.";
    else mesaId = mesa.id;
  }
  if (Object.keys(campos).length) return fallo("Revisa los campos marcados.", campos);
  const reserva = {
    nombre,
    telefono,
    comensales,
    fecha,
    hora,
    mesaId,
    nota: textoCorto(datos.nota, 180),
    motivoCancelacion: existente?.motivoCancelacion || "",
  };
  return { ok: true, reserva, avisos: avisosReserva(reserva, existente?.id || "") };
}

function avisosReserva(reserva, idIgnorado) {
  const avisos = [];
  if (!reserva.mesaId) return avisos;
  const mesa = estado.mesas.find((m) => m.id === reserva.mesaId);
  if (!mesa) return avisos;
  if (reserva.comensales > mesa.capacidad) {
    avisos.push(`${mesa.nombre} es para ${mesa.capacidad} y la reserva es de ${reserva.comensales}.`);
  }
  const choca = estado.reservas.some((otra) => {
    if (otra.id === idIgnorado || otra.mesaId !== mesa.id || otra.fecha !== reserva.fecha) return false;
    if (otra.estado === "cancelada" || otra.estado === "no_asistio") return false;
    return Math.abs(aMinutos(otra.hora) - aMinutos(reserva.hora)) <= 90;
  });
  if (choca) avisos.push(`${mesa.nombre} ya tiene una reserva a menos de 90 minutos.`);
  return avisos;
}

function normalizarItem(datos) {
  const campos = {};
  const nombre = textoCorto(datos.nombre, 80);
  if (nombre.length < 2) campos.nombre = "Escribe el nombre del ítem.";
  if (!CATEGORIAS_INV.includes(datos.categoria)) campos.categoria = "Elige una categoría.";
  if (!UNIDADES.includes(datos.unidad)) campos.unidad = "Elige una unidad.";
  const stock = decimalStock(datos.stock);
  if (stock == null) campos.stock = "El stock debe ser un número mayor o igual a 0.";
  const minimo = decimalStock(datos.minimo);
  if (minimo == null) campos.minimo = "El mínimo debe ser un número mayor o igual a 0.";
  const costo = entero(datos.costo, { min: 0, max: 50_000_000 });
  if (costo == null) campos.costo = "El costo debe ser un entero en pesos, sin decimales.";
  const vence = String(datos.vence || "");
  if (vence && !fechaValida(vence)) campos.vence = "La fecha de vencimiento no es válida.";
  if (Object.keys(campos).length) return fallo("Revisa los campos marcados.", campos);
  return {
    ok: true,
    item: {
      id: datos.id || uid("inv"),
      nombre,
      categoria: datos.categoria,
      unidad: datos.unidad,
      stock,
      minimo,
      costo,
      proveedor: textoCorto(datos.proveedor, 80),
      vence,
    },
  };
}

function signoDe(datos) {
  if (datos.tipo === "salida" || datos.tipo === "merma") return -1;
  if (datos.tipo === "ajuste" && (datos.signo === -1 || datos.direccion === "restar")) return -1;
  return 1;
}

function movimientoDe(item, tipo, cantidad, signo, nota) {
  return {
    id: uid("mov"),
    itemId: item.id,
    itemNombre: item.nombre,
    unidad: item.unidad,
    tipo,
    cantidad,
    signo,
    nota,
    en: ahoraISO(),
  };
}

function textoCorto(valor, max) {
  return String(valor ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function clonar(valor) {
  return JSON.parse(JSON.stringify(valor));
}

function reemplazarPedido(copia) {
  const indice = estado.pedidos.findIndex((p) => p.id === copia.id);
  if (indice >= 0) estado.pedidos[indice] = copia;
  else estado.pedidos.push(copia);
}

function reemplazarReserva(copia) {
  const indice = estado.reservas.findIndex((r) => r.id === copia.id);
  if (indice >= 0) estado.reservas[indice] = copia;
  else estado.reservas.push(copia);
}

function reemplazarMesa(copia) {
  const indice = estado.mesas.findIndex((m) => m.id === copia.id);
  if (indice >= 0) estado.mesas[indice] = copia;
}

function prepararDeshacer(aplicar) {
  return { token: uid("undo"), aplicar, hasta: Date.now() + 6000 };
}

function mutar(accion) {
  deshacer = accion || null;
  guardar();
  notificar();
}

function notificar() {
  for (const fn of oyentes) fn(estado);
}

function exito(dato, accion) {
  if (!accion) return { ok: true, dato };
  const token = typeof accion === "string" ? accion : accion.token;
  return { ok: true, dato, deshacer: token };
}

function fallo(error, campos) {
  return campos ? { ok: false, error, campos } : { ok: false, error };
}

function guardar() {
  if (memoria) return false;
  const disco = almacenamiento();
  if (!disco) {
    memoria = true;
    aviso = aviso || "No se pudo guardar en este navegador. Los cambios quedan en esta pestaña.";
    return false;
  }
  try {
    disco.setItem(CLAVE, JSON.stringify(estado));
    return true;
  } catch {
    memoria = true;
    aviso = aviso || "No se pudo guardar en este navegador. Los cambios quedan en esta pestaña.";
    return false;
  }
}

function leerDisco() {
  const disco = almacenamiento();
  if (!disco) {
    return {
      estado: null,
      memoria: true,
      corrupto: false,
      aviso: "Este navegador no dejó usar el almacenamiento. Los cambios se quedan en esta pestaña.",
    };
  }
  let crudo = null;
  try {
    crudo = disco.getItem(CLAVE);
  } catch {
    return {
      estado: null,
      memoria: true,
      corrupto: false,
      aviso: "No pudimos leer el almacenamiento de este navegador.",
    };
  }
  if (crudo == null) return { estado: null, memoria: false, corrupto: false, aviso: null };
  try {
    const dato = JSON.parse(crudo);
    if (!validarEstado(dato)) {
      return {
        estado: null,
        memoria: true,
        corrupto: true,
        aviso: "No pudimos leer los datos guardados en este navegador. Mostramos el ejemplo en esta pestaña.",
      };
    }
    return { estado: dato, memoria: false, corrupto: false, aviso: null };
  } catch {
    return {
      estado: null,
      memoria: true,
      corrupto: true,
      aviso: "No pudimos leer los datos guardados en este navegador. Mostramos el ejemplo en esta pestaña.",
    };
  }
}

function almacenamiento() {
  try {
    if (typeof localStorage === "undefined") return null;
    const prueba = "__casalumbre_probe__";
    localStorage.setItem(prueba, "1");
    localStorage.removeItem(prueba);
    return localStorage;
  } catch {
    return null;
  }
}

function escucharOtrasPestanas() {
  if (typeof window === "undefined" || escucharOtrasPestanas.listo) return;
  escucharOtrasPestanas.listo = true;
  window.addEventListener("storage", (evento) => {
    if (evento.key !== CLAVE) return;
    const leido = leerDisco();
    if (!leido.estado) {
      aviso = "La otra pestaña guardó datos que no pudimos leer.";
      notificar();
      return;
    }
    estado = leido.estado;
    memoria = false;
    deshacer = null;
    notificar();
  });
}

function validarEstado(dato) {
  if (!dato || dato.version !== 1) return false;
  const listas = ["inventario", "movimientos", "platos", "pedidos", "mesas", "reservas"];
  if (listas.some((clave) => !Array.isArray(dato[clave]))) return false;
  if (!idsUnicos(dato.inventario) || !dato.inventario.every(itemValido)) return false;
  if (!idsUnicos(dato.movimientos) || !dato.movimientos.every(movimientoValido)) return false;
  if (!idsUnicos(dato.platos) || !dato.platos.every(platoValido)) return false;
  if (!idsUnicos(dato.pedidos) || !dato.pedidos.every(pedidoValido)) return false;
  if (!idsUnicos(dato.mesas) || !dato.mesas.every(mesaValida)) return false;
  if (!idsUnicos(dato.reservas) || !dato.reservas.every(reservaValida)) return false;
  return true;
}

function idsUnicos(lista) {
  const ids = lista.map((item) => item?.id);
  return ids.every((id) => typeof id === "string" && id.length > 0 && id.length < 80)
    && new Set(ids).size === ids.length;
}

function itemValido(item) {
  return texto(item.nombre) && CATEGORIAS_INV.includes(item.categoria) && UNIDADES.includes(item.unidad)
    && num(item.stock) && item.stock >= 0 && num(item.minimo) && item.minimo >= 0
    && num(item.costo) && item.costo >= 0 && texto(item.proveedor)
    && texto(item.vence) && (item.vence === "" || fechaValida(item.vence));
}

function movimientoValido(mov) {
  return texto(mov.itemId) && texto(mov.itemNombre) && UNIDADES.includes(mov.unidad)
    && TIPOS_MOVIMIENTO.includes(mov.tipo) && num(mov.cantidad) && mov.cantidad > 0
    && (mov.signo === 1 || mov.signo === -1) && texto(mov.nota) && texto(mov.en);
}

function platoValido(plato) {
  return texto(plato.nombre) && ["entradas", "brasa", "postres", "bebidas"].includes(plato.categoria)
    && num(plato.precio) && plato.precio >= 0 && typeof plato.activo === "boolean";
}

function pedidoValido(pedido) {
  return Number.isInteger(pedido.numero) && (pedido.mesaId == null || texto(pedido.mesaId))
    && (pedido.tipo === "mesa" || pedido.tipo === "llevar") && texto(pedido.cliente)
    && Array.isArray(pedido.lineas) && pedido.lineas.every(lineaValida)
    && ESTADOS_PEDIDO.includes(pedido.estado) && texto(pedido.nota)
    && texto(pedido.creadoEn) && texto(pedido.actualizadoEn);
}

function lineaValida(linea) {
  return texto(linea.platoId) && texto(linea.nombre) && num(linea.precio)
    && Number.isInteger(linea.cantidad) && linea.cantidad >= 1 && texto(linea.nota);
}

function mesaValida(mesa) {
  return texto(mesa.nombre) && num(mesa.capacidad) && (mesa.forma === "redonda" || mesa.forma === "cuadrada")
    && ESTADOS_MESA.includes(mesa.estado) && (mesa.abiertaEn == null || texto(mesa.abiertaEn))
    && num(mesa.comensales) && num(mesa.propinaPct) && Array.isArray(mesa.pagos) && mesa.pagos.every(pagoValido);
}

function reservaValida(reserva) {
  return texto(reserva.nombre) && texto(reserva.telefono) && num(reserva.comensales)
    && fechaValida(reserva.fecha) && horaValida(reserva.hora)
    && (reserva.mesaId == null || texto(reserva.mesaId)) && texto(reserva.nota)
    && ESTADOS_RESERVA.includes(reserva.estado)
    && (reserva.recordatorioEn == null || texto(reserva.recordatorioEn))
    && texto(reserva.creadoEn) && texto(reserva.actualizadoEn);
}

function pagoValido(pago) {
  return METODOS_PAGO.includes(pago.metodo) && num(pago.monto) && pago.monto >= 0 && texto(pago.en);
}

function texto(valor) {
  return typeof valor === "string";
}

function num(valor) {
  return typeof valor === "number" && Number.isFinite(valor);
}
