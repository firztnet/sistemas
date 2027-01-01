// Escribir una tarea de un tirón: «llamar al bar mañana 15m !4 hostelería»
import { masDias, sinAcentos } from './util.js';
import { SISTEMAS } from './catalogo.js';

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

export function leerTarea(texto, ahora = new Date()) {
  const r = {}; let t = ` ${texto} `;
  // Busca sobre el texto sin acentos y recorta el original en el mismo sitio
  const quitar = (re, hacer) => { const plano = [...t].map((c) => sinAcentos(c) || ' ').join(''); const m = re.exec(plano.length === t.length ? plano : t.toLowerCase()); if (!m || hacer(m) === false) return; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); };
  quitar(/\s!([1-5])(?=\s)/, (m) => { r.impacto = Number(m[1]); });
  quitar(/\s(\d+(?:[.,]\d+)?)\s?(m|min|minutos|h|hora|horas)(?=\s)/, (m) => { r.minutos = Math.max(1, Math.round(Number(m[1].replace(',', '.')) * (m[2][0] === 'h' ? 60 : 1))); });
  quitar(/\s(?:para\s)?(pasado manana|(?<!la )manana|hoy)(?=\s)/, (m) => { r.vence = masDias(m[1] === 'hoy' ? 0 : m[1] === 'manana' ? 1 : 2, ahora); });
  if (!r.vence) quitar(/\s(?:el|para el)\s(domingo|lunes|martes|miercoles|jueves|viernes|sabado)(?=\s)/, (m) => { r.vence = masDias((DIAS.indexOf(m[1]) - ahora.getDay() + 7) % 7 || 7, ahora); });
  // El sistema se reconoce pero no se borra de la frase, salvo que lleve #
  quitar(/\s#([a-z]+)(?=\s)/, (m) => { const s = SISTEMAS.find((x) => x.id.startsWith(m[1]) || sinAcentos(x.nombre).startsWith(m[1])); if (!s) return false; r.sistema = s.id; });
  if (!r.sistema) { const p = sinAcentos(t); const s = SISTEMAS.find((x) => p.includes(sinAcentos(x.nombre.split(' ·')[0]))); if (s) r.sistema = s.id; }
  r.titulo = t.replace(/\s+/g, ' ').trim();
  return r;
}
