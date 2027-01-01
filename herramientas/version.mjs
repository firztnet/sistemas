// Escribe en sw.js la lista de archivos y una versión sacada de su contenido.
// Ejecutar siempre antes de publicar: node herramientas/version.mjs   (con --mirar solo comprueba)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const raiz = new URL('../', import.meta.url), leer = (f) => readFileSync(new URL(f, raiz));
const dir = (d, ext) => readdirSync(new URL(d + '/', raiz), { recursive: true }).map((f) => `${d}/${String(f).replaceAll('\\', '/')}`).filter((f) => f.endsWith(ext));
const archivos = ['index.html', 'manifest.webmanifest', 'logo-firztnet.svg', 'icon-192.png', 'apple-touch-icon.png', 'img/tarjeta-qr.svg', ...dir('css', '.css'), ...dir('js', '.js'), ...dir('fuentes', '.woff2')].sort();
const h = createHash('sha256');
for (const f of archivos) { const b = leer(f); h.update(f).update(/\.(png|woff2)$/.test(f) ? b : b.toString('utf8').replace(/\r\n/g, '\n')); }
const version = h.digest('hex').slice(0, 10), sw = leer('sw.js').toString('utf8');
const nuevo = sw.replace(/const VERSION = .*/, `const VERSION = '${version}';`).replace(/const ARCHIVOS = .*/, `const ARCHIVOS = ${JSON.stringify(archivos)};`);
if (process.argv.includes('--mirar')) { if (nuevo !== sw) { console.error('sw.js está atrasado: ejecuta node herramientas/version.mjs'); process.exit(1); } console.log('sw.js al día:', version); }
else { writeFileSync(new URL('sw.js', raiz), nuevo); console.log('sw.js:', version, `(${archivos.length} archivos)`); }
