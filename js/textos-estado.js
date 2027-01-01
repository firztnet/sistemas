// Cómo se cuenta el estado de un sistema, sin decir más de lo que se ha comprobado.
//   no se pudo leer la respuesta → «Responde, sin confirmar» (podría ser incluso un error)
//   se leyó su estado (JSON)     → «Confirma que va bien»
//   se cargó su página (HTML)    → «Su página carga»
export const LENTO = 1200;
export const ritmo = (m) => !m ? 'nada' : !m.ok ? 'mal' : m.dudoso || m.ms > LENTO ? 'aviso' : 'bien';

/** ¿Falló contestando algo malo, o es que no llegó a contestar? */
export const daError = (m) => !!m && !m.ok && !!m.detalle && !/^No (contesta en|se puede conectar)/.test(m.detalle);

export function textoEstado(m, tipo, sinRed = false) {
  if (!m) return sinRed ? 'Sin conexión' : 'Comprobando';
  if (!m.ok) return daError(m) ? 'Da error' : 'No responde';
  if (m.dudoso) return 'Ha fallado una vez';
  if (m.ms > LENTO) return 'Responde lento';
  return !m.verificado ? 'Responde, sin confirmar' : tipo === 'html' ? 'Su página carga' : 'Confirma que va bien';
}
export function explicaEstado(m, tipo, compartido) {
  if (!m) return '';
  const base = !m.ok ? m.detalle || 'No se ha podido comprobar' : m.dudoso ? 'Falló la última comprobación; se confirma en la siguiente'
    : !m.verificado ? 'Su servidor contesta, pero el navegador no deja leer si dice que va bien o si da error'
    : tipo === 'html' ? 'Se ha cargado su página; no se prueba nada más' : 'Se ha leído su estado y dice que va bien';
  return compartido ? `${base}. Se mira el servidor de ${compartido}, que es el mismo` : base;
}
/** Frase de la cabecera. lista: [{ nombre, m }] de todo lo vigilado, ya comprobado. */
export function resumen(lista, nSistemas, nWebs) {
  const de = (f) => lista.filter((x) => x.m && f(x.m)).map((x) => x.nombre);
  const mal = de((m) => !m.ok), duda = de((m) => m.ok && m.dudoso), lentos = de((m) => m.ok && !m.dudoso && m.ms > LENTO);
  if (mal.length) return ['mal', `${mal.length === 1 ? 'Falla' : 'Fallan'}: ${mal.join(', ')}`];
  if (duda.length) return ['aviso', `${duda.length === 1 ? 'Ha fallado' : 'Han fallado'} una vez: ${duda.join(', ')}`];
  if (lentos.length) return ['aviso', `Todo responde; ${lentos.length === 1 ? `${lentos[0]} va lento` : `${lentos.length} van lentos`}`];
  return ['bien', `Responden ${nSistemas} sistemas y ${nWebs} webs`];
}
