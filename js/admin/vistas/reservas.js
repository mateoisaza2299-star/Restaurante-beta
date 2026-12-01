import * as store from "../store.js";
import * as ui from "../ui.js";
import { icono } from "../iconos.js";
import {
  ETIQUETA_RESERVA,
  MOTIVOS_CANCELAR_RESERVA,
  enlaceWhatsapp,
  fechaLegible,
  formatearTelefono,
  franjaComida,
  hace,
  minutosHasta,
  normalizarTelefono,
  textoRecordatorio,
  turnosDelDia,
  ymdHoy,
  ymdOffset,
} from "../modelo.js";

let dia = ymdHoy();
let filtro = "todos";
let formulario = null;

const ESTADOS = ["pendiente", "confirmada", "completada", "no_asistio", "cancelada"];

export function esqueleto() {
  return `<p class="ceja">Libro</p><h1>Reservas</h1><div class="esqueleto-linea"></div><div class="esqueleto-bloque"></div>`;
}

export function render(estado) {
  if (!Array.isArray(estado?.reservas)) return error();
  const servicio = store.casaActual().servicio;
  const turnos = turnosDelDia(servicio, dia);
  const delDia = estado.reservas
    .filter((reserva) => reserva.fecha === dia)
    .filter((reserva) => filtro === "todos" || reserva.estado === filtro)
    .sort((a, b) => a.hora.localeCompare(b.hora));
  const cerrada = turnos.length === 0;
  return `<header class="cabecera-vista">
      <div>
        <p class="ceja">Libro</p>
        <h1>Reservas</h1>
      </div>
      <button type="button" class="btn-primario" data-accion="reserva-nueva">${icono("mas")} Nueva reserva</button>
    </header>
    <div class="dias">
      <button type="button" class="chip" data-accion="reserva-dia" data-fecha="${ui.esc(ymdHoy())}" aria-pressed="${dia === ymdHoy() ? "true" : "false"}">Hoy</button>
      <button type="button" class="chip" data-accion="reserva-dia" data-fecha="${ui.esc(ymdOffset(1))}" aria-pressed="${dia === ymdOffset(1) ? "true" : "false"}">Mañana</button>
      <div class="campo">
        <label for="fecha-reservas">Fecha</label>
        <input id="fecha-reservas" data-foco="fecha-reservas" type="date" value="${ui.esc(dia)}" data-accion="reserva-fecha">
      </div>
    </div>
    <p class="contadores">${contadores(estado.reservas.filter((reserva) => reserva.fecha === dia))}</p>
    <div class="chips" role="group" aria-label="Filtrar por estado">${chips(estado)}</div>
    ${cerrada ? `<p class="alerta" role="status">La casa está cerrada este día. El lunes no hay servicio.</p>` : ""}
    ${seccion("Almuerzo", "almuerzo", delDia, turnos, estado)}
    ${seccion("Cena", "cena", delDia, turnos, estado)}
    ${delDia.some((reserva) => franjaComida(reserva.hora, turnos) === "otra") ? seccion("Fuera de turno", "otra", delDia, turnos, estado) : ""}`;
}

