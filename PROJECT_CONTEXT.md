# ENCAMOTADOS.COM — Contexto del proyecto

## Información general y estado actual

Actualizado: 2026-12-04, America/Mexico_City. Fase 1, iteración 6: captura conversacional, dictado y horarios persistidos. Directorio: `C:\Users\alexi\Desktop\Projects\Web_pages\encamotados`.

Objetivo: reducir la carga mental y cerrar asuntos personales/laborales. «Porque la vida no se organiza en sprints». Público inicial mexicano: profesionistas, freelancers, emprendedores, familias, parejas, estudiantes y pequeños equipos. Identidad cálida y ligera; no gestor Agile ni competencia de productividad.

Regla fundamental: el usuario escribe lo que tiene pendiente; la aplicación ayuda con el resto. Capturar primero, organizar después; título como único requisito, detalles opcionales y progresivos. Las sugerencias son corregibles, no preguntas obligatorias ni condiciones para guardar. Nunca inventar datos ni sustituir una elección manual.

Estrategia vigente: web completa optimizada para móvil; Android será el único destino móvil futuro, reutilizando web, autenticación, datos y negocio mediante empaquetado por evaluar. No desarrollar iOS nativo. No implementar TWA/Bubblewrap/PWABuilder, cobros o integraciones comerciales todavía.

Avances confirmados por el usuario al iniciar esta iteración: repositorio Git y GitHub, despliegue funcional Vercel, Google OAuth funcional en producción y Neon. Último commit observado `6e58079`; el estado se revisa con `git --work-tree=<directorio> status --short` porque Git sin work-tree explícito dio error en este entorno. No se cambió configuración Git. No se consultaron tokens, remotos con credenciales ni producción para reconfirmar el reporte del usuario. Esta iteración NO se publicó ni hizo commit/push.

## Funcionalidades y límites

Implementado: landing, Google OAuth/sesiones, perfil/zona, CRUD privado, captura de un campo, búsqueda/filtros locales, estados y prioridades, dos clases de fecha, exportación y eliminación de cuenta. Dashboard sin sidebar, filas redondeadas, botón circular para completar, categorías visibles e iconos a la derecha, modo claro/oscuro y selectores pill.

Iteración 3: motor modular determinístico de interpretación, sugerencias de categoría/fecha/prioridad editables y descartables, captura con Enter, menú contextual integrado en el icono de categoría, mover a hoy/mañana, cambiar/quitar fecha planeada, duplicar, editar y eliminación con confirmación. Fechas y notas del editor se revelan progresivamente. El título conserva sus palabras, fechas, nombres y significado; la validación previa solo recorta espacios exteriores.

Pospuesto explícitamente: checklists (requieren persistencia/modelo y pruebas específicas), deshacer rápido (se requiere control de concurrencia para no sobrescribir cambios posteriores), ejecución de recurrencias y nuevos comportamientos de tipos. Completar/reabrir sigue disponible. No hay estados ficticios ni contactos creados por detectar nombres.

Limitaciones conocidas: sin paginación (todos los pendientes propios se leen para filtrar cliente); centralización de textos parcial; destello de tema al montar; inicialización de tema en acceso directo a páginas sin switch incompleta. No se verificó esta iteración en un dispositivo Android físico ni se repitió OAuth de producción. Pruebas responsive son en viewport de navegador de 390px. No hay PWA/manifest/service worker/push/offline todavía. Aviso legal provisional.

## Stack y decisiones técnicas

Next.js 16.5.0 App Router; React/React DOM 19.3.1; TypeScript 5.9.3 estricto; Tailwind/PostCSS 4.3.5; Prisma/client 6.19.3; next-auth 4.24.15 estable y adaptador Prisma 1.0.7; Zod 4.6.7; Lucide React 0.468.0; Vitest 3.2.7; Node observado 22.16.0. Dependencias fijadas por package-lock.json. Sin nuevas dependencias en esta iteración.

Google OAuth evita contraseñas propias; recuperación de acceso delegada al proveedor. Prisma 6 y Auth.js estable se conservan, sin migración a beta. Dev/build usan Webpack: Turbopack falló en Windows al crear junction de Prisma. La generación Prisma puede fallar EPERM si un servidor mantiene la DLL abierta. Sin cambios de esquema, se compila con el cliente existente mediante `node node_modules/next/dist/bin/next build --webpack`. No esconder fallos de validación ni apagar procesos del usuario para sortearlos.

## Arquitectura y flujo de datos

