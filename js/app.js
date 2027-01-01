// Arranque: une el estado con las pantallas, el teclado y los relojes.
import { iniciar, alCambiar, EJEMPLO, registros, crear } from './estado.js';
import { $, $$, avisar, abrir, pintar, deshacerUltimo } from './ui/dom.js';
import { pintarBandeja, prepararBandeja, elegida, mover, accion, completar, asegurarVisible } from './ui/bandeja.js';
import { pintarHoy, plan, saltar, celebrar } from './ui/hoy.js';
import { pintarPulso, pintarSistemas, prepararSistemas, recordarVisita } from './ui/sistemas.js';
import { prepararFoco, empezarFoco, recuperarFoco } from './ui/foco.js';
import { abrirPaleta, prepararPaleta } from './ui/paleta.js';
import { abrirTarea, editarTarea, prepararVentanas, abrirAjustes, pintarAjustes, abrirHechas, exportar, estadoNube } from './ui/ventanas.js';
import { alternar } from './ui/tema.js';
import { comprobar, caidos } from './comprobaciones.js';
import { sincronizar, conectada, sincro } from './sincro.js';
import { abiertas } from './estado.js';
import { dia, plural } from './util.js';

const TARJETA = 'https://firztnet.es/tarjeta/';

function cabecera() {
  const a = new Date(), h = a.getHours();
  $('#hola').textContent = `${h >= 6 && h < 14 ? 'Buenos días' : h >= 14 && h < 21 ? 'Buenas tardes' : 'Buenas noches'}, Carlos`;
  $('#fecha').textContent = a.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}
function nube() {
  const [c, t] = estadoNube(); pintar($('#nube'), `<span class="oculto">Sincronización:</span><i class="punto ${c}"></i><span>${t}</span>`); $('#nube').title = sincro.error || t;
  $('#dondeGuarda').textContent = conectada() ? 'Tus tareas se guardan aquí y en tu servicio.' : 'Tus tareas se guardan en este navegador.';
  if ($('#dAjustes').open) pintarAjustes();
}
function tareas() {
  pintarHoy(); pintarBandeja(); pintarSistemas();
  const n = abiertas().filter((t) => t.grupo === 'urgente').length; if (!EJEMPLO) (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch?.(() => {});
}
// Varias señales seguidas, un solo repintado
const juntar = (f) => { let p = false; return () => { if (p) return; p = true; queueMicrotask(() => { p = false; f(); }); }; };
const pintaTareas = juntar(tareas), pintaSalud = juntar(() => { pintarPulso(); pintarHoy(); });

const primera = () => plan().pasos[0]?.tarea.id;
const focoYa = () => { const id = elegida || primera(); id ? empezarFoco(id) : avisar('No hay tareas: bandeja a cero'); };
const ver = (id) => { asegurarVisible(id); };
const acciones = { nueva: () => abrirTarea(), foco: focoYa, comprobar: () => comprobar({ aMano: true }), tema: () => alternar($('#tema')), hechas: abrirHechas, exportar, ajustes: abrirAjustes, atajos: () => abrir($('#dAtajos')), ver, paleta: () => abrirPaleta(),
  crear: (d) => { const t = crear(d); avisar('Añadida a la bandeja'); ver(t.id); } };

function tarjeta(a) {
  if (a === 'wa') window.open(`https://wa.me/?text=${encodeURIComponent(`Hola, te paso mi tarjeta digital: reparación de ordenadores, páginas web y software de gestión. Guarda mi contacto aquí 👇\n${TARJETA}`)}`, '_blank', 'noopener');
  if (a === 'copiar') (navigator.clipboard ? navigator.clipboard.writeText(TARJETA) : Promise.reject()).then(() => avisar('Enlace copiado'), () => avisar(TARJETA));
  if (a === 'qr') abrir($('#dQr'));
}

function escuchar() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-accion]'), p = e.target.closest('[data-pregunta]'), g = e.target.closest('[data-guia]'), t = e.target.closest('[data-tj]');
    if (a) a.dataset.accion === 'tema' ? alternar(a) : acciones[a.dataset.accion]();
    if (p) abrirPaleta(p.dataset.pregunta); if (t) tarjeta(t.dataset.tj);
    if (g) ({ foco: empezarFoco, hecha: completar, otra: saltar, ver })[g.dataset.guia](g.dataset.id);
  });
  $('#comprobar').onclick = acciones.comprobar;
  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), hay = document.querySelector('dialog[open]');
    if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); if (!hay) abrirPaleta(); return; }
    if (hay || e.ctrlKey || e.metaKey || e.altKey || e.repeat && !'jk'.includes(k) || e.target.closest('input, select, textarea')) return;
    const id = elegida || primera(), hacer = { '/': () => abrirPaleta(), n: () => abrirTarea(), j: () => mover(1), k: () => mover(-1), h: () => id && accion(id, 'hecha'), m: () => id && accion(id, 'manana'), e: () => id && editarTarea(id), f: focoYa, z: () => deshacerUltimo(), t: acciones.tema, '?': acciones.atajos }[k];
    if (hacer) { e.preventDefault(); hacer(); return; }
    if (e.key === 'Enter' && elegida && (e.target === document.body || e.target.matches('.item-t'))) { const a = $(`.item.sel a[data-a="abrir"]`); if (a) { e.preventDefault(); a.click(); } return; }
    if (/^\d$/.test(e.key)) $$('#listaSistemas .s-cab')[e.key === '0' ? 9 : Number(e.key) - 1]?.click();
  });
  // Qué sección se está viendo
  const io = new IntersectionObserver(() => { const s = ['webs', 'sistemas', 'bandeja', 'hoy'].find((id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * .4) || 'hoy'; for (const a of $$('.rail a')) a.dataset.sec === s ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }, { rootMargin: '-39% 0px -60% 0px' });
  ['hoy', 'bandeja', 'sistemas', 'webs'].forEach((id) => io.observe(document.getElementById(id)));
}

