/**
 * Datos de ejemplo, relativos a hoy en Bogotá.
 * Nombres y teléfonos son ficticios. Los precios solo viven aquí.
 */

import {
  CATEGORIAS_PLATO,
  ahoraISO,
  fechaValida,
  horaEnServicio,
  isoEn,
  isoHaceMinutos,
  minutosAhora,
  redondear,
  turnosDelDia,
  ymdOffset,
  aMinutos,
  minutosAHora,
} from "./modelo.js";

const CARTA = [
  ["pla_tartar", "entradas", "Tartar de atún del Pacífico", 42000],
  ["pla_burrata", "entradas", "Burrata con tomate de árbol", 38000],
  ["pla_yuca", "entradas", "Croquetas de yuca", 24000],
  ["pla_ceviche", "entradas", "Ceviche de camarón", 36000],
  ["pla_pulpo", "brasa", "Pulpo a la brasa", 62000],
  ["pla_costilla", "brasa", "Costilla corta glaseada", 68000],
  ["pla_pescado", "brasa", "Pescado del día", 54000],
  ["pla_risotto", "brasa", "Risotto de maíz", 42000],
  ["pla_volcan", "postres", "Volcán de chocolate", 22000],
  ["pla_leches", "postres", "Tres leches de coco", 18000],
  ["pla_flan", "postres", "Flan de arequipe", 16000],
  ["pla_limonada", "bebidas", "Limonada de hierbabuena", 9000],
  ["pla_lulo", "bebidas", "Jugo de lulo", 8000],
  ["pla_maracuya", "bebidas", "Maracuyá y ginebra", 28000],
  ["pla_vino", "bebidas", "Copa de vino de la casa", 26000],
  ["pla_cafe", "bebidas", "Café de origen", 7000],
];

function platos() {
  return CARTA.map(([id, categoria, nombre, precio]) => ({
    id,
    nombre,
    categoria,
    precio,
    activo: true,
  }));
}

function porId() {
  return new Map(CARTA.map(([id, categoria, nombre, precio]) => [id, { id, categoria, nombre, precio }]));
}

const PROVEEDORES = {
  mar: "Ejemplo · Pesquera del Pacífico",
  huerta: "Ejemplo · Huerta del Oriente",
  queso: "Ejemplo · Quesos de Boyacá",
  despensa: "Ejemplo · Despensa",
  aseo: "Ejemplo · Aseo",
};

export function crearSemilla(casa) {
  const carta = porId();
  const inventario = definirInventario();
  const movimientos = definirMovimientos(inventario);
  aplicarStock(inventario, movimientos);
  const mesas = definirMesas();
  const pedidos = definirPedidos(carta, mesas);
  numerar(pedidos);
  const reservas = definirReservas(casa);
  return {
    version: 1,
    inventario,
    movimientos,
    platos: platos(),
    pedidos,
    mesas,
    reservas,
  };
}

function definirInventario() {
  const base = [
    ["inv_pulpo", "Pulpo", "Carnes y pescados", "kg", 2, 38000, PROVEEDORES.mar, ""],
    ["inv_costilla", "Costilla de res", "Carnes y pescados", "kg", 3, 28000, PROVEEDORES.mar, ""],
    ["inv_atun", "Atún del Pacífico", "Carnes y pescados", "kg", 2, 42000, PROVEEDORES.mar, ""],
    ["inv_camaron", "Camarón", "Carnes y pescados", "kg", 1.5, 32000, PROVEEDORES.mar, ""],
    ["inv_tomate", "Tomate de árbol", "Huerta", "kg", 1, 6000, PROVEEDORES.huerta, ymdOffset(5)],
    ["inv_yuca", "Yuca", "Huerta", "kg", 2, 2500, PROVEEDORES.huerta, ""],
    ["inv_maiz", "Maíz tierno", "Huerta", "kg", 1, 4000, PROVEEDORES.huerta, ""],
    ["inv_hierba", "Hierbabuena", "Huerta", "atado", 2, 1500, PROVEEDORES.huerta, ""],
    ["inv_paipa", "Queso paipa", "Lácteos y quesos", "kg", 1.2, 36000, PROVEEDORES.queso, ""],
    ["inv_burrata", "Burrata", "Lácteos y quesos", "unidad", 4, 7000, PROVEEDORES.queso, ymdOffset(3)],
    ["inv_panela", "Panela", "Despensa", "kg", 1, 5000, PROVEEDORES.despensa, ymdOffset(90)],
    ["inv_lulo", "Lulo", "Bebidas", "kg", 1, 4500, PROVEEDORES.huerta, ""],
    ["inv_vino", "Vino de la casa", "Bebidas", "botella", 4, 48000, PROVEEDORES.despensa, ""],
    ["inv_bolsas", "Bolsas para llevar", "Desechables y aseo", "paquete", 4, 8000, PROVEEDORES.aseo, ""],
  ];
  return base.map(([id, nombre, categoria, unidad, minimo, costo, proveedor, vence]) => ({
    id,
    nombre,
    categoria,
    unidad,
    stock: 0,
    minimo,
    costo,
    proveedor,
    vence,
  }));
}