export const acciones = {
  "reserva-nueva"() { abrirForm(null); },
  "reserva-editar"(el) {
    const reserva = store.obtener().reservas.find((item) => item.id === el.dataset.id);
    if (!reserva) return;
    if (reserva.estado === "completada" || reserva.estado === "no_asistio") {
      ui.toast("Las reservas completadas o de no asistió no se editan. Puedes eliminarlas.");
      return;
    }
    abrirForm(reserva);
  },
  "reserva-dia"(el) {
    dia = el.dataset.fecha;
    ui.solicitarPintado();
  },
  "reserva-fecha"(el) {
    if (el.value) dia = el.value;
    ui.solicitarPintado();
  },
  "reserva-filtro"(el) {
    filtro = el.dataset.estado;
    ui.solicitarPintado();
  },
  "reserva-recordar"(el, evento) {
    const id = el.dataset.id;
    window.setTimeout(() => {
      const resultado = store.marcarRecordatorio(id);
      if (!resultado.ok) {
        ui.toast(resultado.error);
        return;
      }
      ui.toast("Recordatorio listo. Se abrió WhatsApp.");
    }, 0);
    void evento;
  },
  "reserva-confirmar"(el) {
    ui.avisar(store.confirmarReserva(el.dataset.id), "Reserva confirmada.");
  },
  async "reserva-completar"(el) {
    const reserva = store.obtener().reservas.find((item) => item.id === el.dataset.id);
    if (!reserva) return;
    const mesa = store.obtener().mesas.find((item) => item.id === reserva.mesaId);
    const puedeAbrir = mesa && mesa.estado === "libre" && reserva.comensales <= mesa.capacidad;
    const extra = mesa && !puedeAbrir ? ` ${mesa.nombre} no está libre o no alcanza, así que no se abre sola.` : "";
    const respuesta = await ui.confirmar({
      titulo: "Marcar completada",
      mensaje: `¿Marcar la reserva de ${reserva.nombre} como completada?${extra}`,
      ok: "Marcar completada",
      casilla: puedeAbrir ? `Abrir ${mesa.nombre} con ${reserva.comensales} comensales` : null,
    });
    if (!respuesta.ok) return;
    ui.avisar(store.completarReserva(reserva.id, respuesta.casilla), "Reserva completada.", revertir);
  },
  async "reserva-ausente"(el) {
    const reserva = store.obtener().reservas.find((item) => item.id === el.dataset.id);
    if (!reserva) return;
    const respuesta = await ui.confirmar({
      titulo: "Marcar no asistió",
      mensaje: `¿Marcar que ${reserva.nombre} no asistió? La reserva de las ${reserva.hora} quedará cerrada.`,
      ok: "Marcar no asistió",
      peligro: true,
    });
    if (!respuesta.ok) return;
    ui.avisar(store.noAsistioReserva(reserva.id), "Quedó marcada como no asistió.", revertir);
  },
  async "reserva-cancelar"(el) {
    const reserva = store.obtener().reservas.find((item) => item.id === el.dataset.id);
    if (!reserva) return;
    const respuesta = await ui.confirmar({
      titulo: `Cancelar reserva de ${reserva.nombre}`,
      mensaje: "La reserva queda cancelada y libera el horario de la mesa.",
      ok: "Cancelar reserva",
      peligro: true,
      etiquetaOpciones: "Motivo",
      opciones: MOTIVOS_CANCELAR_RESERVA.map((motivo) => ({ valor: motivo, etiqueta: motivo })),
    });
    if (!respuesta.ok) return;
    ui.avisar(store.cancelarReserva(reserva.id, respuesta.valor), "Reserva cancelada.");
  },
  async "reserva-eliminar"(el) {
    const reserva = store.obtener().reservas.find((item) => item.id === el.dataset.id);
    if (!reserva) return;
    const cerrada = reserva.estado === "completada" || reserva.estado === "no_asistio";
    const respuesta = await ui.confirmar({
      titulo: `Eliminar reserva de ${reserva.nombre}`,
      mensaje: cerrada
        ? "Esta reserva ya está cerrada. ¿Quitarla del listado de ejemplo?"
        : "Se quita del libro. Puedes deshacerlo durante unos segundos.",
      ok: "Eliminar",
      peligro: true,
    });
    if (!respuesta.ok) return;
    ui.avisar(store.eliminarReserva(reserva.id), "Reserva eliminada.", revertir);
  },
  "reserva-guardar"(form) {
    guardar(form);
  },
};

function revertir(token) {
  const resultado = store.deshacerAccion(token);
  ui.toast(resultado.ok ? "Cambio deshecho." : resultado.error);
}

async function guardar(form) {
  const valor = (id) => form.querySelector(`#${CSS.escape(id)}`)?.value ?? "";
  const datos = {
    id: formulario?.id || undefined,
    nombre: valor("nombre"),
    telefono: valor("telefono"),
    comensales: valor("comensales"),
    fecha: valor("fecha"),
    hora: valor("hora"),
    mesaId: valor("mesaId"),
    nota: valor("nota"),
  };
  let resultado = store.guardarReserva(datos);
  if (resultado.requiereConfirmacion) {
    const respuesta = await ui.confirmar({
      titulo: "Revisa este aviso",
      mensaje: resultado.avisos.join(" "),
      ok: "Guardar de todos modos",
    });
    if (!respuesta.ok) return;
    resultado = store.guardarReserva(datos, { ignorarAvisos: true });
  }
  if (!resultado.ok) {
    formulario = { ...formulario, ...datos, errores: resultado.campos || { nota: resultado.error } };
    ui.ponerHtml(htmlForm());
    return;
  }
  formulario = null;
  dia = resultado.dato.fecha;
  ui.cerrar(true);
  ui.toast("Reserva guardada.");
}

