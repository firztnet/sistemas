// Imita lo justo de Cloudflare D1 con el SQLite de Node, para probar el servicio sin cuenta.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function d1(archivo = ':memory:') {
  const db = new DatabaseSync(archivo);
  db.exec(readFileSync(new URL('../servicio/esquema.sql', import.meta.url), 'utf8'));
  const prepare = (sql, v = []) => ({
    bind: (...x) => prepare(sql, x),
    correr: () => { const st = db.prepare(sql); return { results: /^\s*(SELECT|WITH)/i.test(sql) ? st.all(...v).map((f) => ({ ...f })) : (st.run(...v), []), success: true }; },
    async all() { return this.correr(); }, async run() { return this.correr(); },
    async first() { return this.correr().results[0] ?? null; },
  });
  return { prepare, async batch(l) { db.exec('BEGIN'); try { const r = l.map((s) => s.correr()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } }, cerrar: () => db.close() };
}