- Páginas servidor verifican sesión y consultan exclusivamente datos propios; componentes cliente manejan captura, filtros, pills, editor y acciones.
- `tasks.ts`: Zod estricto, modelo DTO, hoy por zona y selección/orden de tareas. `categories.ts`: catálogo y diccionario ponderado.
- `interpretation/dates.ts`: cálculo y reconocimiento de días civiles. `interpretation/index.ts`: combina fechas/categoría/prioridad y señales léxicas, sin servicios externos.
- `capture.ts`: resuelve elecciones de usuario para el envío. Una corrección o eliminación de fecha suprime nuevas fechas automáticas durante esa captura.
- `task-creation.ts`: composición del lado servidor. POST vuelve a interpretar usando timezone obtenido de la cuenta, y solo completa claves omitidas del cuerpo. Claves explícitas, incluso null o prioridad NORMAL, siempre ganan.
- POST: origen/sesión/cuota → JSON limitado → Zod → timezone de usuario autenticado → resolución → Prisma create con ownerId de sesión. Cliente no puede elegir propietario, tipo o zona en el cuerpo.
- PATCH nunca interpreta texto ni reclasifica registros históricos. id+ownerId forman parte del filtro atómico de updateMany/deleteMany.
- Acciones de hoy/mañana actualizan únicamente plannedOn, usando fecha civil actual en zona del usuario. El vencimiento dueOn no cambia. Quitar fecha en menú está nombrado explícitamente «Quitar fecha planeada»; vencimiento se puede quitar en editor.
- Duplicación crea otro OPEN con los campos editables explícitos, sin copiar id/cierre ni reinterpretar el título histórico.
- Motores de recordatorios, recurrencias, planificación e integraciones adicionales: inexistentes. No cron, colas, IA, comunicaciones automáticas ni notificaciones activas.

## Reglas de interpretación

Se normalizan acentos y mayúsculas solo para buscar patrones; se conserva el título. Clasificación por palabras completas y pesos; catálogo Casa, Finanzas, Chamba, Salud, Compras, Familia, Mascotas, Personal, Otros. Comprar despensa ahora recomienda Compras; croquetas/Mascotas e internet/Casa tienen evidencia más específica. Sin coincidencia: Otros. Categorías antiguas siguen válidas, sin migración histórica.

Fechas soportadas: hoy, mañana, pasado mañana, en N días, días de semana en español, YYYY-MM-DD, DD/MM/YYYY y «D de mes [de YYYY]». Se usa hoy en zona IANA del usuario; suma de fechas civiles mediante UTC al mediodía evita que DST o zona del servidor desplacen el día.

Convención explícita: «viernes» significa la siguiente ocurrencia estrictamente futura; si hoy es viernes, será dentro de siete días. «Este viernes» permite hoy. Día/mes escrito sin año toma la próxima ocurrencia válida del año actual o siguiente; una fecha imposible no se corrige ni se inventa. DD/MM/YYYY usa orden mexicano. DD/MM sin año, mes sin día, referencias vagas, múltiples días distintos, folios/códigos o referencias históricas/negadas se dejan sin fecha y se aclara la ambigüedad.

Verbos pagar/renovar y referencias de vencimiento/límite sugieren dueOn; las demás fechas precisas sugieren plannedOn. Esto es una convención corregible, no certeza sobre la intención. La pill muestra etiqueta temporal y distingue Límite/Planeado; puede corregirse con date input, cambiarse de tipo o descartarse. «Urgente» o «prioridad alta» sugiere HIGH, sin fecha inventada; negación de urgencia evita HIGH. Se puede descartar y guardar NORMAL.

Las recurrencias (diaria/semanal/mensual/cada día 15) se detectan pero no se programan. Se suprime inferencia de fecha ante periodicidad y se explica que se guardará un pendiente único. Horas HH:mm y am/pm válidas se detectan; quedan en el título, con persistencia estructurada agregada en iteración 6, sin disparar avisos. Una nota lo aclara. Señales de espera, promesa, seguimiento y contextos Casa/Oficina/Calle/Computadora se devuelven como metadatos internos del motor: no cambian kind, no crean personas y no habilitan un comportamiento inexistente. Límites: no es NLP general; rangos, lenguaje indirecto y referencias no soportadas pueden quedar sin interpretación.

## Modelo de datos y migraciones

Sin cambios de esquema ni migraciones nuevas en iteración 3. Migración `202612030001_foundations` aplicada en Neon el 2026-12-04; arregló P2021/Account inexistente. Se verificaron seis modelos mediante Prisma.