function definirMovimientos(inventario) {
  const nombre = (id) => inventario.find((it) => it.id === id);
  const plan = [
    ["inv_pulpo", "entrada", 6, 6],
    ["inv_pulpo", "salida", 1.5, 1],
    ["inv_costilla", "entrada", 10, 6],
    ["inv_costilla", "salida", 2, 2],
    ["inv_atun", "entrada", 4, 5],
    ["inv_atun", "salida", 2, 2],
    ["inv_atun", "merma", 0.8, 0],
    ["inv_camaron", "entrada", 3, 4],
    ["inv_camaron", "salida", 2, 1],
    ["inv_camaron", "salida", 1, 0],
    ["inv_tomate", "entrada", 4, 3],
    ["inv_tomate", "salida", 1, 1],
    ["inv_yuca", "entrada", 5, 5],
    ["inv_maiz", "entrada", 3, 4],
    ["inv_maiz", "salida", 0.5, 1],
    ["inv_hierba", "entrada", 8, 3],
    ["inv_hierba", "merma", 2, 1],
    ["inv_paipa", "entrada", 2, 6],
    ["inv_paipa", "salida", 1.2, 1],
    ["inv_burrata", "entrada", 12, 4],
    ["inv_burrata", "salida", 4, 1],
    ["inv_panela", "entrada", 4, 6],
    ["inv_lulo", "entrada", 3, 2],
    ["inv_vino", "entrada", 10, 5],
    ["inv_bolsas", "entrada", 15, 3],
  ];
  return plan.map(([itemId, tipo, cantidad, dias], indice) => {
    const item = nombre(itemId);
    const signo = tipo === "entrada" ? 1 : -1;
    return {
      id: `mov_${String(indice + 1).padStart(2, "0")}`,
      itemId,
      itemNombre: item.nombre,
      unidad: item.unidad,
      tipo,
      cantidad,
      signo,
      nota: notaMovimiento(tipo),
      en: isoEn(ymdOffset(-dias), horaMovimiento(indice)),
    };
  });
}

function notaMovimiento(tipo) {
  if (tipo === "entrada") return "Ingreso de ejemplo";
  if (tipo === "merma") return "Merma de ejemplo";
  if (tipo === "salida") return "Salida a cocina de ejemplo";
  return "Ajuste de ejemplo";
}

function horaMovimiento(indice) {
  const horas = ["08:10", "09:40", "11:05", "13:20", "16:15", "18:45"];
  return horas[indice % horas.length];
}

function aplicarStock(inventario, movimientos) {
  for (const item of inventario) {
    const neto = movimientos
      .filter((m) => m.itemId === item.id)
      .reduce((s, m) => s + m.signo * m.cantidad, 0);
    item.stock = redondear(neto);
  }
}

function definirMesas() {
  const hace85 = isoHaceMinutos(85);
  const hace40 = isoHaceMinutos(40);
  const hace15 = isoHaceMinutos(15);
  const base = (id, nombre, capacidad, forma) => ({
    id,
    nombre,
    capacidad,
    forma,
    estado: "libre",
    abiertaEn: null,
    comensales: 0,
    propinaPct: 10,
    pagos: [],
  });
  const mesas = [
    base("mesa_1", "Mesa 1", 2, "redonda"),
    base("mesa_2", "Mesa 2", 2, "redonda"),
    base("mesa_3", "Mesa 3", 4, "cuadrada"),
    base("mesa_4", "Mesa 4", 4, "cuadrada"),
    base("mesa_5", "Mesa 5", 4, "cuadrada"),
    base("mesa_6", "Mesa 6", 6, "redonda"),
    base("mesa_7", "Mesa 7", 6, "redonda"),
    base("mesa_8", "Mesa 8", 8, "cuadrada"),
  ];
  ocupar(mesas, "mesa_2", "ocupada", hace40, 2);
  ocupar(mesas, "mesa_4", "ocupada", hace40, 3);
  ocupar(mesas, "mesa_5", "cuenta", hace85, 4);
  ocupar(mesas, "mesa_7", "ocupada", hace15, 5);
  const mesa5 = mesas.find((m) => m.id === "mesa_5");
  mesa5.pagos = [{ metodo: "tarjeta", monto: 50000, en: isoHaceMinutos(12) }];
  return mesas;
}

