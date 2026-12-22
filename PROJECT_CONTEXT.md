# Encamotados — contexto vigente

Actualizado: 2026-12-10, America/Mexico_City. Repo: C:\Users\alexi\Desktop\Projects\Web_pages\encamotados.

## Producto y alcance
Capturar con un solo título; categorías sugeridas y detalles opcionales. Mobile-first, sin sidebar/gestión Agile. Web es la prioridad actual. Android/TWA/Play, IA, colaboración y pagos fuera de alcance. Dictado Beta y revisión obligatoria; no ampliar reglas semánticas sin solicitud. No guardar audio ni transcript completo.

## Git y continuidad
Punto de partida confirmado: master en27ede4b, seis commits locales sobre referencia origin/master663feea. Árbol limpio al retomar usando git -C . --work-tree=. status (este entorno necesita work-tree explícito). No hay upstream; Fetch remoto verificado al cierre:0 commits detrás y6 delante de origin/master; sigue sin upstream. No se hizo push, commit, despliegue ni se descartaron cambios. Commits conservados:27a1d33 core;3a6571f política recurrente;30adc70 recuperación24/72h;44ee507 red fuera de transacciones;41c3dfc metadatos externos;27ede4b cliente QStash.

## Stack
Next16.5 App Router/React19/TS5.9/Tailwind4, Prisma6.19.3 PostgreSQL Neon, next-auth4 Google/sesiones DB, Zod4, Lucide, Temporal polyfill0.5.1, web-push3.6.7. Vitest actualizado a5.1.2 para corregir avisos críticos; Node>=22.12 (observado22.16). Config vitest.config.mts. Sin dependencia QStash: fetch nativo.

## Funcionalidades
- Google OAuth, CRUD privado, categorías precargadas/autosugeridas, prioridades/notas/estimación, búsqueda/filtros y completar/reabrir.
- Captura individual idempotente por batch; dictado/múltiple revisión editable (máximo20), transacción atómica y recibo por requestId. Decisiones explícitas, incluso null, ganan a inferencia.
- Fechas civiles dueOn/plannedOn separadas, Task.timing para horas/relaciones/aproximación/condición/señales. Parser determinístico en módulos, congelado. No garantiza separar cualquier dictado coloquial.
- UI pills, animaciones/reduced-motion, captura desktop sticky y móvil FAB/diálogo inferior con único borrador montado. Modales nativos centrados, foco/Escape. Errores de red conservan captura. Tema en preferencias y tolerancia a almacenamiento bloqueado.
- Recordatorios independientes con AUTO/OFF/manual, preferencias generales, silencio/zona/DST, posponer, cancelar y reprogramar. Estado real en Reminder, no en señales del parser.
- Recurrencias diarias/semanales/mensuales/anuales e intervalos; una siguiente ocurrencia al completar, historial y ancla29–31/bisiesto. Conservan configuración manual/OFF. reminderScope ONCE mantiene baseline en JSON de serie; SERIES cambia futuro. Posponer10min es ONCE.
- Seguimiento persistente sobre misma tarea: mañana/3d/semana/fecha, todavía no/resuelto/quitar. No comprueba condiciones externas.
- PWA manifest/iconos/maskable/SW, instalación discreta, actualización consentida, fallback offline público; sin sincronización offline completa ni caché de páginas privadas.
- Exportación perfil/tareas/preferencias/series/avisos/metadatos de dispositivos sin secretos push. Eliminación en cascada y cierre/revocación local.

## Arquitectura y árbol relevante
src/lib/
  interpretation/{spanish,segmentation,conversation,dates,times,index}.ts
  capture-engine.ts, capture.ts, task-creation.ts, tasks.ts, timing.ts
  batch.ts, db.ts, auth.ts, http.ts, task-data.ts
  automation.ts, schedule-time.ts, reminder-plan.ts, task-service.ts
  reminder-worker.ts, push-server.ts, push-client.ts
  qstash.ts, reminder-scheduler.ts, scheduler-after.ts
src/components/
  dashboard, capture-surface, capture-review, dictation-button, task-dialog
  task-schedule-dialog, repeat-controls, notification-preferences, pwa-controls
  preferences, task-actions, pill-select, theme, empty-state, view-tabs
