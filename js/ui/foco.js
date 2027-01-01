import { $, abrir, avisar, granTuerca } from './dom.js';
import { esc, duracion } from '../util.js';
import { registros, dedicar } from '../estado.js';
import { buscarSistema } from '../catalogo.js';
import { completar } from './bandeja.js';

const CLAVE = new URLSearchParams(location.search).has('ejemplo') ? 'mesa-foco-ejemplo' : 'mesa-foco';
let f = null, reloj, pantalla = null;
const guardar = () => { try { f ? localStorage.setItem(CLAVE, JSON.stringify(f)) : localStorage.removeItem(CLAVE); } catch { /* sin guardado */ } };
const llevo = () => f.acumulado + (f.desde ? (Date.now() - f.desde) / 1000 : 0);
const despierta = async () => { try { pantalla = await navigator.wakeLock?.request('screen'); } catch { /* no es imprescindible */ } };

export function empezarFoco(id) { const t = registros.get(id); if (!t) return; f = { id, minutos: t.minutos, acumulado: 0, desde: Date.now() }; guardar(); mostrar(); }
/** Al volver a abrir la página, la sesión sigue por donde iba. */
export function recuperarFoco() { try { f = JSON.parse(localStorage.getItem(CLAVE)); } catch { f = null; } const t = f && registros.get(f.id); if (!t || t.estado !== 'abierta' || t.borrada || llevo() > 6 * 3600) { f = null; guardar(); return; } mostrar(); }

function mostrar() {
  const t = registros.get(f.id), s = buscarSistema(t.sistema), d = $('#dFoco');
  d.innerHTML = `<div class="foco-c"><h2>${esc(t.titulo)}</h2><div class="reloj">${granTuerca(0)}<div><div class="num" role="timer"></div><p></p></div></div>${t.notas ? `<div class="nota">${esc(t.notas)}</div>` : ''}
    <div class="fila-btn"><button type="button" class="btn oro" data-f="hecha">Hecha</button><button type="button" class="btn" data-f="pausa"></button><button type="button" class="btn" data-f="mas">+5 min</button>${s ? `<a class="btn" href="${s.url}" target="_blank" rel="noopener">Abrir ${esc(s.nombre.split(' ·')[0])}</a>` : ''}<button type="button" class="btn" data-f="salir">Salir</button></div></div>`;
  abrir(d); $('[data-f="hecha"]', d).focus(); despierta(); clearInterval(reloj); reloj = setInterval(pinta, 1000); pinta();
}
function pinta() {
  if (!f) return; const d = $('#dFoco'), total = f.minutos * 60, ya = llevo(), queda = Math.round(total - ya), a = Math.abs(queda), mmss = `${queda < 0 ? '+' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
  $('.num', d).textContent = mmss; $('svg', d).style.setProperty('--p', Math.min(100, (ya / total) * 100));
  $('p', $('.reloj', d)).textContent = !f.desde ? 'En pausa' : queda >= 0 ? `de ${duracion(f.minutos)}` : 'por encima de lo previsto';
  $('[data-f="pausa"]', d).textContent = f.desde ? 'Pausa' : 'Seguir'; d.classList.toggle('pasado', queda < 0); document.title = `${mmss} · ${registros.get(f.id)?.titulo || ''}`;
}
function cerrar() { const seg = llevo(), id = f.id; f = null; guardar(); clearInterval(reloj); pantalla?.release?.(); pantalla = null; document.title = 'Mis sistemas · Firztnet'; $('#dFoco').close(); dedicar(id, seg); return [id, seg]; }

export function prepararFoco() {
  const d = $('#dFoco');
  d.addEventListener('cancel', (e) => { e.preventDefault(); if (f) salir(); });
  d.addEventListener('click', (e) => { const a = e.target.closest('[data-f]')?.dataset.f; if (!a || !f) return;
    if (a === 'hecha') { const [id] = cerrar(); completar(id); }
    if (a === 'salir') salir();
    if (a === 'mas') { f.minutos += 5; guardar(); pinta(); }
    if (a === 'pausa') { if (f.desde) { f.acumulado = llevo(); f.desde = null; } else f.desde = Date.now(); guardar(); pinta(); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && f) { pinta(); despierta(); } });
}
const salir = () => { const [, s] = cerrar(); if (s >= 60) avisar(`Apuntado: ${duracion(s / 60)} de concentración`); };
