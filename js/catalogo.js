// Catálogo único de sistemas y webs. Lo usan la página y el servicio de vigilancia.
// Para añadir un sistema: una línea aquí y, si es nuevo, su icono en ICONOS.
//
// salud.url    dirección que dice de verdad si funciona
// salud.tipo   'json' = exige respuesta 200 con ok/estado correcto · 'html' = exige 200 y página web
// salud.como   comparte la comprobación con otro sistema (mismo servidor)
// salud.cors   true si el navegador puede leer la respuesta sin intermediarios

const central = 'https://firztnet-backend-production.up.railway.app/api/salud';

export const SISTEMAS = [
  { id: 'hosteleria', nombre: 'Hostelería', tag: 'Bares y restaurantes', url: 'https://hosteleria.firztnet.es/', c1: '#e0a24a', c2: '#a24f22', salud: { url: 'https://hosteleria.firztnet.es/api/health', tipo: 'json' } },
  { id: 'peluquerias', nombre: 'Peluquerías', tag: 'Salones de belleza', url: 'https://peluquerias.firztnet.es/', c1: '#d0679a', c2: '#7a3f93', salud: { url: 'https://peluquerias.firztnet.es/api/health', tipo: 'json' } },
  { id: 'talleres', nombre: 'Talleres', tag: 'Talleres mecánicos', url: 'https://talleres.firztnet.es/', c1: '#3b82f6', c2: '#c2410c', salud: { url: 'https://talleres.firztnet.es/api/health', tipo: 'json' } },
  { id: 'reformas', nombre: 'Reformas', tag: 'Obras, fichaje y presupuestos', url: 'https://reformas.firztnet.es/', c1: '#3a6ea5', c2: '#0b1020', salud: { url: 'https://reformas.firztnet.es/health', tipo: 'json', cors: true } },
  { id: 'logistica', nombre: 'Logística', tag: 'Rutas y repartos', url: 'https://logistica.firztnet.es/', c1: '#38bdf8', c2: '#1e40af', salud: { url: 'https://logistica.firztnet.es/health', tipo: 'json' } },
  { id: 'central', nombre: 'Central', tag: 'El centro de todos tus sistemas', url: 'https://central.firztnet.es/', c1: '#8b5cf6', c2: '#ec4899', salud: { url: central, tipo: 'json' } },
  { id: 'reciclaje', nombre: 'Reciclaje', tag: 'Chatarrerías y desguaces', url: 'https://admin.reciclar.firztnet.es/plataforma/', c1: '#e3853f', c2: '#3a3f44', salud: { url: 'https://admin.reciclar.firztnet.es/api/health', tipo: 'json' } },
  { id: 'campus', nombre: 'Campus · mi agenda', tag: 'Agenda y cuentas de estudiantes', url: 'https://campus.firztnet.es/admin', c1: '#2dd4bf', c2: '#0d4a5a', salud: { url: 'https://campus.firztnet.es/', tipo: 'html', cors: true } },
  { id: 'pos', nombre: 'Punto de venta', tag: 'Tiendas: alimentación, ropa y más', url: 'https://central.firztnet.es/?ver=punto-venta', c1: '#22c55e', c2: '#0b5d3b', salud: { como: 'central' } },
  { id: 'finanzas', nombre: 'Finanzas', tag: 'Cuentas, facturas e impuestos', url: 'https://finanzas.firztnet.es/admin/', c1: '#34d399', c2: '#0e7490', salud: { url: 'https://finanzas.firztnet.es/api/health', tipo: 'json' } },
  { id: 'parking', nombre: 'Parking', tag: 'Parkings y lavado de coches', url: 'https://parking.firztnet.es/superadmin/', c1: '#facc15', c2: '#ca8a04', salud: { url: 'https://parking.firztnet.es/api/health', tipo: 'json' } },
  { id: 'viajes', nombre: 'Viajes', tag: 'Agencias de viajes', url: 'https://viajes.firztnet.es/', c1: '#ff8063', c2: '#b23415', salud: { url: 'https://viajes.firztnet.es/api/health', tipo: 'json' } },
];

