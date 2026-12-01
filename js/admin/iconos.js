const apertura = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
const cierre = "</svg>";

const CUERPO = {
  resumen: '<rect x="4" y="4" width="6.5" height="6.5"/><rect x="13.5" y="4" width="6.5" height="6.5"/><rect x="4" y="13.5" width="6.5" height="6.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5"/>',
  pedidos: '<path d="M8 4.5h8A1.5 1.5 0 0 1 17.5 6v13l-2.2-1.4L13 19l-2.2-1.4L8.5 19l-2.2-1.4L4.5 19V6A1.5 1.5 0 0 1 6 4.5z"/><path d="M8 9h8M8 12.5h8M8 16h5"/>',
  mesas: '<circle cx="8" cy="9" r="3.2"/><rect x="13" y="6" width="6.5" height="6.5"/><path d="M4.5 18.5h6M14 18.5h6"/>',
  reservas: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 9.5h16M8 3.5v3M16 3.5v3"/>',
  inventario: '<path d="M4 8.5 12 4l8 4.5-8 4.5z"/><path d="M4 8.5V16l8 4 8-4V8.5"/><path d="M12 13v7"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  buscar: '<circle cx="11" cy="11" r="5.5"/><path d="M15.5 15.5 20 20"/>',
  alerta: '<path d="M12 4.5 3.5 19h17z"/><path d="M12 10v4.5"/><path d="M12 17.2h.01"/>',
  reloj: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.5l3 2"/>',
  personas: '<circle cx="9" cy="8" r="2.4"/><circle cx="16" cy="9" r="2"/><path d="M4.5 18.5c.6-2.6 2.6-4 4.5-4s3.9 1.4 4.5 4M14 14.6c1.3-.4 2.6-.2 3.6.6 1 .8 1.6 2 1.9 3.3"/>',
  basura: '<path d="M5 8h14M9.5 8V5.5h5V8M8 8l.7 11h6.6L16 8"/>',
  lapiz: '<path d="M13.5 6.5 17.5 10.5 8 20H4v-4z"/><path d="M12 8 16 12"/>',
  chat: '<path d="M6 16.5 4 20l4.2-1.5A8 8 0 1 0 6 16.5z"/>',
  recibo: '<path d="M7 3.5h10v17l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2z"/><path d="M9.5 8h5M9.5 12h5"/>',
  fuego: '<path d="M12 3s4 3.2 4 7.2a4 4 0 0 1-8 0c0-1.2.6-2.2 1.2-3 0 1.6 1.1 2.4 1.8 2.4C11 8.2 12 6.4 12 3z"/><path d="M9.2 14.2c.2 2 1.4 3.3 2.8 3.3 1.8 0 3-1.4 3-3.2 0-1.6-1-2.6-1-2.6s.2 1.2-.4 1.8c-.4-1.4-1.6-2.5-1.6-2.5s.1 1.5-.8 2.4c-.6-1-.8-2-.8-2s-1.4 1.6-1.2 2.8z"/>',
  cheque: '<path d="M5 12.5 9.2 17 19 7"/>',
  copiar: '<rect x="8" y="8" width="11" height="11" rx="1.5"/><path d="M6 15.5H5.5A1.5 1.5 0 0 1 4 14V5.5A1.5 1.5 0 0 1 5.5 4H14a1.5 1.5 0 0 1 1.5 1.5V6"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  libre: '<circle cx="12" cy="12" r="7"/>',
  caja: '<path d="M3.5 8h17v10.5h-17z"/><path d="M3.5 12h17M12 8v12.5"/>',
};

export function icono(nombre) {
  const cuerpo = CUERPO[nombre] || CUERPO.alerta;
  return `${apertura}${cuerpo}${cierre}`;
}
