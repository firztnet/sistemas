import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { TODOS, ICONOS, buscarSistema } from '../js/catalogo.js';

test('sw.js lleva la versión de los archivos actuales', () => { execFileSync(process.execPath, ['herramientas/version.mjs', '--mirar']); });
test('todo el catálogo se puede pintar y comprobar', () => { for (const s of TODOS) { assert.ok(ICONOS[s.id], s.id); assert.ok(s.salud.url || buscarSistema(s.salud.como)?.salud.url, s.id); } });
test('no hay código en línea en la página (lo prohíbe su política de seguridad)', () => { const h = readFileSync('index.html', 'utf8'); assert.ok(!/<script(?![^>]*src=)/.test(h)); assert.ok(!/\son\w+=/.test(h)); });
