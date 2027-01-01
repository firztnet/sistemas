-- Base de datos D1 de la mesa. Se puede ejecutar más de una vez sin romper nada.
CREATE TABLE IF NOT EXISTS contador (id INTEGER PRIMARY KEY CHECK (id = 1), valor INTEGER NOT NULL);
INSERT OR IGNORE INTO contador (id, valor) VALUES (1, 0);

-- Tareas y días ganados. «datos» es el registro completo; lo demás sirve para sincronizar.
CREATE TABLE IF NOT EXISTS registros (id TEXT PRIMARY KEY, datos TEXT NOT NULL, actualizada INTEGER NOT NULL, rev INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS registros_rev ON registros (rev);

-- Un aparato que ha entrado con la llave. Solo se guarda la huella de la sesión.
CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, creada INTEGER NOT NULL, vista INTEGER NOT NULL);

-- Vigilancia: cómo está ahora, resumen por día e incidencias.
CREATE TABLE IF NOT EXISTS estado (sistema TEXT PRIMARY KEY, estado TEXT NOT NULL, ms INTEGER, version TEXT, detalle TEXT, desde INTEGER NOT NULL, cuando INTEGER NOT NULL, fallos INTEGER NOT NULL DEFAULT 0, recientes TEXT NOT NULL DEFAULT '[]');
CREATE TABLE IF NOT EXISTS dias (sistema TEXT NOT NULL, dia TEXT NOT NULL, ok INTEGER NOT NULL, total INTEGER NOT NULL, sumaMs INTEGER NOT NULL, PRIMARY KEY (sistema, dia)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS incidencias (id INTEGER PRIMARY KEY AUTOINCREMENT, sistema TEXT NOT NULL, inicio INTEGER NOT NULL, fin INTEGER, detalle TEXT);
