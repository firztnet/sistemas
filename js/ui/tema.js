import { $, calma } from './dom.js';
const leer = () => { try { return JSON.parse(localStorage.getItem('mesa-tema')); } catch { return null; } };
const sistema = matchMedia('(prefers-color-scheme: dark)');
export const tema = () => ['claro', 'oscuro'].includes(leer()) ? leer() : 'auto';
const aplicar = () => { const t = tema() === 'auto' ? (sistema.matches ? 'oscuro' : 'claro') : tema(); document.documentElement.dataset.tema = t; $('#themeColor').content = t === 'oscuro' ? '#08090b' : '#f2f3f5'; };
/** El tema nuevo se abre en círculo desde el botón pulsado. */
export function ponerTema(t, desde) {
  const cambiar = () => { try { t === 'auto' ? localStorage.removeItem('mesa-tema') : localStorage.setItem('mesa-tema', JSON.stringify(t)); } catch { /* sin guardado */ } aplicar(); };
  if (!document.startViewTransition || calma() || document.hidden) return cambiar();
  const r = desde?.getBoundingClientRect?.(), x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : 0, radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(cambiar).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] }, { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
export const alternar = (desde) => ponerTema(document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro', desde);
sistema.addEventListener('change', aplicar);