export const WEBS = [
  { id: 'web', nombre: 'Firztnet · reparaciones', tag: 'Soporte técnico en Madrid', url: 'https://firztnet.es/', dir: 'firztnet.es', c1: '#0d1730', c2: '#070b14', tinta: '#34e0a1', salud: { url: 'https://firztnet.es/', tipo: 'html' } },
  { id: 'globo', nombre: 'Firztweb', tag: 'Webs y apps a medida', url: 'https://webs.firztnet.es/', dir: 'webs.firztnet.es', c1: '#2c1f47', c2: '#140e21', tinta: '#b48cff', salud: { url: 'https://webs.firztnet.es/', tipo: 'html', cors: true } },
  { id: 'barras', nombre: 'TechCompara', tag: 'Comparativas de informática', url: 'https://techcompara.es/', dir: 'techcompara.es', c1: '#0f5f66', c2: '#0a3236', tinta: '#ffa23a', salud: { url: 'https://techcompara.es/', tipo: 'html' } },
  { id: 'tarjeta', nombre: 'Tarjeta digital', tag: 'Roberto Bazan · contacto y QR', url: 'https://firztnet.es/tarjeta/', dir: 'firztnet.es/tarjeta', c1: '#3a2a12', c2: '#120d07', tinta: '#e8c27a', tarjeta: true, salud: { url: 'https://firztnet.es/tarjeta/', tipo: 'html' } },
];

export const TODOS = [...SISTEMAS, ...WEBS];
export const buscarSistema = (id) => TODOS.find((s) => s.id === id);

export const ICONOS = {
  hosteleria: '<path d="M38 50h38v18a19 19 0 0 1-38 0z"/><path d="M76 54h6a8 8 0 0 1 0 16h-6"/><path d="M46 30c0 6 6 6 6 12M58 30c0 6 6 6 6 12"/>',
  peluquerias: '<circle cx="42" cy="82" r="10"/><circle cx="78" cy="82" r="10"/><path d="m48 74 38-48M72 74 34 26"/>',
  talleres: '<path d="M24 76V64l11-19a8 8 0 0 1 7-4h36a8 8 0 0 1 7 4l11 19v12a4 4 0 0 1-4 4H28a4 4 0 0 1-4-4z"/><circle cx="42" cy="80" r="8"/><circle cx="78" cy="80" r="8"/>',
  reformas: '<path d="M30 60 60 34 90 60"/><path d="M38 54v34h44V54"/><path d="M53 88V66h14v22"/>',
  logistica: '<path d="M24 40h46v38H24zM70 54h16l12 14v10H70"/><circle cx="40" cy="84" r="8"/><circle cx="82" cy="84" r="8"/>',
  central: '<path d="M60 20 92 38v44L60 100 28 82V38z"/><circle cx="60" cy="60" r="12"/>',
  reciclaje: '<path d="M44 48 54 32a7 7 0 0 1 12 0l9 14M83 64l7 13a7 7 0 0 1-6 10H67M50 87H36a7 7 0 0 1-6-10l7-13"/>',
  campus: '<path d="M20 52 60 36l40 16-40 16z"/><path d="M38 60v16c12 9 32 9 44 0V60"/>',
  pos: '<path d="M30 46h60l-6 34H36z"/><path d="M44 46c0-10 7-16 16-16s16 6 16 16"/><path d="M28 92h64"/>',
  finanzas: '<path d="M28 42h58a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6z"/><path d="M92 58H76a8 8 0 0 0 0 16h16"/>',
  parking: '<rect x="30" y="26" width="60" height="68" rx="12"/><path d="M50 80V42h14a11 11 0 0 1 0 22H50"/>',
  viajes: '<path d="M98 24 22 56l26 12zM98 24 48 68v26l16-18 20 10z"/>',
  web: '<rect x="28" y="34" width="64" height="42" rx="5"/><path d="M46 90h28M60 76v14"/>',
  globo: '<circle cx="60" cy="60" r="30"/><path d="M30 60h60M60 30c-12 14-12 46 0 60M60 30c12 14 12 46 0 60"/>',
  barras: '<path d="M34 88V68M52 88V48M70 88V58M88 88V34"/>',
  tarjeta: '<rect x="24" y="36" width="72" height="48" rx="7"/><circle cx="46" cy="56" r="8"/><path d="M34 74c3-7 8-10 12-10s9 3 12 10M66 52h18M66 62h14"/>',
};
