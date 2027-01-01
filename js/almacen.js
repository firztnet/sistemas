// Guardado local. IndexedDB y, si el navegador no lo permite, localStorage con la misma forma.
const TABLAS = { registros: 'id', dias: 'clave', ajustes: 'clave' };

function conLocalStorage(nombre) {
  const leer = (t) => { try { return JSON.parse(localStorage.getItem(`${nombre}:${t}`)) || {}; } catch { return {}; } };
  return {
    clase: 'localStorage',
    todo: async (t) => Object.values(leer(t)),
    poner: async (t, filas) => { const o = leer(t); for (const f of filas) o[f[TABLAS[t]]] = f; localStorage.setItem(`${nombre}:${t}`, JSON.stringify(o)); },
    quitar: async (t, claves) => { const o = leer(t); for (const c of claves) delete o[c]; localStorage.setItem(`${nombre}:${t}`, JSON.stringify(o)); },
  };
}

export async function abrirAlmacen(nombre) {
  let db;
  try {
    db = await new Promise((ok, mal) => {
      const p = indexedDB.open(nombre, 1);
      p.onupgradeneeded = () => { for (const [t, clave] of Object.entries(TABLAS)) p.result.createObjectStore(t, { keyPath: clave }); };
      p.onsuccess = () => ok(p.result); p.onerror = () => mal(p.error);
      setTimeout(() => mal(new Error('IndexedDB no contesta')), 4000);
    });
  } catch (e) { console.warn('Sin IndexedDB, uso localStorage:', e); return conLocalStorage(nombre); }
  db.onversionchange = () => db.close();
  const escribir = (t, hacer) => new Promise((ok, mal) => { const tx = db.transaction(t, 'readwrite'); hacer(tx.objectStore(t)); tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => mal(tx.error); });
  return {
    clase: 'IndexedDB',
    todo: (t) => new Promise((ok, mal) => { const p = db.transaction(t).objectStore(t).getAll(); p.onsuccess = () => ok(p.result); p.onerror = () => mal(p.error); }),
    poner: (t, filas) => filas.length ? escribir(t, (s) => filas.forEach((f) => s.put(f))) : Promise.resolve(),
    quitar: (t, claves) => claves.length ? escribir(t, (s) => claves.forEach((c) => s.delete(c))) : Promise.resolve(),
  };
}
