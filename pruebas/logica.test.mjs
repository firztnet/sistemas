import test from 'node:test';
import assert from 'node:assert/strict';
import { dia, masDias } from '../js/util.js';
import { migrarAntiguo, migrarHistorial, normalizar, fusionar, exportar, leerImportacion } from '../js/modelo.js';
import { puntuar, visibles, planDelDia, filtrar, FILTRO_VACIO } from '../js/prioridad.js';
import { semana, disponibilidad } from '../js/estadisticas.js';
import { leerTarea } from '../js/lectura.js';
import { respuestaSana } from '../js/sano.js';

const a = (h, d = '2027-01-01') => new Date(`${d}T${String(h).padStart(2, '0')}:00`);
const t = (x) => normalizar({ id: x.id || Math.random().toString(), titulo: 'x', vence: '2027-01-01', ...x });
const viejas = [
  { id: 't1', titulo: 'Llamar', sistema: 'pos', vence: '2026-12-18', impacto: 4, minutos: 5 },
  { id: 't2', titulo: 'Llamar', sistema: 'pos', vence: '2026-12-20', impacto: 2, minutos: 700, hasta: '2027-01-03' },
  { id: 't3', titulo: 'Sistema raro', sistema: 'inventado', vence: '', impacto: 9 }];
const viejasHechas = [{ titulo: 'Hecho', sistema: 'pos', dia: '2026-12-30' }, { titulo: 'Hecho', sistema: 'pos', dia: '2026-12-30' }];

