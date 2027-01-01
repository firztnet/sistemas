import { $, $$, pintar, lista, tuerca, icono, avisar, calma, HEXAGONO } from './dom.js';
import { esc, cuando, duracion, plural } from '../util.js';
import { abiertas, hecha, aManana, borrar, ajustes, ajustar } from '../estado.js';
import { GRUPOS, FILTRO_VACIO, TRAMOS, filtrar } from '../prioridad.js';
import { IMPACTOS } from '../modelo.js';
import { SISTEMAS, buscarSistema } from '../catalogo.js';

export let elegida = null;
let filtro = structuredClone(FILTRO_VACIO);
const activos = () => Object.values(filtro).flat().length;

const fuerza = (n) => `<span class="fuerza" title="Impacto ${IMPACTOS[n].toLowerCase()}"><span class="oculto">Impacto ${IMPACTOS[n].toLowerCase()}</span>${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= n ? 'si' : ''}" style="--k:${k}"></i>`).join('')}</span>`;
const barra = (nombre, dicho, w) => `<div><dt>${nombre}</dt><dd>${dicho}</dd><i style="--w:${Math.round(Math.min(1, Math.max(0.06, w)) * 100)}%"></i></div>`;

function fila(t) {
  const s = buscarSistema(t.sistema), f = t.factores, v = t.d < 0 ? 'mal' : t.d === 0 ? 'hoy' : '';
  return `<div class="fila">
    <button type="button" class="hecho-b" data-a="hecha" data-foco="${t.id}-h" aria-label="Marcar como hecha: ${esc(t.titulo)}" title="Prioridad ${t.nivelT.toLowerCase()} (${t.puntos} de 100). Pulsa para darla por hecha">${tuerca(t)}</button>
    <div><button type="button" class="item-t" data-a="ver" data-foco="${t.id}-t" aria-expanded="false" aria-controls="d-${t.id}">${esc(t.titulo)}</button>
      <div class="item-m"><span class="oculto">Prioridad ${t.nivelT.toLowerCase()}.</span><span class="sello">${icono(s)}${esc(s?.nombre || t.sistema)}</span><span class="vence ${v}">${cuando(t.d, t.vence)}</span></div></div>
    ${fuerza(t.impacto)}
    <span class="minutos"><span class="num">${t.minutos >= 120 ? `${String(Math.round(t.minutos / 6) / 10).replace('.', ',')}<small>h</small>` : `${t.minutos}<small>min</small>`}</span></span>
  </div>
  <div class="detalle" id="d-${t.id}"><div><div class="detalle-c">
    ${t.notas ? `<p>${esc(t.notas)}</p>` : ''}
    <dl class="factores">${barra('Urgencia', t.d < 0 ? 'Con retraso' : t.d === 0 ? 'Vence hoy' : `Quedan ${plural(t.d, 'día')}`, f.urgencia / 1.9)}${barra('Impacto', IMPACTOS[t.impacto], t.impacto / 5)}${barra('Esfuerzo', duracion(t.minutos), (f.esfuerzo - 0.7) / 0.5)}${barra('Momento', f.momento > 1 ? 'Ahora encaja' : f.momento < 1 ? 'Mejor en otro rato' : 'Da igual', (f.momento - 0.8) / 0.32)}</dl>
    <div class="acciones"><button type="button" class="btn fino pri" data-a="foco">Concentrarme</button>${s ? `<a class="btn fino" href="${s.url}" target="_blank" rel="noopener" data-a="abrir">Abrir ${esc(s.nombre.split(' ·')[0])}</a>` : ''}<button type="button" class="btn fino" data-a="manana">Mañana</button><button type="button" class="btn fino" data-a="editar">Editar</button><button type="button" class="btn fino peligro" data-a="borrar">Borrar</button></div>
  </div></div></div>`;
}

export function pintarBandeja() {
  const todas = abiertas(), ver = filtrar(todas, filtro), hoy = todas.filter((t) => t.grupo !== 'despues').length, n = $('#railN');
  n.hidden = !hoy; n.textContent = hoy; n.setAttribute('aria-label', plural(hoy, 'tarea') + ' para hoy');
  pintar($('#bandejaSub'), activos() ? `${ver.length} de ${todas.length}` : todas.length ? `${plural(todas.length, 'tarea')} · ${duracion(todas.reduce((a, t) => a + t.minutos, 0))}` : '');
  $('#bFiltros').lastChild.textContent = activos() ? `Filtrar · ${activos()}` : 'Filtrar';
  const cont = $('#grupos');
  if (!ver.length) {
    pintar(cont, activos() && todas.length ? '<div class="vacio"><b>Nada con esos filtros</b><p>Quita alguno para ver el resto de la bandeja.</p></div>'
      : `<div class="vacio"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="${HEXAGONO}" stroke="var(--oro-v)" stroke-width="2"/><path d="m15 22.5 5 5 9.5-10.5" stroke="var(--oro-v)" stroke-width="2.6"/></svg><b>Bandeja a cero</b><p>Día ganado. Lo siguiente que se te ocurra, con la tecla N.</p></div>`);
    elegida = null; return;
  }
  const grupos = GRUPOS.map(([id, nombre, sub]) => ({ id, nombre, sub, t: ver.filter((x) => x.grupo === id) })).filter((g) => g.t.length);
  const marco = grupos.map((g) => `<div class="grupo g-${g.id}"><h3>${g.nombre}<small>${g.sub}</small><span></span></h3><ul></ul></div>`).join('');
  if (pintar(cont, marco)) { /* ha cambiado qué grupos hay: las filas se vuelven a poner debajo */ }
  for (const g of grupos) {
    const c = $(`.g-${g.id}`, cont);
    $('h3 span', c).textContent = `${g.t.length} · ${duracion(g.t.reduce((a, t) => a + t.minutos, 0))}`;
    lista($('ul', c), g.t.map((t) => ({ id: t.id, clase: `item ${t.nivel}`, html: fila(t) })));
  }
  if (elegida && !ver.some((t) => t.id === elegida)) elegida = null;
  marcar();
}
function marcar() { for (const n of $$('#grupos .item')) { const si = n.dataset.id === elegida; n.classList.toggle('sel', si); $('.item-t', n).setAttribute('aria-expanded', si); } }
export function elegir(id, { enfocar = false } = {}) { elegida = id; marcar(); const n = $(`#grupos .item[data-id="${CSS.escape(id || '')}"]`); if (enfocar && n) { $('.item-t', n).focus({ preventScroll: true }); } n?.scrollIntoView({ block: 'nearest', behavior: calma() ? 'auto' : 'smooth' }); }
export function mover(paso) { const ids = $$('#grupos .item').map((n) => n.dataset.id); if (!ids.length) return; const i = ids.indexOf(elegida); elegir(ids[i < 0 ? 0 : Math.max(0, Math.min(ids.length - 1, i + paso))], { enfocar: true }); }

