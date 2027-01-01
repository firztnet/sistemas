import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import servicio, { vigilar } from '../servicio/servicio.js';
import { d1 } from '../herramientas/d1-local.mjs';
import { normalizar } from '../js/modelo.js';

const ORIGEN = 'https://sistemas.firztnet.es', LLAVE = 'llave-solo-de-prueba';
const nuevo = () => ({ DB: d1(), ORIGENES: ORIGEN, LLAVE_HUELLA: createHash('sha256').update(LLAVE).digest('hex') });
const pedir = async (env, ruta, { cuerpo, sesion, origen = ORIGEN, metodo = 'POST' } = {}) => { const r = await servicio.fetch(new Request('https://x.test' + ruta, { method: metodo, headers: { Origin: origen, ...(sesion ? { Authorization: 'Bearer ' + sesion } : {}) }, body: metodo === 'GET' || metodo === 'OPTIONS' ? undefined : JSON.stringify(cuerpo || {}) }), env, {}); return { status: r.status, cors: r.headers.get('access-control-allow-origin'), d: r.status === 204 ? null : await r.json() }; };
const entrar = async (env, n = 'PC') => (await pedir(env, '/api/entrar', { cuerpo: { llave: LLAVE, dispositivo: n } })).d.sesion;
const t = (id, x = {}) => normalizar({ id, titulo: id, sistema: 'pos', vence: '2027-01-01', actualizada: 1000, ...x });

test('sin llave no se entra ni se lee nada', async () => {
  const env = nuevo();
  assert.equal((await pedir(env, '/api/sync')).status, 401); assert.equal((await pedir(env, '/api/sync', { sesion: 'x' })).status, 401);
  assert.equal((await pedir(env, '/api/entrar', { cuerpo: { llave: 'mala' } })).status, 403); assert.equal((await pedir(env, '/api/entrar', { cuerpo: { llave: { a: 1 } } })).status, 403);
  assert.equal((await pedir({ ...env, LLAVE_HUELLA: undefined }, '/api/entrar', { cuerpo: { llave: '' } })).status, 503);
  const o = await pedir(env, '/api/entrar', { cuerpo: { llave: LLAVE }, origen: 'https://malo.es' }); assert.equal(o.status, 403); assert.equal(o.cors, null);
  assert.equal((await pedir(env, '/api/sync', { metodo: 'OPTIONS' })).status, 204);
});
test('dos aparatos acaban iguales y gana el cambio más reciente', async () => {
  const env = nuevo(), a = await entrar(env), b = await entrar(env, 'Móvil');
  const s = (sesion, desde, cambios = []) => pedir(env, '/api/sync', { sesion, cuerpo: { desde, cambios } }).then((r) => r.d);
  let r = await s(a, 0, [t('1'), t('2')]); assert.equal(r.cambios.length, 2); const c1 = r.cursor;
  r = await s(b, 0, [t('1', { titulo: 'nuevo', actualizada: 2000 })]); assert.equal(r.cambios.length, 2);
  r = await s(a, c1); assert.deepEqual(r.cambios.map((x) => x.titulo), ['nuevo']); assert.equal((await s(a, r.cursor)).cambios.length, 0);
  // Un cambio viejo no pisa, y quien lo manda recibe la versión buena aunque ya la hubiera pasado
  r = await s(b, r.cursor, [t('1', { titulo: 'viejo', actualizada: 1500 })]); assert.deepEqual(r.cambios.map((x) => x.titulo), ['nuevo']);
  assert.equal((await pedir(env, '/api/sync', { sesion: a, cuerpo: { cambios: Array(101).fill(t('1')) } })).status, 400);
});
test('cerrar un aparato perdido lo deja fuera', async () => {
  const env = nuevo(), a = await entrar(env), b = await entrar(env, 'Móvil');
  const l = (await pedir(env, '/api/dispositivos', { sesion: a, metodo: 'GET' })).d.dispositivos; assert.equal(l.length, 2); assert.ok(!('huella' in l[0]));
  await pedir(env, '/api/dispositivos/cerrar', { sesion: a, cuerpo: { id: l.find((x) => !x.este).id } });
  assert.equal((await pedir(env, '/api/sync', { sesion: b })).status, 401); assert.equal((await pedir(env, '/api/sync', { sesion: a })).status, 200);
});
test('vigilancia: un fallo es dudoso, dos son caída con incidencia y aviso, y al volver se cierra', async (ctx) => {
  const env = { ...nuevo(), TELEGRAM_TOKEN: 'x', TELEGRAM_CHAT: '1' }; let roto = false; const avisos = [];
  ctx.mock.method(globalThis, 'setTimeout', (f) => { f(); return 0; });
  ctx.mock.method(globalThis, 'fetch', async (url, op) => { url = String(url); if (url.includes('telegram')) { avisos.push(JSON.parse(op.body).text); return new Response('{}'); }
    if (roto && url.includes('parking')) return new Response('<h1>Error</h1>', { status: 502 });
    return url.includes('ealth') || url.includes('salud') ? new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } }) : new Response('<html>', { headers: { 'content-type': 'text/html' } }); });
  const ver = async () => { await vigilar(env); return (await env.DB.prepare("SELECT * FROM estado WHERE sistema = 'parking'").first()).estado; };
  assert.equal(await ver(), 'bien'); roto = true; assert.equal(await ver(), 'dudoso'); assert.equal(avisos.length, 0); assert.equal(await ver(), 'caido'); assert.equal(await ver(), 'caido');
  assert.equal(avisos.length, 1); assert.match(avisos[0], /Parking no funciona/); roto = false; assert.equal(await ver(), 'bien'); assert.match(avisos[1], /vuelve/);
  const a = await entrar(env), d = (await pedir(env, '/api/sync', { sesion: a, cuerpo: { dias: true } })).d;
  assert.equal(d.sistemas.length, 16); assert.ok(d.incidencias[0].fin); const p = d.dias.find((x) => x.sistema === 'parking'); assert.deepEqual([p.ok, p.total], [2, 5]);
  assert.equal(d.dias.find((x) => x.sistema === 'pos').ok, 5); assert.equal(d.sistemas.find((x) => x.sistema === 'parking').recientes.length, 5);
});
