// Cuentas sobre tareas hechas y disponibilidad. Todo puro: entra información, sale información.
import { dia, masDias, difDias } from './util.js';

export const hechasDe = (registros) => registros.filter((t) => t.tipo === 'tarea' && !t.borrada && t.estado === 'hecha');

export function semana(registros, hoy = dia()) {
  const hechas = hechasDe(registros), porDia = new Map();
  for (const t of hechas) porDia.set(t.hechaDia, (porDia.get(t.hechaDia) || 0) + 1);
  const ganados = new Set(registros.filter((r) => r.tipo === 'ganado' && !r.borrada).map((r) => r.dia));
  const lunes = masDias(-((new Date(hoy + 'T12:00').getDay() + 6) % 7), hoy);
  const suma = (desde, n) => Array.from({ length: n }, (_, i) => porDia.get(masDias(i, desde)) || 0).reduce((a, b) => a + b, 0);
  const transcurridos = difDias(hoy, lunes) + 1;
  let racha = 0;
  for (let d = porDia.get(hoy) ? hoy : masDias(-1, hoy); porDia.get(d); d = masDias(-1, d)) racha++;
  return {
    dias: Array.from({ length: 7 }, (_, i) => { const d = masDias(i, lunes); return { dia: d, n: porDia.get(d) || 0, ganado: ganados.has(d), hoy: d === hoy, futuro: d > hoy }; }),
    hoy: porDia.get(hoy) || 0, total: suma(lunes, 7), anterior: suma(masDias(-7, lunes), transcurridos), racha,
    ganados: [...ganados].filter((d) => difDias(d, hoy) > -30 && d <= hoy).length,
    minutos: hechas.filter((t) => t.hechaDia >= lunes).reduce((a, t) => a + (t.dedicado ? t.dedicado / 60 : 0), 0),
  };
}

/** Con menos días que estos, un porcentaje engaña: se dice «Reuniendo datos». */
export const DIAS_MINIMOS = 7;
export const faltanDatos = (d) => d.diasConDatos < DIAS_MINIMOS;

/** dias: Map «sistema|dia» → { ok, total, sumaMs } */
export function disponibilidad(dias, ids, n = 30, hoy = dia()) {
  let ok = 0, total = 0, con = 0;
  for (let i = 0; i < n; i++) { let hay = false; for (const id of ids) { const r = dias.get(`${id}|${masDias(-i, hoy)}`); if (r?.total) { ok += r.ok; total += r.total; hay = true; } } if (hay) con++; }
  return { valor: total ? (ok / total) * 100 : null, diasConDatos: con, comprobaciones: total };
}
export const serieDias = (dias, ids, n = 30, hoy = dia()) => Array.from({ length: n }, (_, k) => {
  const d = masDias(k - n + 1, hoy); let ok = 0, total = 0, ms = 0;
  for (const id of ids) { const r = dias.get(`${id}|${d}`); if (r) { ok += r.ok; total += r.total; ms += r.sumaMs || 0; } }
  return { dia: d, ok, total, valor: total ? (ok / total) * 100 : null, ms: ok && ms ? ms / ok : null };
});
