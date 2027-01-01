# La mesa: cómo está hecha

Página estática sin compilación (GitHub Pages) y un servicio opcional (Cloudflare Worker + D1, plan gratuito).

```
Navegador ── memoria ── IndexedDB (siempre, aunque no haya red)
    │                       │ registros con «sucia = 1» esperan en cola
    │  POST /api/sync       ▼
    └────────────────► Worker ── D1: registros, sesiones, estado, dias, incidencias
                          ▲
                cada 5 min │ lee la dirección de salud de cada sistema
```

- **Sin servicio:** todo funciona en un navegador. Los sistemas se miran desde la página; donde el navegador no deja leer la respuesta se dice «Responde, sin confirmar», no «Confirma que va bien» (`js/textos-estado.js`).
- **Con servicio:** mismas tareas en todos los aparatos y vigilancia real aunque la mesa esté cerrada.
- **Conflictos:** gana el cambio más reciente de cada tarea. Lo borrado se marca, no se elimina, y se puede recuperar 30 días desde «Ver lo hecho».
- **Acceso:** una llave de 256 bits. El servicio guarda solo su huella; cada aparato recibe una sesión propia que se puede cerrar desde Ajustes.
- **Salud:** `js/sano.js` exige respuesta 200 y JSON correcto. Un fallo es «dudoso»; dos rondas seguidas, «caído» e incidencia.

## Datos

| Qué | Campos |
|---|---|
| Tarea | id, titulo, sistema, vence, impacto 1-5, minutos, momento, notas, hasta, estado, hechaDia, hechaEl, dedicado, creada, actualizada, borrada |
| Día ganado | id `dia-AAAA-MM-DD`, tipo `ganado`, dia |
| Sistema (`js/catalogo.js`) | id, nombre, url, colores, salud { url, tipo, cors, como } |
| Comprobación | sistema, estado, ms, version, detalle, desde, cuando, recientes |
| Historial | sistema, dia, ok, total, sumaMs |
| Incidencia | sistema, inicio, fin, detalle |

## Prioridad

Puntos de 0 a 100 = urgencia (días de retraso) × impacto × esfuerzo (minutos) × momento del día. Una tarea larga se adelanta los días que necesita. Está en `js/prioridad.js`.

## Archivos

- `index.html`, `css/`, `fuentes/`, `img/`, `sw.js`, `manifest.webmanifest`: la página.
- `js/`: datos y reglas, sin tocar la pantalla. `js/ui/`: las pantallas.
- `servicio/`: el Worker, la base y los canales de aviso.
- `herramientas/`: ver en local, crear la llave, poner versión. `pruebas/`: `npm run pruebas`.

Después de cambiar cualquier archivo de la página: `npm run version`.
