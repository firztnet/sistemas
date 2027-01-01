// El estado de la mesa: memoria + guardado local + aviso a las pantallas y a las otras pestañas.
import { abrirAlmacen } from './almacen.js';
import { dia, masDias, difDias } from './util.js';
import { fusionar, migrarAntiguo, migrarHistorial, normalizar, nuevoId } from './modelo.js';
import { visibles } from './prioridad.js';

export const EJEMPLO = new URLSearchParams(location.search).has('ejemplo');
export const registros = new Map();   // id → registro
export const dias = new Map();        // «sistema|dia» → { ok, total, sumaMs }
export const ajustes = new Map();     // clave → valor
export const salud = { porId: {}, cuando: null, origen: 'navegador', comprobando: false, sinRed: false, incidencias: [] };

const bus = new EventTarget();
export const alCambiar = (que, f) => bus.addEventListener(que, (e) => f(e.detail));
export const emitir = (que, detalle) => bus.dispatchEvent(new CustomEvent(que, { detail: detalle }));

let almacen, canal;
const nombre = EJEMPLO ? 'mesa-ejemplo' : 'mesa';
const leerViejo = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const fallo = (e) => { console.error(e); emitir('aviso', { texto: 'No se ha podido guardar en este dispositivo. Exporta la bandeja por seguridad.', tipo: 'mal' }); };

async function cargar() {
  const [r, d, a] = await Promise.all(['registros', 'dias', 'ajustes'].map((t) => almacen.todo(t)));
  registros.clear(); dias.clear(); ajustes.clear();
  for (const x of r) registros.set(x.id, x);
  for (const x of d) dias.set(x.clave, x);
  for (const x of a) ajustes.set(x.clave, x.valor);
}

/** Trae lo que tuviera la mesa antigua. Se puede repetir: no duplica, y lo antiguo no se borra nunca. */
async function migrar() {
  const crudo = ['mesa-tareas', 'mesa-hechas', 'mesa-historial'].map((k) => localStorage.getItem(k));
  const marca = crudo.map((x) => x ?? '').join('\u0001');
  if (crudo.every((x) => x == null) || ajustes.get('migrado') === marca) return 0;
  const primera = !ajustes.has('migrado');
  const nuevos = fusionar(registros, migrarAntiguo(leerViejo('mesa-tareas'), leerViejo('mesa-hechas')));
  const filas = migrarHistorial(leerViejo('mesa-historial')).filter((f) => f.total > (dias.get(f.clave)?.total || 0));
  filas.forEach((f) => dias.set(f.clave, f));
  await almacen.poner('registros', nuevos); await almacen.poner('dias', filas);
  if (primera) { const o = leerViejo('mesa-orden'); if (o) await ajustar('orden', o); const u = leerViejo('mesa-ultimo'); if (u) await ajustar('ultimaVisita', u); }
  await ajustar('migrado', marca);
  return nuevos.length;
}

export async function iniciar() {
  almacen = await abrirAlmacen(nombre);
  await cargar();
  let migradas = 0;
  if (EJEMPLO) { const { sembrar } = await import('./ejemplo.js'); if (!registros.size) { const s = sembrar(); s.registros.forEach((x) => registros.set(x.id, x)); s.dias.forEach((x) => dias.set(x.clave, x)); await almacen.poner('registros', s.registros); await almacen.poner('dias', s.dias); } }
  else { migradas = await migrar(); navigator.storage?.persist?.().catch(() => {}); }
  const viejos = [...dias.values()].filter((f) => difDias(f.dia) < -60).map((f) => f.clave);
  viejos.forEach((c) => dias.delete(c)); almacen.quitar('dias', viejos).catch(() => {});
  if ('BroadcastChannel' in window) { canal = new BroadcastChannel(nombre); canal.onmessage = async () => { await cargar(); emitir('tareas', { deFuera: true }); emitir('salud'); }; }
  return { migradas, clase: almacen.clase };
}

export async function ajustar(clave, valor) {
  ajustes.set(clave, valor);
  try { await (valor === undefined ? almacen.quitar('ajustes', [clave]) : almacen.poner('ajustes', [{ clave, valor }])); } catch (e) { fallo(e); }
}

/** Guarda registros ya fusionados en memoria. */
export async function guardarRegistros(lista, { deFuera = false } = {}) {
  if (!lista.length) return;
  emitir('tareas', { deFuera });
  try { await almacen.poner('registros', lista); canal?.postMessage('cambio'); } catch (e) { fallo(e); }
}
export async function guardarDias(filas) {
  filas.forEach((f) => dias.set(f.clave, f));
  try { await almacen.poner('dias', filas); } catch (e) { fallo(e); }
}

/* ---------- Acciones ---------- */
function cambiar(id, cambios) {
  const t = registros.get(id); if (!t) return null;
  // Siempre posterior a lo que se estaba viendo, aunque el reloj del aparato vaya atrasado
  const n = { ...t, ...cambios, actualizada: Math.max(Date.now(), t.actualizada + 1), sucia: 1 };
  registros.set(id, n); guardarRegistros([n]); return n;
}
const conVuelta = (id, hacer) => { const antes = registros.get(id); if (!antes) return () => {}; hacer(antes); return () => cambiar(id, antes); };

export const crear = (datos) => { const t = normalizar({ ...datos, id: nuevoId() }); if (t) { registros.set(t.id, t); guardarRegistros([t]); } return t; };
export const editar = (id, datos) => { const t = registros.get(id); return t && cambiar(id, normalizar({ ...t, ...datos })); };
export const hecha = (id) => { const volver = conVuelta(id, () => cambiar(id, { estado: 'hecha', hechaDia: dia(), hechaEl: Date.now(), hasta: null })); const ganado = mirarDiaGanado(); return () => { volver(); if (ganado) cambiar(ganado, { borrada: true }); }; };
export const aManana = (id) => { const v = conVuelta(id, (t) => cambiar(id, { hasta: masDias(1), vence: difDias(t.vence) < 1 ? masDias(1) : t.vence })); return v; };
export const reabrir = (id) => cambiar(id, { estado: 'abierta', hechaDia: null, hechaEl: null, borrada: false });
export const borrar = (id) => conVuelta(id, () => cambiar(id, { borrada: true }));
export const dedicar = (id, segundos) => { const t = registros.get(id); if (t && segundos >= 1) cambiar(id, { dedicado: t.dedicado + Math.round(segundos) }); };
export const abiertas = () => visibles([...registros.values()]);

/** Bandeja a cero = día ganado: no queda nada urgente ni de hoy, y hoy se ha cerrado algo. */
export const deHoy = () => abiertas().filter((t) => t.grupo !== 'despues');
function mirarDiaGanado() {
  const id = 'dia-' + dia();
  if (deHoy().length || (registros.has(id) && !registros.get(id).borrada)) return null;
  const r = normalizar({ tipo: 'ganado', dia: dia(), actualizada: Math.max(Date.now(), (registros.get(id)?.actualizada || 0) + 1) });
  registros.set(id, r); guardarRegistros([r]); emitir('ganado'); return id;
}

export async function importarTodo({ registros: rs, historial }) {
  const nuevos = fusionar(registros, rs);
  const filas = historial.filter((f) => f.total > (dias.get(f.clave)?.total || 0));
  await guardarRegistros(nuevos); await guardarDias(filas); emitir('salud');
  return nuevos.filter((r) => r.tipo === 'tarea').length;
}
