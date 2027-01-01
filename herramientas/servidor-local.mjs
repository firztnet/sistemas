// Ver la mesa en este ordenador: node herramientas/servidor-local.mjs
// Con --servicio arranca además el servicio de sincronización de mentira (datos en memoria) en el 5191.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(fileURLToPath(new URL('..', import.meta.url))), PUERTO = Number(process.env.PUERTO || 5190);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
// Solo se sirve lo que también se publica y es de la página: nunca archivos privados ni de git
createServer(async (q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = resolve(raiz, '.' + (ruta === '/' ? '/index.html' : ruta)), tipo = TIPOS[extname(f)];
  if (!tipo || !f.startsWith(raiz + sep) || f.includes(sep + '.') || /privado/i.test(f)) { r.writeHead(404); return r.end('No existe'); }
  try { const d = await readFile(f); r.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-cache' }); r.end(d); } catch { r.writeHead(404); r.end('No existe'); }
}).listen(PUERTO, '127.0.0.1', () => console.log(`Mesa en http://localhost:${PUERTO}/  ·  con datos de ejemplo: http://localhost:${PUERTO}/?ejemplo`));

if (process.argv.includes('--servicio')) {
  const [{ default: servicio, vigilar }, { d1 }, { createHash }] = await Promise.all([import('../servicio/servicio.js'), import('./d1-local.mjs'), import('node:crypto')]);
  const llave = 'llave-de-prueba-local', env = { DB: d1(), ORIGENES: `http://localhost:${PUERTO},http://127.0.0.1:${PUERTO}`, LLAVE_HUELLA: createHash('sha256').update(llave).digest('hex') };
  createServer(async (q, r) => {
    const trozos = []; for await (const t of q) trozos.push(t);
    const x = await servicio.fetch(new Request('http://localhost:5191' + q.url, { method: q.method, headers: q.headers, body: trozos.length ? Buffer.concat(trozos) : undefined }), env, {});
    r.writeHead(x.status, Object.fromEntries(x.headers)); r.end(Buffer.from(await x.arrayBuffer()));
  }).listen(5191, '127.0.0.1', () => console.log(`Servicio de prueba en http://localhost:5191  ·  llave: ${llave}`));
  const ronda = () => vigilar(env).catch(console.error); ronda(); setInterval(ronda, 5 * 6e4);
}
