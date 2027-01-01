// Conversación con el servicio (Cloudflare Worker). Apagada hasta que haya dirección y llave.
import { registros, ajustes, ajustar, guardarRegistros, guardarDias, salud, emitir, EJEMPLO } from './estado.js';
import { fusionar, normalizar } from './modelo.js';
import { SERVICIO } from './config.js';

export const sincro = { estado: 'apagada', cuando: null, error: null };
const poner = (estado, error = null) => { sincro.estado = estado; sincro.error = error; if (estado === 'al-dia') sincro.cuando = Date.now(); emitir('sincro'); };
export const direccion = () => (ajustes.get('servicio') || SERVICIO || '').replace(/\/+$/, '');
export const conectada = () => !EJEMPLO && !!direccion() && !!ajustes.get('sesion');

async function pedir(ruta, cuerpo, { base = direccion(), sesion = ajustes.get('sesion'), metodo = 'POST' } = {}) {
  const r = await fetch(base + ruta, { method: metodo, headers: { 'Content-Type': 'application/json', ...(sesion ? { Authorization: `Bearer ${sesion}` } : {}) }, body: metodo === 'GET' ? undefined : JSON.stringify(cuerpo || {}), cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(20000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || `El servicio contesta ${r.status}`), { codigo: r.status });
  return d;
}

export async function entrar(base, llave, dispositivo) {
  base = base.trim().replace(/\/+$/, '');
  const u = new URL(base);
  if (u.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(u.hostname)) throw new Error('La dirección tiene que empezar por https://');
  const { sesion } = await pedir('/api/entrar', { llave: llave.trim(), dispositivo }, { base, sesion: null });
  await ajustar('servicio', base); await ajustar('sesion', sesion); await ajustar('cursor', 0);
  // Todo lo de este aparato se ofrece al servicio; él decide por fecha qué versión queda
  const todos = [...registros.values()].map((r) => ({ ...r, sucia: 1 }));
  todos.forEach((r) => registros.set(r.id, r)); await guardarRegistros(todos);
  await sincronizar({ completo: true });
}
export async function salir() { try { await pedir('/api/salir'); } catch { /* si no hay red, al menos se olvida aquí */ } await ajustar('sesion', undefined); salud.origen = 'navegador'; poner('apagada'); }
export const dispositivos = () => pedir('/api/dispositivos', null, { metodo: 'GET' });
export const cerrarDispositivo = (id) => pedir('/api/dispositivos/cerrar', { id });

let enMarcha = null, otra = false, ultimosDias = 0;
export function sincronizar(op = {}) {
  if (!conectada()) return Promise.resolve(poner('apagada'));
  if (!navigator.onLine) return Promise.resolve(poner('sin-red'));
  if (enMarcha) { otra = true; return enMarcha; }
  enMarcha = vuelta(op).finally(() => { enMarcha = null; if (otra) { otra = false; sincronizar(); } });
  return enMarcha;
}

async function vuelta({ completo = false, comprobar = false } = {}) {
  poner('sincronizando');
  try {
    const pideDias = completo || Date.now() - ultimosDias > 30 * 6e4;
    let quedan;
    do {
      const sucias = [...registros.values()].filter((r) => r.sucia);
      const envio = sucias.slice(0, 90); quedan = sucias.length > envio.length;
      const d = await pedir('/api/sync', { desde: ajustes.get('cursor') || 0, cambios: envio.map(({ sucia, ...r }) => r), dias: pideDias, comprobar });
      const limpias = [];
      for (const e of envio) { const l = registros.get(e.id); if (l && l.actualizada === e.actualizada) { const n = { ...l, sucia: 0 }; registros.set(e.id, n); limpias.push(n); } }
      const llegados = fusionar(registros, d.cambios.map((r) => normalizar({ ...r, sucia: 0 })).filter(Boolean), { empate: true });
      const guardar = [...new Map([...limpias, ...llegados].map((r) => [r.id, r])).values()];
      if (guardar.length) await guardarRegistros(guardar, { deFuera: true });
      await ajustar('cursor', d.cursor);
      aplicarSalud(d);
    } while (quedan);
    if (pideDias) ultimosDias = Date.now();
    poner('al-dia');
  } catch (e) {
    if (e.codigo === 401) { await ajustar('sesion', undefined); salud.origen = 'navegador'; poner('caducada', 'La sesión de este dispositivo se ha cerrado. Vuelve a entrar en Ajustes.'); }
    else poner('error', e.name === 'TimeoutError' || e instanceof TypeError ? 'El servicio no contesta. Tus cambios están guardados aquí y se enviarán después.' : e.message);
  }
}

function aplicarSalud(d) {
  if (d.sistemas?.length) {
    salud.origen = 'servicio'; salud.sinRed = false; salud.porId = {};
    for (const s of d.sistemas) { salud.porId[s.sistema] = { ok: s.estado !== 'caido', dudoso: s.estado === 'dudoso', ms: s.ms, verificado: true, version: s.version, detalle: s.detalle, desde: s.desde, recientes: s.recientes || [] }; salud.cuando = Math.max(salud.cuando || 0, s.cuando); }
    salud.incidencias = d.incidencias || [];
  }
  if (d.dias?.length) guardarDias(d.dias.map((f) => ({ clave: `${f.sistema}|${f.dia}`, ...f })));
  if (d.sistemas?.length || d.dias?.length) emitir('salud');
}
