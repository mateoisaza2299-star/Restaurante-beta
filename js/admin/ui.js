import { icono } from "./iconos.js";

const FOCUS = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
const pila = [];
let tecladoListo = false;

export function esc(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function raw(html) {
  return { raw: String(html ?? "") };
}

export function h(strings, ...valores) {
  let salida = strings[0];
  for (let i = 0; i < valores.length; i += 1) {
    const valor = valores[i];
    salida += valor && typeof valor === "object" && "raw" in valor ? valor.raw : esc(valor);
    salida += strings[i + 1];
  }
  return salida;
}

export function solicitarPintado(detalle) {
  document.dispatchEvent(new CustomEvent("panel:repintar", { detail: detalle || {} }));
}

export function insignia(clave, texto, iconoNombre) {
  return raw(
    `<span class="insignia insignia-${esc(clave)}">${icono(iconoNombre)}<span>${esc(texto)}</span></span>`,
  );
}

export function resumenErrores(campos) {
  const lista = Object.values(campos || {}).filter(Boolean);
  if (!lista.length) return "";
  return `<div class="alerta" role="alert" tabindex="-1"><p>Revisa estos datos:</p><ul>${lista.map((texto) => `<li>${esc(texto)}</li>`).join("")}</ul></div>`;
}

export function campo({ id, etiqueta, tipo = "text", valor = "", error = "", ayuda = "", extra = "" }) {
  const descritos = [];
  let pie = "";
  if (ayuda) {
    pie += `<span class="ayuda" id="${esc(id)}-ayuda">${esc(ayuda)}</span>`;
    descritos.push(`${id}-ayuda`);
  }
  if (error) {
    pie += `<span class="error-campo" id="${esc(id)}-error">${esc(error)}</span>`;
    descritos.push(`${id}-error`);
  }
  const described = descritos.length ? ` aria-describedby="${descritos.map(esc).join(" ")}"` : "";
  const invalid = error ? ' aria-invalid="true"' : "";
  return `<div class="campo">
    <label for="${esc(id)}">${esc(etiqueta)}</label>
    <input id="${esc(id)}" name="${esc(id)}" type="${esc(tipo)}" value="${esc(valor)}"${described}${invalid} ${extra}>
    ${pie}
  </div>`;
}

export function area({ id, etiqueta, valor = "", error = "", ayuda = "", extra = "" }) {
  const invalid = error ? ' aria-invalid="true"' : "";
  const described = error ? ` aria-describedby="${esc(id)}-error"` : "";
  return `<div class="campo">
    <label for="${esc(id)}">${esc(etiqueta)}</label>
    <textarea id="${esc(id)}" name="${esc(id)}" ${extra}${described}${invalid}>${esc(valor)}</textarea>
    ${ayuda ? `<span class="ayuda">${esc(ayuda)}</span>` : ""}
    ${error ? `<span class="error-campo" id="${esc(id)}-error">${esc(error)}</span>` : ""}
  </div>`;
}

export function selector({ id, etiqueta, valor = "", opciones, error = "", extra = "" }) {
  const html = opciones.map((op) => (
    `<option value="${esc(op.valor)}"${op.valor === valor ? " selected" : ""}>${esc(op.etiqueta)}</option>`
  )).join("");
  const invalid = error ? ' aria-invalid="true"' : "";
  const described = error ? ` aria-describedby="${esc(id)}-error"` : "";
  return `<div class="campo">
    <label for="${esc(id)}">${esc(etiqueta)}</label>
    <select id="${esc(id)}" name="${esc(id)}"${described}${invalid} ${extra}>${html}</select>
    ${error ? `<span class="error-campo" id="${esc(id)}-error">${esc(error)}</span>` : ""}
  </div>`;
}

export function avisar(resultado, mensajeOk, deshacerFn) {
  if (!resultado?.ok) {
    toast(resultado?.error || "No se pudo completar.");
    return false;
  }
  if (resultado.deshacer && deshacerFn) {
    toast(mensajeOk, { deshacer: resultado.deshacer, alDeshacer: deshacerFn });
  } else {
    toast(mensajeOk);
  }
  return true;
}

export function toast(mensaje, opciones = {}) {
  const zona = document.getElementById("toasts");
  if (!zona) return;
  const el = document.createElement("div");
  el.className = "tostada";
  el.setAttribute("role", "status");
  const texto = document.createElement("p");
  texto.textContent = mensaje;
  el.appendChild(texto);
  let timer = 0;
  if (opciones.deshacer) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = "Deshacer";
    boton.addEventListener("click", () => {
      window.clearTimeout(timer);
      el.remove();
      opciones.alDeshacer?.(opciones.deshacer);
    });
    el.appendChild(boton);
  }
  zona.appendChild(el);
  while (zona.children.length > 3) zona.firstElementChild.remove();
  timer = window.setTimeout(() => el.remove(), opciones.deshacer ? 6000 : 4200);
}

