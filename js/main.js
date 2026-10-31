/**
 * Pinta la carta desde RESTAURANTE, marca el día,
 * valida la reserva y abre WhatsApp con el mensaje en UTF-8.
 * Horario, dirección y teléfonos siguen en el HTML si esto falla.
 */
(function () {
  const datos = typeof RESTAURANTE === "undefined" ? null : RESTAURANTE;
  const formatoCOP = new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });
  const NOMBRES_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  function soloDigitos(valor) {
    return String(valor || "").replace(/\D/g, "");
  }

  function texto(el, valor) {
    if (!el || valor == null || valor === "") return;
    if (el.textContent !== valor) el.textContent = valor;
  }

  function formatoPrecio(valor) {
    if (valor === null || valor === undefined || valor === "") return "Consultar";
    if (typeof valor === "string") {
      const limpio = valor.trim();
      if (!limpio || /consultar/i.test(limpio)) return "Consultar";
      if (!/^\d+$/.test(limpio)) return "Consultar";
      return formatoCOP.format(Number(limpio));
    }
    const numero = Number(valor);
    if (!Number.isFinite(numero)) return "Consultar";
    return formatoCOP.format(numero);
  }

  function numeroWhatsapp() {
    const bruto = String((datos && datos.whatsapp) || "");
    if (!bruto.trim() || /pendiente/i.test(bruto)) return "";
    const digitos = soloDigitos(bruto);
    if (digitos.length < 10 || digitos.length > 15) return "";
    return digitos;
  }

  function urlWhatsapp(mensaje) {
    const numero = numeroWhatsapp();
    if (!numero) return "";
    return "https://wa.me/" + numero + "?text=" + encodeURIComponent(mensaje || "");
  }

  function urlMapaExterno() {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(datos.mapa || "");
  }

  function urlMapaEmbebido() {
    return "https://maps.google.com/maps?q=" + encodeURIComponent(datos.mapa || "") + "&hl=es&z=16&output=embed";
  }

  function avisoExterno(enlace) {
    if (!enlace || enlace.querySelector(".sr-only")) return;
    const extra = document.createElement("span");
    extra.className = "sr-only";
    extra.textContent = " (se abre en una pestaña nueva)";
    enlace.appendChild(extra);
  }

  function crearLineas(contenedor, lineas) {
    if (!contenedor || !Array.isArray(lineas) || !lineas.length) return;
    const actual = [...contenedor.querySelectorAll("span")].map((nodo) => nodo.textContent);
    if (actual.length === lineas.length && actual.every((linea, i) => linea === lineas[i])) return;
    contenedor.replaceChildren();
    lineas.forEach((linea) => {
      const span = document.createElement("span");
      span.textContent = linea;
      contenedor.appendChild(span);
    });
  }

  function ponerMeta(selector, valor) {
    const nodo = document.querySelector(selector);
    if (nodo && valor) nodo.setAttribute("content", valor);
  }

  function pintarIdentidad() {
    if (datos.tituloPagina) document.title = datos.tituloPagina;
    if (datos.resumen) {
      ponerMeta('meta[name="description"]', datos.resumen);
      ponerMeta('meta[property="og:description"]', datos.resumen);
      ponerMeta('meta[name="twitter:description"]', datos.resumen);
    }
    if (datos.tituloPagina) {
      ponerMeta('meta[property="og:title"]', datos.tituloPagina);
      ponerMeta('meta[name="twitter:title"]', datos.tituloPagina);
    }

    const logo = document.getElementById("logo");
    if (logo && datos.nombre) {
      texto(logo, datos.nombre);
      logo.setAttribute("aria-label", datos.nombre + ", inicio");
    }

    texto(document.getElementById("hero-ceja"), datos.ceja || datos.barrio);
    texto(document.getElementById("hero-frase"), datos.tagline);
    texto(document.getElementById("acerca-titulo"), datos.titular);
    texto(document.getElementById("acerca-pie"), datos.retratoPie);
    texto(document.getElementById("menu-nota"), datos.notaCarta);

    if (Array.isArray(datos.historia) && datos.historia.length) {
      const cuerpo = document.getElementById("acerca-cuerpo");
      if (cuerpo) {
        const actual = [...cuerpo.querySelectorAll("p")].map((nodo) => nodo.textContent);
        const igual =
          actual.length === datos.historia.length && actual.every((linea, i) => linea === datos.historia[i]);
        if (!igual) {
          cuerpo.replaceChildren();
          datos.historia.forEach((parrafo) => {
            const p = document.createElement("p");
            p.textContent = parrafo;
            cuerpo.appendChild(p);
          });
        }
      }
    }
  }

  function crearPlato(plato) {
    const articulo = document.createElement("article");
    articulo.className = "plato";

    const linea = document.createElement("div");
    linea.className = "plato-linea";

    const titulo = document.createElement("p");
    titulo.className = "plato-nombre";
    titulo.textContent = plato.nombre;

    const puntos = document.createElement("span");
    puntos.className = "puntos";
    puntos.setAttribute("aria-hidden", "true");

    const precio = document.createElement("p");
    precio.className = "precio";
    precio.textContent = formatoPrecio(plato.precio);

    const descripcion = document.createElement("p");
    descripcion.className = "descripcion";
    descripcion.textContent = plato.descripcion || "";

    linea.append(titulo, puntos, precio);
    articulo.append(linea, descripcion);
    return articulo;
  }

  function pintarCarta() {
    const raiz = document.getElementById("carta");
    if (!raiz) return;
    if (!Array.isArray(datos.carta) || !datos.carta.length) {
      raiz.replaceChildren();
      const aviso = document.createElement("p");
      aviso.className = "aviso-datos";
      aviso.textContent = "Hoy no hay platos publicados. Escríbenos y te contamos la carta de la semana.";
      raiz.appendChild(aviso);
      return;
    }

    const pestanas = document.createElement("div");
    pestanas.className = "pestanas";
    pestanas.setAttribute("role", "tablist");
    pestanas.setAttribute("aria-label", "Categorías de la carta");

    const paneles = document.createElement("div");
    paneles.className = "carta-paneles";

    const botones = [];

    function seleccionar(id) {
      botones.forEach((boton) => {
        const activo = boton.dataset.categoria === id;
        boton.setAttribute("aria-selected", activo ? "true" : "false");
        boton.tabIndex = activo ? 0 : -1;
      });
      paneles.querySelectorAll(".categoria-caja").forEach((caja) => {
        caja.hidden = caja.dataset.categoria !== id;
      });
    }

    datos.carta.forEach((categoria, indice) => {
      if (!categoria || !categoria.nombre || !Array.isArray(categoria.platos)) return;
      const id = categoria.id || "cat-" + indice;
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "pestana";
      boton.setAttribute("role", "tab");
      boton.id = "tab-" + id;
      boton.dataset.categoria = id;
      boton.textContent = categoria.nombre;
      boton.setAttribute("aria-controls", "carta-" + id);
      boton.setAttribute("aria-selected", indice === 0 ? "true" : "false");
      boton.tabIndex = indice === 0 ? 0 : -1;
      boton.addEventListener("click", () => seleccionar(id));
      botones.push(boton);
      pestanas.appendChild(boton);

      const caja = document.createElement("section");
      caja.className = "categoria-caja";
      caja.id = "carta-" + id;
      caja.dataset.categoria = id;
      caja.setAttribute("role", "tabpanel");
      caja.setAttribute("aria-labelledby", boton.id);
      caja.hidden = indice !== 0;

      const titulo = document.createElement("h3");
      titulo.className = "categoria-titulo";
      titulo.textContent = categoria.nombre;
      caja.appendChild(titulo);

      if (categoria.nota) {
        const nota = document.createElement("p");
        nota.className = "panel-nota";
        nota.textContent = categoria.nota;
        caja.appendChild(nota);
      }

      const lista = document.createElement("div");
      lista.className = "platos";
      categoria.platos.forEach((plato) => {
        if (plato && plato.nombre) lista.appendChild(crearPlato(plato));
      });
      caja.appendChild(lista);
      paneles.appendChild(caja);
    });

    if (!botones.length) return;

    pestanas.addEventListener("keydown", (evento) => {
      const claves = ["ArrowRight", "ArrowLeft", "Home", "End"];
      if (!claves.includes(evento.key)) return;
      const actual = botones.indexOf(document.activeElement);
      if (actual < 0) return;
      evento.preventDefault();
      let siguiente = actual;
      if (evento.key === "ArrowRight") siguiente = (actual + 1) % botones.length;
      if (evento.key === "ArrowLeft") siguiente = (actual - 1 + botones.length) % botones.length;
      if (evento.key === "Home") siguiente = 0;
      if (evento.key === "End") siguiente = botones.length - 1;
      seleccionar(botones[siguiente].dataset.categoria);
      botones[siguiente].focus();
    });

    raiz.replaceChildren(pestanas, paneles);
  }

  function aplicarFoto(img, foto) {
    if (!img || !foto) return;
    if (foto.srcset) img.setAttribute("srcset", foto.srcset);
    if (foto.sizes) img.setAttribute("sizes", foto.sizes);
    if (foto.width) img.width = foto.width;
    if (foto.height) img.height = foto.height;
    if (foto.alt) img.alt = foto.alt;
    img.decoding = "async";
    if (img.getAttribute("fetchpriority") !== "high") img.loading = "lazy";
    const actual = img.getAttribute("src");
    if (foto.imagen && actual !== foto.imagen) img.src = foto.imagen;
  }

  function crearFigura(foto) {
    const figura = document.createElement("figure");
    figura.className = "revelar";
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "galeria-btn";
    const img = document.createElement("img");
    aplicarFoto(img, foto);
    boton.setAttribute("aria-label", "Ampliar foto: " + (foto.alt || "Casa Lumbre"));
    boton.appendChild(img);
    figura.appendChild(boton);
    return figura;
  }

  function pintarGaleria() {
    const grid = document.getElementById("galeria-grid");
    if (!grid) return;
    const fotos = Array.isArray(datos.galeria) ? datos.galeria.filter((foto) => foto && foto.imagen) : [];
    const figuras = [...grid.querySelectorAll("figure")];
    if (figuras.length && figuras.length === fotos.length) {
      figuras.forEach((figura, indice) => {
        const img = figura.querySelector("img");
        const boton = figura.querySelector("button");
        aplicarFoto(img, fotos[indice]);
        if (boton && img) boton.setAttribute("aria-label", "Ampliar foto: " + img.alt);
      });
      return;
    }
    if (!fotos.length) {
      grid.replaceChildren();
      const aviso = document.createElement("p");
      aviso.className = "aviso-datos";
      aviso.textContent = "Todavía no hay fotos publicadas.";
      grid.appendChild(aviso);
      return;
    }
    grid.replaceChildren();
    fotos.forEach((foto) => grid.appendChild(crearFigura(foto)));
  }

  function hoyBogotaClave() {
    const dia = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Bogota",
      weekday: "short",
    }).format(new Date());
    return { Sun: "0", Mon: "1", Tue: "2", Wed: "3", Thu: "4", Fri: "5", Sat: "6" }[dia] || "";
  }

  function marcarHoy() {
    const clave = hoyBogotaClave();
    document.querySelectorAll("#horarios tbody tr").forEach((fila) => {
      const es = fila.getAttribute("data-dia") === clave;
      fila.classList.toggle("hoy", es);
      if (es) fila.setAttribute("aria-current", "date");
      else fila.removeAttribute("aria-current");
      const th = fila.querySelector("th");
      if (!th) return;
      let marca = th.querySelector(".hoy-etiqueta");
      if (es) {
        if (!marca) {
          marca = document.createElement("span");
          marca.className = "hoy-etiqueta";
          th.appendChild(marca);
        }
        marca.textContent = "Hoy";
      } else if (marca) {
        marca.remove();
      }
    });
  }

  function pintarHorario() {
    const filas = document.querySelectorAll("#horarios tbody tr");
    if (Array.isArray(datos.horarios)) {
      datos.horarios.forEach((item, indice) => {
        const fila = filas[indice];
        if (!fila || !item) return;
        const th = fila.querySelector("th");
        const td = fila.querySelector("td");
        if (th) th.textContent = item.dia;
        if (td) td.textContent = item.horas;
        if (item.diaSemana != null) fila.setAttribute("data-dia", String(item.diaSemana));
      });
    }
    marcarHoy();
  }

  function pintarVisita() {
    crearLineas(document.getElementById("direccion"), datos.direccion);
    crearLineas(document.getElementById("pie-direccion"), datos.direccion);

    const telefono = document.getElementById("telefono");
    const pieTelefono = document.getElementById("pie-telefono");
    if (datos.telefono) {
      const href = "tel:" + String(datos.telefono).replace(/[^\d+]/g, "");
      [telefono, pieTelefono].forEach((nodo) => {
        if (!nodo) return;
        texto(nodo, datos.telefono);
        nodo.href = href;
      });
    }

    const correo = document.getElementById("correo");
    const pieCorreo = document.getElementById("pie-correo");
    if (datos.correo) {
      [correo, pieCorreo].forEach((nodo) => {
        if (!nodo) return;
        texto(nodo, datos.correo);
        nodo.href = "mailto:" + datos.correo;
      });
    }

    pintarHorario();

    const mapa = document.getElementById("mapa");
    if (mapa && datos.mapa) {
      const src = urlMapaEmbebido();
      if (mapa.getAttribute("src") !== src) mapa.src = src;
      mapa.title = "Mapa de " + datos.nombre + " en " + (datos.barrio || datos.ciudad);
      const comoLlegar = document.getElementById("como-llegar");
      if (comoLlegar) {
        comoLlegar.href = urlMapaExterno();
        comoLlegar.target = "_blank";
        comoLlegar.rel = "noopener noreferrer";
        avisoExterno(comoLlegar);
      }
    }
  }

  function pintarTestimonios() {
    const seccion = document.getElementById("voces");
    const lista = document.getElementById("lista-testimonios");
    if (!seccion || !lista) return;
    const reales = Array.isArray(datos.testimonios)
      ? datos.testimonios.filter((item) => item && item.cita && item.nombre && !item.ejemplo)
      : [];
    if (!reales.length) {
      seccion.hidden = true;
      return;
    }
    seccion.hidden = false;
    lista.replaceChildren();
    reales.forEach((item) => {
      const cita = document.createElement("blockquote");
      cita.className = "cita revelar";
      const parrafo = document.createElement("p");
      parrafo.textContent = item.cita;
      const pie = document.createElement("footer");
      pie.textContent = item.nombre;
      if (item.detalle) {
        const detalle = document.createElement("span");
        detalle.textContent = item.detalle;
        pie.appendChild(detalle);
      }
      cita.append(parrafo, pie);
      lista.appendChild(cita);
    });
  }

  function pintarPie() {
    texto(document.getElementById("pie-nombre"), datos.nombre);
    texto(document.getElementById("pie-tagline"), datos.tagline);
    const legal = document.getElementById("pie-legal");
    if (legal) {
      legal.textContent = "© " + new Date().getFullYear() + " " + datos.nombre + ". " + datos.ciudad + ".";
    }
    if (Array.isArray(datos.redes) && datos.redes.length) {
      const redes = document.getElementById("pie-redes");
      if (!redes) return;
      redes.replaceChildren();
      datos.redes.forEach((red) => {
        if (!red || !red.url || !red.nombre) return;
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = red.url;
        a.textContent = red.nombre;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        avisoExterno(a);
        li.appendChild(a);
        redes.appendChild(li);
      });
    }
  }

  function pintarWhatsapp() {
    const url = urlWhatsapp(datos.mensajeWhatsapp || "");
    ["whatsapp", "enlace-whatsapp"].forEach((id) => {
      const enlace = document.getElementById(id);
      if (!enlace || !url) return;
      const etiqueta = enlace.querySelector(".sr-only");
      if (id === "enlace-whatsapp" && datos.whatsapp) {
        enlace.textContent = "WhatsApp " + datos.whatsapp;
      }
      enlace.href = url;
      enlace.target = "_blank";
      enlace.rel = "noopener noreferrer";
      if (etiqueta) enlace.appendChild(etiqueta);
      else avisoExterno(enlace);
    });
    const flotante = document.getElementById("whatsapp");
    if (flotante) flotante.setAttribute("aria-label", "Escribir por WhatsApp, se abre en una pestaña nueva");
  }

  function iniciarNav() {
    const boton = document.getElementById("nav-toggle");
    const nav = document.getElementById("navegacion");
    if (!boton || !nav) return;
    const etiqueta = boton.querySelector(".sr-only");

    function cerrado(abierto) {
      nav.classList.toggle("abierto", abierto);
      boton.setAttribute("aria-expanded", abierto ? "true" : "false");
      if (etiqueta) etiqueta.textContent = abierto ? "Cerrar navegación" : "Abrir navegación";
      document.body.classList.toggle("nav-abierta", abierto);
    }

    boton.addEventListener("click", () => {
      cerrado(!nav.classList.contains("abierto"));
    });

    nav.addEventListener("click", (evento) => {
      if (evento.target.closest("a")) cerrado(false);
    });

    document.addEventListener("keydown", (evento) => {
      if (evento.key !== "Escape") return;
      if (document.querySelector("dialog[open]")) return;
      cerrado(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 900) cerrado(false);
    });
  }

  function hoyBogota() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  function fechaValida(fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    const partes = fecha.split("-").map(Number);
    const probe = new Date(Date.UTC(partes[0], partes[1] - 1, partes[2]));
    return (
      probe.getUTCFullYear() === partes[0] &&
      probe.getUTCMonth() === partes[1] - 1 &&
      probe.getUTCDate() === partes[2]
    );
  }

  function diaSemana(fecha) {
    const partes = fecha.split("-").map(Number);
    return new Date(Date.UTC(partes[0], partes[1] - 1, partes[2])).getUTCDay();
  }

  function minutos(hora) {
    const match = String(hora || "").match(/^(\d{2}):(\d{2})$/);
    if (!match) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  }

  function normalizarHora(valor) {
    const match = String(valor || "").match(/^(\d{2}):(\d{2})/);
    return match ? match[1] + ":" + match[2] : "";
  }

  function turnosDe(fecha) {
    const servicio = (datos && datos.servicio) || {};
    const dia = String(diaSemana(fecha));
    return servicio[dia] || servicio[Number(dia)] || [];
  }

  function textoTurnos(turnos) {
    return turnos.map((par) => par[0] + "–" + par[1]).join(" y ");
  }

  function esFutura(fecha, hora) {
    if (fecha < hoyBogota()) return false;
    const cuando = new Date(fecha + "T" + hora + ":00-05:00");
    if (Number.isNaN(cuando.getTime())) return false;
    return cuando.getTime() >= Date.now() - 60000;
  }

  function limpio(valor) {
    return String(valor || "").replace(/\s+/g, " ").trim();
  }

  function leerReserva(form) {
    const campo = (nombre) => form.elements[nombre];
    return {
      nombre: limpio(campo("nombre").value),
      telefono: limpio(campo("telefono").value),
      fecha: limpio(campo("fecha").value),
      hora: normalizarHora(campo("hora").value),
      personas: limpio(campo("personas").value),
      notas: limpio(campo("notas").value),
    };
  }

  function validarReserva(reserva) {
    if (reserva.nombre.length < 2) {
      return { mensaje: "Escribe el nombre de la reserva.", campo: "reserva-nombre" };
    }
    const digitos = soloDigitos(reserva.telefono);
    if (digitos.length < 7 || digitos.length > 15) {
      return { mensaje: "Déjanos un teléfono para confirmar.", campo: "reserva-telefono" };
    }
    if (!fechaValida(reserva.fecha)) {
      return { mensaje: "Elige la fecha de la reserva.", campo: "reserva-fecha" };
    }
    if (!reserva.hora || minutos(reserva.hora) === null) {
      return { mensaje: "Elige la hora.", campo: "reserva-hora" };
    }
    if (!esFutura(reserva.fecha, reserva.hora)) {
      return { mensaje: "Elige una fecha y una hora que todavía no hayan pasado.", campo: "reserva-fecha" };
    }
    const turnos = turnosDe(reserva.fecha);
    const dia = NOMBRES_DIA[diaSemana(reserva.fecha)];
    if (!turnos.length) {
      return {
        mensaje: "El " + dia + " la casa está cerrada. Elige otro día.",
        campo: "reserva-fecha",
      };
    }
    const minuto = minutos(reserva.hora);
    const dentro = turnos.some((par) => minuto >= minutos(par[0]) && minuto <= minutos(par[1]));
    if (!dentro) {
      return {
        mensaje: "El " + dia + " servimos " + textoTurnos(turnos) + ".",
        campo: "reserva-hora",
      };
    }
    const personas = Number(reserva.personas);
    if (!Number.isInteger(personas) || personas < 1 || personas > 12) {
      return { mensaje: "La mesa es para 1 a 12 personas.", campo: "reserva-personas" };
    }
    if (reserva.notas.length > 400) {
      return { mensaje: "Las notas van hasta 400 caracteres.", campo: "reserva-notas" };
    }
    return null;
  }

  function mensajeReserva(reserva) {
    const saludo = datos.mensajeWhatsapp || "Hola, quiero reservar una mesa en " + datos.nombre + ".";
    const lineas = [
      saludo,
      "Nombre: " + reserva.nombre,
      "Teléfono: " + reserva.telefono,
      "Fecha: " + reserva.fecha,
      "Hora: " + reserva.hora,
      "Personas: " + reserva.personas,
    ];
    if (reserva.notas) lineas.push("Notas: " + reserva.notas);
    return lineas.join("\n");
  }

  function marcarCampos(idInvalido) {
    ["reserva-nombre", "reserva-telefono", "reserva-fecha", "reserva-hora", "reserva-personas", "reserva-notas"].forEach(
      (id) => {
        const campo = document.getElementById(id);
        if (!campo) return;
        const invalido = id === idInvalido;
        campo.setAttribute("aria-invalid", invalido ? "true" : "false");
        if (invalido) campo.setAttribute("aria-describedby", "reserva-error");
        else campo.removeAttribute("aria-describedby");
      }
    );
  }

  function fechaLarga(iso) {
    const partes = iso.split("-").map(Number);
    return new Intl.DateTimeFormat("es-CO", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(partes[0], partes[1] - 1, partes[2], 12)));
  }

  function iniciarReserva() {
    const form = document.getElementById("form-reserva");
    if (!form) return;
    const fecha = document.getElementById("reserva-fecha");
    const error = document.getElementById("reserva-error");
    const ok = document.getElementById("reserva-ok");
    const okTexto = document.getElementById("reserva-ok-texto");
    const okEnlace = document.getElementById("reserva-ok-enlace");
    const fijarMinimo = () => {
      if (fecha) fecha.min = hoyBogota();
    };
    fijarMinimo();
    if (fecha) fecha.addEventListener("focus", fijarMinimo);

    form.addEventListener("input", () => {
      if (!error || error.hidden) return;
      error.hidden = true;
      error.textContent = "";
    });

    form.addEventListener("submit", (evento) => {
      evento.preventDefault();
      fijarMinimo();
      const reserva = leerReserva(form);
      const fallo = validarReserva(reserva);
      if (fallo) {
        if (ok) ok.hidden = true;
        error.hidden = false;
        error.textContent = fallo.mensaje;
        marcarCampos(fallo.campo);
        const campo = document.getElementById(fallo.campo);
        if (campo) campo.focus();
        return;
      }
      const mensaje = mensajeReserva(reserva);
      const url = urlWhatsapp(mensaje);
      if (!url) {
        error.hidden = false;
        error.textContent = "Aún no tenemos el WhatsApp configurado. Llama al teléfono de la página para reservar.";
        marcarCampos("");
        return;
      }
      error.hidden = true;
      error.textContent = "";
      marcarCampos("");
      if (okTexto) {
        okTexto.textContent =
          "Listo. Abrimos WhatsApp con tu reserva del " + fechaLarga(reserva.fecha) + " a las " + reserva.hora + ". Envíala para confirmar la mesa.";
      }
      if (okEnlace) {
        okEnlace.href = url;
        okEnlace.target = "_blank";
        okEnlace.rel = "noopener noreferrer";
      }
      if (ok) ok.hidden = false;
      window.open(url, "_blank", "noopener");
    });
  }

  function iniciarLightbox() {
    const dialogo = document.getElementById("lightbox");
    const cerrar = document.getElementById("lightbox-cerrar");
    const anterior = document.getElementById("lightbox-anterior");
    const siguiente = document.getElementById("lightbox-siguiente");
    const grid = document.getElementById("galeria-grid");
    if (!dialogo || !cerrar || !grid) return;

    let imagen = null;
    let indice = 0;
    let origen = null;
    const pie = document.getElementById("lightbox-pie");

    function fotos() {
      return [...grid.querySelectorAll(".galeria-btn img")];
    }

    function asegurarImagen() {
      if (imagen) return imagen;
      imagen = document.createElement("img");
      imagen.id = "lightbox-img";
      imagen.alt = "";
      dialogo.insertBefore(imagen, dialogo.firstChild);
      return imagen;
    }

    function mostrar(i) {
      const lista = fotos();
      if (!lista.length) return;
      indice = (i + lista.length) % lista.length;
      const foto = lista[indice];
      const vista = asegurarImagen();
      vista.src = foto.currentSrc || foto.src;
      vista.alt = foto.alt;
      if (pie) pie.textContent = foto.alt || "";
      origen = foto.closest("button");
      if (!dialogo.open) {
        dialogo.showModal();
        cerrar.focus();
      }
    }

    grid.addEventListener("click", (evento) => {
      const boton = evento.target.closest(".galeria-btn");
      if (!boton) return;
      const lista = fotos();
      const foto = boton.querySelector("img");
      mostrar(Math.max(0, lista.indexOf(foto)));
    });

    cerrar.addEventListener("click", () => dialogo.close());
    if (anterior) anterior.addEventListener("click", () => mostrar(indice - 1));
    if (siguiente) siguiente.addEventListener("click", () => mostrar(indice + 1));

    dialogo.addEventListener("click", (evento) => {
      if (evento.target === dialogo) dialogo.close();
    });

    dialogo.addEventListener("close", () => {
      if (origen) origen.focus();
    });

    dialogo.addEventListener("keydown", (evento) => {
      if (evento.key === "ArrowRight") {
        evento.preventDefault();
        mostrar(indice + 1);
      } else if (evento.key === "ArrowLeft") {
        evento.preventDefault();
        mostrar(indice - 1);
      }
    });
  }

  function iniciarRevelado() {
    const nodos = document.querySelectorAll(".revelar");
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducido || !("IntersectionObserver" in window)) {
      nodos.forEach((nodo) => nodo.classList.add("visible"));
      return;
    }
    document.documentElement.classList.add("animar");
    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          entrada.target.classList.add("visible");
          observador.unobserve(entrada.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    nodos.forEach((nodo) => observador.observe(nodo));
  }

  function iniciarBarra() {
    const barra = document.getElementById("barra");
    if (!barra) return;
    const actualizar = () => barra.classList.toggle("scrolled", window.scrollY > 12);
    actualizar();
    window.addEventListener("scroll", actualizar, { passive: true });
  }

  function iniciarParallax() {
    const lienzo = document.querySelector(".hero-lienzo");
    const hero = document.querySelector(".hero");
    if (!lienzo || !hero || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let activo = false;
    const observador = new IntersectionObserver(
      (entradas) => {
        activo = entradas.some((entrada) => entrada.isIntersecting);
        if (!activo) lienzo.style.transform = "";
      },
      { threshold: 0 }
    );
    observador.observe(hero);
    let pendiente = false;
    window.addEventListener(
      "scroll",
      () => {
        if (!activo || pendiente) return;
        pendiente = true;
        requestAnimationFrame(() => {
          pendiente = false;
          if (window.innerWidth < 900) {
            lienzo.style.transform = "";
            return;
          }
          const y = Math.max(-28, Math.min(28, window.scrollY * 0.06));
          lienzo.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
        });
      },
      { passive: true }
    );
  }

  function iniciarScrollSpy() {
    const secciones = [...document.querySelectorAll("main section[id]")].filter((seccion) => !seccion.hidden);
    const enlaces = [...document.querySelectorAll("#navegacion a")];
    if (!("IntersectionObserver" in window) || !enlaces.length) return;

    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          const id = "#" + entrada.target.id;
          enlaces.forEach((enlace) => {
            const activo = enlace.getAttribute("href") === id;
            enlace.classList.toggle("activo", activo);
            if (activo) enlace.setAttribute("aria-current", "true");
            else enlace.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );

    secciones.forEach((seccion) => observador.observe(seccion));
  }

  function revelarEstatico() {
    document.documentElement.classList.remove("animar");
    document.querySelectorAll(".revelar").forEach((nodo) => nodo.classList.add("visible"));
  }

  function iniciar() {
    iniciarNav();
    iniciarReserva();
    if (!datos || !datos.nombre) return;
    try {
      pintarIdentidad();
      pintarCarta();
      pintarGaleria();
      pintarVisita();
      pintarTestimonios();
      pintarPie();
      pintarWhatsapp();
      iniciarLightbox();
      iniciarRevelado();
      iniciarBarra();
      iniciarParallax();
      iniciarScrollSpy();
    } catch (error) {
      revelarEstatico();
    }
  }

  iniciar();
})();