/** Completar: la tuerca se cierra, la línea tacha y la fila se va. */
const yendose = new Set();
export async function completar(id) {
  if (yendose.has(id)) return; yendose.add(id);
  const n = $(`#grupos .item[data-id="${CSS.escape(id)}"]`);
  if (n && !calma() && !document.hidden) { n.classList.add('va'); await new Promise((f) => setTimeout(f, 420)); }
  const vecino = n && (n.nextElementSibling || n.previousElementSibling), teniaFoco = n?.contains(document.activeElement);
  if (elegida === id) elegida = vecino?.dataset.id || null;
  const volver = hecha(id); yendose.delete(id);
  if (teniaFoco && vecino) $('.item-t', vecino)?.focus({ preventScroll: true });
  avisar('Hecha', { deshacer: volver });
}
export function accion(id, a) {
  if (a === 'hecha') completar(id);
  if (a === 'manana') avisar('Pasa a mañana', { deshacer: aManana(id) });
  if (a === 'borrar') avisar('Borrada', { deshacer: borrar(id) });
}

export function prepararBandeja({ foco, editar }) {
  $('#grupos').addEventListener('click', (e) => {
    const n = e.target.closest('.item'); if (!n) return; const id = n.dataset.id, a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'abrir') return;
    if (a === 'foco') foco(id); else if (a === 'editar') editar(id); else if (a && a !== 'ver') accion(id, a);
    else if (e.target.closest('.fila')) elegir(elegida === id ? null : id);
  });
  filtro = { ...structuredClone(FILTRO_VACIO), ...ajustes.get('filtro') };
  const caja = $('#filtros'), boton = $('#bFiltros');
  const pintarF = () => {
    const usados = new Set(abiertas().map((t) => t.sistema)), chip = (k, v, n) => `<button type="button" class="chip" data-k="${k}" data-v="${v}" data-foco="${k}${v}" aria-pressed="${filtro[k].includes(v)}">${n}</button>`;
    const linea = (k, n, ops) => `<div role="group" aria-label="${n}"><span>${n}</span><div class="opciones">${ops.map(([v, x]) => chip(k, v, x)).join('')}</div></div>`;
    pintar(caja, linea('urgencia', 'Urgencia', GRUPOS.map(([v, n]) => [v, n])) + linea('impacto', 'Impacto', [5, 4, 3, 2, 1].map((i) => [String(i), IMPACTOS[i]])) + linea('tiempo', 'Tiempo', TRAMOS.map(([v, n]) => [v, n])) + linea('sistema', 'Sistema', SISTEMAS.filter((s) => usados.has(s.id) || filtro.sistema.includes(s.id)).map((s) => [s.id, s.nombre.split(' ·')[0]])) + (activos() ? '<div><span></span><div><button type="button" class="enlace" data-limpiar>Quitar los filtros</button></div></div>' : ''));
  };
  const mostrar = (si) => { caja.hidden = !si; boton.setAttribute('aria-expanded', si); if (si) pintarF(); };
  boton.onclick = () => mostrar(caja.hidden);
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (b) { const l = filtro[b.dataset.k], i = l.indexOf(b.dataset.v); i < 0 ? l.push(b.dataset.v) : l.splice(i, 1); }
    else if (e.target.closest('[data-limpiar]')) filtro = structuredClone(FILTRO_VACIO); else return;
    ajustar('filtro', filtro); pintarF(); pintarBandeja();
  });
  if (activos()) mostrar(true);
}
/** Si se va a enseñar una tarea que el filtro esconde, el filtro se quita. */
export function asegurarVisible(id) { if (!filtrar(abiertas(), filtro).some((t) => t.id === id)) { filtro = structuredClone(FILTRO_VACIO); ajustar('filtro', filtro); $('#filtros').hidden = true; $('#bFiltros').setAttribute('aria-expanded', 'false'); pintarBandeja(); } elegir(id, { enfocar: true }); }
