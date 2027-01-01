import { ICONOS } from '../catalogo.js';
import { esc } from '../util.js';

export const $ = (s, en = document) => en.querySelector(s);
export const $$ = (s, en = document) => [...en.querySelectorAll(s)];
export const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const icono = (s) => `<span class="ico" style="--c1:${s?.c1 || '#8b92a0'};--c2:${s?.c2 || '#4c525d'}${s?.tinta ? ';--ti:' + s.tinta : ''}"><svg viewBox="0 0 120 120" aria-hidden="true">${ICONOS[s?.id] || ICONOS.central}</svg></span>`;

const HEX = 'M22 4.5 37.2 13.25v17.5L22 39.5 6.8 30.75v-17.5z';
export const tuerca = (t) => `<svg class="tuerca" viewBox="0 0 44 44" aria-hidden="true" style="--p:${t.puntos};--n:${0.34 + t.impacto * 0.132}"><path class="via" d="${HEX}"/><path class="arco" pathLength="100" d="${HEX}"/><path class="nucleo" d="M22 12 30.7 17v10L22 32l-8.7-5V17z"/><path class="visto" d="m15 22.5 5 5 9.5-10.5"/></svg>`;
export const granTuerca = (p, dentro = '') => `<svg viewBox="0 0 44 44" aria-hidden="true" style="--p:${p}"${p ? "" : " class=\"cero\""}><defs><linearGradient id="oroG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7d57e"/><stop offset=".55" stop-color="#d9a441"/><stop offset="1" stop-color="#b97f25"/></linearGradient></defs><path class="via" d="${HEX}"/><path class="arco" pathLength="100" d="${HEX}"/>${dentro}</svg>`;
export const HEXAGONO = HEX;

const previo = new WeakMap();
/** Escribe solo si ha cambiado: nada de repintar por repintar. */
export function pintar(el, html) { if (previo.get(el) === html) return false; previo.set(el, html); const foco = claveFoco(el); el.innerHTML = html; devolverFoco(el, foco); return true; }
const claveFoco = (el) => { const a = document.activeElement; if (!a || a === el || !el.contains(a)) return null; const d = a.closest('[data-foco]'); return d?.dataset.foco || a.id || null; };
const devolverFoco = (el, c) => { if (c) (el.querySelector(`[data-foco="${CSS.escape(c)}"]`) || (document.getElementById(c)))?.focus({ preventScroll: true }); };

/** Lista con identidad: reutiliza cada elemento y anima los que cambian de sitio. */
export function lista(cont, filas, { etiqueta = 'li', animar = true } = {}) {
  const viejos = new Map([...cont.children].map((n) => [n.dataset.id, n]));
  const mover = animar && !calma() && cont.children.length && !document.hidden;
  const antes = mover ? new Map([...viejos].map(([id, n]) => [id, n.getBoundingClientRect()])) : null;
  const foco = claveFoco(cont); let perdido = false;
  const quedan = filas.map(({ id, html, clase = '', estilo = '' }) => {
    let n = viejos.get(id);
    if (!n) { n = document.createElement(etiqueta); n.dataset.id = id; }
    viejos.delete(id); if (estilo && n.getAttribute('style') !== estilo) n.setAttribute('style', estilo);
    const sel = n.classList.contains('sel'); n.className = clase + (sel ? ' sel' : '');
    if (previo.get(n) !== html) { if (foco && n.contains(document.activeElement)) perdido = true; n.innerHTML = html; previo.set(n, html); }
    return n;
  });
  viejos.forEach((n) => n.remove());
  quedan.forEach((n, i) => { if (cont.children[i] !== n) cont.insertBefore(n, cont.children[i] || null); });
  if (perdido) devolverFoco(cont, foco);
  if (mover) for (const n of quedan) {
    const a = antes.get(n.dataset.id), b = n.getBoundingClientRect();
    if (a && (a.top !== b.top || a.left !== b.left)) n.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    else if (!a) n.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
}

let reloj, ultimo = null;
/** Aviso breve abajo, con «Deshacer» si se le pasa cómo volver atrás. */
export function avisar(texto, { deshacer, boton, hacer, tipo = '', dura = deshacer || hacer ? 6500 : 2600 } = {}) {
  const el = $('#avisos'); ultimo = deshacer || null;
  el.innerHTML = `<div class="${tipo}"><span>${esc(texto)}</span>${deshacer ? '<button type="button">Deshacer</button>' : boton ? `<button type="button">${esc(boton)}</button>` : ''}</div>`;
  const b = $('button', el); if (b) b.onclick = () => { ocultar(); deshacer ? deshacerUltimo(deshacer) : hacer(); };
  // Se vuelve a abrir para quedar por encima de cualquier ventana
  if (el.showPopover) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); }
  clearTimeout(reloj); reloj = setTimeout(ocultar, tipo === 'mal' ? 9000 : dura);
}
function ocultar() { const el = $('#avisos'); el.innerHTML = ''; if (el.hidePopover && el.matches(':popover-open')) el.hidePopover(); }
export function deshacerUltimo(f = ultimo) { if (!f) return false; ultimo = null; f(); avisar('Deshecho'); return true; }

export const abrir = (d) => { if (!d.open) d.showModal(); };
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]') || (e.target === d && !d.matches('.foco') && fuera(d, e))) d.close(); });
const fuera = (d, e) => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
