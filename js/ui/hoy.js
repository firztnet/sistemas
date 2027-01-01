import { $, pintar, icono, tuerca, granTuerca, calma, HEXAGONO } from './dom.js';
import { esc, hora, duracion, plural, dia } from '../util.js';
import { abiertas, registros } from '../estado.js';
import { planDelDia } from '../prioridad.js';
import { semana } from '../estadisticas.js';
import { buscarSistema } from '../catalogo.js';
import { caidos } from '../comprobaciones.js';

let saltadas = { dia: '', ids: [] };
export const saltar = (id) => { if (saltadas.dia !== dia()) saltadas = { dia: dia(), ids: [] }; saltadas.ids.push(id); pintarHoy(); };

/** La recomendación vigente (sin las que se han pedido «otra»). */
export function plan() {
  const l = abiertas(); let quedan = l.filter((t) => saltadas.dia !== dia() || !saltadas.ids.includes(t.id));
  if (!quedan.length) { saltadas = { dia: '', ids: [] }; quedan = l; }
  return planDelDia(quedan);
}
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const unir = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l.at(-1);
const FONDO = `<svg class="guia-fondo" viewBox="0 0 44 44" aria-hidden="true">${[1, .82, .64, .46].map((k) => `<path d="${HEXAGONO}" transform="translate(22 22) scale(${k}) translate(-22 -22)"/>`).join('')}</svg>`;

