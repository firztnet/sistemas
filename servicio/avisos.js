// Canales de aviso. Cada canal se enciende solo si tiene sus datos puestos como secretos.
// Para añadir correo: otra entrada con { activo, enviar }.
const CANALES = [
  { nombre: 'telegram', activo: (e) => e.TELEGRAM_TOKEN && e.TELEGRAM_CHAT,
    enviar: (texto, e) => fetch(`https://api.telegram.org/bot${e.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: e.TELEGRAM_CHAT, text: texto }) }) },
];

export async function avisarIncidencia(avisos, env) {
  if (!avisos.length) return;
  const texto = avisos.map((a) => a.tipo === 'cae' ? `🔴 ${a.sistema.nombre} no funciona. ${a.detalle || ''}` : `🟢 ${a.sistema.nombre} vuelve a funcionar (${a.minutos} min caído).`).join('\n');
  // Un canal roto no puede tirar la vigilancia
  await Promise.allSettled(CANALES.filter((c) => c.activo(env)).map((c) => c.enviar(texto, env)));
}