- User: cuid, nombre/email/foto, emailVerified, locale es-MX y timezone configurable (valor inicial America/Mexico_City). Email único nullable.
- Account: estándar adaptador OAuth; provider+providerAccountId únicos y FK User indexada/cascade.
- Session: token único, caducidad y FK User indexada/cascade; sesiones de 30 días. VerificationToken: token único y compuesto identifier/token, sin magic links habilitados.
- Task: cuid y ownerId/cascade, título varchar200, notas varchar5000, categoría varchar60, kind, status, priority, dueOn/plannedOn/followUpOn nullable varchar10, estimateMinutes nullable, completedAt, createdAt y updatedAt. Índice ownerId/status/dueOn. Fechas son civiles ISO, no instantes de recordatorio. Duración validada 1–1440 min.
- Enums: status OPEN/DONE; prioridad LOW/NORMAL/HIGH. kind ACTION/WAITING/PROMISE/RECURRING/TOGETHER/IDEA reservado; solo ACTION activo. followUpOn reservado sin motor.
- RateLimit: clave por usuario, ventana y contador. Upsert SQL atómico para cuota de escritura entre instancias; una fila por usuario, sin acumular una fila por minuto.

## Rutas, API y permisos

Públicas: / (landing SEO/OG básico), /acceso (Google; autenticado va a /app), /privacidad (provisional). Privadas: /app y /app/preferencias requieren sesión. Auth.js GET/POST en /api/auth/[...nextauth]. No Server Actions propias.

- POST /api/tasks: único requisito title; category, description, priority, dueOn, plannedOn, estimateMinutes opcionales. Inferencia solo en creación y solo en campos omitidos; se obtiene zona de la cuenta. Validación y propietario servidor.
- PATCH /api/tasks/[id]: campos editables y/o status; completedAt gestionado servidor. No inferencia. DELETE misma ruta elimina solo propio.
- GET /api/account: exporta perfil/pendientes propios, no-store; nunca Account/Session/tokens. PATCH cambia timezone IANA validada. DELETE exige confirmation=ELIMINAR y borra datos propios en transacción.

Mutaciones propias: Origin exacto contra NEXTAUTH_URL, sesión, 60 operaciones/minuto/usuario persistidas atómicamente, JSON máximo20KB y límites de campos. Respuestas genéricas 400/401/403/404/429/503 según ruta; no log de secretos. Lecturas privadas filtradas en servidor; no endpoints de tareas ajenas, espacios ni enlaces compartidos.

## Módulos y sistema de diseño

Dashboard conserva captura principal de un campo, chips de vista y filas redondeadas. TaskActions usa disclosure accesible en el icono de categoría, sin gestos exclusivos; teclado, clic y toque. Editor conserva datos al plegar campos: inputs siguen montados y FormData incluye sus valores. Eliminación requiere confirmación; no se implementó undo transitorio por falta de concurrencia/versionado. Reabrir está disponible en Resueltos.

PillSelect: combobox/listbox propio, flechas/Home/End/Enter/Espacio/búsqueda por teclado/Escape/clic exterior y input oculto para FormData. Controles importantes de44–48px, foco visible y reduced-motion. Diálogo nativo modal centrado con márgenes auto, límites de viewport y scroll; foco directo en fecha planeada al elegir Cambiar fecha. Se conserva claro/oscuro.

Paleta: blanco, #f8f8fa superficie, #252134 tinta, #716d7d secundario, #6b42b5 morado, #f0eafa lila, #faeee6 durazno, #357363 verde, equivalentes oscuros en CSS. Tipografía Arial/Helvetica/sistema; iconos Lucide, sin mascota activa.

Acceso/perfil, CRUD y preferencias implementados. Exportación/borrado necesitan todavía prueba de flujo HTTP/sesión real con dos cuentas, aunque la persistencia y cascadas del modelo ya se comprobaron en una transacción revertida. Historial de resueltos no es historial de actividad. Espacios/personas/asignaciones, seguimientos, recurrencias, recordatorios, calendario, plantillas y planificación siguen pendientes.

## Configuración, infraestructura y costos

Variables requeridas (solo nombres): DATABASE_URL, DIRECT_URL, NEXTAUTH_URL, NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET. .env contiene secretos locales, no se comparte. .env.example solo nombres/valores ficticios. Neon usa pooler en DATABASE_URL y directa en DIRECT_URL para migrar; se verificó mismo host/base sin mostrar valores. OAuth callback local: http://localhost:3000/api/auth/callback/google. Configuración y callbacks por entorno en README.

