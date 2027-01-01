// Tareas y cifras inventadas para probar la mesa (?ejemplo). No tocan las de verdad.
import { normalizar } from './modelo.js';
import { masDias } from './util.js';
import { TODOS } from './catalogo.js';

export function sembrar() {
  const T = [['Responder a las dudas del alta de un salón', 'peluquerias', -2, 4, 10], ['Revisar la copia de seguridad semanal', 'central', -1, 5, 25], ['Preparar la demostración del parking', 'parking', 0, 4, 90, 'Llevar preparados un lavado y un abono de ejemplo.'], ['Ordenar las fotos de la carta', 'hosteleria', 0, 2, 40], ['Probar el cierre de caja con dos turnos', 'pos', 0, 3, 15], ['Escribir la guía de bienvenida', 'viajes', 3, 3, 60], ['Rehacer el informe trimestral', 'finanzas', 6, 4, 150], ['Cambiar los textos del panel', 'talleres', 9, 1, 20]];
  const registros = T.map(([titulo, sistema, d, impacto, minutos, notas], i) => normalizar({ id: 'ej' + i, titulo, sistema, vence: masDias(d), impacto, minutos, notas, sucia: 0 }));
  [[0, 2], [-1, 4], [-2, 3], [-3, 5], [-4, 2], [-7, 3], [-8, 2], [-9, 4]].forEach(([d, n]) => { for (let i = 0; i < n; i++) registros.push(normalizar({ id: `ejh${-d}-${i}`, titulo: `Tarea cerrada de ejemplo ${i + 1}`, sistema: TODOS[(i - d) % 12].id, estado: 'hecha', hechaDia: masDias(d), vence: masDias(d), sucia: 0 })); });
  for (const d of [-1, -3, -8, -9]) registros.push(normalizar({ tipo: 'ganado', dia: masDias(d), sucia: 0 }));
  const dias = TODOS.flatMap((s, k) => Array.from({ length: 29 }, (_, i) => { const d = i - 29, total = 288, mal = (k * 7 + i * 5) % 61 === 0 ? 36 : (k * 3 + i) % 23 === 0 ? 2 : 0; return { clave: `${s.id}|${masDias(d)}`, sistema: s.id, dia: masDias(d), ok: total - mal, total, sumaMs: (total - mal) * (210 + k * 18) }; }));
  return { registros, dias };
}
