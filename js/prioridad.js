// El motor: urgencia × impacto × esfuerzo × momento del día. Puntos de 0 a 100 que no se saturan:
// dos tareas muy atrasadas siguen teniendo puntos distintos.
import { dia, difDias, duracion } from './util.js';

const PESO_IMPACTO = [0, 0.4, 0.6, 0.8, 1.05, 1.35];
export const NIVELES = [['critico', 80, 'Crítica'], ['alto', 60, 'Alta'], ['medio', 35, 'Media'], ['bajo', 0, 'Baja']];
const JORNADA = 180; // minutos de trabajo concentrado que caben en un día

const franja = (h) => h >= 6 && h < 13 ? 'manana' : h >= 13 && h < 20 ? 'tarde' : 'noche';

function encaje(t, h) {
  const f = franja(h);
  if (t.momento !== 'auto') return t.momento === f ? [1.12, 'es su momento del día'] : [0.9, null];
  if (t.minutos >= 60) return f === 'manana' ? [1.12, 'la mañana es tu mejor rato para concentrarte'] : f === 'noche' ? [0.88, null] : [1, null];
  if (t.minutos <= 30) return f === 'manana' ? [1, null] : [1.12, 'cabe en un hueco'];
  return [1, null];
}

export function puntuar(t, ahora = new Date()) {
  const d = difDias(t.vence, dia(ahora));
  // Algo largo hay que empezarlo antes: se le descuentan los días que necesita
  const holgura = d > 0 ? Math.max(0, d - Math.floor(t.minutos / JORNADA)) : d;
  const urgencia = d < 0 ? 1 + 0.9 * (1 - Math.exp(d / 6)) : 1 / (1 + 0.45 * holgura);
  const impacto = PESO_IMPACTO[t.impacto];
  const esfuerzo = t.minutos <= 15 ? 1.2 : t.minutos <= 30 ? 1.1 : t.minutos <= 60 ? 1 : t.minutos <= 120 ? 0.92 : 0.85;
  const [momento, motivoMomento] = encaje(t, ahora.getHours());
  const puntos = Math.round(100 * (1 - Math.exp(-0.95 * urgencia * impacto * esfuerzo * momento)));
  const [nivel, , nivelT] = NIVELES.find(([, min]) => puntos >= min);
  const motivos = [];
  if (d < 0) motivos.push(d === -1 ? 'lleva 1 día de retraso' : `lleva ${-d} días de retraso`);
  else if (d === 0) motivos.push('vence hoy');
  else if (holgura === 0) motivos.push(`necesita ${duracion(t.minutos)} y vence pronto`);
  else if (d === 1) motivos.push('vence mañana');
  if (t.impacto >= 4) motivos.push(t.impacto === 5 ? 'tiene un impacto muy alto' : 'tiene un impacto alto');
  if (t.minutos <= 15) motivos.push(`se cierra en ${t.minutos} min`);
  if (motivoMomento) motivos.push(motivoMomento);
  const grupo = (d < 0 && t.impacto >= 3) || (d === 0 && t.impacto >= 4) ? 'urgente' : d <= 0 || holgura === 0 ? 'hoy' : 'despues';
  return { ...t, d, puntos, nivel, nivelT, grupo, motivos, factores: { urgencia, impacto, esfuerzo, momento } };
}

/** Las tareas abiertas que tocan ver ahora, de más a menos prioridad. */
export const visibles = (registros, ahora = new Date()) => registros
  .filter((t) => t.tipo === 'tarea' && !t.borrada && t.estado === 'abierta' && (!t.hasta || t.hasta <= dia(ahora)))
  .map((t) => puntuar(t, ahora)).sort((a, b) => b.puntos - a.puntos || a.vence.localeCompare(b.vence) || a.id.localeCompare(b.id));

export const GRUPOS = [['urgente', 'Urgente', 'Atrasado o decisivo: antes que nada'], ['hoy', 'Hoy', 'Para cerrar el día'], ['despues', 'Después', 'Puede esperar sin culpa']];

/** Plan del día: qué hacer primero y a qué hora, sin pasarse del final de la jornada. */
export function planDelDia(lista, ahora = new Date(), max = 4) {
  let cand = lista.filter((t) => t.grupo !== 'despues');
  const adelantar = !cand.length;
  if (adelantar) cand = lista.slice(0, 2);
  // De tarde, arrancar con algo corto de entre lo más importante
  if (ahora.getHours() >= 13) { const i = cand.slice(0, 3).findIndex((t) => t.minutos <= 15); if (i > 0) cand = [cand[i], ...cand.filter((_, k) => k !== i)]; }
  const fin = new Date(ahora); fin.setHours(20, 0, 0, 0);
  const tope = Math.max(+fin, +ahora + 90 * 6e4);
  let t0 = Math.ceil(+ahora / 3e5) * 3e5;
  const pasos = [], fuera = [];
  for (const t of cand) {
    const acaba = t0 + t.minutos * 6e4;
    if (pasos.length && (pasos.length >= max || acaba > tope)) { fuera.push(t); continue; }
    pasos.push({ tarea: t, desde: new Date(t0), hasta: new Date(acaba) });
    t0 = acaba + (t.minutos >= 60 ? 10 : 0) * 6e4;
  }
  return { pasos, fuera, adelantar, minutos: pasos.reduce((a, p) => a + p.tarea.minutos, 0) };
}

/** Filtros combinables. Cada lista vacía significa «todo». */
export const TRAMOS = [['15', 'Hasta 15 min', (m) => m <= 15], ['60', '15 a 60 min', (m) => m > 15 && m <= 60], ['mas', 'Más de 1 h', (m) => m > 60]];
export const FILTRO_VACIO = { sistema: [], impacto: [], urgencia: [], tiempo: [] };
export const filtrar = (lista, f) => lista.filter((t) =>
  (!f.sistema.length || f.sistema.includes(t.sistema)) && (!f.impacto.length || f.impacto.includes(String(t.impacto))) &&
  (!f.urgencia.length || f.urgencia.includes(t.grupo)) && (!f.tiempo.length || TRAMOS.some(([k, , va]) => f.tiempo.includes(k) && va(t.minutos))));