Comandos: npm ci; npm run db:generate; npm run db:deploy (aplica versionadas); npm run db:migrate (desarrollo); npm run dev; npm run typecheck; npm test; npm run test:postgres; npm run build; npm start. Sin seed. Migraciones no se aplican en build. Evitar resets, cambios destructivos o publicar automáticamente.

Neon: PostgreSQL; Google: identidad; Vercel: despliegue confirmado por usuario. GitHub: repositorio confirmado por usuario. No se contrató nada en esta iteración ni se verificaron tarifas/planes. Costo añadido de IA: ninguno. Riesgos/límites a revisar: conexiones/pooling, cuotas serverless, backups/retención, protección perimetral OAuth, falta de paginación y monitoreo seguro. Cobros/Stripe y precios hipotéticos iniciales no están activos.

## Calidad, validación y seguridad

73 pruebas Vitest aprobadas: dominio/validación, autorización/ID ajeno, cuotas/origen/payload, categorías, fechas mexicanas y relativas, mayúsculas/acentos, límites de mes/año y DST, ambigüedades, recurrencias sin falsa ejecución, horas/contextos, conflictos y respeto a null/elección manual, duplicación explícita y reprogramación sin alterar vencimiento. Las pruebas HTTP usan dobles de DB/sesión y no sustituyen pruebas OAuth.

`npm run test:postgres` pasó contra Neon: crea dos propietarios y tareas aislados dentro de UNA transacción, comprueba persistencia por lectura, rechazo por otro owner, reprogramación, duplicación y cascada; luego fuerza rollback. No consulta cuentas existentes ni conserva datos de prueba. No prueba permisos HTTP/OAuth completos. No hubo migraciones ni cambios a datos históricos.

TypeScript sin errores; compilación final de producción con Webpack completada correctamente tras todos los cambios. El sandbox bloqueó mkdir en .next; compilación fuera del sandbox resolvió ese límite. Se retiró una referencia .next/dev/types de una antigua página de QA ya eliminada; no era error de código del producto.

Revisión en navegador integrado mediante fixture aislada temporal: aparecen categoría/fecha/prioridad, descartar fecha+prioridad produce null/NORMAL al enviar con Enter; menú visible, Cambiar fecha abre modal con vencimiento conservado, foco en planeada; editor centrado desktop y390px, selector pill dentro de modal y Escape correcto. La fixture no llamó APIs ni guardó datos y se retiró antes del build final; no aparece en sus rutas. No afirmar prueba en Android físico ni de extremo a extremo con Google.

Controles existentes preservados: validación estricta, SQL parametrizado, ownerId de sesión, filtros id+ownerId, CSRF/origen, cuota atómica, límites y errores sin detalles sensibles. Pendiente: aceptación HTTP con dos cuentas reales, revisión integral de accesibilidad/dispositivos, CSP, rate limiting perimetral, retención/backups y aviso legal mexicano final (responsable, contacto ARCO, transferencias y conservación).

## Roadmap y prioridades

Siguiente: aceptar captura y menú con cuentas de prueba en un entorno autorizado, incluyendo Android Chrome real; mantener política de ambigüedad corregible. Luego checklists simples con persistencia y permisos, concurrencia para undo, paginación y temas/i18n. Nuevos tipos solo cuando tengan comportamientos completos. Recurrencias requieren modelo, ejecución/idempotencia y pruebas antes de habilitarse; detectar texto no equivale a ejecutarlas. Seguir ROADMAP.md.

Integraciones comerciales, IA/voz, empaquetado Android, widgets y calendarios externos pospuestos. iOS nativo fuera del objetivo móvil. No rehacer stack ni UI sin motivo. Ningún push/despliegue en esta iteración.

## Iteración 4 — Lenguaje cotidiano y horarios

El usuario reportó fallos en localhost. Antes de modificar el parser, las frases exactas «Pagar Netflix mañana» y «el siguiente viernes» pasaron las pruebas del motor: no se atribuye su fallo a necesidad de IA. Se encontró una inconsistencia verificable: el editor de creación solo recomendaba categoría y enviaba fechas null explícitas, suprimiendo inferencia del servidor. Se unificó creación rápida y detallada con interpretTask/capturePayload/CaptureSuggestions y timezone de la cuenta; edición de pendientes existentes NO interpreta ni reclasifica. En navegador, el editor nuevo mostró Finanzas+mañana y envió dueOn correcto con Enter. La causa exacta del caso del usuario en el campo principal no quedó reproducida; si persiste, comprobar versión del proceso local y estado de sugerencias descartadas.

