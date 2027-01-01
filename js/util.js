// Fechas, textos y formatos. Sin dependencias ni acceso a la página.
export const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const masDias = (n, desde = new Date()) => { const x = typeof desde === 'string' ? new Date(desde + 'T12:00') : new Date(desde); x.setDate(x.getDate() + n); return dia(x); };
export const difDias = (a, b = dia()) => Math.round((new Date(a + 'T12:00') - new Date(b + 'T12:00')) / 864e5);
export const esDia = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(+new Date(s + 'T12:00')) && dia(new Date(s + 'T12:00')) === s;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const sinAcentos = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const plural = (n, uno, varios = uno + 's') => `${n} ${n === 1 ? uno : varios}`;
export const coma = (n, dec = 1) => n.toFixed(dec).replace('.', ',');
export const duracion = (min) => { min = Math.round(min); if (min < 60) return `${min} min`; const h = Math.floor(min / 60), m = min % 60; return m ? `${h} h ${m} min` : `${h} h`; };
export const hora = (d) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
export const porcentaje = (v) => v == null ? '—' : v >= 99.995 ? '100' : coma(Math.floor(v * 100) / 100, v >= 99 ? 2 : 1);
export const haceRato = (ms, ahora = Date.now()) => { const m = Math.round((ahora - ms) / 6e4); return m < 1 ? 'ahora mismo' : m < 60 ? `hace ${m} min` : m < 2880 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`; };
// Cuándo vence, dicho como lo diría una persona
export const cuando = (d, fecha) => d < -1 ? `${-d} días de retraso` : d === -1 ? '1 día de retraso' : d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d < 7 ? new Date(fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long' }) : new Date(fecha + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
// Huella corta y estable (no es para seguridad, solo para identificadores repetibles)
export const huella = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of String(s)) { const k = c.codePointAt(0); a = Math.imul(a ^ k, 2654435761); b = Math.imul(b ^ k, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