async function aplicacion() {
  if (!('serviceWorker' in navigator) || !isSecureContext || location.search.includes('desarrollo')) return;
  const habia = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const ofrecer = (w) => avisar('Hay una versión nueva de la mesa', { boton: 'Actualizar', hacer: () => w.postMessage('ya'), dura: 20000 });
  if (r.waiting && habia) ofrecer(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ofrecer(w); }); });
  let recargada = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !recargada) { recargada = true; location.reload(); } });
  setInterval(() => r.update().catch(() => {}), 36e5);
}

async function arrancar() {
  cabecera(); $('#franjaEjemplo').hidden = !EJEMPLO;
  const { migradas } = await iniciar();
  recordarVisita();
  prepararBandeja({ foco: empezarFoco, editar: editarTarea }); prepararSistemas({ nueva: abrirTarea }); prepararFoco(); prepararPaleta(acciones); prepararVentanas({ alCrear: ver }); escuchar();
  let salida;
  alCambiar('tareas', (d) => { pintaTareas(); if (!d?.deFuera && conectada()) { clearTimeout(salida); salida = setTimeout(sincronizar, 700); } });
  alCambiar('salud', pintaSalud); alCambiar('salud-parcial', pintaSalud); alCambiar('sincro', nube); alCambiar('aviso', (a) => avisar(a.texto, a)); alCambiar('ganado', () => { setTimeout(celebrar, 250); setTimeout(() => avisar('Bandeja a cero: día ganado'), 700); });
  tareas(); pintarPulso(); nube();
  if (migradas) avisar(`${plural(migradas, 'registro')} de la mesa anterior, a salvo aquí`, { dura: 6000 });
  recuperarFoco();
  const q = new URLSearchParams(location.search).get('accion'); if (q === 'nueva') abrirTarea(); if (q === 'foco' && !$('#dFoco').open) focoYa(); if (q) history.replaceState(null, '', EJEMPLO ? './?ejemplo' : './');
  aplicacion().catch((e) => console.warn('Sin modo aplicación:', e));
  let ultima = 0; const revisar = () => { if (document.hidden) return; const cada = conectada() ? 2 : 5; if (Date.now() - ultima >= cada * 6e4 - 1000) { ultima = Date.now(); comprobar(); } };
  ultima = Date.now(); comprobar();
  let hoy = dia(); setInterval(() => { revisar(); pintaTareas(); if (dia() !== hoy) { hoy = dia(); cabecera(); pintaSalud(); } }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { cabecera(); pintaTareas(); revisar(); } });
  window.addEventListener('online', () => comprobar()); window.addEventListener('offline', () => comprobar());
}
arrancar().catch((e) => { console.error(e); avisar('La mesa no ha podido arrancar. Recarga la página; tus tareas siguen guardadas.', { tipo: 'mal' }); });
