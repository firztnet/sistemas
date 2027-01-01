// «Pregúntale a tu mesa»: entiende unas pocas preguntas frecuentes, sin enviar nada fuera.
import { SISTEMAS, WEBS } from './catalogo.js';
import { abiertas, salud } from './estado.js';
import { caidos } from './comprobaciones.js';
import { novedades } from './ui/sistemas.js';
import { plan } from './ui/hoy.js';
import { esc, sinAcentos, duracion, plural } from './util.js';

const b = (s) => `<b>${esc(s)}</b>`;
/** Devuelve { html, abrir } o null si no es una pregunta que sepa contestar. */
export function responder(texto) {
  const q = sinAcentos(texto).trim(), lista = abiertas(), mal = caidos();
  const m = /^abr[ei]r?\s+(?:el |la |las |los )?(.{2,})/.exec(q);
  if (m) { const s = [...SISTEMAS, ...WEBS].find((x) => sinAcentos(x.nombre).includes(m[1]) || m[1].includes(sinAcentos(x.nombre))); if (s) return { html: `Pulsa Intro para abrir ${b(s.nombre)}.`, abrir: s }; }
  const pregunta = /[?¿]/.test(texto) || /^(que|como|cual|cuant|va |hay |por donde|lo mas)/.test(q);
  if (!pregunta) return null;
  if (/(bien|caid|funciona|estado|respond)/.test(q)) {
    if (salud.sinRed) return { html: 'Este dispositivo no tiene conexión, así que ahora no puedo comprobarlo.' };
    if (!Object.keys(salud.porId).length) return { html: 'Estoy comprobando los sistemas…' };
    const ms = Math.max(...SISTEMAS.map((s) => salud.porId[s.id]?.ms || 0));
    return { html: mal.length ? `${b(mal.map((s) => s.nombre).join(', '))} ${mal.length === 1 ? 'falla' : 'fallan'} ahora mismo. El resto responde.` : `Responden ${b(`${SISTEMAS.length} sistemas y ${WEBS.length} webs`)}. El más lento tarda ${ms} ms.` };
  }
  if (/(cambi|novedad|nuevo|pasado)/.test(q)) { const at = lista.filter((t) => t.d < 0).length; return { html: novedades().map(([, x, y]) => `${b(x)}. ${esc(y)}`).join('<br>') + `<br>Tienes ${b(plural(lista.length, 'tarea'))}${at ? `, ${at} con retraso` : ''}.` }; }
  if (/(rapid|corto|minuto|hueco)/.test(q)) { const r = lista.filter((t) => t.minutos <= 15).slice(0, 3); return { html: r.length ? `Lo que se cierra en un rato: ${r.map((t) => `${b(t.titulo)} (${t.minutos} min)`).join(', ')}.` : 'No tienes nada de menos de 15 minutos. Buen momento para lo largo.' }; }
  if (/(cuanto)/.test(q)) return { html: `Te quedan ${b(duracion(lista.reduce((a, t) => a + t.minutos, 0)))} en ${plural(lista.length, 'tarea')}.` };
  if (/(hago|hoy|plan|empiezo|prioridad|toca|primero)/.test(q)) {
    const p = plan(); if (!p.pasos.length) return { html: 'Bandeja a cero. Hoy puedes dedicarte a <b>algo nuevo</b> o adelantar trabajo.' };
    const [x, ...r] = p.pasos.map((y) => y.tarea);
    return { html: `${mal.length ? `Antes de nada, ${b(mal.map((s) => s.nombre).join(', '))} ${mal.length === 1 ? 'falla' : 'fallan'}. ` : ''}Empieza por ${b(x.titulo)}${x.motivos.length ? ` (${esc(x.motivos.join(', '))})` : ''}.${r.length ? ` Después, ${new Intl.ListFormat('es').format(r.map((t) => b(t.titulo)))}.` : ''}` };
  }
  return { html: 'Esa no la sé contestar. Prueba con «¿qué hago hoy?», «¿va todo bien?», «¿qué ha cambiado?» o «¿qué es lo más rápido?».' };
}
