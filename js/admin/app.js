import * as store from "./store.js";
import * as ui from "./ui.js";
import { leerCasa, fechaLargaHoy } from "./modelo.js";
import * as resumen from "./vistas/resumen.js";
import * as pedidos from "./vistas/pedidos.js";
import * as pedidoForm from "./vistas/pedido-form.js";
import * as mesas from "./vistas/mesas.js";
import * as reservas from "./vistas/reservas.js";
import * as inventario from "./vistas/inventario.js";

const RUTAS = ["resumen", "pedidos", "mesas", "reservas", "inventario"];
const TITULOS = {
  resumen: "Resumen",
  pedidos: "Pedidos",
  mesas: "Mesas",
  reservas: "Reservas",
  inventario: "Inventario",
};
const VISTAS = { resumen, pedidos, mesas, reservas, inventario };
const ACCIONES = {
  ...resumen.acciones,
  ...pedidos.acciones,
  ...pedidoForm.acciones,
  ...mesas.acciones,
  ...reservas.acciones,
  ...inventario.acciones,
  reiniciar,
};

let listo = false;

function arrancar() {
  const casa = leerCasa();
  const marca = document.getElementById("marca-nombre");
  if (marca) marca.textContent = casa.nombre;
  const arranque = store.iniciar(casa);
  store.tomarAviso();
  if (arranque.aviso) ui.toast(arranque.aviso);
  store.suscribir(() => {
    pintar();
    mesas.sincronizarHoja();
  });
  document.addEventListener("panel:repintar", (evento) => pintar(evento.detail || {}));
  document.addEventListener("panel:capa", () => mesas.sincronizarHoja());
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("submit", onSubmit);
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("change", onChange);
  window.addEventListener("hashchange", () => pintar({ enfocarMain: true }));
  const actual = location.hash.replace(/^#/, "").split(/[/?]/)[0];
  if (!RUTAS.includes(actual)) history.replaceState(null, "", "#resumen");
  pintar({ esqueleto: true });
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(() => {
    listo = true;
    pintar();
  }, reducido ? 0 : 180);
}

function rutaActual() {
  const id = location.hash.replace(/^#/, "").split(/[/?]/)[0];
  return RUTAS.includes(id) ? id : "resumen";
}

function pintar(opciones = {}) {
  const ruta = rutaActual();
  actualizarCromo(ruta);
  const contenido = document.getElementById("contenido");
  const vista = VISTAS[ruta];
  contenido.setAttribute("aria-busy", !listo || opciones.esqueleto ? "true" : "false");
  if (!listo || opciones.esqueleto) {
    contenido.innerHTML = vista.esqueleto();
    return;
  }
  const activo = document.activeElement;
  const foco = activo && contenido.contains(activo) ? (activo.dataset.foco || activo.id) : "";
  const pos = activo && "selectionStart" in activo ? activo.selectionStart : null;
  let html = "";
  try {
    html = vista.render(store.obtener());
  } catch {
    html = `<h1>${ui.esc(TITULOS[ruta])}</h1><p class="alerta" role="alert">No se pudo mostrar esta sección.</p>`;
  }
  contenido.innerHTML = html;
  if (opciones.enfocarMain) {
    contenido.focus();
    return;
  }
  if (!foco) return;
  const seguro = window.CSS?.escape ? CSS.escape(foco) : foco.replace(/[^a-zA-Z0-9_-]/g, "");
  const destino = contenido.querySelector(`[data-foco="${seguro}"]`) || contenido.querySelector(`#${seguro}`);
  if (!destino) return;
  destino.focus();
  if (pos != null && destino.setSelectionRange) {
    try { destino.setSelectionRange(pos, pos); } catch { /* fecha u hora */ }
  }
}

function actualizarCromo(ruta) {
  document.title = `${TITULOS[ruta]} · Panel · Casa Lumbre`;
  const fecha = document.getElementById("fecha-hoy");
  if (fecha) fecha.textContent = fechaLargaHoy();
  document.querySelectorAll("[data-ruta]").forEach((enlace) => {
    if (enlace.dataset.ruta === ruta) enlace.setAttribute("aria-current", "page");
    else enlace.removeAttribute("aria-current");
  });
}

function onClick(evento) {
  const el = evento.target.closest("[data-accion]");
  if (!el || el.tagName === "FORM") return;
  if (el.disabled || el.getAttribute("aria-disabled") === "true") {
    evento.preventDefault();
    return;
  }
  const fn = ACCIONES[el.dataset.accion];
  if (!fn) return;
  fn(el, evento);
}

function onSubmit(evento) {
  const form = evento.target;
  if (!(form instanceof HTMLFormElement) || !form.dataset.accion) return;
  evento.preventDefault();
  const accion = form.dataset.accion;
  window.setTimeout(() => ACCIONES[accion]?.(form, evento), 0);
}

function onInput(evento) {
  const el = evento.target.closest("[data-vivo]");
  if (!el?.dataset.accion) return;
  ACCIONES[el.dataset.accion]?.(el, evento);
}

function onChange(evento) {
  const el = evento.target;
  if (!(el instanceof Element) || !el.dataset.accion || el.hasAttribute("data-vivo")) return;
  ACCIONES[el.dataset.accion]?.(el, evento);
}

async function reiniciar() {
  const respuesta = await ui.confirmar({
    titulo: "Restablecer datos de ejemplo",
    mensaje: "Se borrarán los cambios guardados en este navegador y volverán los datos de ejemplo.",
    ok: "Restablecer",
    peligro: true,
  });
  if (!respuesta.ok) return;
  store.reiniciarDemo();
  const aviso = store.tomarAviso();
  ui.toast(aviso || "Volvimos a los datos de ejemplo.");
}

arrancar();
