// Servicio de la mesa: sincroniza la bandeja y vigila los sistemas. Cloudflare Worker + D1, sin dependencias.
import { TODOS } from '../js/catalogo.js';
import { respuestaSana } from '../js/sano.js';
import { normalizar } from '../js/modelo.js';
import { avisarIncidencia } from './avisos.js';

const DIAS_SESION = 180, LENTO = 2500;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const iguales = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const diaMadrid = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
class Fallo extends Error { constructor(codigo, texto) { super(texto); this.codigo = codigo; } }

export default {
  async fetch(req, env, ctx) {
    const origen = req.headers.get('Origin') || '';
    const cabeceras = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    const permitido = (env.ORIGENES || '').split(',').map((x) => x.trim()).includes(origen);
    if (permitido) Object.assign(cabeceras, { 'Access-Control-Allow-Origin': origen, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '86400' });
    const dar = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: cabeceras });
    if (req.method === 'OPTIONS') return new Response(null, { status: permitido ? 204 : 403, headers: cabeceras });
    if (origen && !permitido) return dar({ error: 'Origen no permitido' }, 403);
    try { return dar(await rutas(req, env, ctx)); }
    catch (e) { if (e instanceof Fallo) return dar({ error: e.message }, e.codigo); console.error(e); return dar({ error: 'Error del servicio' }, 500); }
  },
  async scheduled(_, env, ctx) { ctx.waitUntil(vigilar(env)); },
};

async function rutas(req, env) {
  const { pathname: ruta } = new URL(req.url), via = `${req.method} ${ruta}`;
  if (via === 'GET /api/salud') return { ok: true };
  if (Number(req.headers.get('Content-Length') || 0) > 2e6) throw new Fallo(413, 'Demasiados datos de una vez');
  const cuerpo = req.method === 'POST' ? await req.json().catch(() => { throw new Fallo(400, 'Petición mal formada'); }) : {};
  if (via === 'POST /api/entrar') return entrar(cuerpo, env);

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const marca = token ? await sha(token) : '', ahora = Date.now();
  const sesion = token && await env.DB.prepare('SELECT * FROM sesiones WHERE huella = ?').bind(marca).first();
  if (!sesion || ahora - sesion.vista > DIAS_SESION * 864e5) throw new Fallo(401, 'Hay que entrar con la llave');
  if (ahora - sesion.vista > 36e5) await env.DB.prepare('UPDATE sesiones SET vista = ? WHERE huella = ?').bind(ahora, marca).run();

  if (via === 'POST /api/sync') return sincronizar(cuerpo, env);
  if (via === 'POST /api/salir') { await env.DB.prepare('DELETE FROM sesiones WHERE huella = ?').bind(marca).run(); return { ok: true }; }
  if (via === 'GET /api/dispositivos') { const { results } = await env.DB.prepare('SELECT id, nombre, creada, vista FROM sesiones ORDER BY vista DESC').all(); return { dispositivos: results.map((d) => ({ ...d, este: d.id === sesion.id })) }; }
  if (via === 'POST /api/dispositivos/cerrar') { await env.DB.prepare('DELETE FROM sesiones WHERE id = ?').bind(String(cuerpo.id)).run(); return { ok: true }; }
  throw new Fallo(404, 'No existe');
}

async function entrar({ llave, dispositivo }, env) {
  // La llave la crea herramientas/crear-llave.mjs: 256 bits al azar, imposible de probar a ciegas.
  // Aquí solo está su huella; sin ella configurada no entra nadie.
  if (!/^[0-9a-f]{64}$/.test(env.LLAVE_HUELLA || '')) throw new Fallo(503, 'El servicio todavía no tiene llave');
  if (typeof llave !== 'string' || !iguales(await sha(llave), env.LLAVE_HUELLA)) throw new Fallo(403, 'La llave no es correcta');
  const sesion = hex(crypto.getRandomValues(new Uint8Array(32))), ahora = Date.now();
  await env.DB.prepare('INSERT INTO sesiones (huella, id, nombre, creada, vista) VALUES (?, ?, ?, ?, ?)').bind(await sha(sesion), crypto.randomUUID(), String(dispositivo || 'Dispositivo').slice(0, 60), ahora, ahora).run();
  return { sesion };
}