export function abrirHoja({ id, titulo, html, vigilar = true }) {
  abrirCapa({ id, titulo, html, clase: "hoja", vigilar });
}

export function ponerHtml(html, { sucio = true } = {}) {
  const capa = pila.at(-1);
  if (!capa) return;
  capa.cuerpo.innerHTML = html;
  capa.tocado = sucio;
  const alerta = capa.cuerpo.querySelector("[role='alert']");
  const destino = alerta || capa.cuerpo.querySelector("[data-autofoco], input, select, textarea, button");
  if (alerta) alerta.tabIndex = -1;
  destino?.focus();
}

export function marcarSucio() {
  const capa = pila.at(-1);
  if (capa) capa.tocado = true;
}

export function hojaActual() {
  return pila.at(-1)?.id || "";
}

export function capas() {
  return pila.length;
}

export function cerrar(forzar = false) {
  return intentarCerrar(forzar);
}

export function confirmar({
  titulo,
  mensaje,
  ok = "Confirmar",
  peligro = false,
  opciones = null,
  etiquetaOpciones = "Motivo",
  casilla = null,
}) {
  return new Promise((resolver) => {
    const opcionesHtml = opciones
      ? `<div class="campo"><label for="opcion-dialogo">${esc(etiquetaOpciones)}</label>
          <select id="opcion-dialogo" name="opcion-dialogo" data-autofoco>
            <option value="">Elige una opción</option>
            ${opciones.map((op) => `<option value="${esc(op.valor)}">${esc(op.etiqueta)}</option>`).join("")}
          </select>
          <span class="error-campo" id="opcion-dialogo-error"></span>
        </div>`
      : "";
    const casillaHtml = casilla
      ? `<label class="casilla"><input type="checkbox" id="casilla-dialogo"> ${esc(casilla)}</label>`
      : "";
    abrirCapa({
      id: "confirmar",
      titulo,
      clase: "dialogo",
      vigilar: false,
      html: `<p>${esc(mensaje)}</p>${opcionesHtml}${casillaHtml}
        <div class="acciones-dialogo">
          <button type="button" data-foco-inicial data-dialogo="cancelar">Volver</button>
          <button type="button" data-dialogo="aceptar" class="${peligro ? "btn-peligro" : "btn-primario"}">${esc(ok)}</button>
        </div>`,
    });
    const capa = pila.at(-1);
    capa.terminar = (resultado) => {
      if (capa.cerrada) return;
      capa.cerrada = true;
      quitarCapa();
      resolver(resultado);
    };
    capa.dialogo.querySelector("[data-dialogo='cancelar']")?.addEventListener("click", () => {
      capa.terminar({ ok: false });
    });
    capa.dialogo.querySelector("[data-dialogo='aceptar']")?.addEventListener("click", () => {
      let valor = "";
      if (opciones) {
        const select = capa.dialogo.querySelector("#opcion-dialogo");
        valor = select.value;
        if (!valor) {
          const error = capa.dialogo.querySelector("#opcion-dialogo-error");
          error.textContent = "Elige una opción.";
          select.setAttribute("aria-invalid", "true");
          select.setAttribute("aria-describedby", "opcion-dialogo-error");
          select.focus();
          return;
        }
      }
      const marca = capa.dialogo.querySelector("#casilla-dialogo");
      capa.terminar({ ok: true, valor, casilla: Boolean(marca?.checked) });
    });
  });
}

