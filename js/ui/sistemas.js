import { $, $$, pintar, lista, icono } from './dom.js';
import { SISTEMAS, WEBS, TODOS, buscarSistema } from '../catalogo.js';
import { abiertas, dias, salud, ajustes, ajustar } from '../estado.js';
import { disponibilidad, serieDias } from '../estadisticas.js';
import { ritmo, caidos, visitaAnterior, LENTO } from '../comprobaciones.js';
import { esc, porcentaje, plural, haceRato, hora, duracion } from '../util.js';

const fecha = (d) => new Date(d + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const tira = (serie) => `<div class="tira" role="img" aria-label="Disponibilidad por día, últimos 30 días">${serie.map((x) => `<i class="${x.valor == null ? '' : x.valor >= 99.5 ? 'bien' : x.valor >= 90 ? 'aviso' : 'mal'}" title="${fecha(x.dia)}: ${x.valor == null ? 'sin datos' : porcentaje(x.valor) + ' %' + (x.ms ? ` · ${Math.round(x.ms)} ms` : '')}"></i>`).join('')}</div>`;
// Escala: la mitad de la barra es 600 ms (rápido), tres cuartos 1.200 (límite) y el final 4.000
const ancho = (ms) => ms <= 600 ? (ms / 600) * 50 : ms <= LENTO ? 50 + ((ms - 600) / 600) * 25 : Math.min(97, 75 + ((ms - LENTO) / 2800) * 25);
const milis = (m) => !m ? '…' : !m.ok ? 'Caído' : m.ms == null ? '—' : `${m.ms}<small>ms</small>`;
const texto = (m) => !m ? (salud.sinRed ? 'Sin conexión' : 'Comprobando') : !m.ok ? 'No responde' : m.dudoso ? 'Ha fallado una vez' : m.ms > LENTO ? 'Lento' : m.verificado ? 'Funciona' : 'Contesta';
const punto = (m) => { const r = ritmo(m); return `<span class="punto ${r === 'nada' ? '' : r}${r === 'bien' && !m.verificado ? ' sin-leer' : ''}"></span>`; };
const explica = (m) => !m ? '' : m.verificado ? 'Su dirección de salud dice que está bien' : m.ok ? 'El servidor contesta; para leer qué dice hace falta el servicio de vigilancia' : m.detalle || '';

function mini(v) {
  const l = v.slice(-24); if (l.filter(Boolean).length < 3) return '<span></span>';
  const max = Math.max(...l, 300), pt = l.map((x, i) => `${((i / (l.length - 1)) * 100).toFixed(1)} ${(38 - (x / max) * 34).toFixed(1)}`);
  return `<svg class="mini" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="M0 40L${pt.join('L')}L100 40z"/><path d="M${pt.join('L')}"/></svg>`;
}

export function pintarGlobal() {
  const mal = caidos(), lentos = SISTEMAS.filter((s) => ritmo(salud.porId[s.id]) === 'aviso'), n = Object.keys(salud.porId).length, g = $('#global');
  const [c, t] = salud.sinRed ? ['', 'Sin conexión: se ve lo último guardado'] : !n ? ['', 'Comprobando los sistemas…'] : mal.length ? ['mal', `No responde: ${mal.map((x) => x.nombre).join(', ')}`] : n < TODOS.length ? ['', 'Comprobando los sistemas…'] : salud.origen === 'servicio' && Date.now() - salud.cuando > 20 * 6e4 ? ['aviso', `La vigilancia no da noticias desde las ${hora(new Date(salud.cuando))}`] : lentos.length ? ['aviso', `Todo en línea, ${lentos.length === 1 ? lentos[0].nombre + ' va lento' : lentos.length + ' van lentos'}`] : ['bien', `${SISTEMAS.length} sistemas y ${WEBS.length} webs en línea`];
  g.className = 'estado-global ' + c; pintar(g, `<span class="punto ${c}"></span>${esc(t)}`);
}

export function pintarPulso() {
  pintarGlobal();
  $('#comprobar').disabled = salud.comprobando;
  $('#comprobar').lastChild.textContent = salud.comprobando ? 'Comprobando' : 'Comprobar';
  pintar($('#pulsoSub'), salud.cuando ? hora(new Date(salud.cuando)) : '');
  lista($('#pulso'), SISTEMAS.map((s) => { const m = salud.porId[s.id]; return { id: s.id, clase: `l-${ritmo(m)}${!m && !salud.sinRed ? ' midiendo' : ''}`, html: `${icono(s)}<span class="nom">${esc(s.nombre.split(' ·')[0])}</span><span class="lat"><i></i></span><span class="ms num">${milis(m)}</span>` }; }), { animar: false });
  for (const s of SISTEMAS) { const m = salud.porId[s.id], i = $(`#pulso [data-id="${s.id}"] .lat i`); requestAnimationFrame(() => i.style.setProperty('--w', (!m ? 0 : m.ok ? Math.max(3, ancho(m.ms || 0)) : 97) + '%')); i.closest('li').title = explica(m); }
  pintarDisponible(); pintarNovedades(); pintarSistemas(); pintarWebs();
}

function pintarDisponible() {
  const ids = SISTEMAS.map((s) => s.id), d = disponibilidad(dias, ids), serie = serieDias(dias, ids), prev = serie.slice(0, 15), ult = serie.slice(15);
  const media = (l) => { const t = l.reduce((a, x) => a + x.total, 0); return t ? (l.reduce((a, x) => a + x.ok, 0) / t) * 100 : null; };
  const a = media(prev), b = media(ult), dif = a != null && b != null ? b - a : null;
  pintar($('#disponible'), `<div class="disp-cab"><div><h2>Disponibilidad de 30 días</h2><div class="num">${porcentaje(d.valor)}${d.valor == null ? '' : '<small>%</small>'}</div></div><p>${d.valor == null ? 'Empieza a contar con la primera comprobación.' : dif == null || Math.abs(dif) < 0.05 ? `${plural(d.diasConDatos, 'día')} con datos` : `<b class="${dif > 0 ? 'sube' : 'baja'}">${dif > 0 ? '↑' : '↓'} ${porcentaje(Math.abs(dif))} puntos</b> respecto a la quincena anterior`}${salud.origen === 'servicio' ? '' : '<br>solo cuando abres la mesa'}</p></div>${tira(serie)}<div class="ejes"><span>Hace 30 días</span><span>Hoy</span></div>`);
}

export function novedades() {
  const out = [], mal = caidos(), ant = anterior, lentos = SISTEMAS.filter((s) => salud.porId[s.id]?.ok).sort((a, b) => (salud.porId[b.id].ms || 0) - (salud.porId[a.id].ms || 0));
  if (salud.sinRed) out.push(['', 'Este dispositivo no tiene conexión', 'Puedes seguir trabajando: se guarda aquí.']);
  for (const x of mal) out.push(['mal', `${x.nombre} no responde`, salud.porId[x.id].detalle || 'Mira sus registros en Railway.']);
  const vuelven = (ant?.caidos || []).filter((id) => salud.porId[id]?.ok).map((id) => buscarSistema(id)?.nombre).filter(Boolean);
  if (vuelven.length) out.push(['bien', `${vuelven.join(', ')} vuelve a funcionar`, 'En tu visita anterior no respondía.']);
  for (const i of salud.incidencias.filter((x) => x.fin && (!ant || x.fin > ant.cuando)).slice(0, 2)) out.push(['aviso', `${buscarSistema(i.sistema)?.nombre || i.sistema} estuvo caído ${duracion((i.fin - i.inicio) / 6e4)}`, haceRato(i.fin)]);
  if (lentos[0] && lentos[0] && salud.porId[lentos[0].id].ms) { const ms = salud.porId[lentos[0].id].ms; out.push([ms > LENTO ? 'aviso' : '', `El más lento: ${lentos[0].nombre}, ${ms} ms`, ms > LENTO ? 'Por encima de 1,2 segundos ya se nota.' : 'Dentro de lo normal.']); }
  out.push(ant ? ['', `Última visita ${haceRato(ant.cuando)}`, !mal.length && !ant.caidos?.length ? 'Desde entonces, ningún fallo a la vista.' : ''] : ['', 'Primera visita en este navegador', 'Desde hoy se guarda el historial.']);
  return out.slice(0, 4);
}
let anterior; export const recordarVisita = () => { anterior = visitaAnterior(); };
const pintarNovedades = () => pintar($('#novedades'), novedades().map(([c, a, b]) => `<li><span class="punto ${c}"></span><span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></li>`).join(''));

export function pintarSistemas() {
  const todas = abiertas(), pend = (id) => todas.filter((t) => t.sistema === id), modo = ajustes.get('orden') || 'atencion', orden = [...SISTEMAS];
  const peso = (s) => (salud.porId[s.id] && !salud.porId[s.id].ok ? 1e4 : 0) + pend(s.id).reduce((a, t) => a + t.puntos, 0);
  if (modo === 'atencion') orden.sort((a, b) => peso(b) - peso(a));
  for (const b of $$('#orden button')) b.setAttribute('aria-pressed', b.dataset.o === modo);
  lista($('#listaSistemas'), orden.map((s, i) => {
    const m = salud.porId[s.id], p = pend(s.id), up = disponibilidad(dias, [s.id]), r = ritmo(m), tecla = i < 9 ? i + 1 : i === 9 ? 0 : null;
    return { id: s.id, estilo: `--c1:${s.c1}`, clase: `s l-${r} ${p[0]?.nivel || ''}`, html: `<a class="s-cab" href="${s.url}" target="_blank" rel="noopener" data-foco="s-${s.id}">${icono(s)}<div><b>${esc(s.nombre)}</b><small>${esc(s.tag)}</small></div>${tecla == null ? '' : `<kbd class="solo-teclado">${tecla}</kbd>`}</a>
      <div class="s-datos"><div title="${esc(explica(m))}"><p>${punto(m)}${texto(m)}</p><div class="num">${milis(m)}</div></div>${mini(m?.recientes || [])}</div>
      ${tira(serieDias(dias, [s.id]))}<div class="ejes"><span>30 días</span><span>${up.valor == null ? 'sin datos aún' : `<b>${porcentaje(up.valor)} %</b> disponible`}</span></div>
      <p class="s-pend">${p.length ? `<b>${p.length}</b><span>${esc(p[0].titulo)}</span>` : '<span>Sin tareas pendientes</span>'}</p>
      <div class="s-pie"><a class="btn fino" href="${s.url}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">Abrir</a><button type="button" class="btn fino" data-nueva="${s.id}" data-foco="n-${s.id}" aria-label="Nueva tarea de ${esc(s.nombre)}">+ Tarea</button></div>` };
  }), { etiqueta: 'article' });
}
function pintarWebs() {
  lista($('#listaWebs'), WEBS.map((w) => { const m = salud.porId[w.id], r = ritmo(m); return { id: w.id, clase: `w l-${r}`, html: `${icono(w)}<div><a href="${w.url}" target="_blank" rel="noopener">${esc(w.nombre)}</a><small>${esc(w.tag)}</small><div class="lt">${punto(m)}${texto(m)}${m?.ok && m.ms ? ` · ${m.ms} ms` : ''}</div>${w.tarjeta ? '<div class="acciones"><button type="button" class="btn fino" data-tj="wa">WhatsApp</button><button type="button" class="btn fino" data-tj="copiar">Copiar</button><button type="button" class="btn fino" data-tj="qr">QR</button></div>' : ''}</div>` }; }), { etiqueta: 'article', animar: false });
}
export function prepararSistemas({ nueva }) {
  $('#orden').onclick = (e) => { const b = e.target.closest('button'); if (b) { ajustar('orden', b.dataset.o); pintarSistemas(); } };
  $('#listaSistemas').addEventListener('click', (e) => { const b = e.target.closest('[data-nueva]'); if (b) nueva({ sistema: b.dataset.nueva }); });
}
