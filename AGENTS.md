# Encamotados — reglas permanentes

- Menos cosas en la cabeza. Más cosas resueltas. No convertir el producto en un gestor Agile.
- Leer PROJECT_CONTEXT.md y ROADMAP.md antes de explorar. Usar búsquedas dirigidas; no cargar dependencias, lockfiles completos ni artefactos.
- Iteraciones pequeñas y verificables. No implementar fases posteriores ni simular servicios.
- Next.js App Router, TypeScript estricto, Tailwind, PostgreSQL/Prisma y Auth.js. Lógica de negocio en src/lib; textos reutilizables en src/lib/copy.ts. Centralizar textos restantes al ampliar i18n.
- Mobile-first, teclado, etiquetas accesibles, estados vacíos útiles y fechas explícitas. Español mexicano sin culpa ni competencia.
- Toda consulta privada filtra por propietario obtenido de sesión del servidor. Nunca aceptar ownerId del cliente. Validar entradas y límites, origen y cuota de escritura.
- Nunca registrar secretos ni datos privados. .env.example solo contiene nombres y ejemplos ficticios. No guardar contenido privado en caché pública.
- No commits, pushes, despliegues, compras ni cambios destructivos de producción sin autorización.
- Comandos: npm ci; npm run db:generate; npm run db:deploy; npm run dev; npm run typecheck; npm test; npm run build.
- Finalizar iteración: revisar alcance, tipos, compilación, pruebas y permisos; actualizar PROJECT_CONTEXT.md (árbol y HANDOFF), CHANGELOG.md y ROADMAP.md; revisar Git sin sobrescribir cambios ajenos.
- Un módulo no está terminado por tener interfaz. Documentar lo que no se probó y los requisitos externos.

Documentación: README.md (instalación), PROJECT_CONTEXT.md (estado y arquitectura), ROADMAP.md (aceptación), CHANGELOG.md (historial).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
