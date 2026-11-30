// Foydalanish: npm run hash-password -- "kuchli-parol"
// Natijani `npx wrangler secret put ADMIN_PASSWORD_HASH` ga yoki lokal .dev.vars ga qo'ying.
import { pbkdf2Sync, randomBytes } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Parol kamida 10 ta belgidan iborat bo‘lishi kerak: npm run hash-password -- "parol"');
  process.exit(1);
}
const iterations = 100_000; // Cloudflare Workers PBKDF2 uchun maksimal qiymat
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
console.log(`pbkdf2$${iterations}$${salt.toString('hex')}$${hash.toString('hex')}`);
