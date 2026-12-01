import * as ui from "../ui.js";
import { alternarTabla, graficoBarras, graficoBarrasH, graficoDona } from "../graficos.js";
import {
  ETIQUETA_METODO,
  atencionAhora,
  cobrosPorMetodo,
  metricas,
  money,
  platosMasVendidos,
  ventasPorDia,
  ventasPorFranja,
} from "../modelo.js";

export function esqueleto() {
  return `<p class="ceja">Hoy</p><h1>Resumen</h1><div class="esqueleto-venta"></div><div class="esqueleto-bloque"></div>`;
}

export function render(estado) {
  if (!estado?.pedidos || !estado?.mesas) {
    return `<h1>Resumen</h1><p class="alerta" role="alert">No se pudieron leer las métricas.</p><button type="button" data-accion="reiniciar">Restablecer datos de ejemplo</button>`;
  }
  const datos = metricas(estado);
  const dias = ventasPorDia(estado.pedidos);
  const franjas = ventasPorFranja(estado.pedidos);
  const platos = platosMasVendidos(estado.pedidos);
  const cobros = cobrosPorMetodo(estado);
  const atencion = atencionAhora(estado);
  const serieCobros = Object.entries(cobros).map(([clave, valor]) => ({
    etiqueta: ETIQUETA_METODO[clave],
    valor,
    texto: money(valor),
  }));
  return `<p class="ceja">Hoy</p>
    <h1>Resumen</h1>
    <p class="venta-hero"><span>Ventas de hoy</span><strong class="num">${ui.esc(money(datos.ventas))}</strong></p>
    <p class="venta-nota">${datos.entregadosHoy ? ui.esc(`${datos.entregadosHoy} pedidos entregados. El ticket promedio es ${money(datos.ticket)}.`) : "Todavía no hay pedidos entregados hoy."}</p>
    <dl class="metricas">
      ${metrica("Pedidos abiertos", String(datos.abiertos), "Pendiente, cocina o listo")}
      ${metrica("Ticket promedio", datos.ticket == null ? "—" : money(datos.ticket), "Sobre entregados de hoy")}
      ${metrica("Mesas ocupadas", `${datos.mesasOcupadas} / ${datos.mesasTotal}`, "Ocupadas o con cuenta pedida")}
      ${metrica("Reservas de hoy", String(datos.reservasHoy), "Pendientes o confirmadas")}
      ${metrica("No asistencia", datos.tasa == null ? "—" : `${Math.round(datos.tasa * 100)} %`, datos.baseAsistencia ? `${datos.ausencias} de ${datos.baseAsistencia} en 30 días` : "Sin cierres en 30 días")}
      ${metrica("Inventario en alerta", String(datos.alertaStock), "Pocas, agotados o por vencer")}
    </dl>
    <div class="rejilla-graficos">
      ${graficoBarras({
        id: "ventas-7",
        titulo: "Ventas de los últimos 7 días",
        aria: describirSerie("Ventas de los últimos 7 días", dias),
        series: dias.map((item) => ({ ...item, corto: item.etiqueta.slice(0, 6), texto: money(item.valor) })),
      })}
      ${graficoBarras({
        id: "franjas",
        titulo: "Ventas de hoy por franja",
        aria: describirSerie("Ventas de hoy por franja horaria", franjas),
        series: franjas.map((item) => ({ ...item, texto: money(item.valor) })),
        vacio: "Hoy no hay ventas entregadas por franja.",
      })}
      ${graficoBarrasH({
        id: "platos",
        titulo: "Platos más pedidos, 7 días",
        aria: describirSerie("Platos más pedidos en 7 días", platos.map((item) => ({ etiqueta: item.nombre, valor: item.cantidad, texto: `${item.cantidad} und.` }))),
        series: platos.map((item) => ({ etiqueta: item.nombre, valor: item.cantidad, texto: `${item.cantidad}` })),
      })}
      ${graficoDona({
        id: "cobros",
        titulo: "Cobros por método",
        aria: describirSerie("Distribución de cobros registrados", serieCobros),
        series: serieCobros,
      })}
    </div>
    <section class="atencion">
      <h2>Atención ahora</h2>
      ${atencion.length ? `<ul class="lista-atencion">${atencion.map((item) => `
        <li><a href="${ui.esc(item.href)}"><span>${ui.esc(item.titulo)}</span><span>${ui.esc(item.detalle)}</span></a></li>`).join("")}</ul>`
        : `<p class="vacio">Nada urgente en este momento. La cocina y la sala están al día con los datos de ejemplo.</p>`}
    </section>`;
}

export const acciones = {
  "ver-tabla"(el) {
    alternarTabla(el.dataset.grafico);
    ui.solicitarPintado();
  },
};

function metrica(titulo, valor, nota) {
  return `<div><dt>${ui.esc(titulo)}</dt><dd class="num">${ui.esc(valor)}</dd><dd class="metrica-nota">${ui.esc(nota)}</dd></div>`;
}

function describirSerie(titulo, series) {
  if (!series.length || series.every((item) => item.valor <= 0)) return `${titulo}. Sin datos.`;
  const top = [...series].sort((a, b) => b.valor - a.valor)[0];
  return `${titulo}. El mayor es ${top.etiqueta}: ${top.texto || money(top.valor)}.`;
}