function ocupar(mesas, id, estado, abiertaEn, comensales) {
  const mesa = mesas.find((m) => m.id === id);
  mesa.estado = estado;
  mesa.abiertaEn = abiertaEn;
  mesa.comensales = comensales;
}

function definirPedidos(carta, mesas) {
  const pedidos = [
    pedido({
      id: "ped_m2",
      tipo: "mesa",
      mesaId: "mesa_2",
      cliente: "",
      lineas: [["pla_yuca", 1, ""], ["pla_limonada", 2, "Sin hielo una"]],
      estado: "pendiente",
      cuando: isoHaceMinutos(10),
      actualizado: isoHaceMinutos(10),
    }, carta),
    pedido({
      id: "ped_m4",
      tipo: "mesa",
      mesaId: "mesa_4",
      cliente: "",
      lineas: [["pla_pulpo", 1, "Poco hecho"], ["pla_risotto", 1, ""]],
      estado: "en_cocina",
      cuando: isoHaceMinutos(40),
      actualizado: isoHaceMinutos(28),
      nota: "Sale primero el pulpo",
    }, carta),
    pedido({
      id: "ped_m5",
      tipo: "mesa",
      mesaId: "mesa_5",
      cliente: "",
      lineas: [["pla_costilla", 1, ""], ["pla_vino", 1, ""]],
      estado: "entregado",
      cuando: isoHaceMinutos(80),
      actualizado: isoHaceMinutos(30),
      pagado: false,
    }, carta),
    pedido({
      id: "ped_m7",
      tipo: "mesa",
      mesaId: "mesa_7",
      cliente: "",
      lineas: [["pla_ceviche", 2, ""], ["pla_lulo", 2, ""]],
      estado: "pendiente",
      cuando: isoHaceMinutos(8),
      actualizado: isoHaceMinutos(8),
    }, carta),
    pedido({
      id: "ped_llevar",
      tipo: "llevar",
      mesaId: null,
      cliente: "Camila Ríos",
      lineas: [["pla_pescado", 1, "Para llevar el ají aparte"], ["pla_limonada", 1, ""]],
      estado: "entregado",
      cuando: isoHaceMinutos(180),
      actualizado: isoHaceMinutos(150),
      pagado: true,
      metodo: "efectivo",
    }, carta),
    pedido({
      id: "ped_cancelado",
      tipo: "llevar",
      mesaId: null,
      cliente: "Andrés Molina",
      lineas: [["pla_cafe", 2, ""]],
      estado: "cancelado",
      cuando: isoHaceMinutos(200),
      actualizado: isoHaceMinutos(190),
      nota: "El cliente desistió",
      motivoCancelacion: "El cliente desistió",
    }, carta),
  ];

  const historicos = [
    [-1, "13:20", "ped_d1", "Lucía Herrera", "llevar", null, [["pla_pulpo", 1], ["pla_vino", 2]], "tarjeta"],
    [-2, "19:40", "ped_d2", "Pedro Navarrete", "mesa", "mesa_3", [["pla_costilla", 2], ["pla_limonada", 2]], "efectivo"],
    [-3, "12:50", "ped_d3", "Sara Giraldo", "llevar", null, [["pla_risotto", 1], ["pla_flan", 1]], "transferencia"],
    [-4, "20:10", "ped_d4", "Tomás Herrera", "mesa", "mesa_6", [["pla_burrata", 1], ["pla_pescado", 1], ["pla_maracuya", 2]], "tarjeta"],
    [-6, "13:05", "ped_d6", "Elena Quintero", "llevar", null, [["pla_ceviche", 1], ["pla_cafe", 1]], "efectivo"],
  ];
  for (const [offset, hora, id, cliente, tipo, mesaId, lineas, metodo] of historicos) {
    const ymd = ymdOffset(offset);
    const cuando = isoEn(ymd, hora);
    pedidos.push(pedido({
      id,
      tipo,
      mesaId,
      cliente,
      lineas: lineas.map(([platoId, cantidad]) => [platoId, cantidad, ""]),
      estado: "entregado",
      cuando,
      actualizado: cuando,
      pagado: true,
      metodo,
    }, carta));
  }

  const mesa5 = mesas.find((m) => m.id === "mesa_5");
  const abierto = pedidos.find((p) => p.id === "ped_m5");
  if (abierto && mesa5 && abierto.creadoEn < mesa5.abiertaEn) {
    mesa5.abiertaEn = isoHaceMinutos(90);
  }
  return pedidos;
}

