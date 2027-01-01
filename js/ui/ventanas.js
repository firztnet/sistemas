// Ventanas: tarea, ajustes y lo hecho.
import { $, $$, abrir, avisar, icono, pintar } from './dom.js';
import { dia, masDias, esc, plural, haceRato, duracion, difDias, cuando } from '../util.js';
import { crear, editar, registros, dias, ajustes, importarTodo, reabrir, EJEMPLO } from '../estado.js';
import { IMPACTOS, MOMENTOS, exportar as armar, leerImportacion } from '../modelo.js';
import { hechasDe } from '../estadisticas.js';
import { SISTEMAS, buscarSistema } from '../catalogo.js';
import { leerTarea } from '../lectura.js';
import { sincro, conectada, direccion, entrar, salir, dispositivos, cerrarDispositivo, sincronizar } from '../sincro.js';
import { tema, ponerTema } from './tema.js';

let actual = null, impacto = 3, tocado = new Set();
const F = () => $('#fTarea');
const chips = (el, ops, v) => pintar(el, ops.map(([k, n]) => `<button type="button" class="chip" data-v="${k}" data-foco="${el.id}${k}" aria-pressed="${String(k) === String(v)}">${n}</button>`).join(''));
function refrescar() { const f = F(); chips($('#opImpacto'), [5, 4, 3, 2, 1].map((i) => [i, IMPACTOS[i]]), impacto); chips($('#opVence'), [[dia(), 'Hoy'], [masDias(1), 'Mañana'], [masDias(7), '1 semana']], f.vence.value); chips($('#opMin'), [[5, '5'], [15, '15'], [30, '30'], [60, '1 h'], [120, '2 h']], f.minutos.value); }

export function abrirTarea(datos = {}, id = null) {
  const f = F(), t = { titulo: '', sistema: 'central', vence: dia(), impacto: 3, minutos: 15, momento: 'auto', notas: '', ...datos }; actual = id; tocado = new Set(id ? ['vence', 'minutos', 'impacto', 'sistema'] : Object.keys(datos));
  if (![...f.sistema.options].some((o) => o.value === t.sistema)) f.sistema.add(new Option(t.sistema, t.sistema));
  for (const k of ['titulo', 'sistema', 'vence', 'minutos', 'momento', 'notas']) f[k].value = t[k]; impacto = t.impacto;
  $('#dTareaT').textContent = id ? 'Editar tarea' : 'Nueva tarea'; $('#leido').hidden = !!id; refrescar(); abrir($('#dTarea')); f.titulo.focus();
}
export const editarTarea = (id) => abrirTarea(registros.get(id), id);

export function prepararVentanas({ alCrear }) {
  const f = F(); f.sistema.innerHTML = SISTEMAS.map((s) => `<option value="${s.id}">${esc(s.nombre)}</option>`).join(''); f.momento.innerHTML = Object.entries(MOMENTOS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  const op = (sel, k, hacer) => $(sel).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { tocado.add(k); hacer(b.dataset.v); refrescar(); } });
  op('#opImpacto', 'impacto', (v) => { impacto = Number(v); }); op('#opVence', 'vence', (v) => { f.vence.value = v; }); op('#opMin', 'minutos', (v) => { f.minutos.value = v; });
  for (const k of ['vence', 'minutos', 'sistema']) f[k].addEventListener('input', () => { tocado.add(k); refrescar(); });
  // Mientras se escribe, lo que se entiende de la frase rellena lo que no se haya tocado a mano
  f.titulo.addEventListener('input', () => { if (actual) return; const r = leerTarea(f.titulo.value); for (const k of ['vence', 'minutos', 'sistema']) if (r[k] && !tocado.has(k)) f[k].value = r[k]; if (r.impacto && !tocado.has('impacto')) impacto = r.impacto; refrescar();
    const d = [r.vence && cuando(difDias(r.vence), r.vence).toLowerCase(), r.minutos && duracion(r.minutos), r.impacto && 'impacto ' + IMPACTOS[r.impacto].toLowerCase(), r.sistema && buscarSistema(r.sistema).nombre].filter(Boolean); $('#leido').textContent = d.length ? 'Entendido: ' + d.join(', ') + '.' : 'Puedes escribir la fecha, los minutos (15m) y el impacto (!4) en la misma frase.'; });
  f.addEventListener('submit', (e) => { e.preventDefault(); const bruto = f.titulo.value.trim(), titulo = actual ? bruto : leerTarea(bruto).titulo || bruto; if (!titulo) return f.titulo.focus();
    const d = { titulo, sistema: f.sistema.value, vence: f.vence.value, minutos: Number(f.minutos.value), impacto, momento: f.momento.value, notas: f.notas.value.trim() };
    $('#dTarea').close(); if (actual) { if (d.vence <= dia()) d.hasta = null; editar(actual, d); avisar('Guardada'); } else { const t = crear(d); avisar('Añadida a la bandeja'); alCrear(t.id); } });

  $('#cuerpoAjustes').addEventListener('click', clicAjustes); $('#cuerpoAjustes').addEventListener('submit', conectar); $('#cuerpoAjustes').addEventListener('change', (e) => { if (e.target.type === 'file') importar(e.target); });
  $('#cuerpoHechas').addEventListener('click', (e) => { const b = e.target.closest('[data-reabrir]'); if (b) { reabrir(b.dataset.reabrir); abrirHechas(); avisar('De vuelta en la bandeja'); } });
}

