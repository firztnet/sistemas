# Publicar la mesa

## 1. La página

Se publica sola al subir la rama `main` a GitHub. La primera vez que la abras en cada navegador recogerá las tareas que ya tenías; las originales no se borran.

## 2. El servicio (opcional, 0 €)

Hace falta una cuenta gratuita de Cloudflare. Desde la carpeta `servicio`, uno a uno:

```powershell
npx wrangler@latest login
```

```powershell
npx wrangler@latest d1 create firztnet-mesa
```

Copia el `database_id` que aparece en `servicio/wrangler.toml`. Después:

```powershell
npx wrangler@latest d1 execute firztnet-mesa --remote --file=./esquema.sql
```

```powershell
npx wrangler@latest deploy
```

Apunta la dirección que termina en `workers.dev`. Crea tu llave:

```powershell
node ../herramientas/crear-llave.mjs
```

Guarda la llave en tu gestor de contraseñas y pega **la huella** cuando lo pida esto:

```powershell
npx wrangler@latest secret put LLAVE_HUELLA
```

En la mesa: Ajustes → Sincronización, pega la dirección y la llave. Repite en cada aparato. Empieza por el que tenga tus tareas.

Límites gratuitos consultados el 1/01/2027: 100.000 peticiones y 100.000 filas escritas al día. La mesa usa unas 9.500 filas diarias en la vigilancia.

## 3. Avisos por Telegram (opcional)

Central ya avisa por Telegram; si enciendes este recibirás dos avisos de cada caída. Solo añade algo si cae la propia Central.

```powershell
npx wrangler@latest secret put TELEGRAM_TOKEN
```

```powershell
npx wrangler@latest secret put TELEGRAM_CHAT
```

## Si pierdes la llave o un aparato

- Aparato perdido: Ajustes → Cerrar sesión en ese aparato.
- Llave perdida: crea otra y vuelve a poner `LLAVE_HUELLA`. Los aparatos conectados siguen dentro.

## Volver a la mesa antigua

Recupera el `index.html` anterior y copia `herramientas/sw-retirar.js` encima de `sw.js`. Las tareas antiguas siguen donde estaban, pero no verás las creadas en la mesa nueva: exporta antes una copia.
