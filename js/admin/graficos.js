import { esc, h, raw } from "./ui.js";
import { money } from "./modelo.js";

const abiertas = new Set();

export function alternarTabla(id) {
  if (abiertas.has(id)) abiertas.delete(id);
  else abiertas.add(id);
}

export function graficoBarras({ id, titulo, aria, series, vacio = "Sin datos en este periodo." }) {
  return figura({ id, titulo, aria, series, vacio, dibujo: barrasVerticales(series) });
}

export function graficoBarrasH({ id, titulo, aria, series, vacio = "Sin platos vendidos en este periodo." }) {
  return figura({ id, titulo, aria, series, vacio, dibujo: barrasHorizontales(series) });
}

export function graficoDona({ id, titulo, aria, series, vacio = "Todavía no hay cobros registrados." }) {
  return figura({ id, titulo, aria, series, vacio, dibujo: dona(series) });
}

function figura({ id, titulo, aria, series, vacio, dibujo }) {
  const total = series.reduce((s, item) => s + item.valor, 0);
  const abierta = abiertas.has(id);
  const cuerpo = total <= 0
    ? `<p class="grafico-vacio">${esc(vacio)}</p>`
    : dibujo;
  const filas = series.map((item) => h`<tr><td>${item.etiqueta}</td><td class="num">${item.texto || money(item.valor)}</td></tr>`).join("");
  return h`<figure class="grafico-bloque">
    <figcaption>${titulo}</figcaption>
    <div class="grafico-visual" role="img" aria-label="${aria}">${raw(cuerpo)}</div>
    <button type="button" class="btn-texto" data-accion="ver-tabla" data-grafico="${id}" aria-expanded="${abierta ? "true" : "false"}">Ver como tabla</button>
    <table class="${abierta ? "tabla-grafico" : "tabla-grafico sr-only"}">
      <caption>${titulo}</caption>
      <thead><tr><th scope="col">Dato</th><th scope="col">Valor</th></tr></thead>
      <tbody>${raw(filas)}</tbody>
    </table>
  </figure>`;
}

function barrasVerticales(series) {
  const ancho = 360;
  const alto = 168;
  const max = Math.max(1, ...series.map((s) => s.valor));
  const n = Math.max(series.length, 1);
  const gap = 8;
  const margen = 8;
  const anchoBarra = (ancho - margen * 2 - gap * (n - 1)) / n;
  const barras = series.map((item, i) => {
    const h = Math.max(item.valor > 0 ? 2 : 0, Math.round((item.valor / max) * 120));
    const x = margen + i * (anchoBarra + gap);
    const y = 136 - h;
    return `<g>
      <rect x="${x.toFixed(1)}" y="${y}" width="${Math.max(anchoBarra, 1).toFixed(1)}" height="${h}" rx="2" fill="#8c4520">
        <title>${esc(item.etiqueta)}: ${esc(item.texto || money(item.valor))}</title>
      </rect>
      <text x="${(x + anchoBarra / 2).toFixed(1)}" y="156" text-anchor="middle" font-size="11" fill="#4a433c">${esc(item.corto || item.etiqueta)}</text>
    </g>`;
  }).join("");
  return `<svg class="grafico" viewBox="0 0 ${ancho} ${alto}">${barras}</svg>`;
}

function barrasHorizontales(series) {
  const max = Math.max(1, ...series.map((s) => s.valor));
  const filas = series.map((item) => {
    const pct = Math.max(item.valor > 0 ? 4 : 0, Math.round((item.valor / max) * 100));
    return `<div class="barra-h">
      <span class="barra-h-nombre">${esc(item.etiqueta)}</span>
      <svg class="barra-h-svg" viewBox="0 0 100 12" aria-hidden="true">
        <rect x="0" y="1" width="${pct}" height="10" rx="2" fill="#8c4520"></rect>
      </svg>
      <span class="num">${esc(item.texto || String(item.valor))}</span>
    </div>`;
  }).join("");
  return `<div class="barras-h">${filas}</div>`;
}

function dona(series) {
  const total = series.reduce((s, item) => s + item.valor, 0) || 1;
  const colores = ["#8c4520", "#3e4c2e", "#6b3e12", "#1c4554"];
  const r = 42;
  const circ = 2 * Math.PI * r;
  let avance = 0;
  const arcos = series.map((item, i) => {
    const largo = (item.valor / total) * circ;
    const dash = `${largo.toFixed(2)} ${(circ - largo).toFixed(2)}`;
    const offset = (-avance).toFixed(2);
    avance += largo;
    if (item.valor <= 0) return "";
    return `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${colores[i % colores.length]}" stroke-width="16" stroke-dasharray="${dash}" stroke-dashoffset="${offset}" transform="rotate(-90 60 60)"><title>${esc(item.etiqueta)}: ${esc(item.texto || money(item.valor))}</title></circle>`;
  }).join("");
  const leyenda = series.map((item, i) => (
    `<li><span class="muestra" data-tono="${i}"></span><span>${esc(item.etiqueta)}</span><span class="num">${esc(item.texto || money(item.valor))}</span></li>`
  )).join("");
  return `<div class="dona-wrap"><svg class="grafico dona" viewBox="0 0 120 120">${arcos}</svg><ul class="leyenda">${leyenda}</ul></div>`;
}