Se amplían prefijos/sufijos de días (siguiente, próximo, que viene), días de semana de la siguiente semana de calendario, espacios Unicode y relativos numéricos/escritos como dentro de dos días/en una semana. Se conserva ambigüedad sin día concreto. Netflix/Spotify/suscripciones recomiendan Finanzas; fechas no dependen de reconocer una marca.

Nuevo módulo interpretation/times.ts: HH:mm, am/pm, horas en palabras, y media/cuarto, periodos mañana/tarde/noche y relación at/before («antes de»). «A las ocho» o «antes de las seis» son ambiguos entre am/pm, no se elige silenciosamente; «a las ocho de la noche» es20:00. HH:mm con dos dígitos de hora se trata como formato24h; «8:00» sin periodo es ambiguo. Las horas no inventan un día: «antes de las seis de la tarde» no asigna hoy. Varias horas quedan ambiguas. Se muestran notas discretas en ambas capturas. Horas/relación son metadatos de interpretación y texto del título, NO campos persistidos, recordatorios ni notificaciones. No cambió esquema ni se aplicaron migraciones.

112 pruebas aprobadas (incluyen frases reportadas, horarios, ambigüedad, precedencia manual y regresiones anteriores). TypeScript aprobado. QA de navegador aislada sin APIs: Netflix mañana se interpreta/envía desde modal; antes de las seis de la tarde muestra18:00 sin asignar fecha. Fixture retirada; compilación final de producción Webpack completada correctamente, sin rutas de QA. No se repitió prueba de PostgreSQL porque no cambiaron esquema ni rutas de persistencia/autorización.

Evaluación de notificaciones (NO implementadas): sí aportan utilidad, pero requieren permiso opt-in por gesto explícito y HTTPS; Android debe usar notificación persistente de service worker. Una alerta de página/setTimeout no es un scheduler fiable con app cerrada. Antes de Web Push, persistir fecha/hora/zona e intención at/before, resolver am/pm/DST sin adivinar, permitir horario preferido para pendientes de solo fecha, y construir ejecución servidor idempotente, suscripciones por usuario, revocación, reintentos, silencio y contenido privado mínimo. No se seleccionó ni contrató scheduler/proveedor y no se promete entrega exacta con restricciones del SO. Fuentes consultadas: https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API y https://developer.mozilla.org/en-US/docs/Web/API/Push_API . No se añadieron APIs de IA ni costos externos.

## Iteración 5 — Movimiento y personalidad

Sin dependencias ni cambios de datos/API: entradas breves de pendientes y avisos, apertura del modal con escala/desplazamiento leve y backdrop, menús con entrada suave, pill activa que se desplaza entre filtros midiendo tamaño real con ResizeObserver. Animaciones de una sola ejecución (160–650ms en interacciones principales), sin confeti ni movimiento perpetuo. Se respeta prefers-reduced-motion:reduce, sin retrasar acciones ni foco. No se usó animación de salida que requiera retener modales o retrasar guardados.

Nuevos componentes: ViewTabs (vista controlada y pill deslizable) y EmptyState (contenido según vista/filtros, icono y formas simples). Vacíos: «Hoy la chamba te dio chance», «Nada pisándote los talones», «Ya te desencamotaste» y «Tu cabeza no es una bodega». Iconos Lucide existentes; sin activos generados ni nueva mascota.

POST exitoso y reapertura añaden su id al orden de presentación de la sesión: las burbujas recién agregadas/reabiertas quedan al final del conjunto visible y se resaltan al aparecer. No se cambian prioridad, fechas, orden persistente ni filtros; una tarea que no cumpla el filtro actual sigue fuera de la vista. Al recargar vuelve el orden normal derivado de tareas. No se simula éxito ni se inserta un pendiente antes de guardarse en servidor. Cambio de vista anima contenido sin mover filtros/búsqueda ni perder sus estados.

Archivos nuevos: src/components/view-tabs.tsx, empty-state.tsx y src/app/motion.css; cambios dirigidos en dashboard.tsx y layout.tsx. Sin migraciones/permisos nuevos. TypeScript aprobado. Revisión local aislada: pill activa, cambio a Atrasados, nuevo estado vacío, entrada de burbuja de prueba y apertura del modal centrado; fixture retirada. No se hicieron escrituras reales para probar movimiento. Compilación final Webpack y TypeScript completada correctamente al retomar el trabajo. No se repitieron pruebas de dominio porque no cambió interpretación/servidor.

