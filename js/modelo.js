// Modelo de datos: qué es una tarea, cómo se limpia, se fusiona, se importa y se migra.
//
// Registro { id, tipo:'tarea', titulo, sistema, vence, impacto 1-5, minutos, momento, notas,
//            hasta (pospuesta), estado:'abierta'|'hecha', hechaDia, hechaEl, dedicado (segundos),
//            creada, actualizada, borrada, sucia (falta por sincronizar) }
// Registro { id:'dia-AAAA-MM-DD', tipo:'ganado', dia, … }  → día con la bandeja a cero
import { dia, esDia, huella } from './util.js';

export const IMPACTOS = { 5: 'Muy alto', 4: 'Alto', 3: 'Normal', 2: 'Bajo', 1: 'Mínimo' };
export const MOMENTOS = { auto: 'Automático', manana: 'Por la mañana', tarde: 'Por la tarde', noche: 'Por la noche' };

const entre = (v, min, max, def) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== '' && v != null ? Math.min(max, Math.max(min, n)) : def; };
export const nuevoId = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Devuelve una tarea completa y válida, o null si no hay título que salvar. */
export function normalizar(t, ahora = Date.now()) {
  if (!t || typeof t !== 'object') return null;
  if (t.tipo === 'ganado') return esDia(t.dia) ? { id: 'dia-' + t.dia, tipo: 'ganado', dia: t.dia, actualizada: entre(t.actualizada, 0, 9e15, ahora), borrada: !!t.borrada, sucia: t.sucia ?? 1 } : null;
  const titulo = String(t.titulo ?? '').trim().slice(0, 300);
  if (!titulo) return null;
  const hecha = t.estado === 'hecha';
  return {
    id: String(t.id || nuevoId()).slice(0, 80), tipo: 'tarea', titulo,
    sistema: String(t.sistema || 'central').slice(0, 40),
    vence: esDia(t.vence) ? t.vence : dia(),
    impacto: entre(t.impacto, 1, 5, 3), minutos: entre(t.minutos, 1, 6000, 15),
    momento: MOMENTOS[t.momento] ? t.momento : 'auto',
    notas: String(t.notas ?? '').slice(0, 4000),
    hasta: esDia(t.hasta) ? t.hasta : null,
    estado: hecha ? 'hecha' : 'abierta',
    hechaDia: hecha ? (esDia(t.hechaDia) ? t.hechaDia : dia()) : null,
    hechaEl: hecha ? entre(t.hechaEl, 0, 9e15, null) : null,
    dedicado: entre(t.dedicado, 0, 9e7, 0),
    creada: t.creada === null ? null : entre(t.creada, 0, 9e15, ahora), actualizada: entre(t.actualizada, 0, 9e15, ahora),
    borrada: !!t.borrada, sucia: t.sucia ?? 1,
  };
}

/** Junta registros: gana siempre el cambio más reciente. Devuelve los que han cambiado. */
export function fusionar(mapa, entrantes, { empate = false } = {}) {
  const cambiados = [];
  for (const r of entrantes) {
    const local = mapa.get(r.id);
    if (!local || r.actualizada > local.actualizada || (empate && r.actualizada === local.actualizada)) { mapa.set(r.id, r); cambiados.push(r); }
  }
  return cambiados;
}

/** Convierte lo que guardaba la mesa antigua (mesa-tareas y mesa-hechas) sin perder nada.
 *  Los identificadores salen del contenido: repetir la migración no duplica. */
export function migrarAntiguo(tareas, hechas) {
  const vistos = new Map(), salida = [];
  const id = (pre, clave) => { const n = (vistos.get(pre + clave) || 0) + 1; vistos.set(pre + clave, n); return `${pre}-${huella(clave)}${n > 1 ? '-' + n : ''}`; };
  for (const t of Array.isArray(tareas) ? tareas : []) {
    const r = normalizar({ ...t, id: id('m', `${t?.titulo}|${t?.sistema}`), estado: 'abierta', actualizada: 1 });
    if (r) salida.push(r);
  }
  for (const h of Array.isArray(hechas) ? hechas : []) {
    const r = normalizar({ titulo: h?.titulo, sistema: h?.sistema, vence: h?.dia, hechaDia: h?.dia, estado: 'hecha', id: id('h', `${h?.titulo}|${h?.sistema}|${h?.dia}`), actualizada: 1 });
    if (r) { r.creada = r.hechaEl = null; salida.push(r); }
  }
  return salida;
}

/** Historial antiguo { id: { dia: [ok, total] } } → filas { sistema, dia, ok, total }. */
export const migrarHistorial = (h) => Object.entries(h && typeof h === 'object' ? h : {}).flatMap(([sistema, dias]) =>
  Object.entries(dias || {}).filter(([d, r]) => esDia(d) && Array.isArray(r)).map(([d, r]) => ({ clave: `${sistema}|${d}`, sistema, dia: d, ok: Number(r[0]) || 0, total: Number(r[1]) || 0, sumaMs: 0 })));

export const exportar = (registros, dias) => ({
  formato: 'firztnet-mesa', version: 2, creada: new Date().toISOString(),
  registros: registros.map(({ sucia, ...r }) => r), historial: dias,
});

/** Lee un archivo exportado (nuevo o de la mesa antigua). Lanza un error entendible si no vale. */
export function leerImportacion(texto) {
  let d; try { d = JSON.parse(texto); } catch { throw new Error('El archivo no es una copia válida (no es JSON).'); }
  if (d?.formato === 'firztnet-mesa') {
    if (d.version > 2) throw new Error('Esta copia es de una versión más nueva de la mesa.');
    const registros = (d.registros || []).map((r) => normalizar({ ...r, sucia: 1 })).filter(Boolean);
    const historial = (d.historial || []).filter((h) => h && esDia(h.dia) && h.sistema).map((h) => ({ clave: `${h.sistema}|${h.dia}`, sistema: String(h.sistema), dia: h.dia, ok: Number(h.ok) || 0, total: Number(h.total) || 0, sumaMs: Number(h.sumaMs) || 0 }));
    return { registros, historial };
  }
  const json = (v) => typeof v === 'string' ? JSON.parse(v) : v;
  const tareas = Array.isArray(d) ? d : json(d?.['mesa-tareas']), hechas = json(d?.['mesa-hechas']);
  if (!Array.isArray(tareas) && !Array.isArray(hechas)) throw new Error('No encuentro tareas en ese archivo.');
  return { registros: migrarAntiguo(tareas, hechas), historial: migrarHistorial(json(d?.['mesa-historial'])) };
}