function abrirForm(reserva) {
  formulario = reserva
    ? { ...reserva, telefono: formatearTelefono(reserva.telefono), errores: {} }
    : {
      id: null,
      nombre: "",
      telefono: "",
      comensales: 2,
      fecha: dia >= ymdHoy() ? dia : ymdHoy(),
      hora: "",
      mesaId: "",
      nota: "",
      errores: {},
    };
  ui.abrirHoja({
    id: "reserva",
    titulo: reserva ? "Editar reserva" : "Nueva reserva",
    html: htmlForm(),
  });
}

function htmlForm() {
  const errores = formulario.errores || {};
  const servicio = store.casaActual().servicio;
  const turnos = turnosDelDia(servicio, formulario.fecha || ymdHoy());
  const ayudaHora = turnos.length
    ? `Turnos de ese día: ${turnos.map((turno) => turno.join("–")).join(" y ")}.`
    : "Ese día la casa está cerrada.";
  const mesas = store.obtener().mesas.map((mesa) => ({
    valor: mesa.id,
    etiqueta: `${mesa.nombre} · ${mesa.capacidad} puestos`,
  }));
  return `${ui.resumenErrores(errores)}
    <form id="form-reserva" data-accion="reserva-guardar">
      ${ui.campo({ id: "nombre", etiqueta: "Nombre", valor: formulario.nombre, error: errores.nombre || "", extra: 'autocomplete="name" required maxlength="80" data-autofoco="true"' })}
      ${ui.campo({ id: "telefono", etiqueta: "Celular", tipo: "tel", valor: formulario.telefono, error: errores.telefono || "", ayuda: "10 dígitos, empieza por 3. Ejemplo: 300 000 0001.", extra: 'autocomplete="tel" inputmode="tel" required' })}
      ${ui.campo({ id: "comensales", etiqueta: "Comensales", tipo: "number", valor: formulario.comensales, error: errores.comensales || "", extra: 'inputmode="numeric" min="1" max="20" required' })}
      ${ui.campo({ id: "fecha", etiqueta: "Fecha", tipo: "date", valor: formulario.fecha, error: errores.fecha || "", extra: `min="${ymdHoy()}" required` })}
      ${ui.campo({ id: "hora", etiqueta: "Hora", tipo: "time", valor: formulario.hora, error: errores.hora || "", ayuda: ayudaHora, extra: "required" })}
      ${ui.selector({
        id: "mesaId",
        etiqueta: "Mesa sugerida",
        valor: formulario.mesaId || "",
        error: errores.mesaId || "",
        opciones: [{ valor: "", etiqueta: "Sin mesa sugerida" }, ...mesas],
      })}
      ${ui.area({ id: "nota", etiqueta: "Nota", valor: formulario.nota || "", error: errores.nota || "", extra: 'maxlength="180"' })}
      <button type="submit" class="btn-primario">Guardar reserva</button>
    </form>`;
}

function seccion(titulo, franja, reservas, turnos, estado) {
  if (franja === "cena" && turnos.length < 2) {
    return `<section><h2>${titulo}</h2><p class="vacio-mini">Este día no hay turno de cena.</p></section>`;
  }
  const items = reservas.filter((reserva) => franjaComida(reserva.hora, turnos) === franja);
  const cuerpo = items.length
    ? `<ul class="lista-reservas">${items.map((reserva) => tarjeta(reserva, estado)).join("")}</ul>`
    : `<p class="vacio-mini">No hay reservas de ${titulo.toLowerCase()} para esta fecha.</p>`;
  return `<section><h2>${titulo}</h2>${cuerpo}</section>`;
}