## Iteración 6 — Captura conversacional y voz

Texto y voz comparten `runCapture` (capture-engine.ts), que utiliza interpretation/conversation.ts y los módulos existentes de fechas, horas, categorías y prioridades. No hay IA externa, modelos locales, Whisper ni dependencias nuevas. El motor es determinístico y limitado a reglas; no equivale a comprensión universal del español.

Flujo: entrada → segmentación de acciones → exclusión de acciones claramente terminadas/negadas → correcciones «no, mejor» → asociación temporal por segmento/grupo → candidatos editables → confirmación → persistencia. Un prefijo temporal compartido se aplica dentro del mismo grupo, no a frases independientes. «Comprar pan y leche» se conserva como una acción. Condiciones se conservan, sin comprobarlas. Recurrencias solo conservan intención. No se inventa am/pm, personas, fechas vagas ni tipos activos. Texto original disponible durante revisión, solo en memoria; título confirmado puede omitir muletillas y expresiones ya estructuradas.

Captura escrita simple conserva Enter; Shift+Enter permite varias líneas. Múltiples candidatos y todo dictado requieren revisión. CaptureReview permite editar título, categoría, fechas, horas, notas y condiciones, descartar y confirmar. Volver conserva el borrador. Fallos conservan candidatos y clave de reintento; nunca se comunica éxito antes de respuesta del servidor. Se limita a 20 candidatos y 6000 caracteres de entrada.

DictationButton utiliza SpeechRecognition/webkitSpeechRecognition en es-MX si existe; acumula resultados finales sin duplicarlos y muestra parciales sin ejecutar el parser por palabra. Detener abre revisión; cancelar conserva el borrador. Incluye errores, limpieza al desmontar y parada aproximada a los 60 segundos, sujeta al navegador. Sin soporte, escribir sigue disponible. El navegador puede usar un servicio remoto de reconocimiento: aviso visible antes de dictar. No se guarda audio ni el transcript original en el backend; solo campos confirmados. Compatibilidad no universal, HTTPS/localhost y permiso de micrófono necesarios. Referencia: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition . Micrófono físico/Android y permisos reales pendientes de aceptación.

Persistencia: Task.timing es JSON nullable validado con timezone IANA, dueTime/plannedTime HH:mm, dueRelation AT/BEFORE, reminderRequested, condition y recurrenceText. Días civiles siguen en dueOn/plannedOn; no se convierten en instantes UTC ni se resuelven ambigüedades DST. Migración aditiva `202612040002_capture_timing` aplicada en Neon; históricos conservan timing NULL. CaptureSubmission agrega recibos por ownerId+requestId UUID, hash del lote y IDs creados, con cascada del propietario. No guarda transcripciones.

POST /api/tasks/batch usa sesión, origen, cuota, cuerpo limitado y Zod estricto. Máximo 20 tareas, ownerId siempre de sesión. Una transacción crea todas las tareas y recibo; falla completa si una creación falla. Repetir misma clave/cuerpo devuelve mismos IDs; cambiar contenido con esa clave devuelve 409. Conflicto concurrente de clave recupera recibo ganador. Captura rápida también usa lote de uno; POST histórico sigue disponible. Claves cliente conservadas durante reintento en memoria, no garantizan deduplicación tras recargar/perder el borrador. PATCH conserva decisiones explícitas y nunca reinterpreta históricos.

Responsabilidades: conversation interpreta; capture-engine unifica fuentes; speech acumula resultados; CaptureReview confirma; batch persiste de forma atómica; task-data convierte JSON para Prisma; timing valida y expone reminderIntent. Este último solo produce contrato UNSCHEDULED: faltan scheduler, subscriptions, Push, service worker, permisos, preferencias y resolución de horarios ambiguos. La UI informa «Aviso no programado». No hay avisos, repetición automática, verificación de condiciones ni costos nuevos.

Validación: 139 pruebas unitarias aprobadas y una integración opt-in omitida en suite normal. `npm run test:batch-postgres` aprobó integración real Neon con rollback: lote, reintento, conflicto, propietario separado y fallo parcial atómico. `npm run test:postgres` también aprobado con rollback. TypeScript aprobado. QA aislada en navegador: dictado simulado produce dos candidatos, editar/descartar y confirmar conserva selección; no usa micrófono ni guarda datos, fixture eliminada. No sustituye HTTP autenticado con dos cuentas ni prueba de hardware. Compilación final Webpack y TypeScript aprobados; suite final 139 aprobadas y una integración opt-in omitida, ejecutada separadamente con éxito. git diff --check sin errores.