/* ---------- Copia ---------- */
export function exportar() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(armar([...registros.values()], [...dias.values()]), null, 2)], { type: 'application/json' })), a = document.createElement('a');
  a.href = url; a.download = `mesa-firztnet-${dia()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); avisar('Copia descargada');
}
async function importar(entrada) { const a = entrada.files[0]; entrada.value = ''; if (!a) return; try { const n = await importarTodo(leerImportacion(await a.text())); avisar(n ? `${plural(n, 'tarea')} de la copia. No se ha borrado nada.` : 'Ya lo tenías todo: no había nada nuevo en la copia.', { dura: 5000 }); } catch (e) { avisar(e.message, { tipo: 'mal' }); } }

/* ---------- Ajustes ---------- */
let instalar = null, aparatos = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalar = e; if ($('#dAjustes').open) pintarAjustes(); });
export const estadoNube = () => EJEMPLO ? ['', 'Ejemplo'] : ({ apagada: ['', 'Solo aquí'], 'al-dia': ['bien', 'Sincronizado'], sincronizando: ['bien', 'Sincronizando'], 'sin-red': ['aviso', 'Sin conexión'], error: ['aviso', 'Sin sincronizar'], caducada: ['mal', 'Vuelve a entrar'] })[sincro.estado];

export function pintarAjustes() {
  const con = conectada(), instalada = matchMedia('(display-mode: standalone)').matches, v = $('#cuerpoAjustes input[name="base"]');
  if (v && (document.activeElement?.form?.id === 'fEntrar')) return; // no borrar lo que se está escribiendo
  pintar($('#cuerpoAjustes'), `<section><h3>Aspecto</h3><div class="opciones" style="margin-top:10px">${[['auto', 'Como el dispositivo'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([k, n]) => `<button type="button" class="chip" data-tema-v="${k}" data-foco="t${k}" aria-pressed="${tema() === k}">${n}</button>`).join('')}</div></section>
  <section><h3>Sincronización y vigilancia</h3>${EJEMPLO ? '<p>Apagada en el modo de ejemplo.</p>' : con ? `<p>Conectado. ${sincro.error ? esc(sincro.error) : sincro.cuando ? `Última sincronización ${haceRato(sincro.cuando)}.` : ''}</p>${aparatos ? `<ul class="lista-simple">${aparatos.map((a) => `<li><div>${esc(a.nombre)}${a.este ? ' (este)' : ''}<small>Visto ${haceRato(a.vista)}</small></div>${a.este ? '' : `<button type="button" class="btn fino peligro" data-cierra="${esc(a.id)}">Cerrar sesión</button>`}</li>`).join('')}</ul>` : ''}<div class="fila-btn"><button type="button" class="btn fino" data-aj="sincro">Sincronizar ahora</button><button type="button" class="btn fino peligro" data-aj="salir">Salir en este dispositivo</button></div>`
    : `<p>Ahora tus tareas viven solo en este navegador. Con el servicio las tendrás iguales en el móvil y en el ordenador, y los sistemas se vigilarán cada 5 minutos aunque la mesa esté cerrada.</p><form id="fEntrar"><label class="campo"><span>Dirección del servicio</span><input name="base" type="url" required placeholder="https://firztnet-mesa.….workers.dev" value="${esc(direccion())}"></label><label class="campo"><span>Tu llave</span><input name="llave" type="password" required autocomplete="current-password"></label><p class="error" hidden></p><div class="fila-btn"><button type="submit" class="btn fino pri">Conectar</button></div></form>`}</section>
  <section><h3>Copia de la bandeja</h3><p>Un archivo con tus tareas, lo hecho y el historial. Importar suma lo que falte, nunca borra.</p><div class="fila-btn"><button type="button" class="btn fino" data-aj="exportar">Exportar</button><button type="button" class="btn fino" data-aj="importar">Importar</button><input type="file" accept=".json,application/json" hidden aria-label="Archivo de copia"></div></section>
  <section><h3>Aplicación</h3><p>${instalada ? 'Ya la tienes instalada.' : instalar ? 'Instálala para abrirla como un programa más y usarla sin conexión.' : 'Para instalarla: en el ordenador, el icono de instalar de la barra de direcciones; en el iPhone, Compartir y «Añadir a pantalla de inicio».'}</p>${instalar && !instalada ? '<div class="fila-btn"><button type="button" class="btn fino pri" data-aj="instalar">Instalar</button></div>' : ''}</section>`);
}
export function abrirAjustes() { aparatos = null; pintarAjustes(); abrir($('#dAjustes')); if (conectada()) dispositivos().then((d) => { aparatos = d.dispositivos; pintarAjustes(); }, () => {}); }
async function clicAjustes(e) {
  const t = e.target.closest('[data-tema-v]'), c = e.target.closest('[data-cierra]'), a = e.target.closest('[data-aj]')?.dataset.aj;
  if (t) { ponerTema(t.dataset.temaV, t); pintarAjustes(); }
  if (c) { try { await cerrarDispositivo(c.dataset.cierra); aparatos = aparatos.filter((x) => x.id !== c.dataset.cierra); pintarAjustes(); avisar('Sesión cerrada'); } catch (x) { avisar(x.message, { tipo: 'mal' }); } }
  if (a === 'exportar') exportar(); if (a === 'importar') $('#cuerpoAjustes input[type="file"]').click(); if (a === 'sincro') await sincronizar({ completo: true }); if (a === 'salir') { await salir(); pintarAjustes(); }
  if (a === 'instalar') { const p = instalar; instalar = null; await p.prompt(); pintarAjustes(); }
}
async function conectar(e) {
  e.preventDefault(); const f = e.target, b = $('button', f), er = $('.error', f); b.disabled = true; er.hidden = true;
  const ua = navigator.userAgent, nombre = `${/Android/.test(ua) ? 'Móvil Android' : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Mac/.test(ua) ? 'Mac' : 'Ordenador'} · ${/Edg/.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox' : /Chrome/.test(ua) ? 'Chrome' : 'Safari'}`;
  try { await entrar(f.base.value, f.llave.value, nombre); document.activeElement?.blur(); abrirAjustes(); avisar('Conectado'); }
  catch (x) { er.textContent = x instanceof TypeError ? 'No se puede conectar con esa dirección.' : x.message; er.hidden = false; b.disabled = false; }
}

/* ---------- Lo hecho ---------- */
export function abrirHechas() {
  const l = hechasDe([...registros.values()]).sort((a, b) => b.hechaDia.localeCompare(a.hechaDia) || (b.hechaEl || 0) - (a.hechaEl || 0)).slice(0, 120), borradas = [...registros.values()].filter((r) => r.tipo === 'tarea' && r.borrada && Date.now() - r.actualizada < 30 * 864e5).sort((a, b) => b.actualizada - a.actualizada);
  const li = (t, sub) => `<li>${icono(buscarSistema(t.sistema))}<div>${esc(t.titulo)}<small>${sub}</small></div><button type="button" class="btn fino" data-reabrir="${t.id}">Recuperar</button></li>`;
  const f = (d) => { const n = difDias(d); return n === 0 ? 'Hoy' : n === -1 ? 'Ayer' : new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); };
  pintar($('#cuerpoHechas'), (l.length ? `<section><ul class="lista-simple">${l.map((t) => li(t, f(t.hechaDia) + (t.dedicado >= 60 ? ` · ${duracion(t.dedicado / 60)} de concentración` : ''))).join('')}</ul></section>` : '<section><p>Todavía no has cerrado ninguna tarea.</p></section>') + (borradas.length ? `<section><h3>Borradas en los últimos 30 días</h3><ul class="lista-simple">${borradas.map((t) => li(t, 'Borrada')).join('')}</ul></section>` : ''));
  abrir($('#dHechas'));
}