function pedido(datos, carta) {
  const lineas = datos.lineas.map(([platoId, cantidad, nota]) => {
    const plato = carta.get(platoId);
    return {
      platoId,
      nombre: plato.nombre,
      precio: plato.precio,
      cantidad,
      nota: nota || "",
    };
  });
  const total = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const registro = {
    id: datos.id,
    numero: 0,
    mesaId: datos.mesaId,
    tipo: datos.tipo,
    cliente: datos.cliente,
    lineas,
    estado: datos.estado,
    nota: datos.nota || "",
    creadoEn: datos.cuando,
    actualizadoEn: datos.actualizado || datos.cuando,
    pagado: Boolean(datos.pagado),
    cierrePagos: [],
  };
  if (datos.motivoCancelacion) registro.motivoCancelacion = datos.motivoCancelacion;
  if (datos.pagado && datos.metodo) {
    registro.cierrePagos = [{ metodo: datos.metodo, monto: total, en: registro.actualizadoEn }];
  }
  return registro;
}

function numerar(pedidos) {
  const ordenados = [...pedidos].sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
  const porDia = new Map();
  for (const item of ordenados) {
    const dia = item.creadoEn.slice(0, 10);
    const n = (porDia.get(dia) || 0) + 1;
    porDia.set(dia, n);
    item.numero = n;
  }
}

