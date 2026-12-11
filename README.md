# Encamotados

Fase 1, iteración 3: landing, Google y pendientes privados en PostgreSQL; captura con interpretación determinística corregible y acciones rápidas. Git/GitHub, Vercel y OAuth productivo confirmados por el usuario. Esta iteración no hace push ni despliega. No hay cobros, datos precargados ni autenticación simulada.

La prioridad es una web completa optimizada para móvil; Android se evaluará después mediante empaquetado que reutilice web/datos/autenticación. No se implementan Android empaquetado ni iOS nativo ahora. Capturar primero, organizar después: solo título obligatorio.

## Configuración local

Requiere Node.js 22.12 o superior y una base PostgreSQL accesible (Neon recomendado).

1. `npm ci`
2. Copiar `.env.example` a `.env` y configurar las variables. Nunca subir `.env`.
3. `DATABASE_URL`: conexión agrupada de Neon. `DIRECT_URL`: conexión directa para migraciones. Conservar los parámetros TLS indicados por Neon.
4. Crear un cliente OAuth de Google tipo aplicación web. Registrar `http://localhost:3000/api/auth/callback/google` como URI de redirección. Configurar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.
5. Generar `NEXTAUTH_SECRET` con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` y guardarlo únicamente en el entorno. `NEXTAUTH_URL` debe coincidir exactamente con el origen de la aplicación.
6. `npm run db:generate` y `npm run db:deploy`.
7. `npm run dev`. Abrir http://localhost:3000.

El primer acceso de Google registra la cuenta. Recuperación mediante Google; no se almacenan contraseñas. Sin configuración completa, /acceso muestra instrucciones y /app redirige. No existe un seed de usuarios o pendientes.

## Verificación

`npm run typecheck`, `npm test`, `npm run build`. Las pruebas de autorización usan dobles de sesión y base; no sustituyen OAuth real. `npm run test:postgres` es una prueba explícita de PostgreSQL que carga .env, crea propietarios/tareas aislados dentro de una única transacción y fuerza rollback tras comprobar persistencia, aislamiento, reprogramación, duplicación y cascada. No corre como parte de npm test, no aplica migraciones y no conserva datos de prueba. No implica un test HTTP end-to-end.

Prueba manual requerida tras conectar servicios: entrar con dos cuentas; crear/editar/completar/reabrir/eliminar; probar IDs cruzados (404); cambiar zona; exportar; eliminar una cuenta de prueba y comprobar cascadas. Revisar móvil, teclado y modo oscuro en sesión autenticada.

## Vercel (sin despliegue automático)

Importar este directorio como raíz del proyecto Next.js. Configurar las seis variables de `.env.example` para cada entorno, ajustar NEXTAUTH_URL al dominio de ese entorno y registrar su callback en Google. Usar bases separadas para preview y producción. Ejecutar `npm run db:deploy` desde un paso controlado antes del despliegue; `npm run build` no aplica migraciones. Cambios destructivos de esquema requieren revisión y respaldo. El dominio encamotados.com y su OAuth deberán configurarse al autorizar el lanzamiento.

Webpack se usa en dev/build porque Turbopack no pudo crear una junction de Prisma dentro del sandbox Windows. Prisma 6 estable se conserva por compatibilidad con el adaptador estable de Auth.js; no se usa la versión beta de next-auth.

## Alcance y seguridad

Las tareas son privadas. Solo ACTION está habilitado; tipos posteriores están reservados en el esquema. Las fechas límite y planeadas son fechas civiles independientes. No hay recordatorios, colaboración, PWA ni almacenamiento offline todavía.

La captura reconoce hoy/mañana/pasado mañana, en N días, días de semana, ISO, DD/MM/YYYY y D de mes [año] en la zona de cuenta. «Viernes» es la próxima ocurrencia futura; «este viernes» puede ser hoy. Mes sin día, varias fechas o referencias vagas no inventan precisión. Una fecha sugerida puede editarse, cambiar entre planeada/límite o descartarse; decisiones manuales y null prevalecen. POST completa campos omitidos; PATCH no interpreta ni altera registros históricos. El menú de mover/quitar fecha cambia solo plannedOn y conserva dueOn. La duplicación envía campos explícitos y abre una copia OPEN. Horas y recurrencias se detectan pero no programan avisos ni repetición; la UI lo aclara. Reglas y límites en PROJECT_CONTEXT.md.

La cuota de escritura se persiste en PostgreSQL por usuario y minuto. La autenticación delega identidad y recuperación en Google; falta integrar protección contra abuso perimetral del proveedor de hosting antes del lanzamiento. No activar cache público para /app o /api. Sesiones de base de datos y protección CSRF de Auth.js; mutaciones propias requieren Origin exacto. Respuestas de error no incluyen detalles de infraestructura.

No es un lanzamiento comercial. El texto de privacidad es provisional: definir responsable, domicilio, contacto ARCO, finalidades, transferencias, conservación, respaldos y contratos con proveedores mediante revisión legal mexicana. Validar restricciones y precios vigentes de Neon/Vercel al contratar; no se ha contratado ningún servicio ni confirmado tarifas.

Referencias técnicas consultadas: [Next.js instalación](https://nextjs.org/docs/app/getting-started/installation), [Auth.js](https://authjs.dev/getting-started), [adaptador Prisma](https://authjs.dev/getting-started/adapters/prisma). Las versiones efectivas se fijan en package-lock.json; no migrar a ejemplos beta sin revisar compatibilidad.

## Captura conversacional y dictado

Escribir un pendiente simple y Enter conserva el flujo rápido. Varias acciones o cualquier dictado abren revisión editable antes de guardar. Shift+Enter agrega una línea. Voz es opcional: usa SpeechRecognition/webkitSpeechRecognition es-MX si el navegador lo ofrece, requiere permiso y HTTPS/localhost, y puede depender de reconocimiento remoto del navegador. No se guarda audio; sin soporte se usa teclado. No hay APIs de IA ni modelos instalados.

Horarios explícitos se guardan con zona y relación a las/antes de; horas ambiguas requieren corrección. Condiciones y recurrencia solo conservan intención. «Aviso no programado» significa que no existe scheduler/notificación todavía.

Aplicar migraciones con `npm run db:deploy`, generar cliente con `npm run db:generate` y reiniciar dev tras cambios Prisma. La migración 202612040002_capture_timing agrega timing nullable y recibos idempotentes; no modifica pendientes históricos. `npm run test:batch-postgres` prueba lotes contra la DB configurada en .env dentro de una transacción revertida; es opt-in y no aplica migraciones.

## Captura cotidiana (iteración 7)

En desktop el campo permanece visible al recorrer la lista. En móvil, el + flotante abre captura inferior con teclado o dictado; cerrar conserva el borrador, no lo guarda. Escape vuelve al +. Revisión de varias tareas mantiene fechas y horas por acción; si declaras cuatro y detecta menos, muestra aviso y puedes agregar faltantes antes de confirmar.

Motor local por etapas, sin nuevas dependencias ni API de IA. Reconoce conectores discursivos e infinitivos en posiciones claras y conserva ambigüedades; no comprende todo el español ni corrige cualquier error del micrófono. `tests/capture-corpus.test.ts` valida conversaciones de 1–4 tareas y controles negativos. Evaluación de NLP.js, Chrono y spaCy y límites reales en PROJECT_CONTEXT.md.
Las expresiones alrededor de las/cerca de las conservan precisión aproximada en horarios: la revisión y la lista muestran aprox. Las horas sin periodo claro siguen ambiguas. Cortes inferidos entre acciones sin conjunción requieren confirmación; no se fuerza la separación solo por decir un número de pendientes.

El dictado muestra Beta por las limitaciones de interpretación de pendientes. Se conserva revisión manual y el motor actual, sin integrar IA local/remota por decisión del usuario. Resumen para otro chat: CONTINUAR_CHAT.txt.

## Operación web y scheduler
Consultar [guía de publicación](docs/WEB_RELEASE.md): configuración, cuotas, recuperación y checklist E2E. QStash usa QSTASH_CALLBACK_SECRET dedicado (no CRON_SECRET). Generarlo con npm run scheduler:secret; no imprimir ni versionar .env. El proveedor sigue desactivado por defecto. Requiere Node >=22.12 para Vitest5. Migraciones existentes sin reset.
