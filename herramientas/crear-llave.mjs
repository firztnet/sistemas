// Crea la llave de la mesa. La llave la guardas tú; al servicio solo va su huella.
import { randomBytes, createHash } from 'node:crypto';
const llave = 'mesa-' + randomBytes(32).toString('base64url');
console.log('\n  TU LLAVE (guárdala en tu gestor de contraseñas, no se puede recuperar):\n');
console.log('  ' + llave);
console.log('\n  HUELLA (esto es lo que se pega en LLAVE_HUELLA):\n');
console.log('  ' + createHash('sha256').update(llave).digest('hex') + '\n');
