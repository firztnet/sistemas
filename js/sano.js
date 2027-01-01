// ¿Esta respuesta es de un sistema sano? La misma regla en la página y en el servicio.
// No basta un 200: Hostelería, por ejemplo, contesta 200 con una página en direcciones que no existen.
export async function respuestaSana(r, tipo) {
  if (r.status !== 200) return { ok: false, detalle: `Contesta con error ${r.status}` };
  const clase = r.headers.get('content-type') || '';
  if (tipo === 'html') return clase.includes('html') ? { ok: true } : { ok: false, detalle: 'No devuelve una página web' };
  let d; try { d = await r.json(); } catch { return { ok: false, detalle: 'La respuesta de salud no se entiende' }; }
  const e = d?.ok ?? d?.estado ?? d?.status;
  const ok = e === true || e === 'ok';
  const base = d?.base_de_datos;
  if (base && base !== 'ok') return { ok: false, detalle: 'Falla su base de datos' };
  return ok ? { ok: true, version: String(d.version || d.build || '').slice(0, 12) || undefined } : { ok: false, detalle: 'El propio sistema dice que no está bien' };
}
