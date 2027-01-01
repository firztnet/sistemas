// Comprobar sistemas desde el navegador, mientras no haya servicio.
// Dos niveles honestos: «verificado» (se ha leído la respuesta de salud) y «contesta»
// (el servidor responde, pero el navegador no deja leer qué dice).
import { TODOS } from './catalogo.js';
import { dias, salud, ajustes, ajustar, guardarDias, emitir } from './estado.js';
import { conectada, sincronizar, sincro } from './sincro.js';
import { respuestaSana } from './sano.js';
import { dia } from './util.js';

export const LENTO = 1200, RAPIDO = 600;
export const ritmo = (m) => !m ? 'nada' : !m.ok ? 'mal' : m.dudoso || m.ms > LENTO ? 'aviso' : 'bien';

async function medir(s) {
  const t0 = performance.now(), ms = () => Math.round(performance.now() - t0);
  try {
    const r = await fetch(s.url, { mode: s.cors ? 'cors' : 'no-cors', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000) });
    if (!s.cors) return { ok: true, ms: ms(), verificado: false };
    const t = ms(), v = await respuestaSana(r, s.tipo);
    return { ...v, ms: v.ok ? t : null, verificado: true };
  } catch (e) { return { ok: false, ms: null, verificado: false, detalle: e.name === 'TimeoutError' ? 'No contesta en 12 segundos' : 'No se puede conectar' }; }
}

let recientes = {};
async function desdeElNavegador() {
  const propios = TODOS.filter((x) => x.salud.url);
  const res = {};
  await Promise.all(propios.map(async (x) => {
    let r = await medir(x.salud);
    if (!r.ok && navigator.onLine) { await new Promise((f) => setTimeout(f, 2500)); r = await medir(x.salud); }
    res[x.id] = r;
    if (r.ok) publicar(x.id, r);
  }));
  // Si no contesta absolutamente nada, lo que falla es la conexión de este aparato: no se apunta como caída
  if (!navigator.onLine || propios.every((x) => !res[x.id].ok)) { salud.sinRed = true; return; }
  salud.sinRed = false;
  const hoy = dia(), filas = [];
  for (const x of TODOS) {
    const r = res[x.salud.como || x.id]; if (!r) continue;
    publicar(x.id, r, true);
    const clave = `${x.id}|${hoy}`, f = dias.get(clave) || { clave, sistema: x.id, dia: hoy, ok: 0, total: 0, sumaMs: 0 };
    filas.push({ ...f, ok: f.ok + (r.ok ? 1 : 0), total: f.total + 1, sumaMs: f.sumaMs + (r.ms || 0) });
  }
  await guardarDias(filas);
  salud.cuando = Date.now(); salud.origen = 'navegador';
}
function publicar(id, r, apuntar) {
  const lista = (recientes[id] ||= []); if (apuntar) { lista.push(r.ms ?? 0); if (lista.length > 48) lista.shift(); }
  salud.porId[id] = { ...r, recientes: [...lista] };
  emitir('salud-parcial');
}

export async function comprobar({ aMano = false } = {}) {
  if (salud.comprobando) return;
  salud.comprobando = true; emitir('salud');
  try {
    if (conectada()) await sincronizar({ completo: aMano, comprobar: aMano });
    // Sin servicio, o si el servicio no contesta, se mira desde aquí
    if (!navigator.onLine) salud.sinRed = true;
    else if (!conectada() || (sincro.estado === 'error' && Date.now() - (salud.cuando || 0) > 9 * 6e4)) await desdeElNavegador();
  }
  finally { salud.comprobando = false; emitir('salud'); }
  if (!salud.sinRed && salud.cuando) ajustar('ultimaVisita', { cuando: Date.now(), caidos: caidos().map((x) => x.id) });
}
export const caidos = () => TODOS.filter((x) => salud.porId[x.id] && !salud.porId[x.id].ok);
export const visitaAnterior = () => ajustes.get('ultimaVisita') || null;