function definirReservas(casa) {
  const servicio = casa?.servicio || {};
  const hoy = ymdOffset(0);
  const turnosHoy = turnosDelDia(servicio, hoy);
  const reservas = [];
  let consecutivo = 1;
  const tel = () => `5730000000${String(consecutivo).padStart(2, "0")}`;

  const agregar = (parcial) => {
    const id = `res_${String(reservas.length + 1).padStart(2, "0")}`;
    const telefono = parcial.telefono || tel();
    consecutivo += 1;
    reservas.push({
      id,
      nombre: parcial.nombre,
      telefono,
      comensales: parcial.comensales,
      fecha: parcial.fecha,
      hora: parcial.hora,
      mesaId: parcial.mesaId ?? null,
      nota: parcial.nota || "",
      estado: parcial.estado,
      recordatorioEn: parcial.recordatorioEn || null,
      motivoCancelacion: parcial.motivoCancelacion || "",
      creadoEn: parcial.creadoEn || isoEn(parcial.fecha, "09:00"),
      actualizadoEn: parcial.actualizadoEn || parcial.creadoEn || isoEn(parcial.fecha, "09:00"),
    });
  };

  if (turnosHoy.length) {
    const horas = horasDeTurnos(turnosHoy);
    const ahora = minutosAhora();
    const pasadas = horas.filter((hora) => aMinutos(hora) <= ahora - 20);
    const futuras = horas.filter((hora) => aMinutos(hora) > ahora - 20);
    const horaPasada = pasadas[0] || null;
    const pool = horaPasada ? futuras : horas;
    const tomar = (indice, respaldo) => pool[indice] || pool[pool.length - 1] || respaldo || horas[0];

    if (horaPasada) {
      agregar({
        nombre: "Ana Beltrán",
        comensales: 2,
        fecha: hoy,
        hora: horaPasada,
        mesaId: "mesa_1",
        estado: "confirmada",
        nota: "Llegó la hora y nadie marcó la reserva.",
        creadoEn: isoHaceMinutos(240),
        actualizadoEn: isoHaceMinutos(180),
      });
    }
    agregar({
      nombre: horaPasada ? "Luis Cárdenas" : "Ana Beltrán",
      comensales: horaPasada ? 4 : 2,
      fecha: hoy,
      hora: tomar(0, horas[0]),
      mesaId: horaPasada ? "mesa_3" : "mesa_1",
      estado: "pendiente",
      nota: "",
      creadoEn: isoHaceMinutos(300),
    });
    if (turnosHoy[1]) {
      agregar({
        nombre: "Marta Ospina",
        comensales: 3,
        fecha: hoy,
        hora: turnosHoy[1][0],
        mesaId: "mesa_6",
        estado: "pendiente",
        creadoEn: isoHaceMinutos(400),
      });
      const cenaMedia = minutosAHora(aMinutos(turnosHoy[1][0]) + 60);
      const horaCena = horaEnServicio(cenaMedia, turnosHoy) ? cenaMedia : turnosHoy[1][1];
      agregar({
        nombre: "Elena Quintero",
        comensales: 2,
        fecha: hoy,
        hora: horaCena,
        mesaId: "mesa_8",
        estado: "confirmada",
        recordatorioEn: isoHaceMinutos(120),
        creadoEn: isoHaceMinutos(500),
        actualizadoEn: isoHaceMinutos(120),
      });
    } else {
      agregar({
        nombre: "Marta Ospina",
        comensales: 3,
        fecha: hoy,
        hora: tomar(1, horas[horas.length - 1]),
        mesaId: "mesa_6",
        estado: "confirmada",
        recordatorioEn: isoHaceMinutos(90),
        creadoEn: isoHaceMinutos(400),
      });
    }
  }

  const siguiente = siguienteDiaAbierto(servicio, 1);
  const turnosSig = turnosDelDia(servicio, siguiente);
  const horasSig = horasDeTurnos(turnosSig);
  agregar({
    nombre: "Jorge Patiño",
    comensales: 4,
    fecha: siguiente,
    hora: horasSig[0],
    mesaId: "mesa_4",
    estado: "pendiente",
    creadoEn: ahoraISO(),
  });
  if (turnosSig[1]) {
    agregar({
      nombre: "Sofía Londoño",
      comensales: 6,
      fecha: siguiente,
      hora: turnosSig[1][0],
      mesaId: "mesa_7",
      estado: "confirmada",
      creadoEn: ahoraISO(),
    });
  } else {
    agregar({
      nombre: "Sofía Londoño",
      comensales: 4,
      fecha: siguiente,
      hora: horasSig[Math.min(1, horasSig.length - 1)],
      mesaId: "mesa_5",
      estado: "confirmada",
      creadoEn: ahoraISO(),
    });
  }

  const ayer = diaAbiertoHaciaAtras(servicio, 1);
  const turnosAyer = turnosDelDia(servicio, ayer);
  agregar({
    nombre: "Diego Castaño",
    comensales: 2,
    fecha: ayer,
    hora: turnosAyer[0][0],
    mesaId: "mesa_2",
    estado: "completada",
    creadoEn: isoEn(ymdOffset(-3), "10:00"),
    actualizadoEn: isoEn(ayer, turnosAyer[0][1]),
  });

  const antes = diaAbiertoHaciaAtras(servicio, 3);
  const turnosAntes = turnosDelDia(servicio, antes);
  const horaAusente = turnosAntes[1]?.[0] || turnosAntes[0][0];
  agregar({
    nombre: "Valentina Mejía",
    comensales: 4,
    fecha: antes,
    hora: horaAusente,
    mesaId: "mesa_3",
    estado: "no_asistio",
    nota: "No llegó.",
    creadoEn: isoEn(ymdOffset(-6), "11:00"),
    actualizadoEn: isoEn(antes, horaAusente),
  });

  if (!horaPasadaEn(turnosHoy)) {
    const previo = diaAbiertoHaciaAtras(servicio, 2);
    const turnoPrevio = turnosDelDia(servicio, previo);
    const hora = turnoPrevio[1]?.[1] || turnoPrevio[0][1];
    agregar({
      nombre: "Rosa Mendoza",
      comensales: 2,
      fecha: previo,
      hora,
      mesaId: "mesa_8",
      estado: "confirmada",
      nota: "Pasó la hora y quedó sin marcar.",
      creadoEn: isoEn(previo, "09:15"),
      actualizadoEn: isoEn(previo, "09:20"),
    });
  }

  return reservas.filter((r) => fechaValida(r.fecha) && horaEnServicio(r.hora, turnosDelDia(servicio, r.fecha)));
}

function horaPasadaEn(turnos) {
  const ahora = minutosAhora();
  return horasDeTurnos(turnos).some((hora) => aMinutos(hora) <= ahora - 20);
}

function horasDeTurnos(turnos) {
  const horas = [];
  for (const [abre, cierra] of turnos || []) {
    horas.push(abre);
    const media = aMinutos(abre) + Math.floor((aMinutos(cierra) - aMinutos(abre)) / 2);
    const mitad = minutosAHora(media);
    if (!horas.includes(mitad)) horas.push(mitad);
  }
  return horas;
}

function siguienteDiaAbierto(servicio, desde) {
  for (let i = desde; i < desde + 8; i += 1) {
    const ymd = ymdOffset(i);
    if (turnosDelDia(servicio, ymd).length) return ymd;
  }
  return ymdOffset(desde);
}

function diaAbiertoHaciaAtras(servicio, minimo) {
  for (let i = minimo; i < minimo + 10; i += 1) {
    const ymd = ymdOffset(-i);
    if (turnosDelDia(servicio, ymd).length) return ymd;
  }
  return ymdOffset(-minimo);
}

export const CATEGORIAS_VISIBLES = CATEGORIAS_PLATO;