function tarjeta(reserva, estado) {
  const mesa = estado.mesas.find((item) => item.id === reserva.mesaId);
  const falta = minutosHasta(reserva.fecha, reserva.hora);
  const puedeAusente = falta != null && falta <= 15 && ["pendiente", "confirmada"].includes(reserva.estado);
  const abierta = reserva.estado === "pendiente" || reserva.estado === "confirmada";
  const tel = normalizarTelefono(reserva.telefono);
  const casa = store.casaActual();
  const texto = textoRecordatorio({
    nombre: reserva.nombre,
    restaurante: casa.nombre,
    fecha: fechaLegible(reserva.fecha),
    hora: reserva.hora,
    comensales: reserva.comensales,
  });
  const recordar = tel && abierta
    ? `<a class="btn-texto" data-accion="reserva-recordar" data-id="${ui.esc(reserva.id)}" href="${ui.esc(enlaceWhatsapp(tel, texto))}" target="_blank" rel="noopener noreferrer">${icono("chat")} Recordar por WhatsApp</a>`
    : `<button type="button" disabled>${icono("chat")} Recordar por WhatsApp</button>
       <span class="ayuda">${tel ? "La reserva ya está cerrada." : "El teléfono no sirve para WhatsApp."}</span>`;
  const ausente = abierta
    ? (puedeAusente
      ? `<button type="button" data-accion="reserva-ausente" data-id="${ui.esc(reserva.id)}">No asistió</button>`
      : `<button type="button" disabled>No asistió</button><span class="ayuda">Se habilita cuando falten 15 minutos o la hora ya pasó.</span>`)
    : "";
  return `<li class="reserva">
    <header>
      <p><strong>${ui.esc(reserva.hora)}</strong> ${ui.esc(reserva.nombre)}</p>
      ${ui.insignia(reserva.estado, ETIQUETA_RESERVA[reserva.estado], iconoReserva(reserva.estado)).raw}
    </header>
    <p>${reserva.comensales} ${reserva.comensales === 1 ? "persona" : "personas"} · ${ui.esc(formatearTelefono(reserva.telefono))}${mesa ? ` · ${ui.esc(mesa.nombre)}` : ""}</p>
    ${reserva.nota ? `<p class="nota-linea">${ui.esc(reserva.nota)}</p>` : ""}
    ${reserva.motivoCancelacion ? `<p class="nota-linea">Motivo: ${ui.esc(reserva.motivoCancelacion)}</p>` : ""}
    ${reserva.recordatorioEn ? `<p class="nota-linea">Recordatorio enviado ${ui.esc(hace(reserva.recordatorioEn))}.</p>` : ""}
    <div class="ticket-acciones">
      ${recordar}
      ${reserva.estado === "pendiente" ? `<button type="button" class="btn-primario" data-accion="reserva-confirmar" data-id="${ui.esc(reserva.id)}">Confirmar</button>` : ""}
      ${abierta ? `<button type="button" data-accion="reserva-completar" data-id="${ui.esc(reserva.id)}">Marcar completada</button>` : ""}
      ${ausente}
      ${abierta ? `<button type="button" data-accion="reserva-cancelar" data-id="${ui.esc(reserva.id)}">Cancelar</button>` : ""}
      ${reserva.estado === "completada" || reserva.estado === "no_asistio"
        ? `<button type="button" disabled>Editar</button><span class="ayuda">Las reservas cerradas no se editan.</span>`
        : `<button type="button" data-accion="reserva-editar" data-id="${ui.esc(reserva.id)}">Editar</button>`}
      <button type="button" class="btn-peligro-texto" data-accion="reserva-eliminar" data-id="${ui.esc(reserva.id)}">Eliminar</button>
    </div>
  </li>`;
}

function chips(estado) {
  const delDia = estado.reservas.filter((reserva) => reserva.fecha === dia);
  const opciones = [{ id: "todos", etiqueta: "Todas", n: delDia.length }, ...ESTADOS.map((id) => ({
    id,
    etiqueta: ETIQUETA_RESERVA[id],
    n: delDia.filter((reserva) => reserva.estado === id).length,
  }))];
  return opciones.map((op) => (
    `<button type="button" class="chip" data-foco="reserva-${op.id}" data-accion="reserva-filtro" data-estado="${op.id}" aria-pressed="${filtro === op.id ? "true" : "false"}">${ui.esc(op.etiqueta)} <span class="num">${op.n}</span></button>`
  )).join("");
}

function contadores(reservas) {
  if (!reservas.length) return "No hay reservas en esta fecha.";
  return ESTADOS.map((estado) => {
    const n = reservas.filter((reserva) => reserva.estado === estado).length;
    return n ? `${n} ${ETIQUETA_RESERVA[estado].toLowerCase()}` : "";
  }).filter(Boolean).join(" · ");
}

function iconoReserva(estado) {
  return {
    pendiente: "reloj",
    confirmada: "cheque",
    completada: "cheque",
    no_asistio: "alerta",
    cancelada: "cerrar",
  }[estado] || "alerta";
}

function error() {
  return `<h1>Reservas</h1><p class="alerta" role="alert">No se pudieron leer las reservas.</p><button type="button" data-accion="reiniciar">Restablecer datos de ejemplo</button>`;
}