test('la migración conserva todas las tareas, también las repetidas y las raras', () => {
  const r = migrarAntiguo(viejas, viejasHechas);
  assert.equal(r.length, 5); assert.equal(new Set(r.map((x) => x.id)).size, 5);
  assert.deepEqual([r[0].titulo, r[0].vence, r[0].impacto, r[0].minutos], ['Llamar', '2026-12-18', 4, 5]);
  assert.equal(r[1].hasta, '2027-01-03'); assert.equal(r[1].minutos, 700); assert.equal(r[2].sistema, 'inventado');
  assert.equal(r[3].hechaDia, '2026-12-30');
});
test('repetir la migración no duplica ni resucita lo borrado o editado', () => {
  const m = new Map(); fusionar(m, migrarAntiguo(viejas, viejasHechas));
  const id = [...m.keys()][0]; m.set(id, { ...m.get(id), borrada: true, actualizada: Date.now() });
  assert.equal(fusionar(m, migrarAntiguo(viejas, viejasHechas)).length, 0); assert.ok(m.get(id).borrada);
});
test('la migración aguanta datos rotos', () => { assert.deepEqual(migrarAntiguo(null, 'x'), []); assert.deepEqual(migrarAntiguo([null, {}, { titulo: ' ' }], [undefined]), []); assert.deepEqual(migrarHistorial(null), []); });
test('exportar e importar devuelve lo mismo', () => {
  const r = migrarAntiguo(viejas, viejasHechas), v = leerImportacion(JSON.stringify(exportar(r, migrarHistorial({ pos: { '2026-12-30': [3, 4] } }))));
  assert.deepEqual(v.registros, r); assert.equal(v.historial[0].ok, 3);
  assert.equal(leerImportacion(JSON.stringify(viejas)).registros.length, 3);
  assert.equal(leerImportacion(JSON.stringify({ 'mesa-tareas': JSON.stringify(viejas) })).registros.length, 3);
  assert.throws(() => leerImportacion('hola'), /JSON/); assert.throws(() => leerImportacion('{}'), /No encuentro/);
});
test('prioridad: atraso, impacto, minutos y momento empujan y no se saturan', () => {
  const p = (x, h = 17) => puntuar(t(x), a(h)).puntos;
  assert.ok(p({ vence: '2026-12-20' }) > p({ vence: '2026-12-31' })); assert.ok(p({ vence: '2026-12-31' }) > p({})); assert.ok(p({}) > p({ vence: '2027-01-05' }));
  assert.ok(p({ impacto: 5 }) > p({ impacto: 2 })); assert.ok(p({ minutos: 10 }) > p({ minutos: 90 }));
  assert.ok(p({ minutos: 120 }, 9) > p({ minutos: 120 }, 17)); assert.ok(p({ momento: 'noche', minutos: 45 }, 21) > p({ momento: 'noche', minutos: 45 }, 9));
  assert.ok(p({ impacto: 5, vence: '2026-12-01' }) < 99); assert.ok(p({ impacto: 5, minutos: 400, vence: '2027-01-03' }) > p({ impacto: 5, minutos: 60, vence: '2027-01-03' }));
});
test('grupos, pospuestas y filtros', () => {
  const l = visibles([t({ id: 'a', vence: '2026-12-30', impacto: 3 }), t({ id: 'b', impacto: 2 }), t({ id: 'c', vence: '2027-01-09' }), t({ id: 'd', hasta: '2027-01-02' }), t({ id: 'e', borrada: true })], a(10));
  assert.deepEqual(Object.fromEntries(l.map((x) => [x.id, x.grupo])), { a: 'urgente', b: 'hoy', c: 'despues' });
  assert.deepEqual(filtrar(l, { ...FILTRO_VACIO, impacto: ['2'] }).map((x) => x.id), ['b']); assert.equal(filtrar(l, { ...FILTRO_VACIO, tiempo: ['15'], urgencia: ['urgente', 'hoy'] }).length, 2);
});
test('el plan no se sale de la jornada', () => {
  const l = visibles([1, 2, 3, 4, 5].map((i) => t({ id: 'p' + i, minutos: 120, vence: '2026-12-30' })), a(16)), p = planDelDia(l, a(16));
  assert.equal(p.pasos.length, 1); assert.equal(p.fuera.length, 4); assert.equal(planDelDia([], a(9)).pasos.length, 0);
});
test('semana, racha y disponibilidad', () => {
  const r = [0, 1, 2, 4].map((n) => t({ id: 'h' + n, estado: 'hecha', hechaDia: masDias(-n, '2027-01-01') })); r.push(normalizar({ tipo: 'ganado', dia: '2026-12-31' }));
  const s = semana(r, '2027-01-01'); assert.equal(s.racha, 3); assert.equal(s.total, 4); assert.equal(s.dias[3].ganado, true); assert.equal(s.hoy, 1);
  const d = new Map([['x|2027-01-01', { ok: 9, total: 10 }], ['x|2026-11-01', { ok: 0, total: 10 }]]);
  assert.equal(disponibilidad(d, ['x'], 30, '2027-01-01').valor, 90); assert.equal(disponibilidad(d, ['y']).valor, null);
});
test('escribir una tarea de un tirón', () => {
  const r = leerTarea('Llamar al bar mañana 1,5h !4 #hoste', a(10));
  assert.deepEqual(r, { impacto: 4, minutos: 90, vence: '2027-01-02', sistema: 'hosteleria', titulo: 'Llamar al bar' });
  assert.equal(leerTarea('revisar parking el lunes', a(10)).vence, '2027-01-04'); assert.equal(leerTarea('revisar parking', a(10)).sistema, 'parking');
  assert.deepEqual(leerTarea('hacerlo por la mañana', a(10)), { titulo: 'hacerlo por la mañana' });
});
test('salud: un 200 con página no cuela como sistema sano', async () => {
  const r = (c, s = 200, tipo = 'application/json') => new Response(c, { status: s, headers: { 'content-type': tipo } });
  assert.equal((await respuestaSana(r('{"ok":true}'), 'json')).ok, true); assert.equal((await respuestaSana(r('{"estado":"ok","base_de_datos":"ok","version":"abc"}'), 'json')).version, 'abc');
  assert.equal((await respuestaSana(r('{"estado":"ok","base_de_datos":"error"}'), 'json')).ok, false);
  assert.equal((await respuestaSana(r('<html>', 200, 'text/html'), 'json')).ok, false); assert.equal((await respuestaSana(r('{"ok":false}'), 'json')).ok, false); assert.equal((await respuestaSana(r('x', 502), 'html')).ok, false);
});
