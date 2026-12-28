// Prints a new VAPID_PRIVATE_KEY. It is a secret: pipe it straight to where it's
// stored (see the README). Replacing the live key stops notifications on every
// device until they are turned off and on again.
const { privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
const { x, y, d } = await crypto.subtle.exportKey('jwk', privateKey);
process.stdout.write(`${x}.${y}.${d}`);
