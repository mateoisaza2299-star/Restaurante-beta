/**
 * Helpers puros del panel. No leen el DOM ni localStorage.
 * Fechas en America/Bogota. Colombia no usa horario de verano (UTC−5).
 */

export const ZONA = "America/Bogota";

export const SERVICIO_RESPALDO = {
  0: [["12:00", "16:00"]],
  1: [],
  2: [["12:00", "15:00"], ["18:30", "22:30"]],
  3: [["12:00", "15:00"], ["18:30", "22:30"]],
  4: [["12:00", "15:00"], ["18:30", "22:30"]],
  5: [["12:00", "15:30"], ["18:30", "23:30"]],
  6: [["12:00", "15:30"], ["18:30", "23:30"]],
};

export const CATEGORIAS_INV = [
  "Carnes y pescados",
  "Huerta",
  "Lácteos y quesos",
  "Despensa",
  "Bebidas",
  "Desechables y aseo",
];

export const UNIDADES = ["kg", "g", "unidad", "atado", "L", "ml", "botella", "paquete"];

export const CATEGORIAS_PLATO = [
  ["entradas", "Entradas"],
  ["brasa", "Brasa y horno"],
  ["postres", "Postres"],
  ["bebidas", "Bebidas"],
];

export const ESTADOS_PEDIDO = ["pendiente", "en_cocina", "listo", "entregado", "cancelado"];
export const ESTADOS_MESA = ["libre", "ocupada", "cuenta"];
export const ESTADOS_RESERVA = ["pendiente", "confirmada", "completada", "no_asistio", "cancelada"];
export const TIPOS_MOVIMIENTO = ["entrada", "salida", "merma", "ajuste"];
export const METODOS_PAGO = ["efectivo", "tarjeta", "transferencia"];

export const MOTIVOS_CANCELAR_PEDIDO = [
  "El cliente desistió",
  "Demora en cocina",
  "Producto agotado",
  "Error al tomar el pedido",
  "Otro",
];

export const MOTIVOS_ANULAR_PEDIDO = [
  "Cobro duplicado",
  "Pedido de prueba",
  "Error de registro",
  "El cliente no lo recibió",
];

export const MOTIVOS_CANCELAR_RESERVA = [
  "El cliente canceló",
  "No hubo mesa",
  "Error de agenda",
  "Otro",
];

export const ETIQUETA_STOCK = {
  ok: "Bien",
  low: "Pocas",
  out: "Se acabó",
  soon: "Por vencer",
};

export const ETIQUETA_PEDIDO = {
  pendiente: "Pendiente",
  en_cocina: "En cocina",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const ETIQUETA_MESA = {
  libre: "Libre",
  ocupada: "Ocupada",
  cuenta: "Cuenta pedida",
};

export const ETIQUETA_RESERVA = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  completada: "Completada",
  no_asistio: "No asistió",
  cancelada: "Cancelada",
};

export const ETIQUETA_METODO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
};

export const ETIQUETA_MOVIMIENTO = {
  entrada: "Entrada",
  salida: "Salida",
  merma: "Merma",
  ajuste: "Ajuste",
};

const moneyFmt = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function money(n) {
  const v = Number.isFinite(Number(n)) ? Math.round(Number(n)) : 0;
  return moneyFmt.format(v);
}

export function redondear(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.round((v + Number.EPSILON) * 10) / 10;
}

export function uid(prefijo) {
  const tiempo = Date.now().toString(36);
  const aleatorio = Math.random().toString(36).slice(2, 8);
  return `${prefijo}_${tiempo}${aleatorio}`;
}

export function partesBogota(fecha = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map = {};
  for (const parte of fmt.formatToParts(fecha)) map[parte.type] = parte.value;
  if (map.hour === "24") map.hour = "00";
  return map;
}

export function ahoraBogota() {
  return partesBogota(new Date());
}

export function ymdDePartes(p) {
  return `${p.year}-${p.month}-${p.day}`;
}

export function ymdHoy() {
  return ymdDePartes(partesBogota(new Date()));
}

export function ymdOffset(n) {
  const p = partesBogota(new Date());
  const utc = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day) + n));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ymdDe(iso) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  return ymdDePartes(partesBogota(fecha));
}

export function horaDe(iso) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  const p = partesBogota(fecha);
  return `${p.hour}:${p.minute}`;
}

export function ahoraISO() {
  const p = partesBogota(new Date());
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}-05:00`;
}

export function isoEn(ymd, hora, segundos = "00") {
  return `${ymd}T${hora}:${segundos}-05:00`;
}

export function isoHaceMinutos(minutos) {
  return ahoraISODesde(new Date(Date.now() - minutos * 60000));
}

function ahoraISODesde(fecha) {
  const p = partesBogota(fecha);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}-05:00`;
}

