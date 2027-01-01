import { $, $$, abrir, icono, pintar } from './dom.js';
import { esc, sinAcentos, cuando, duracion } from '../util.js';
import { SISTEMAS, WEBS, buscarSistema } from '../catalogo.js';
import { abiertas } from '../estado.js';
import { leerTarea } from '../lectura.js';
import { responder } from '../asistente.js';

const GL = { accion: '<path d="M5 12h14M13 6l6 6-6 6"/>', mas: '<path d="M12 5v14M5 12h14"/>', pregunta: '<path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.9M12 17.5v.1"/>' };
const gl = (k) => `<span class="gl"><svg viewBox="0 0 24 24">${GL[k]}</svg></span>`;
let ops = [], i = 0, acciones = {};

function calcular(texto) {
  const q = sinAcentos(texto).trim(), va = (s) => q.split(/\s+/).every((p) => sinAcentos(s).includes(p)), out = [];
  const grupo = (n, l) => { if (l.length) out.push({ grupo: n }, ...l); };
  const ir = (s) => () => window.open(s.url, '_blank', 'noopener');
  const sis = (s) => ({ ico: icono(s), t: s.nombre, n: s.dir || 'Abrir', f: ir(s) });
  const acc = [['Nueva tarea', 'N', 'nueva'], ['Concentrarme en lo primero', 'F', 'foco'], ['Comprobar los sistemas', '', 'comprobar'], ['Cambiar entre claro y oscuro', 'T', 'tema'], ['Ver lo hecho', '', 'hechas'], ['Exportar la bandeja', '', 'exportar'], ['Importar una copia', '', 'ajustes'], ['Ajustes y sincronización', '', 'ajustes'], ['Atajos de teclado', '?', 'atajos']].map(([t, n, a]) => ({ ico: gl('accion'), t, n, f: acciones[a] }));
  const pre = ['¿Qué hago hoy?', '¿Qué ha cambiado?', '¿Va todo bien?', '¿Qué es lo más rápido?'].map((t) => ({ ico: gl('pregunta'), t, n: '', sigue: t }));
  if (!q) { grupo('Pregunta', pre); grupo('Acciones', acc); grupo('Sistemas', SISTEMAS.map(sis)); return out; }
  const r = responder(texto);
  if (r?.abrir) { out.push(sis(r.abrir)); return out; }
  const tareas = abiertas().filter((t) => va(`${t.titulo} ${buscarSistema(t.sistema)?.nombre || ''} ${t.notas}`)).slice(0, 7).map((t) => ({ ico: icono(buscarSistema(t.sistema)), t: t.titulo, n: cuando(t.d, t.vence), f: () => acciones.ver(t.id) }));
  grupo('Tareas', tareas); grupo('Sistemas y webs', [...SISTEMAS, ...WEBS].filter((s) => va(`${s.nombre} ${s.tag} ${s.url}`)).map(sis)); grupo('Acciones', acc.filter((a) => va(a.t)));
  if (!r) { const n = leerTarea(texto); if (n.titulo) grupo('Crear', [{ ico: gl('mas'), t: n.titulo, n: [n.vence && cuando(Math.round((new Date(n.vence + 'T12:00') - new Date().setHours(12, 0, 0, 0)) / 864e5), n.vence), n.minutos && duracion(n.minutos), n.sistema && buscarSistema(n.sistema).nombre].filter(Boolean).join(' · ') || 'Nueva tarea', f: () => acciones.crear(n) }]); }
  return out;
}
function pinta() {
  const v = $('#q').value, r = v.trim() ? responder(v) : null; pintar($('#respuesta'), r?.html || '');
  const l = calcular(v); ops = l.filter((x) => !x.grupo); i = Math.min(i, Math.max(0, ops.length - 1)); let n = -1;
  pintar($('#resultados'), l.map((x) => x.grupo ? `<li role="presentation">${x.grupo}</li>` : (n++, `<li role="option" id="op${n}" data-n="${n}">${x.ico}<span>${esc(x.t)}</span><small>${esc(x.n)}</small></li>`)).join('')); marca();
}
function marca() { for (const o of $$('#resultados [role="option"]')) o.setAttribute('aria-selected', o.dataset.n === String(i)); const s = $(`#op${i}`); s?.scrollIntoView({ block: 'nearest' }); s ? $('#q').setAttribute('aria-activedescendant', 'op' + i) : $('#q').removeAttribute('aria-activedescendant'); }
function usar(n) { const o = ops[n]; if (!o) return; if (o.sigue) { $('#q').value = o.sigue; i = 0; pinta(); $('#q').focus(); return; } $('#paleta').close(); o.f(); }
export function abrirPaleta(texto = '') { $('#q').value = texto; i = 0; pinta(); abrir($('#paleta')); $('#q').focus(); }
export function prepararPaleta(a) {
  acciones = a; $('#q').addEventListener('input', () => { i = 0; pinta(); });
  $('#q').addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ops.length) i = (i + (e.key === 'ArrowDown' ? 1 : -1) + ops.length) % ops.length; marca(); } if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); usar(i); } });
  $('#resultados').addEventListener('click', (e) => { const o = e.target.closest('[data-n]'); if (o) usar(Number(o.dataset.n)); });
  $('#resultados').addEventListener('pointermove', (e) => { const o = e.target.closest('[data-n]'); if (o && Number(o.dataset.n) !== i) { i = Number(o.dataset.n); for (const x of $$('#resultados [role="option"]')) x.setAttribute('aria-selected', x === o); $('#q').setAttribute('aria-activedescendant', 'op' + i); } });
}