async function sincronizar({ desde, cambios = [], dias, comprobar }, env) {
  if (!Array.isArray(cambios) || cambios.length > 100) throw new Fallo(400, 'Como mucho 100 cambios por envío');
  if (comprobar) { const u = await env.DB.prepare('SELECT MAX(cuando) AS c FROM estado').first(); if (Date.now() - (u?.c || 0) > 45000) await vigilar(env); }
  const q = (sql, ...v) => env.DB.prepare(sql).bind(...v);
  const limpios = cambios.map((c) => normalizar(c)).filter(Boolean);
  // Todo en una transacción: un número de revisión nuevo y gana la versión más reciente
  // Las filas viajan como un solo JSON: el plan gratuito limita las consultas por petición, no su tamaño
  const filas = JSON.stringify(limpios.map(({ sucia, ...r }) => ({ id: r.id, a: r.actualizada, d: JSON.stringify(r) })));
  const lote = limpios.length ? [q('UPDATE contador SET valor = valor + 1 WHERE id = 1'), q(
    `INSERT INTO registros (id, datos, actualizada, rev)
     SELECT value->>'id', value->>'d', value->>'a', (SELECT valor FROM contador WHERE id = 1) FROM json_each(?) WHERE true
     ON CONFLICT (id) DO UPDATE SET datos = excluded.datos, actualizada = excluded.actualizada, rev = excluded.rev WHERE excluded.actualizada > registros.actualizada`, filas)] : [];
  const n = lote.length;
  lote.push(q('SELECT valor FROM contador WHERE id = 1'), q('SELECT datos FROM registros WHERE rev > ? ORDER BY rev', Number(desde) || 0),
    q('SELECT * FROM estado'), q('SELECT sistema, inicio, fin, detalle FROM incidencias WHERE fin IS NULL OR inicio > ? ORDER BY inicio DESC LIMIT 30', Date.now() - 30 * 864e5));
  if (dias) lote.push(q('SELECT sistema, dia, ok, total, sumaMs FROM dias WHERE dia > ?', diaMadrid(Date.now() - 31 * 864e5)));
  // Si se envía algo que aquí ya estaba más nuevo, también hay que devolver esa versión
  if (limpios.length) lote.push(q(`SELECT datos FROM registros WHERE id IN (${limpios.map(() => '?').join(',')})`, ...limpios.map((r) => r.id)));
  const res = (await env.DB.batch(lote)).slice(n).map((r) => r.results);
  const propios = limpios.length ? res.pop() : [];
  const todos = new Map([...res[1], ...propios].map((f) => JSON.parse(f.datos)).map((r) => [r.id, r]));
  return { cursor: res[0][0].valor, cambios: [...todos.values()], sistemas: res[2].map((s) => ({ ...s, recientes: JSON.parse(s.recientes) })), incidencias: res[3], dias: res[4] };
}

async function medir(s) {
  const t0 = Date.now();
  try {
    const r = await fetch(s.url, { headers: { 'User-Agent': 'FirztnetMesa/1.0', Accept: s.tipo === 'json' ? 'application/json' : 'text/html' }, redirect: 'manual', signal: AbortSignal.timeout(12000) });
    const ms = Date.now() - t0, v = await respuestaSana(r, s.tipo);
    if (s.tipo === 'html') await r.body?.cancel();
    return { ...v, ms: v.ok ? ms : null };
  } catch (e) { return { ok: false, ms: null, detalle: e.name === 'TimeoutError' ? 'No contesta en 12 segundos' : 'No se puede conectar' }; }
}

/** Una ronda de vigilancia. Un fallo suelto es «dudoso»; dos rondas seguidas, «caído» e incidencia. */
export async function vigilar(env) {
  const res = {};
  await Promise.all(TODOS.filter((x) => x.salud.url).map(async (x) => { let r = await medir(x.salud); if (!r.ok) { await new Promise((f) => setTimeout(f, 3000)); r = await medir(x.salud); } res[x.id] = r; }));
  const ahora = Date.now(), hoy = diaMadrid(ahora), filas = [], caen = [], avisos = [];
  const antes = new Map((await env.DB.prepare('SELECT * FROM estado').all()).results.map((e) => [e.sistema, e]));
  for (const x of TODOS) {
    const r = res[x.salud.como || x.id], a = antes.get(x.id);
    const fallos = r.ok ? 0 : (a?.fallos || 0) + 1;
    const estado = fallos >= 2 ? 'caido' : fallos ? 'dudoso' : r.ms > LENTO ? 'lento' : 'bien';
    filas.push({ sistema: x.id, estado, ms: r.ms, version: r.version ?? null, detalle: r.detalle ?? null, desde: a?.estado === estado ? a.desde : ahora, fallos, ok: r.ok ? 1 : 0,
      recientes: JSON.stringify([...(a ? JSON.parse(a.recientes) : []), r.ms ?? 0].slice(-48)) });
    if (fallos === 2) { caen.push({ sistema: x.id, detalle: r.detalle ?? null }); avisos.push({ sistema: x, tipo: 'cae', detalle: r.detalle }); }
    if (r.ok && a?.estado === 'caido') avisos.push({ sistema: x, tipo: 'vuelve', minutos: Math.round((ahora - a.desde) / 6e4) });
  }
  const json = JSON.stringify(filas), q = (sql, ...v) => env.DB.prepare(sql).bind(...v);
  const lote = [
    q(`INSERT INTO estado (sistema, estado, ms, version, detalle, desde, cuando, fallos, recientes)
       SELECT value->>'sistema', value->>'estado', value->>'ms', value->>'version', value->>'detalle', value->>'desde', ?, value->>'fallos', value->>'recientes' FROM json_each(?) WHERE true
       ON CONFLICT (sistema) DO UPDATE SET estado = excluded.estado, ms = excluded.ms, version = excluded.version, detalle = excluded.detalle, desde = excluded.desde, cuando = excluded.cuando, fallos = excluded.fallos, recientes = excluded.recientes`, ahora, json),
    q(`INSERT INTO dias (sistema, dia, ok, total, sumaMs)
       SELECT value->>'sistema', ?, value->>'ok', 1, COALESCE(value->>'ms', 0) FROM json_each(?) WHERE true
       ON CONFLICT (sistema, dia) DO UPDATE SET ok = ok + excluded.ok, total = total + 1, sumaMs = sumaMs + excluded.sumaMs`, hoy, json),
    q("UPDATE incidencias SET fin = ? WHERE fin IS NULL AND sistema IN (SELECT value->>'sistema' FROM json_each(?) WHERE value->>'ok' = 1)", ahora, json),
    q('DELETE FROM dias WHERE dia < ?', diaMadrid(ahora - 120 * 864e5)),
  ];
  if (caen.length) lote.push(q("INSERT INTO incidencias (sistema, inicio, detalle) SELECT value->>'sistema', ?, value->>'detalle' FROM json_each(?)", ahora, JSON.stringify(caen)));
  await env.DB.batch(lote);
  await avisarIncidencia(avisos, env);
}