## Diagnóstico de voz en Chrome

Reporte del usuario: Chrome en localhost:3000, permiso global Preguntar primero y sin diálogo; mensaje anterior mezclaba not-allowed y service-not-allowed. DictationButton ahora distingue ambos, audio-capture, network e idioma, con orientación y códigos conocidos sin registrar audio/transcripciones. Causa identificada: next.config.ts enviaba microphone=(), bloqueando entrada de audio por Permissions-Policy aun con permiso del sitio. Corregido a microphone=(self); cámara y geolocalización siguen bloqueadas. Reiniciar servidor y recargar documento antes de repetir dictado. Verificación HTTP HEAD localhost:3000/acceso confirmó camera=(), microphone=(self), geolocation=(); build Webpack/TypeScript y diff --check aprobados. Falta confirmar voz real del usuario tras el arreglo. Cambio solo de mensajes, sin nuevas capturas ni servicios.

## Corrección de interpretación — Dictado enumerado

Caso real: «tengo dos pendientes el primero realizar una facturación para glasmory para el día de mañana a las 7 y cobrar a los proveedores para máximo el día lunes». Ahora conserva dos candidatos: facturación para glasmory planeada mañana, con 7 sin am/pm explícitamente ambiguo; cobrar a proveedores con límite el lunes. Nombres/destinatarios permanecen en el título; conectores de fecha completos se retiran solo al estar unidos a fecha reconocida. No asigna 07:00/19:00 sin evidencia.

conversation.ts reconoce más acciones comunes y también infinitivos fuera del diccionario cuando están al inicio o tras una introducción explícita/temporal, sin inferir acciones desde nombres internos. Separa enumeraciones «el segundo [pendiente] [es]…» además de conjunciones; no divide «pan y leche». Un fragmento separado no interpretable genera aviso visible y conserva texto original para revisión; no se omite silenciosamente. No equivale a comprensión general: frases conjugadas, implícitas y enumeraciones fuera de reglas aún pueden requerir edición.

hasExplicitDeadline en dates.ts se comparte con el motor individual: máximo/como máximo junto a una fecha indica límite; «máximo tres libros» conserva cantidad y no convierte mañana en vencimiento. El dashboard muestra resumen por candidatos para capturas que necesitan revisión, en vez de ofrecer una sola categoría/fecha inferida de todo el párrafo. Revisión y persistencia explícitas se conservan. Sin nuevas dependencias ni cambios de esquema; históricos intactos.

Pruebas: frase reportada exacta, enumeración sin conjunción, infinitivos nuevos, conservación de destinatarios, horarios ambiguos/explícitos, aislamiento de fechas y distinción cantidad/plazo. Suite: 145 aprobadas y una integración PostgreSQL opt-in omitida (sin cambios de persistencia). Build Webpack/TypeScript y diff --check aprobados. Falta aceptación del dictado real actualizado por el usuario.

## Corrección de separación temporal — Segundo dictado real

Texto confirmado por el usuario: «tengo dos pendientes el día de mañana necesito facturarle a glassmore y para el siguiente lunes tengo que mandar la cotización a este nuevo cliente». Se reprodujo el fallo antes del arreglo: una sola acción. Había dos reglas incompatibles de prefijos: findAction aceptaba infinitivos pero segments rechazaba introducciones que empezaban con para; limpieza de días tampoco consumía todos los modificadores. Ahora isActionIntroduction se comparte entre reconocimiento y separación, elimina solo contexto temporal reconocido y valida introducciones explícitas. Se admiten para el siguiente/próximo lunes, lunes que viene y lunes de la siguiente semana. Los complementos de finalidad/destinatario permanecen unidos a su tarea.

Resultado probado con reloj fijo 2026-12-04: Facturarle a glassmore → Finanzas, plannedOn 2026-12-05; Mandar la cotización a este nuevo cliente → Chamba, plannedOn 2026-12-07. Dos candidatos sin aviso falso de fechas ambiguas, conservando original en revisión. Se agregó facturarle/facturarles a la recomendación de Finanzas. Sin cambios de esquema, dependencias ni reinterpretación de históricos.