export function diaSemana(ymd) {
  const [y, m, d] = String(ymd).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 17, 0, 0)).getUTCDay();
}

export function fechaValida(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function horaValida(h) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h));
}

export function aMinutos(hora) {
  const [h, m] = String(hora).split(":").map(Number);
  return h * 60 + m;
}

export function minutosAHora(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function minutosAhora() {
  const p = partesBogota(new Date());
  return Number(p.hour) * 60 + Number(p.minute);
}

export function minutosDesde(iso) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return 0;
  return Math.round((Date.now() - t) / 60000);
}

export function minutosHasta(ymd, hora) {
  if (!fechaValida(ymd) || !horaValida(hora)) return null;
  const objetivo = new Date(`${ymd}T${hora}:00-05:00`).getTime();
  return Math.round((objetivo - Date.now()) / 60000);
}

export function fechaLegible(ymd) {
  if (!fechaValida(ymd)) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 17, 0, 0));
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: ZONA,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(dt);
}

export function fechaCorta(ymd) {
  if (!fechaValida(ymd)) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 17, 0, 0));
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: ZONA,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(dt);
}

export function fechaLargaHoy() {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: ZONA,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

export function hace(iso) {
  if (!iso) return "";
  const min = minutosDesde(iso);
  if (min < 1) return "hace un momento";
  if (min < 60) return min === 1 ? "hace 1 min" : `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return h === 1 ? "hace 1 h" : `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? "hace 1 día" : `hace ${d} días`;
}

export function duracion(iso) {
  if (!iso) return "";
  const min = Math.max(0, minutosDesde(iso));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

export function normalizarTelefono(txt) {
  const digitos = String(txt ?? "").replace(/\D/g, "");
  if (digitos.length === 10 && digitos.startsWith("3")) return `57${digitos}`;
  if (digitos.length === 12 && digitos.startsWith("573")) return digitos;
  return null;
}

export function formatearTelefono(tel) {
  const d = normalizarTelefono(tel);
  if (!d) return String(tel ?? "");
  const local = d.slice(2);
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

export function enlaceWhatsapp(tel, texto) {
  const digitos = String(tel ?? "").replace(/\D/g, "");
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`;
}

export function textoRecordatorio({ nombre, restaurante, fecha, hora, comensales }) {
  const personas = Number(comensales) === 1 ? "1 persona" : `${comensales} personas`;
  return `Hola ${nombre}, te escribimos de ${restaurante} para confirmar tu reserva del ${fecha} a las ${hora}, para ${personas}. ¿Nos confirmas, por favor?`;
}

export function pasoUnidad(unidad) {
  if (unidad === "kg" || unidad === "L") return 0.5;
  if (unidad === "g" || unidad === "ml") return 100;
  return 1;
}

export function estadoStock(item, hoy = ymdHoy()) {
  const stock = Number(item?.stock);
  if (!Number.isFinite(stock) || stock <= 0) return "out";
  if (item.vence && fechaValida(item.vence) && item.vence <= ymdMas(hoy, 7)) return "soon";
  if (stock <= Number(item.minimo)) return "low";
  return "ok";
}

function ymdMas(ymd, dias) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dias));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function leerCasa() {
  let fuente = null;
  if (typeof RESTAURANTE !== "undefined" && RESTAURANTE && typeof RESTAURANTE === "object") {
    fuente = RESTAURANTE;
  }
  const nombre = textoLimpio(fuente?.nombre) || "Casa Lumbre";
  const whatsapp = normalizarTelefono(fuente?.whatsapp || "") || "573103218845";
  const servicio = servicioValido(fuente?.servicio) ? fuente.servicio : SERVICIO_RESPALDO;
  return { nombre, whatsapp, servicio };
}

function textoLimpio(v) {
  return typeof v === "string" ? v.trim() : "";
}

function servicioValido(servicio) {
  if (!servicio || typeof servicio !== "object") return false;
  for (let dia = 0; dia <= 6; dia += 1) {
    const turnos = servicio[dia];
    if (!Array.isArray(turnos)) return false;
    for (const turno of turnos) {
      if (!Array.isArray(turno) || turno.length < 2) return false;
      if (!horaValida(turno[0]) || !horaValida(turno[1])) return false;
    }
  }
  return true;
}

export function turnosDelDia(servicio, ymd) {
  if (!fechaValida(ymd)) return [];
  const turnos = servicio?.[diaSemana(ymd)];
  return Array.isArray(turnos) ? turnos : [];
}

export function horaEnServicio(hora, turnos) {
  if (!horaValida(hora)) return false;
  const m = aMinutos(hora);
  return (turnos || []).some(([abre, cierra]) => m >= aMinutos(abre) && m <= aMinutos(cierra));
}

export function franjaComida(hora, turnos) {
  if (!horaValida(hora) || !turnos?.length) return "otra";
  const m = aMinutos(hora);
  if (turnos[0] && m >= aMinutos(turnos[0][0]) && m <= aMinutos(turnos[0][1])) return "almuerzo";
  if (turnos[1] && m >= aMinutos(turnos[1][0]) && m <= aMinutos(turnos[1][1])) return "cena";
  return m < 17 * 60 ? "almuerzo" : "cena";
}

export function entero(n, { min = 0, max = 1_000_000_000 } = {}) {
  if (typeof n === "string") {
    const s = n.trim();
    if (!/^-?\d+$/.test(s)) return null;
    n = Number(s);
  }
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

export function decimalStock(txt) {
  const s = String(txt ?? "").trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return null;
  return redondear(n);
}

export function lineasTotal(pedido) {
  return (pedido?.lineas || []).reduce((suma, linea) => {
    const precio = Math.round(Number(linea.precio) || 0);
    const cantidad = Math.round(Number(linea.cantidad) || 0);
    return suma + precio * cantidad;
  }, 0);
}

export function pedidosDeCuenta(mesa, pedidos) {
  if (!mesa || mesa.estado === "libre" || !mesa.abiertaEn) return [];
  return (pedidos || []).filter((p) => (
    p.mesaId === mesa.id
    && p.estado !== "cancelado"
    && !p.pagado
    && p.creadoEn >= mesa.abiertaEn
  ));
}

export function resumenCuenta(mesa, pedidos) {
  const abiertos = pedidosDeCuenta(mesa, pedidos);
  const subtotal = abiertos.reduce((s, p) => s + lineasTotal(p), 0);
  const pct = Number.isFinite(Number(mesa?.propinaPct)) ? Math.round(Number(mesa.propinaPct)) : 0;
  const propina = Math.round(subtotal * pct / 100);
  const total = subtotal + propina;
  const pagado = (mesa?.pagos || []).reduce((s, p) => s + Math.round(Number(p.monto) || 0), 0);
  return { abiertos, subtotal, propina, total, pagado, saldo: total - pagado, pct };
}

export function dividirCuenta(total, n) {
  const partes = Math.max(1, Math.round(Number(n) || 1));
  const base = Math.floor(total / partes);
  const residuo = total - base * partes;
  return Array.from({ length: partes }, (_, i) => (i === partes - 1 ? base + residuo : base));
}

export function numeroPedido(n) {
  return `#${String(n || 0).padStart(3, "0")}`;
}

export function sugeridoCompra(item) {
  const objetivo = redondear(Number(item.minimo) * 2);
  const falta = redondear(Math.max(0, objetivo - Number(item.stock)));
  return { objetivo, falta };
}

export function ventasPorDia(pedidos, dias = 7) {
  const series = [];
  for (let i = dias - 1; i >= 0; i -= 1) {
    const ymd = ymdOffset(-i);
    const valor = (pedidos || [])
      .filter((p) => p.estado === "entregado" && ymdDe(p.creadoEn) === ymd)
      .reduce((s, p) => s + lineasTotal(p), 0);
    series.push({ ymd, etiqueta: fechaCorta(ymd), valor });
  }
  return series;
}

export function ventasPorFranja(pedidos, hoy = ymdHoy()) {
  const franjas = [
    { etiqueta: "0–12", desde: 0, hasta: 12 },
    { etiqueta: "12–15", desde: 12, hasta: 15 },
    { etiqueta: "15–18", desde: 15, hasta: 18 },
    { etiqueta: "18–21", desde: 18, hasta: 21 },
    { etiqueta: "21–24", desde: 21, hasta: 24 },
  ];
  return franjas.map((franja) => {
    const valor = (pedidos || [])
      .filter((p) => p.estado === "entregado" && ymdDe(p.actualizadoEn || p.creadoEn) === hoy)
      .filter((p) => {
        const hora = Number(horaDe(p.actualizadoEn || p.creadoEn).slice(0, 2));
        return hora >= franja.desde && hora < franja.hasta;
      })
      .reduce((s, p) => s + lineasTotal(p), 0);
    return { etiqueta: franja.etiqueta, valor };
  });
}

export function platosMasVendidos(pedidos, limite = 5) {
  const desde = ymdOffset(-6);
  const mapa = new Map();
  for (const pedido of pedidos || []) {
    if (pedido.estado !== "entregado" || ymdDe(pedido.creadoEn) < desde) continue;
    for (const linea of pedido.lineas || []) {
      const previo = mapa.get(linea.nombre) || { nombre: linea.nombre, cantidad: 0, total: 0 };
      previo.cantidad += Number(linea.cantidad) || 0;
      previo.total += (Number(linea.precio) || 0) * (Number(linea.cantidad) || 0);
      mapa.set(linea.nombre, previo);
    }
  }
  return [...mapa.values()]
    .sort((a, b) => b.cantidad - a.cantidad || b.total - a.total)
    .slice(0, limite);
}

export function cobrosPorMetodo(estado) {
  const totales = { efectivo: 0, tarjeta: 0, transferencia: 0 };
  const lista = [];
  for (const pedido of estado?.pedidos || []) {
    if (pedido.pagado && Array.isArray(pedido.cierrePagos)) lista.push(...pedido.cierrePagos);
  }
  for (const mesa of estado?.mesas || []) {
    if (mesa.estado !== "libre" && Array.isArray(mesa.pagos)) lista.push(...mesa.pagos);
  }
  for (const pago of lista) {
    if (Object.prototype.hasOwnProperty.call(totales, pago.metodo)) {
      totales[pago.metodo] += Math.round(Number(pago.monto) || 0);
    }
  }
  return totales;
}

export function metricas(estado, hoy = ymdHoy()) {
  const entregadosHoy = (estado.pedidos || []).filter((p) => p.estado === "entregado" && ymdDe(p.creadoEn) === hoy);
  const ventas = entregadosHoy.reduce((s, p) => s + lineasTotal(p), 0);
  const abiertos = (estado.pedidos || []).filter((p) => ["pendiente", "en_cocina", "listo"].includes(p.estado)).length;
  const mesasOcupadas = (estado.mesas || []).filter((m) => m.estado === "ocupada" || m.estado === "cuenta").length;
  const reservasHoy = (estado.reservas || []).filter((r) => (
    r.fecha === hoy && (r.estado === "pendiente" || r.estado === "confirmada")
  )).length;
  const desde = ymdOffset(-30);
  const base = (estado.reservas || []).filter((r) => (
    r.fecha >= desde && r.fecha <= hoy && (r.estado === "completada" || r.estado === "no_asistio")
  ));
  const ausencias = base.filter((r) => r.estado === "no_asistio").length;
  const alertaStock = (estado.inventario || []).filter((it) => ["low", "out", "soon"].includes(estadoStock(it, hoy))).length;
  return {
    ventas,
    ticket: entregadosHoy.length ? Math.round(ventas / entregadosHoy.length) : null,
    entregadosHoy: entregadosHoy.length,
    abiertos,
    mesasOcupadas,
    mesasTotal: (estado.mesas || []).length,
    reservasHoy,
    tasa: base.length ? ausencias / base.length : null,
    ausencias,
    baseAsistencia: base.length,
    alertaStock,
  };
}

export function atencionAhora(estado, hoy = ymdHoy()) {
  const items = [];
  for (const reserva of estado.reservas || []) {
    if (reserva.fecha === hoy && reserva.estado === "pendiente") {
      items.push({
        href: "#reservas",
        titulo: `${reserva.nombre} sin confirmar`,
        detalle: `Hoy ${reserva.hora} · ${reserva.comensales} personas`,
      });
    }
  }
  for (const pedido of estado.pedidos || []) {
    if (pedido.estado === "en_cocina" && minutosDesde(pedido.actualizadoEn) > 25) {
      const mesa = (estado.mesas || []).find((m) => m.id === pedido.mesaId);
      items.push({
        href: "#pedidos",
        titulo: `Pedido ${numeroPedido(pedido.numero)} en cocina`,
        detalle: `${mesa ? mesa.nombre : "Para llevar"} · lleva ${duracion(pedido.actualizadoEn)}`,
      });
    }
  }
  for (const mesa of estado.mesas || []) {
    if (mesa.estado === "cuenta") {
      const cuenta = resumenCuenta(mesa, estado.pedidos);
      items.push({
        href: "#mesas",
        titulo: `${mesa.nombre} pidió la cuenta`,
        detalle: `Saldo ${money(cuenta.saldo)}`,
      });
    }
  }
  for (const item of estado.inventario || []) {
    if (estadoStock(item, hoy) === "out") {
      items.push({
        href: "#inventario",
        titulo: `Se acabó ${item.nombre}`,
        detalle: "Entra a inventario para registrar una compra de ejemplo.",
      });
    }
  }
  return items.slice(0, 8);
}
