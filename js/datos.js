/**
 * Casa Lumbre — textos, carta, horarios y fotos.
 * Edita este archivo y recarga. El HTML de Visítanos
 * repite horario, dirección y teléfonos por si el JS falla:
 * si cambias esos datos, cámbialos también ahí.
 *
 * CARTA DE EJEMPLO
 * No hay platos reales. ejemplo: true y precio: null
 * se muestran como "Consultar". Cuando exista la carta,
 * quita ejemplo y escribe el precio en pesos, sin puntos:
 * 46000 se ve con Intl.NumberFormat.
 *
 * FOTOS
 * Las WebP están en img/. No llegaron chef, plato-01…06
 * ni bebida-01: no hay retrato ni fotos de esos platos.
 * hero y casa usan la misma foto del comedor.
 */
const WHATSAPP_RESERVAS = "+57 310 321 8845";

const RESTAURANTE = {
  nombre: "Casa Lumbre",
  ciudad: "Medellín",
  barrio: "El Poblado",
  tituloPagina: "Casa Lumbre · El Poblado, Medellín",
  resumen:
    "Casa Lumbre, cocina de brasa y horno de leña en El Poblado, Medellín. Fuego lento y producto de temporada.",
  tagline: "Fuego lento y producto de temporada",
  lineas: ["Casa", "Lumbre"],
  ceja: "El Poblado",
  titular: "El fuego hace la casa.",
  historia: [
    "Mariana Vélez cocina en esta casa de 1948, en El Poblado. El fuego es brasa y horno de leña.",
    "La carta cambia con la semana. Llega huerta del Oriente, pescado del Pacífico y quesos de Boyacá.",
  ],
  retratoPie: "La cocina, frente al horno",
  notaCarta: "Carta de ejemplo. Confirmamos platos y precios en la mesa.",
  cartaEjemplo: true,

  telefono: "+57 604 322 4810",
  whatsapp: WHATSAPP_RESERVAS,
  mensajeWhatsapp: "Hola, quiero reservar una mesa en Casa Lumbre.",
  correo: "hola@casalumbre.co",
  direccion: ["Carrera 37 #8A-15", "El Poblado, Medellín"],
  mapa: "Carrera 37 #8A-15, El Poblado, Medellín, Colombia",

  /* Día JS: 0 domingo … 6 sábado. Turnos [abre, cierra], inclusive. */
  servicio: {
    0: [["12:00", "16:00"]],
    1: [],
    2: [["12:00", "15:00"], ["18:30", "22:30"]],
    3: [["12:00", "15:00"], ["18:30", "22:30"]],
    4: [["12:00", "15:00"], ["18:30", "22:30"]],
    5: [["12:00", "15:30"], ["18:30", "23:30"]],
    6: [["12:00", "15:30"], ["18:30", "23:30"]],
  },
  horarios: [
    { dia: "Lunes", horas: "Cerrado", diaSemana: 1 },
    { dia: "Martes", horas: "12:00–15:00 · 18:30–22:30", diaSemana: 2 },
    { dia: "Miércoles", horas: "12:00–15:00 · 18:30–22:30", diaSemana: 3 },
    { dia: "Jueves", horas: "12:00–15:00 · 18:30–22:30", diaSemana: 4 },
    { dia: "Viernes", horas: "12:00–15:30 · 18:30–23:30", diaSemana: 5 },
    { dia: "Sábado", horas: "12:00–15:30 · 18:30–23:30", diaSemana: 6 },
    { dia: "Domingo", horas: "12:00–16:00", diaSemana: 0 },
  ],
  redes: [
    { nombre: "Instagram", url: "https://instagram.com/casalumbre.medellin" },
    { nombre: "Facebook", url: "https://facebook.com/casalumbre.medellin" },
  ],

  carta: [
    {
      id: "entradas",
      nombre: "Entradas",
      nota: "Para abrir.",
      platos: [
        {
          nombre: "Tartar de atún del Pacífico",
          descripcion: "Atún, aguacate, ají dulce y chips de plátano.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Burrata con tomate de árbol",
          descripcion: "Tomate de árbol asado, albahaca y aceite de hierbas.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Croquetas de yuca",
          descripcion: "Yuca, queso costeño y alioli de cilantro.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Ceviche de camarón",
          descripcion: "Camarón, leche de tigre y maíz tostado.",
          precio: null,
          ejemplo: true,
        },
      ],
    },
    {
      id: "brasa",
      nombre: "Brasa y horno",
      nota: "Del fuego.",
      platos: [
        {
          nombre: "Pulpo a la brasa",
          descripcion: "Tentáculo al fuego, puré de papa criolla y pimentón ahumado.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Costilla corta glaseada",
          descripcion: "Lacada con panela, yuca confitada y jus.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Pescado del día",
          descripcion: "A la plancha, con arroz de coco y ají suave.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Risotto de maíz",
          descripcion: "Maíz tierno, queso paipa y hongos.",
          precio: null,
          ejemplo: true,
        },
      ],
    },
    {
      id: "postres",
      nombre: "Postres",
      nota: "Para cerrar.",
      platos: [
        {
          nombre: "Volcán de chocolate",
          descripcion: "Chocolate al 70% y helado de café.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Tres leches de coco",
          descripcion: "Bizcocho, crema de coco y maracuyá.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Flan de arequipe",
          descripcion: "Con sal marina.",
          precio: null,
          ejemplo: true,
        },
      ],
    },
    {
      id: "bebidas",
      nombre: "Bebidas",
      nota: "Para acompañar.",
      platos: [
        {
          nombre: "Limonada de hierbabuena",
          descripcion: "Limón, hierbabuena y panela.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Jugo de lulo",
          descripcion: "Lulo exprimido, sin azúcar añadida.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Maracuyá y ginebra",
          descripcion: "Maracuyá, ginebra y hielo.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Copa de vino de la casa",
          descripcion: "Tinto o blanco, de la botella abierta.",
          precio: null,
          ejemplo: true,
        },
        {
          nombre: "Café de origen",
          descripcion: "Filtrado de la semana.",
          precio: null,
          ejemplo: true,
        },
      ],
    },
  ],

  /* Si #galeria-grid ya tiene fotos, el HTML manda y esto no las repinta. */
  galeria: [
    {
      imagen: "img/hero-1280.webp",
      srcset: "img/hero-640.webp 640w, img/hero-800.webp 800w, img/hero-1280.webp 1280w, img/hero-1376.webp 1376w",
      sizes: "(min-width: 800px) 92vw, 100vw",
      width: 1376,
      height: 768,
      alt: "Comedor de Casa Lumbre: mesas vestidas, lámparas de bronce y el horno de leña al fondo",
    },
    {
      imagen: "img/barra-928.webp",
      srcset: "img/barra-640.webp 640w, img/barra-800.webp 800w, img/barra-928.webp 928w",
      sizes: "(min-width: 800px) 46vw, 100vw",
      width: 928,
      height: 1152,
      alt: "Barra de madera con copas, botellas iluminadas y un cóctel con hielo en primer plano",
    },
    {
      imagen: "img/mesa-928.webp",
      srcset: "img/mesa-640.webp 640w, img/mesa-800.webp 800w, img/mesa-928.webp 928w",
      sizes: "(min-width: 800px) 46vw, 100vw",
      width: 928,
      height: 1152,
      alt: "Mesa junto a la ventana, con platos, copas de vino y el jardín de fondo",
    },
    {
      imagen: "img/horno-1264.webp",
      srcset: "img/horno-640.webp 640w, img/horno-800.webp 800w, img/horno-1264.webp 1264w",
      sizes: "(min-width: 800px) 92vw, 100vw",
      width: 1264,
      height: 848,
      alt: "Dos cocineros trabajan la parrilla frente al horno de leña",
    },
    {
      imagen: "img/costilla-1280.webp",
      srcset: "img/costilla-640.webp 640w, img/costilla-800.webp 800w, img/costilla-1280.webp 1280w",
      sizes: "(min-width: 800px) 92vw, 100vw",
      width: 1280,
      height: 714,
      alt: "Costilla glaseada con yuca dorada y salsa, servida en cerámica clara",
    },
  ],

  /* Sin reseñas reales: la sección se oculta. */
  testimonios: [],
};