Validación: build Webpack/TypeScript y diff --check aprobados; 151 pruebas aprobadas y una integración opt-in omitida; incluye la frase exacta, cuatro variantes temporales y controles para no dividir pan y leche ni complementos para enviar/preparar. Pendiente aceptación con dictado real tras recargar; motor continúa siendo de reglas, sin promesa de comprensión universal.

## HANDOFF — CONTINUACIÓN DEL PROYECTO

Último ajuste: segundo dictado real de glassmore/cotización reproducido y corregido mediante introducción de acción compartida. Repetir frase exacta; esperar dos candidatos con fechas independientes. Ver sección anterior y tests/conversation.test.ts.

Último ajuste: caso real de facturación/proveedores corregido; repetir dictado enumerado y revisar ambos candidatos, su título y fecha. Consultar sección anterior y tests/conversation.test.ts antes de ampliar reglas.

Desarrollo en iteración 6. Se cerró compilación pendiente de animaciones; se agregaron captura conversacional, revisión múltiple/voz, dictado navegador, horarios persistidos y guardado atómico idempotente. Mantener los módulos y esquema descritos arriba, junto con dashboard.tsx, task-dialog.tsx, capture-review.tsx, dictation-button.tsx y pruebas conversation/speech/batch/batch-postgres. No hay modelos/API de IA ni nuevos tipos activos.

Siguiente paso: aceptación en localhost con sesión real, dos cuentas y Chrome Android físico: permisos/denegación/sin soporte, detener/cancelar, correcciones y reintento ante fallo de red. Revisar ambigüedades lingüísticas reportadas antes de ampliar reglas. Recordatorios y recurrencia siguen incompletos como ejecución; diseñar scheduler/Push y resolver am/pm/DST antes de prometer avisos. Checklists y undo continúan pospuestos. No se hizo commit, push ni despliegue.

## Árbol de archivos propios

```text
AGENTS.md
CHANGELOG.md
next.config.ts
package-lock.json
package.json
prisma\migrations\202612030001_foundations\migration.sql
prisma\migrations\202612040002_capture_timing\migration.sql
prisma\migrations\migration_lock.toml
prisma\schema.prisma
PROJECT_CONTEXT.md
README.md
ROADMAP.md
src\app\acceso\page.tsx
src\app\api\account\route.ts
src\app\api\auth\[...nextauth]\route.ts
src\app\api\tasks\[id]\route.ts
src\app\api\tasks\batch\route.ts
src\app\api\tasks\route.ts
src\app\app\error.tsx
src\app\app\loading.tsx
src\app\app\page.tsx
src\app\app\preferencias\page.tsx
src\app\capture-review.css
src\app\everyday.css
src\app\globals.css
src\app\layout.tsx
src\app\motion.css
src\app\not-found.tsx
src\app\page.tsx
src\app\pill-select.css
src\app\privacidad\page.tsx
src\app\smart-capture.css
src\components\auth-buttons.tsx
src\components\brand.tsx
src\components\capture-review.tsx
src\components\capture-suggestions.tsx
src\components\category-icon.tsx
src\components\dashboard.tsx
src\components\dictation-button.tsx
src\components\empty-state.tsx
src\components\pill-select.tsx
src\components\preferences.tsx
src\components\task-actions.tsx
src\components\task-dialog.tsx
src\components\theme.tsx
src\components\view-tabs.tsx
src\lib\auth.ts
src\lib\batch.ts
src\lib\capture-engine.ts
src\lib\capture.ts
src\lib\categories.ts
src\lib\copy.ts
src\lib\db.ts
src\lib\http.ts
src\lib\interpretation\conversation.ts
src\lib\interpretation\dates.ts
src\lib\interpretation\index.ts
src\lib\interpretation\times.ts
src\lib\speech.ts
src\lib\task-creation.ts
src\lib\task-data.ts
src\lib\tasks.ts
src\lib\timing.ts
src\types\next-auth.d.ts
tests\authorization.test.ts
tests\batch-postgres.test.ts
tests\batch.test.ts
tests\categories.test.ts
tests\conversation.test.ts
tests\interpretation.test.ts
tests\postgres-smoke.mjs
tests\run-batch-postgres.mjs
tests\server-only.ts
tests\speech.test.ts
tests\tasks.test.ts
tests\times.test.ts
tsconfig.json
vitest.config.ts
```




Validación del ajuste de diagnóstico de dictado: TypeScript y build Webpack aprobados. Causa posteriormente confirmada por error Permissions policy violation reportado por el usuario; encabezado corregido en next.config.ts. No se pidió ni cambió permiso de micrófono automáticamente.






