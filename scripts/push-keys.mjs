import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import webpush from 'web-push';
// Explicit operator command only. Never prints private/public credentials.
const target = new URL('../.env', import.meta.url);
let content = await readFile(target, 'utf8').catch(error => { if (error.code === 'ENOENT') return ''; throw error; });
const names = ['NEXT_PUBLIC_VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'CRON_SECRET'];
if (names.some(name => new RegExp(`^${name}\\s*=\\s*["']?[^"'\\s#]`, 'm').test(content))) throw new Error('Ya hay claves configuradas. No se sobrescriben ni rotan automáticamente.');
const keys = webpush.generateVAPIDKeys();
const values = [keys.publicKey, keys.privateKey, randomBytes(32).toString('hex')];
for (let i = 0; i < names.length; i++) {
  const line = `${names[i]}="${values[i]}"`;
  const pattern = new RegExp(`^${names[i]}\\s*=.*$`, 'm');
  content = pattern.test(content) ? content.replace(pattern, line) : `${content.trimEnd()}\n${line}\n`;
}
await writeFile(target, content, { mode: 0o600 });
console.log('Claves guardadas en .env. Completa VAPID_SUBJECT. El ejecutor sigue desactivado; no se contrató ni activó ningún proveedor.');
