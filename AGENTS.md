# Encamotados — reglas permanentes

- Menos cosas en la cabeza. Más cosas resueltas. No convertir el producto en un gestor Agile.
- Simplicidad inteligente: el usuario escribe su pendiente y la aplicación ayuda con el resto. Capturar primero, organizar después; solo título obligatorio. Sugerir sin interrogar, detalles progresivos, decisiones manuales por encima de inferencias y texto original conservado.
- Web completa optimizada para móvil primero; Android será el único destino móvil de empaquetado futuro, reutilizando web, datos, autenticación y negocio. No implementar iOS nativo, empaquetado ni cobros ahora.
- Interpretación determinística modular, sin APIs de IA: fechas civiles en zona de usuario, ambigüedades sin inventar precisión, señales de funciones futuras sin simular comportamientos. Nunca reclasificar datos históricos automáticamente.
- Leer PROJECT_CONTEXT.md y ROADMAP.md antes de explorar. Usar búsquedas dirigidas; no cargar dependencias, lockfiles completos ni artefactos.
- Iteraciones pequeñas y verificables. No implementar fases posteriores ni simular servicios.
- Next.js App Router, TypeScript estricto, Tailwind, PostgreSQL/Prisma y Auth.js. Lógica de negocio en src/lib; textos reutilizables en src/lib/copy.ts. Centralizar textos restantes al ampliar i18n.
- Mobile-first, teclado, etiquetas accesibles, estados vacíos útiles y fechas explícitas. Español mexicano sin culpa ni competencia.
- Toda consulta privada filtra por propietario obtenido de sesión del servidor. Nunca aceptar ownerId del cliente. Validar entradas y límites, origen y cuota de escritura.
- Nunca registrar secretos ni datos privados. .env.example solo contiene nombres y ejemplos ficticios. No guardar contenido privado en caché pública.
- No commits, pushes, despliegues, compras ni cambios destructivos de producción sin autorización.
- Comandos: npm ci; npm run db:generate; npm run db:deploy; npm run dev; npm run typecheck; npm test; npm run test:postgres (transacción revertida); npm run build.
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

- Texto y dictado comparten capture-engine; todo dictado y captura múltiple requieren revisión antes de persistir. No guardar audio ni transcript original; solo campos confirmados. Mantener alternativa de teclado y aviso sobre reconocimiento remoto del navegador. Task.timing conserva señales; Reminder representa ejecución persistente. No afirmar entrega real sin validar proveedor y dispositivo.
- Interpretación por etapas: spanish.ts (introducciones/morfología), segmentation.ts (cláusulas con offsets y contexto), conversation.ts (candidatos). Ampliar corpus con controles negativos antes de añadir reglas. CaptureSurface conserva un solo formulario/micrófono entre desktop sticky y diálogo móvil.
- Un corte sin conjunción requiere evidencia sintáctica/temporal y aviso de revisión, nunca solo alcanzar la cantidad declarada. Preservar cadenas verbales y precisión aproximada del reloj en timing; no convertir alrededor de en hora exacta silenciosamente.
- DECISIÓN VIGENTE 2026-12-05: interpretación del dictado en BETA; el usuario rechaza incorporar IA (APIs, LLM o modelos locales) y decide dejar el motor actual por ahora. No retomar esa integración ni seguir ampliando reglas sin nueva solicitud. Leer CONTINUAR_CHAT.txt para continuidad compacta; mantener confirmación/manual y aviso del servicio de voz del navegador.
- Nueva etapa core/Android autorizada: recordatorios, Web Push, recurrencias, seguimiento y PWA. Consultar docs/CORE_ANDROID.md. No ampliar reglas semánticas. Configuración externa pendiente por decisión del usuario; no afirmar entrega real sin verificarla.


- Prioridad 2026-12-10: terminar web, no empaquetar Android. Scheduler QStash en reminder-scheduler.ts; callback con QSTASH_CALLBACK_SECRET separado de CRON_SECRET. after es best-effort; PostgreSQL y respaldo recuperan. HTTP siempre fuera de transacciones. Posponer ONCE no debe alterar futuras ocurrencias. Leer docs/WEB_RELEASE.md. No activar proveedores/planes ni publicar sin autorización.