function abrirCapa({ id, titulo, html, clase, vigilar }) {
  asegurarTeclado();
  const root = document.getElementById("modal-root");
  const anterior = document.activeElement;
  const cortina = document.createElement("div");
  cortina.className = "cortina";
  const dialogo = document.createElement("div");
  dialogo.className = clase;
  dialogo.setAttribute("role", "dialog");
  dialogo.setAttribute("aria-modal", "true");
  const tituloId = `dlg-${pila.length}-${Date.now()}`;
  dialogo.setAttribute("aria-labelledby", tituloId);
  const cabecera = document.createElement("div");
  cabecera.className = "hoja-cab";
  const encabezado = document.createElement("h2");
  encabezado.id = tituloId;
  encabezado.textContent = titulo;
  const cerrarBtn = document.createElement("button");
  cerrarBtn.type = "button";
  cerrarBtn.className = "icono-btn";
  cerrarBtn.setAttribute("aria-label", "Cerrar");
  cerrarBtn.innerHTML = icono("cerrar");
  cabecera.append(encabezado, cerrarBtn);
  const cuerpo = document.createElement("div");
  cuerpo.className = "hoja-cuerpo";
  cuerpo.innerHTML = html;
  dialogo.append(cabecera, cuerpo);
  cortina.append(dialogo);
  root.append(cortina);
  const capa = { id, cortina, dialogo, cuerpo, vigilar, tocado: false, anterior, terminar: null, cerrada: false };
  pila.push(capa);
  cerrarBtn.addEventListener("click", () => intentarCerrar(false));
  cortina.addEventListener("click", (evento) => {
    if (evento.target === cortina) intentarCerrar(false);
  });
  cuerpo.addEventListener("input", () => {
    if (capa.vigilar) capa.tocado = true;
  });
  document.body.classList.add("sin-scroll");
  actualizarInerte();
  const foco = dialogo.querySelector("[data-autofoco]")
    || dialogo.querySelector("[data-foco-inicial]")
    || dialogo.querySelector("button, input, select, textarea");
  foco?.focus();
}

function asegurarTeclado() {
  if (tecladoListo) return;
  tecladoListo = true;
  document.addEventListener("keydown", (evento) => {
    if (!pila.length) return;
    if (evento.key === "Escape") {
      evento.preventDefault();
      intentarCerrar(false);
      return;
    }
    if (evento.key !== "Tab") return;
    const dialogo = pila.at(-1).dialogo;
    const nodos = [...dialogo.querySelectorAll(FOCUS)].filter((el) => !el.closest("[hidden]"));
    if (!nodos.length) {
      evento.preventDefault();
      return;
    }
    const primero = nodos[0];
    const ultimo = nodos[nodos.length - 1];
    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  });
}

async function intentarCerrar(forzar) {
  const capa = pila.at(-1);
  if (!capa || capa.cerrada) return;
  if (capa.terminar) {
    capa.terminar({ ok: false });
    return;
  }
  if (!forzar && capa.vigilar && capa.tocado) {
    const respuesta = await confirmar({
      titulo: "Cambios sin guardar",
      mensaje: "Si cierras ahora, se pierden los cambios de este formulario.",
      ok: "Cerrar sin guardar",
      peligro: true,
    });
    if (!respuesta.ok) return;
    const actual = pila.at(-1);
    if (actual && !actual.terminar) quitarCapa();
    return;
  }
  quitarCapa();
}

function quitarCapa() {
  const capa = pila.pop();
  if (!capa) return;
  capa.cerrada = true;
  capa.cortina.remove();
  if (!pila.length) document.body.classList.remove("sin-scroll");
  actualizarInerte();
  const anterior = capa.anterior;
  if (anterior && document.contains(anterior) && !anterior.closest("#modal-root")) anterior.focus();
  else document.getElementById("contenido")?.focus();
  document.dispatchEvent(new CustomEvent("panel:capa"));
}

function actualizarInerte() {
  const abierto = pila.length > 0;
  document.querySelector(".app")?.toggleAttribute("inert", abierto);
  document.querySelector(".nav-inferior")?.toggleAttribute("inert", abierto);
  pila.forEach((capa, indice) => {
    capa.cortina.toggleAttribute("inert", indice < pila.length - 1);
  });
}