export function pintarHoy() {
  const p = plan(), todas = abiertas(), paraHoy = todas.filter((t) => t.grupo !== 'despues'), mal = caidos(), g = $('#guia');
  const alerta = mal.length ? `<p class="guia-alerta"><span class="punto mal"></span>Antes de nada: ${mal.length === 1 ? 'falla' : 'fallan'} ${esc(unir(mal.map((x) => x.nombre)))}.</p>` : '';
  const preguntas = `<div class="preguntas">${['¿Qué ha cambiado?', '¿Va todo bien?', '¿Qué es lo más rápido?'].map((q) => `<button type="button" class="enlace" data-pregunta="${q}" data-foco="${q}">${q}</button>`).join('')}</div>`;
  g.classList.toggle('ganado', !paraHoy.length);
  const s = semana([...registros.values()]);
  if (!p.pasos.length) {
    pintar(g, `${FONDO}<div class="guia-uno">${alerta}<h2 id="guiaT">¿Qué hago hoy?</h2><p class="guia-tarea">Bandeja a cero. Día ganado.</p><p class="guia-por">Puedes dedicarte a algo nuevo, adelantar trabajo o cerrar el ordenador sin remordimientos.</p><div class="guia-acc"><button type="button" class="btn oro" data-accion="nueva">Apuntar algo</button></div></div><div class="guia-plan"><h3>Pregúntale a tu mesa</h3>${preguntas}</div>`);
  } else {
    const t = p.pasos[0].tarea, sis = buscarSistema(t.sistema);
    pintar(g, `${FONDO}<div class="guia-uno ${t.nivel}">${alerta}<h2 id="guiaT">${p.adelantar ? 'Día ganado. Si quieres adelantar…' : '¿Qué hago hoy? Empieza por esto'}</h2>
      <p class="guia-tarea">${esc(t.titulo)}</p><p class="guia-por">${t.motivos.length ? esc(mayus(unir(t.motivos))) + '.' : 'Es lo que más pesa de tu bandeja ahora mismo.'}</p>
      <div class="guia-datos"><div>${tuerca(t)}<span>Prioridad<br>${t.nivelT.toLowerCase()}</span></div><div><span class="num">${t.minutos}</span><span>minutos<br>previstos</span></div><div>${icono(sis)}<span>${esc(sis?.nombre || t.sistema)}</span></div></div>
      <div class="guia-acc"><button type="button" class="btn oro" data-foco="g-foco" data-guia="foco" data-id="${t.id}">Empezar ahora</button><button type="button" class="btn" data-foco="g-hecha" data-guia="hecha" data-id="${t.id}">Ya está hecha</button>${todas.length > 1 ? `<button type="button" class="btn" data-foco="g-otra" data-guia="otra" data-id="${t.id}">Otra</button>` : ''}</div></div>
      <div class="guia-plan"><h3>${p.adelantar ? 'Para adelantar' : 'Plan para hoy'}<span>${duracion(p.minutos)}</span></h3><ol class="plan" style="list-style:none;padding:0;margin-bottom:0">${p.pasos.map((x) => `<li><time>${hora(x.desde)}</time><div><button type="button" data-guia="ver" data-id="${x.tarea.id}" data-foco="p-${x.tarea.id}">${esc(x.tarea.titulo)}</button><small>${duracion(x.tarea.minutos)}</small></div></li>`).join('')}</ol>${p.fuera.length ? `<p class="sub" style="margin-bottom:10px">${p.fuera.length === 1 ? 'Queda 1 más' : `Quedan ${p.fuera.length} más`} para otro rato.</p>` : ''}${preguntas}</div>`);
  }

  const total = s.hoy + paraHoy.length, pct = total ? Math.round((s.hoy / total) * 100) : 100, tope = Math.max(4, ...s.dias.map((d) => d.n)), dif = s.total - s.anterior;
  // Sin nada para hoy, «Día ganado» ya lo dice la guía: aquí va cómo llevas la semana
  const mejor = s.dias.reduce((a, x) => (x.n > a.n ? x : a)), DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const d = $('#dia');
  const html = `<div class="dia-arriba"><div class="gran-tuerca">${granTuerca(pct)}<div><div class="num">${s.hoy}</div><span>${total ? `de ${total} hoy` : 'hoy'}</span></div></div><div>
      <h2>${!paraHoy.length ? 'Tu semana' : paraHoy.length === 1 ? 'Te falta una para ganar el día' : `Te faltan ${paraHoy.length} para ganar el día`}</h2><p>${paraHoy.length ? `Unos ${duracion(paraHoy.reduce((a, t) => a + t.minutos, 0))} de trabajo.` : mejor.n ? `Tu mejor día: el ${DIA[s.dias.indexOf(mejor)]}, con ${plural(mejor.n, 'hecha')}.` : 'Esta semana aún no has cerrado ninguna tarea.'}</p></div></div>
    <ul class="barras" aria-label="Tareas hechas esta semana">${s.dias.map((x, i) => `<li class="${x.ganado ? 'ganado' : ''} ${x.hoy ? 'hoy' : ''} ${x.futuro ? 'futuro' : ''}" title="${plural(x.n, 'hecha')}${x.ganado ? ' · día ganado' : ''}"><span class="tubo"><i style="--h:${x.n ? Math.max(28, (x.n / tope) * 100) : 0}%">${x.n || ''}</i></span><span aria-hidden="true">${'LMXJVSD'[i]}</span><span class="oculto">${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][i]}: ${x.n}${x.ganado ? ', día ganado' : ''}</span></li>`).join('')}</ul>
    <div class="dia-pie"><div><b>${s.total}</b>esta semana</div><div><b class="${dif > 0 ? 'sube' : dif < 0 ? 'baja' : ''}">${dif > 0 ? '+' : dif < 0 ? '−' : ''}${dif ? Math.abs(dif) : '='}</b>que la anterior</div><div><b>${s.racha}</b>${s.racha === 1 ? 'día seguido' : 'días seguidos'}</div><div><b>${s.ganados}</b>ganados en 30 días</div></div>`;
  const arco = $('.gran-tuerca .arco', d), antes = arco && getComputedStyle(arco).strokeDasharray;
  if (pintar(d, html) && antes && !calma()) { const a = $('.gran-tuerca .arco', d); a.style.transition = 'none'; a.style.strokeDasharray = antes; a.getBoundingClientRect(); a.style.transition = ''; a.style.strokeDasharray = ''; }
}

/** Día ganado: la tuerca suelta unas chispas de oro. Una vez, sin confeti de feria. */
export function celebrar() {
  const o = $('.gran-tuerca'); if (!o || calma() || document.hidden) return;
  const r = o.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < 18; i++) {
    const c = document.createElement('div'); c.className = 'chispa'; c.innerHTML = '<svg viewBox="0 0 44 44"><path d="' + HEXAGONO + '"/></svg>'; c.style.cssText = `left:${x - 7}px;top:${y - 7}px`; document.body.append(c);
    const an = (i / 18) * Math.PI * 2, dist = 90 + (i % 3) * 38;
    c.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: `translate(${Math.cos(an) * dist}px, ${Math.sin(an) * dist}px) scale(${.5 + (i % 3) * .25}) rotate(${60 + i * 12}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(an) * dist * 1.1}px, ${Math.sin(an) * dist * 1.1 + 40}px) scale(0) rotate(160deg)`, opacity: 0 }], { duration: 1150 + (i % 4) * 120, easing: 'cubic-bezier(.15,.8,.3,1)' }).onfinish = () => c.remove();
  }
}