src/app/
  page.tsx, acceso/, app/{page,preferencias,error,loading}, privacidad/
  manifest.ts, layout.tsx y estilos responsive
  api/tasks/{route,[id],batch}, api/account, api/auth/[...nextauth]
  api/notifications/settings, api/push/{subscriptions,message}
  api/internal/reminders/route.ts y wake/route.ts
public/{sw.js,offline.html,icons/*}
scripts/{push-keys,scheduler-secret}.mjs
tests/{qstash,reminder-scheduler,scheduler-callback,scheduler-postgres,core-postgres,...}
docs/{WEB_RELEASE,CORE_ANDROID}.md

## Datos y migraciones
User/Account/Session/Task, CaptureSubmission/RateLimit, Recurrence, Reminder, PushSubscription/PushDelivery, ScheduleRefresh/SchedulerState. Reminder guarda versión/lease/intentos, vencimiento, aceptación y externalMessageId/externalVersion/externalScheduledAt/externalRetryAt/externalLeaseUntil. Índices de cola, estado/retry, propietario, recibos y serie/día. Cuatro migraciones existentes:202612030001_foundations,202612040002_capture_timing,202612050001_core,202612060001_scheduler. Última ya aplicada por usuario; integraciones compatibles. No nueva migración ni reset en esta iteración. Cliente generado en src/generated/prisma, ignorado; build ejecuta prisma generate. Adaptador OAuth usa frontera de tipos del cliente generado, modelos sin cambios.

## Rutas y seguridad
POST/tasks crea, PATCH/DELETE/tasks/[id] bloquea por id+owner de sesión, POST/tasks/batch atómico/idempotente. PATCH/account cambia zona; GET exporta; DELETE exige ELIMINAR. Origen exacto, sesión, cuota60/min y JSON<=20KB, Zod estricto. Nunca owner del cliente.
Push/settings/dispositivos con sesión; endpoints de suscripción HTTPS de proveedores permitidos, máximo5. Mensajes opacos, consulta autenticada por propietario y versión/estado/vigencia al mostrar. Logout revoca dispositivo y cierra notificaciones. AcceptedAt≠shownAt≠leído. Suscripciones410/404 se eliminan con comprobación de claves actuales.
POST/internal/reminders/wake usa QSTASH_CALLBACK_SECRET dedicado, cuerpo{id,version} estricto y tarea vigente; viejos/eliminados no-op. Endpoint interno general usa CRON_SECRET y devuelve contadores, sin contenido privado.

## Worker y scheduler
HTTP fuera de transacciones. Worker prepara/reclama, envía, confirma recibo; lotes20, lease90s, tres intentos, TTL por vigencia. Recuperación TASK24h/FOLLOW_UP72h desde dueAt original; normal15min, silencio no extiende vigencia. Preferencias refrescadas por dueño/cursor20; sin scan global de todas las tareas.
Scheduler externo conectado con metadatos existentes: SKIP LOCKED, CAS id/owner/version/lease60s, lote10, horizonte7d-1min, backoff5min/42960min. No publica sin dispositivos. Mutaciones registran after best-effort; caída no invalida guardado. Respaldo general propuesto30min recupera pendientes/horizonte/leases. No está activado. Orfandad/duplicados externos seguros por validación y recibos; no prometer exactly-once. Políticas y fallos en docs/WEB_RELEASE.md.
Retención acotada diaria: avisos terminales/recibos push30d, recibos batch90d. Datos relevantes del usuario no se purgan para ahorrar.

## Configuración y costos
Nombres: DATABASE_URL, DIRECT_URL, NEXTAUTH_URL, NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET; NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET, REMINDER_RUNNER_ENABLED; EXTERNAL_SCHEDULER_ENABLED, QSTASH_URL, QSTASH_TOKEN, QSTASH_CALLBACK_SECRET, SCHEDULER_APP_URL. .env nunca se comparte.
Local: DB/OAuth presentes; faltan todas las nuevas claves/flags de push/runner/QStash. No se generaron claves ni se activó proveedor. npm run push:keys y scheduler:secret son comandos explícitos futuros; guardan sin imprimir secretos. Plan/dominio productivos no confirmados. QStash Free1000intentos/día,7d, dedup10min; respaldo48/día. Neon Free100CUh/proyecto/mes publicado; respaldo0.25CU/5min suspensión≈30CUh/mes teóricos. Costos fijos adicionales activados0MXN; no garantía de operación gratis ni elegibilidad comercial Hobby. Fuentes, escenarios y checklist en docs/WEB_RELEASE.md.

## Pruebas y límites
Primera regresión Vitest5:286 aprobadas,7 integraciones omitidas por defecto. Integraciones separadas:6 core/scheduler y1 batch aprobadas en Neon; usuarios sintéticos con rollback/limpieza. Transporte QStash/Web Push simulado. TypeScript aprobado. Build final Webpack y TypeScript aprobados; sin fixtures/rutas QA. Regresión de scheduler/snooze repetida con Vitest5 y Neon aprobada. diff --check aprobado tras normalizar EOF.
Seguridad: eliminados avisos críticos de Vitest/tinypool. Cuatro avisos altos restantes de Prisma6/config/effect/deepmerge; npm propone Prisma7, no aplicar fix --force. Evaluar migración compatible antes de cerrar seguridad comercial. Aviso de privacidad todavía provisional.
No se verificó entrega real, OAuth productivo actual, instalación física, micrófono/Android ni matriz HTTP real de dos cuentas. No confundir mocks/DB con E2E. Lista lee todos los propios: paginación servidor pendiente para alto volumen. No se hizo rediseño ni se amplió parser.

## HANDOFF — 2026-12-10
Último cambio: scheduler externo integrado, callback dedicado, snooze temporal separado de serie, herramientas de pruebas actualizadas, auditoría web/documentación.
Completado en código: recordatorios/worker/push/PWA/recurrencia/seguimiento, integración QStash y controles principales. Sin nueva migración. Pendiente operativo: dominio/plan/claves, respaldo/activación autorizada, entrega real y checklist E2E; seguridad Prisma/privacidad definitiva. No cerrar lanzamiento solo por pruebas unitarias.
Verificaciones cerradas:286 pruebas unitarias/mocks;7 integraciones Neon separadas; build/TypeScript aprobados. Siguiente paso: seguir docs/WEB_RELEASE.md con configuración privada y aceptación; autorización explícita antes de push/despliegue. No reiniciar ni reimplementar. No IA ni Android.

## UX autorizada para producción — 2026-12-10
Preferencias rediseñadas con tarjetas/interruptores y opciones plegables. WelcomeSplash/CamoteLoader y polish.css: saludo durante introducción<1s, hero retirado, captura más arriba y entradas suaves/escalonadas con reduced-motion. Sin dependencias nuevas ni cambios de negocio. QA visual preferencias desktop/móvil390px aprobada (fixture retirada, sin guardados);286 pruebas/TypeScript aprobados. Usuario autoriza commit/push/producción de esta UX. Base remota7bb1415 ya sincronizada antes de editar.
Build final Webpack/TypeScript y286 pruebas aprobados; QA retirada. Se publica únicamente el commit UX por autorización explícita; verificar estado Vercel del nuevo HEAD.

UX2026-12-11: TaskDTO incluye createdAt ISO para orden descendente persistente; removido el comparador que enviaba arrivals al final. task-motion.ts ejecuta salida WAAPI tras mutación confirmada, cierra diálogo para verla y respeta reduced-motion. Nuevas filas aparecen arriba con pop suave. Sin cambios DB. Publicación explícitamente autorizada.

Fix UX2026-12-11: polish.css eleva tarjeta con PillSelect abierto mediante :has/aria-expanded y position relative. Evita que animaciones de tarjetas oculten el menú. Solo CSS; usuario autoriza push.

Guía2026-12-11: /instalar (page.tsx + install.css) explica instalación PWA Android/Chrome e iPhone/Safari con iconos y enlaces oficiales. Landing, cabecera Dashboard y Preferencias enlazan la guía; icons.apple apunta al PNG192 existente. Solo guía web, sin empaquetado nativo ni cambios push. QA desktop/móvil390px aprobada; instalación física no probada. Usuario autoriza publicación.

Captura iOS2026-12-11: capture-viewport.ts + CaptureSurface sincronizan bottom/max-height con VisualViewport mientras está abierto; foco solo en apertura. speech-session.ts posee instancia/resultados/timers, ignora eventos tardíos, libera en error/end/stop con respaldo1.2s, silencio15s y máximo60s; iOS continuous=false. DictationButton usa controlador nuevo por sesión y Dashboard recibe texto vivo sin duplicar base. Pruebas fake/geometry; no aceptación física iPhone. Parser congelado/Beta, sin audio. Publicación autorizada por usuario.

## 2026-12-12 — Dictado al reanudar y diagnóstico de avisos
- Dictado: liberar sesión al ocultar/salir o restaurar página; ignorar eventos antiguos y distinguir inicio de micrófono de escucha confirmada. No reiniciar micrófono automáticamente.
- Push: admitir endpoints oficiales *.push.apple.com conservando validación HTTPS/host. Preferencias muestra requisitos de servidor/scheduler, permiso, registro del dispositivo actual por huella y automatización; guía de instalación iPhone.
- Mostrar motivos concretos de avisos bloqueados, incluida hora ambigua. «Antes de las 2» requiere aclarar; usar 14:00 o 2 de la tarde.
- Usuario confirma que solo registró dispositivo/permiso. Eso no activa automatización ni configura ejecutor externo. Local: runner/scheduler desactivados, sin QSTASH_TOKEN/SCHEDULER_APP_URL. Lectura de configuración Vercel no disponible; no extrapolar a producción ni activar servicios. Diagnóstico en Preferencias permite comprobar despliegue real.
- Validación: 310 pruebas aprobadas, 7 integraciones omitidas; TypeScript y build Webpack aprobados. Sin nueva migración, IA ni reglas del parser. No se probó micrófono físico ni entrega push real. Pendiente configurar ejecutor autorizado y verificar iPhone con app cerrada. Publicación de correcciones autorizada en esta conversación.

## 2026-12-12 — Horas sugeridas por contexto laboral
Solicitud explícita permite esta ampliación puntual del parser sin IA. Captura texto/dictado sugiere AM/PM solo en contexto laboral claro y cuando exactamente una interpretación cabe en horario laboral; predeterminado09:00–18:00, editable en Preferencias > Personalizar mis recordatorios. Horas civiles en zona del usuario, turnos nocturnos incluidos. Horas explícitas mandan; contexto personal, dos horas o ambas/ninguna dentro del turno mantienen ambigüedad. Siempre revisión antes de guardar sugerencia, etiqueta persistente «hora sugerida», corrección manual elimina etiqueta. Horarios en reminderPreferences JSON, sin migración ni cambios históricos. Dashboard recibe horario desde servidor; API de creación y editor manual conservan inferencia estricta sin adivinar horario. No activa notificaciones ni resuelve configuración externa pendiente.
Validación:319 pruebas aprobadas,7 integraciones omitidas; tipos y build Webpack aprobados. tests/work-time.test.ts cubre contexto/negativos/horas explícitas/minutos/turno nocturno/revisión y plan de aviso en zona México. Usuario autoriza publicar. Entrega física de push continúa sin verificar.

## 2026-12-17 — Investigación de notificaciones web
- Confirmado en producción Vercel: dominio encamotados.vercel.app, Hobby, HEAD2189f8b activo al iniciar, variables VAPID/runner/QStash presentes y cero crons de Vercel. Flags están marcados sensitive: API devuelve value null, NO significa false ni valor inválido. No se verificó el valor efectivo ni cola/respaldo QStash. No activar servicios/flags sin completar configuración.
- Base configurada local (no equivalencia con DB producción demostrada): conteos agregados muestran dos suscripciones, un envío SENT con dos aceptaciones y una confirmación shownAt; otro aviso CANCELLED/PASSED. Esto no demuestra entrega actual en ambos teléfonos. No leer tareas de otras cuentas. Revisión automática bloqueó descifrado masivo de secretos y consulta masiva de detalles; se mantuvo diagnóstico seguro/agregado.
- Nueva prueba voluntaria: POST/api/push/test autentica/origen/cuota, filtra suscripción por propietario y limita una prueba/minuto por cuenta. Envío genérico con TTL60s, independiente de scheduler. Maneja suscripción vencida y rechazo VAPID sin exponer secretos. SW muestra prueba sin fetch/cookies ni contenido privado. Preferencias identifica dispositivo por huella, actualiza SW y permite enviar prueba al dispositivo actual. Aceptación del proveedor no equivale a notificación mostrada.
- Revisión de captura distingue fecha límite de aviso, permite marcar Avisarme de este pendiente sin activar automatización global y retira aviso obsoleto que decía que no existe entrega. Se conserva opt-in. Con anticipación predeterminada30min, una tarea14:00 genera aviso13:30; horarios ambiguos/aproximados o anticipo ya vencido requieren revisar/reprogramar. No se cambió parser ni políticas temporales.
- Validación:328 pruebas aprobadas,7 integraciones omitidas en suite general; seis integraciones core/scheduler PostgreSQL aprobadas con cuentas sintéticas/limpieza y transporte simulado; TypeScript aprobado. Build y despliegue deben verificarse al cierre.
- Pendiente de aceptación: en cada teléfono instalado entrar a Preferencias, Enviar prueba a este dispositivo; copiar solo resultados y líneas Procesamiento/Programación externa/Recordatorios automáticos. Verificar QStash con acceso autorizado si el transporte directo funciona. No se enviaron pruebas a dispositivos reales desde terminal, no se contrataron planes ni configuraron crons. Falta prueba real con app cerrada.
Cierre local: build Webpack aprobado. Usuario pide requisitos para validar QStash; pendiente autorización de lectura limitada de credencial existente o acceso al panel. No hacer descifrado masivo.

Validación adicional autorizada 2026-12-17: QSTASH_TOKEN es sensitive y Vercel no devuelve su valor. Se usó sesión ya iniciada de Chrome en consola oficial Upstash, solo lectura. Región EU sin schedules/logs últimos7d; US sin schedules y una entrega a /api/internal/reminders/wake creada13dic17:58:36Z, delay hasta19:30Z, entregada19:30:05Z con STATUS200, sin errores. Duración1h31 incluye espera programada, NO retraso de ejecución. No inspeccionar/copiar headers secretos. Consola personal de ambas regiones sin respaldo periódico; no se creó ninguno.
Preferencias reales de la cuenta en producción confirman procesamiento habilitado, programación externa configurada y recordatorios automáticos activados. Por tanto no atribuir fallo actual a flags apagados ni a automatic=false: ese caso se reprodujo como control, no como configuración actual del usuario. El Chrome de revisión no es uno de los teléfonos registrados; no se registró ni se pidió permiso push nuevo. Falta recepción física de prueba directa en Android/iPhone y aviso futuro con app cerrada para aislar proveedor/SW/sesión/OS. No afirmar resuelto por callback200. Mejoras publicadas ab36163, Vercel success, árbol limpio al verificar.328 pruebas+6integraciones y build aprobados. Rechazos previos se resolvieron con revisión limitada/autorización/panel; no hubo descifrado masivo ni lectura de tareas de otras cuentas.
## 2026-12-17 — Prueba push Android/iOS
Usuario confirma Android recibió al segundo intento, iOS rechazó prueba con error genérico. Corrección de la prueba: Topic anterior test-UUID truncado tenía29caracteres; se usa UUID hexadecimal32 para evitar BadWebPushTopic de Apple (compatibilidad conocida, no error real capturado). Notificaciones programadas ya usan hash32; no atribuirles este defecto específico. Referencia Apple: https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers ; caso compatibilidad Topic: https://stackoverflow.com/questions/75685856/what-is-the-cause-of-badwebpushtopic-from-https-web-push-apple-com .
preparePushTest espera instalación/activación del SW, incluso waiting; evita primer envío mientras aún está activa versión anterior. Tiempo máximo10s, cleanup y sin enviar/consumir cuota hasta terminar preparación. Errores de prueba distinguen códigos Apple conocidos (Topic/JWT/clave/cifrado/TTL), límite proveedor, conexión o HTTP, sin exponer body/credenciales arbitrarias. No rotar VAPID ni suscripciones por especulación.336 pruebas aprobadas (7integraciones omitidas),15 focalizadas repetidas tras último ajuste. Pendiente aceptación física iPhone tras despliegue y capturar código específico si persiste. Android de primer intento no comprobado físicamente. Sin cambios QStash/planes/parser.

## 2026-12-17 — Aviso próximo cancelado por anticipación vencida
Diagnóstico limitado a cuenta del usuario identificada en sesión real (sin leer otras cuentas): pendiente creado19:34:22Z con plannedTime13:37 en America/Mexico_City, reminderModeINHERIT, anticipo30, automatictrue y silencio desactivado. FilaTASK CANCELLED/PASSED, sin dueAt/intentos/entregas/programación externa. El usuario llamó recordatorio a la hora planeada; NO se guardó aviso manual. Causa comprobada: anticipo calculaba13:07 ya pasado. Push directo confirmado por usuario en Android/iPhone/desktop; no atribuir este caso a dispositivos o QStash.
Corrección: al crear un aviso automático nuevo con hora exacta futura cuyo anticipo ya pasó, programar a la hora del pendiente (LEAD_WINDOW_PASSED). Planificador recibe la hora persistida previa para conservar fallback en callback/reintentos aunque reason cambie por error de transporte; no desplazar avisos previos a otra hora ni revivir cancelados al reabrir. Mantener silencio, zona, política manual/OFF, ventanas de recuperación y sin precisión inventada. Sin migraciones ni cambios de pendientes históricos. Tarjeta muestra aviso efectivo y explicación; CANCELLED/PASSED ya no se oculta silenciosamente. Pendiente real13:37 ya vencido no se reenvió ni modificó: probar con uno nuevo futuro tras desplegar.
Validación:342 pruebas aprobadas,8 integraciones omitidas en suite general; regresión específica13:34→13:37 y ejecución a tres suscripciones sintéticas sin duplicación. Primer pase detectó protección de reapertura y se corrigió; siguiente tuvo fallos P1001 de conexión Neon, se repite antes del cierre. Build Webpack/TypeScript final aprobados. Sin cambiar parser, claves, flags, servicios ni planes. Falta aceptación real de nuevo aviso futuro con app cerrada.
Cierre: siete integraciones PostgreSQL aprobadas tras reintento de conexión;342 pruebas y build/TypeScript aprobados. Publicación autorizada por continuidad de corrección de avisos.

## 2026-12-17 — Ícono PWA iOS
Usuario reporta letraE en acceso instalado. Producción ya servía logo correcto192px con apple-touch-icon relativo y HTTP200; no atribuir automáticamente a metadataBase ni afirmar que192px es inválido. Se añade public/apple-touch-icon.png dedicado180x180, PNG opaco con logo existente/fondo violeta; metadata apple con tamaño/MIME y URL versionada, appleWebApp con títuloEncamotados. Ruta convencional raíz cubre autodetección Safari. Imagen inspeccionada y dimensiones/ausencia de alfa verificadas. Sin rediseño/IA ni cambios Android/manifest/SW/push. Un acceso iOS previo puede conservar imagen de instalación: si sigueE, volver a agregar desde Safari; entrar con misma cuenta y revisar/activar avisos en nueva instalación. No borrar datos del sitio. Falta comprobar instalación física iPhone; no prometer actualización automática del ícono existente. Fuente Apple: https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html .

## 2026-12-17 — UX móvil, anticipación propia y gestos
Solicitud actual autoriza ampliar puntualmente interpretación determinística (sin IA): «avísame cinco minutos antes» y variantes numéricas/horas se guardan en timing.reminderLeadMinutes, activan solicitud propia y se eliminan del título limpio. Negaciones, citas, cantidades fuera de límite y varias anticipaciones no se infieren. Segmentation conserva modificador con su acción y no lo propaga a otra tarea.
Avisos sin anticipo por defecto: leadMinutes default0 y el global histórico ya no afecta pendientes sueltos. Solo se anticipa con timing propio; recurrentes pueden activar recurringLeadEnabled en Preferencias y heredan el anticipo en siguientes ocurrencias. Override propio0 desactiva esa herencia. Editor/revisión tienen Avisarme antes, con control de minutos y contexto de serie. Cambiar anticipo en aviso MANUAL/OFF activa política relativa al horario del pendiente con explicación; horas manuales no se alteran sin esa acción. Sin migraciones ni escritura masiva de datos existentes. Nuevos campos son JSON validados/owner filters existentes.
Se elimina frase técnica «a la hora del pendiente; ya pasó la anticipación» de tarjetas; se mantiene fecha/hora concreta de Aviso y fallback seguro para anticipación propia vencida. Editor móvil: CSS solo<=760px, campos nativos pueden reducirse, sin overflow horizontal ni barra visible, desplazamiento vertical intacto; desktop conserva barra normal.
SwipeTask/task-swipe: derecha completa OPEN, izquierda reabre DONE; bloqueo por dirección, umbral, captura de puntero, cancelación y protección de bordes/controles/scroll vertical. Mantiene botón accesible. Deshacer12s para tareas sin serie activa, toast visible aun lejos del inicio; en series no se promete undo porque completar crea otra ocurrencia. Mutaciones confirmadas antes de animar; no elimina datos por gestos.
QA Chromium: editor320/390px scrollWidth=clientWidth, scrollbar:none móvil y scrollTop828 comprobado; desktop1440sin overflow. Arrastres derecha/izquierda cambian estado; vertical no lo cambia. Datos sintéticos, fixture/servidor QA retirados, ninguna rutaQA en build. No prueba física táctil iPhone/Android. Validación:358 pruebas,9 integraciones omitidas en suite general;8 integraciones PostgreSQL aprobadas con fixtures/limpieza y transporte simulado (incluye herencia recurrente). TypeScript y build Webpack aprobados. Archivos nuevos: reminder-lead.ts, reminder-lead-control.tsx, swipe-task.tsx, task-swipe.ts y tests. Publicación autorizada por continuidad del trabajo UX de esta conversación.

## Corrección móvil — gestos y dictados consecutivos
- Swipe táctil con listeners locales touchmove no pasivos, bloqueo horizontal temprano y tolerancia a deriva vertical; controles/bordes y desplazamiento vertical conservan protección. Pointer Events siguen para mouse/lápiz. Se puede iniciar desde el botón circular.
- Dictado: no llamar abort tras onend normal; reutilizar solo motor terminado correctamente con texto. Esperar cierre antes de otro inicio, invalidar motor tras error/aborto/timeout y limpiar al salir. Sin texto durante 8s se informa y libera con cierre acotado; no reinicios automáticos ni nuevas solicitudes de permisos por código.
- Validación: 368 pruebas aprobadas, 9 integraciones DB omitidas; TypeScript aprobado. QA temporal Chrome Pixel 9 confirmó entrada touch y completar con diagonal; dos dictados simulados consecutivos usaron una instancia sin bloqueo. El intento vertical no cambió estado; scroll físico y micrófono real iOS/Android pendientes. Fixture QA eliminado. Sin cambios parser, DB, scheduler ni audio almacenado.

Build Webpack de producción aprobado, sin ruta QA. Publicación autorizada por continuidad de las correcciones móviles.

## Personalización y enfoque por prioridad
- Ícono Palette junto a instalación abre diálogo coherente con la app: pills, superficies redondeadas, vista previa, Guardar/Cancelar/Restablecer y footer accesible al desplazar. Cinco paletas compatibles con claro/oscuro, foto JPG/PNG/WebP local y overlay 35–100%; tarjetas opacas para legibilidad. Persistencia por navegador, no sincronizada entre dispositivos/cuentas. No se suben fotos: se recodifican JPEG <=1600px y <=950000 caracteres, entrada <=12MB; errores de formato/espacio visibles y cancelación revierte preview.
- selectTasks ordena HIGH primero y recientes dentro de cada grupo. Borde rojizo/bandera + etiqueta textual; pill Prioridad alta junto al filtro, combina con vista/búsqueda/categoría y conserva elección local. No cambia la prioridad de datos existentes.
- Nuevos: lib/appearance.ts, components/personalization.tsx, app/personalization.css, tests/appearance.test.ts. Sin migraciones, dependencias, parser ni scheduler modificados.
- QA: 372 pruebas aprobadas, 9 DB omitidas; TypeScript aprobado. Navegador con datos sintéticos: orden/filtro, foto local, overlay, persistencia tras recargar y cancelar que revierte; modo oscuro, 320/390px sin overflow horizontal y Guardar visible. Selector nativo Chrome tuvo fallo de automatización; upload validado en navegador integrado. Fixture/servidor QA retirados. Falta aceptación física iOS/Android; no se usaron tareas reales.

Compilación Webpack de producción aprobada con TypeScript; ruta QA ausente. Publicación solicitada explícitamente por el usuario.

## Hardening y base de gestión de seguridad
Cabeceras CSP/HSTS, nonce por carga HTML de /app y /acceso, no-store para privado/API, Fetch Metadata + Origin y JSON estricto/UTF-8/longitud. Logger Auth.js solo códigos sin metadata. Política CSP pública conserva inline y estilos permiten inline por compatibilidad; navegación cliente mantiene política del documento inicial. Effect tooling corregido3.22.1 mediante override específico de @prisma/config, sin migrar Prisma ni DB; 3 alertas altas transitorias de deepmerge/Prisma pendientes, auditoría no limpia.
SECURITY.md y docs/SECURITY_BASELINE.md explican alcance, matriz de temas ISO27001/27002, inventario, riesgos y respuesta/backup/accesos operativos aún sin verificar; no certificación ni conformidad. CI read-only con acciones oficiales fijadas y Dependabot; auditoría alta falla explícitamente mientras sigan alertas, protección de master no impuesta por YAML.
Validación378 pruebas +9DB omitidas, tipos/clientePrisma y build QA aprobados. HTTP localprod verificó nonce18/18 scripts privados y11/11 acceso, cache privado/no-store/401 sin sesión. UI ficticia funcional, fondo local y colores sin erroresCSP. No OAuth completo ni push/dictado físicos. Fixture temporal retirado; compilación final y publicación se verifican al cierre.

Cierre: compilación final Webpack/TypeScript aprobada sin ruta QA. Auditoría final: 0 críticas y 3 altas en Prisma/config/deepmerge; 378 pruebas aprobadas y9DB opt-in omitidas. No se modificaron consolas, permisos de proveedores, secretos ni datos productivos. Publicación bloqueada por revisión automática: la petición actual de hardening no autorizó explícitamente push a master/producción; cambios locales pendientes de aprobación de publicación. Sin commit/push en esta iteración.

Publicación autorizada explícitamente por el usuario: «publica». Se publica el hardening verificado; permanecen tres alertas altas documentadas en tooling Prisma/deepmerge.

## Corrección de actualización automática incompatible de Prisma
Captura de fallo ENOENT runtime/library.d.ts corresponde a preview del PR Dependabot #7 (cliente7.10.1 con CLI6.19.x); status Vercel de ese SHA falló, mientras master11fcf84 estaba desplegado y /acceso respondió200 con CSP. No fue caída del despliegue productivo ni error del nonce. Advertencias npm allowScripts no explicaban este archivo ausente; no se relajó esa política.
Se fijan prisma y @prisma/client en6.19.3, lockfile coherente. Dependabot agrupa Prisma minor/patch y excluye propuestas major para esos dos paquetes: requieren migración coordinada. scripts/check-prisma-versions.mjs compara versiones instaladas y corta generación/build antes de Prisma si difieren. Las alertas audit altas conocidas siguen visibles y requieren tratamiento; no se ocultaron.
Cliente Prisma, TypeScript y380 pruebas aprobados (9DB omitidas); regresión crea paquetes ficticios aislados6/7 y verifica salida1, pareja6/6 salida0. Sin migraciones, cambios de datos ni secretos. Validación final del build/push se completa al cierre.
Cierre: build completo con guard de versiones aprobado. PR automático #7 cerrado sin fusionar ni comentar; política de actualizaciones corregida. Publicación correctiva autorizada por continuidad del «publica» y reporte de fallo.
