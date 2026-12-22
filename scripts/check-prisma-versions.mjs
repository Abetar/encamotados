import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const client = require('@prisma/client/package.json').version;
const cli = require('prisma/package.json').version;
if (client !== cli) {
  console.error(`Prisma incompatible: @prisma/client=${client}, prisma CLI=${cli}. Actualiza ambos juntos; los saltos mayores requieren migración y pruebas.`);
  process.exitCode = 1;
} else {
  console.log(`Prisma CLI y cliente alineados: ${cli}`);
}
