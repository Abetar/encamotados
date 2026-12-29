# Cambios

## 2026-12-03 — Fase 1 / Iteración 1 — Fundamentos y pendientes privados

- Inicialización desde directorio vacío: Next.js App Router, React, TypeScript estricto, Tailwind, Prisma PostgreSQL y Auth.js estable con Google.
- Landing, diseño cálido morado/carbón, modos claro/oscuro, dashboard sin datos simulados, captura rápida y edición.
- CRUD por propietario, validación estricta, origen requerido, límite de cuerpo, cuota atómica persistente y errores sin detalles sensibles.
- Fechas límite y planeadas independientes; organización por categoría, prioridad, búsqueda, resueltos y zona horaria.
- Exportación de perfil/pendientes y eliminación de cuenta, sesiones y tareas; aviso de privacidad provisional.
- Migración: prisma/migrations/202612030001_foundations/migration.sql generada desde el esquema, todavía no aplicada.
- Corrección: Zod aplicaba defaults de creación en parches; esquema PATCH separado y prueba de regresión para no borrar fechas/categorías al completar.
- Decisiones: Google evita contraseñas propias; Prisma 6/next-auth 4 estables. Webpack sustituye Turbopack debido a permiso de junction en Windows.
- Archivos principales: src/app, src/components, src/lib, prisma, tests, configuración y documentación raíz.
- Validación: generación de cliente y SQL ejecutadas; esquema validado con URLs ficticias; 15 pruebas de dominio y autorización con dobles pasaron. Producción compila. Landing desktop clara/oscura y móvil 390px observadas; acceso indica configuración faltante. Corregido aviso de scroll de Next. Estado y límites en PROJECT_CONTEXT.md.
- Pendientes: PostgreSQL/OAuth no disponibles en la sesión, pruebas reales de persistencia y cuenta, lanzamiento legal y operativo. No commits, push ni despliegue.

## 2026-12-03 — Ubicación del proyecto

- Traslado solicitado a C:\Users\alexi\Desktop\Projects\Web_pages\encamotados.
- Sin cambios funcionales ni de esquema; se conservan código, documentación y dependencias.
- Verificación del traslado: comparación SHA-256 de archivos propios antes y después; el resultado se comunica en la sesión.


## 2026-12-04 — Fase 1 / Iteración 1 — Corrección de base para OAuth

- Causa de P2021/public.Account: migración inicial pendiente en Neon.
- Verificado que DATABASE_URL agrupada y DIRECT_URL directa apuntan al mismo host/base, sin imprimir secretos.
- Aplicada 202612030001_foundations mediante prisma migrate deploy; sin reset ni cambios al SQL.
- Validación real: consultas de solo lectura con Prisma a Account, User, Session, Task, RateLimit y VerificationToken correctas.
- Aviso de hidratación analizado aparte: atributos externos de extensiones; no se modificó código ni se ocultaron avisos.
- Archivos actualizados: PROJECT_CONTEXT.md, ROADMAP.md y CHANGELOG.md. Árbol sin cambios.
- Pendiente: usuario reintenta OAuth; no se afirma sesión completa ni CRUD end-to-end. Sin cambios TypeScript: no se repiten build/pruebas de código.


## 2026-12-04 — Iteración 2 — UI cotidiana y centrado del popup

- Dashboard sin barra lateral; captura principal, chips de navegación y pendientes redondeados.
- Categorías precargadas con recomendación local/servidor, fallback Otros y edición manual conservada; 33 pruebas y TypeScript aprobados durante implementación.
- Diálogo extraído a task-dialog.tsx; detalles secundarios plegables.
- Corregida posición superior izquierda del diálogo: inset 0 y margin auto explícitos; variante móvil también centrada con límites de viewport y scroll interno.
- Archivos: dashboard.tsx, task-dialog.tsx, categories.ts, tasks.ts, layout.tsx, everyday.css y pruebas de categorías/tareas. Sin migraciones.
- Revisión visual pendiente: Computer Use bloqueado al no identificar URL de Chrome; no se afirma validación visual.


## 2026-12-04 — Iteración 2 — Selectores pill e iconos

- PillSelect compartido: trigger y opciones redondeadas, combobox/listbox, flechas, Home/End, Enter/Espacio, búsqueda por teclado, Escape, clic fuera y valor de FormData mediante input oculto.
- Aplicado en captura, filtros, categoría/prioridad de edición y zona horaria.
- Iconos Lucide por categoría en extremo derecho del pendiente, opuesto a completar. Texto de categoría conservado; iconos decorativos no duplican etiquetas accesibles.
- Archivos: pill-select.tsx, category-icon.tsx, pill-select.css, dashboard.tsx, task-dialog.tsx, preferences.tsx y layout.tsx. Sin migraciones ni cambios de autorización.
- TypeScript aprobado. Compilación y revisión de controles en curso al escribir esta entrada; resultado se agrega al cierre.


- Cierre de validación: TypeScript y next build --webpack completados correctamente. Navegador en página aislada temporal: menú pill e iconos observados en escritorio y móvil 390px; flecha+Enter cambió Casa a Finanzas, FormData entregó Finanzas y Escape cerró menú. Sin acceso a datos reales. Ruta temporal de QA retirada al terminar. No se repiten pruebas de dominio porque no cambió esa lógica. Revisión dentro del modal con sesión real sigue pendiente.


## 2026-12-04 — Iteración 3 — Simplicidad inteligente

- Actualizado estado confirmado por usuario: Git/GitHub, despliegue Vercel y Google OAuth funcional en producción. No se hizo push, commit ni despliegue en esta iteración.
- Filosofía permanente en AGENTS: un campo/título, sugerencias corregibles, detalles opcionales; web primero y Android futuro compartiendo implementación, sin iOS nativo ni empaquetado ahora.
- Motor determinístico modular: fechas civiles es-MX/relativas, prioridad y categorización. Espera/compromiso/seguimiento/contextos/horas/recurrencias solo señales; no tipos o ejecución ficticia. Despensa recomienda Compras para nuevas capturas; datos históricos intactos.
- Captura con pills de categoría/fecha/prioridad, corrección y descarte; claves explícitas/null ganan en cliente y servidor. Una fecha corregida no reaparece por cambiar el verbo. Texto del título conservado y PATCH sin interpretación.
- Menú desde icono de categoría: editar, mover hoy/mañana, cambiar/quitar planeada, duplicar y eliminar con confirmación. Reprogramar preserva vencimiento; copiar no reinterpreta título ni copia cierre.
- Fechas del editor progresivas, foco en planeada para acción correspondiente. Se mantuvieron pills, iconos, filas, modos y modal centrado.
- Nuevos: src/lib/interpretation/{dates,index}.ts, task-creation.ts, capture.ts, capture-suggestions.tsx, task-actions.tsx, smart-capture.css, tests/interpretation.test.ts y postgres-smoke.mjs. Modificados POST, dashboard/editor, categorías, layout, pruebas, scripts y documentación. Sin dependencias ni cambios de esquema/migraciones.
- 73 pruebas Vitest aprobadas. TypeScript aprobado. PostgreSQL real: persistencia, aislamiento, reprogramación, duplicación y cascada correctas dentro de transacción revertida; no se conservaron datos sintéticos ni se modificaron pendientes existentes.
- Revisión navegador en fixture aislada sin APIs: sugerencias y descartes respetados al enviar con Enter, menú legible, editor centrado desktop/390px, selector dentro del modal y Escape correctos. Fixture eliminada. No se probó Android físico ni flujo productivo OAuth en esta iteración.
- Sandbox bloqueó mkdir de .next; compilación Webpack fuera del sandbox pasó. Se repite compilación final tras ajustes de presentación. Se retiró referencia generada obsoleta de QA anterior.
- Pospuesto: checklists hasta persistencia y permisos probados; undo hasta control de concurrencia; motores de recurrencia/seguimiento y tipos hasta comportamiento completo. Ver ROADMAP y HANDOFF.

- Cierre: build final Webpack y TypeScript completados correctamente, sin rutas de QA. git diff --check sin errores (solo avisos LF/CRLF del entorno); árbol actualizado y estado Git revisado. No commits/push/despliegue ni migraciones.


## 2026-12-04 — Iteración 4 — Captura consistente, variantes y horarios

- Reproducción inicial: las frases exactas del usuario pasaban el motor; se encontró la omisión de interpretación en el editor de creación. Se comparte ahora parser/payload/pills/timezone con captura rápida, manteniendo edición histórica sin inferencia.
- Variantes siguiente/próximo/que viene, siguiente semana con día explícito, espacios Unicode y números escritos en relativos. Netflix/Spotify/suscripciones clasificados en Finanzas.
- times.ts detecta horas en palabras, formatos horarios y antes de; no inventa am/pm ni día. Información no persistida ni usada para alertas: permanece en título y notas de interpretación.
- Archivos: interpretation/{dates,index,times}.ts, categories.ts, task-dialog.tsx, dashboard.tsx, tests/interpretation.test.ts y times.test.ts. Sin dependencias/migraciones ni cambios a datos históricos.
- 112 pruebas y TypeScript aprobados. Verificado con fixture de navegador aislada que el modal nuevo envía dueOn para Netflix mañana y detecta18:00 sin día para antes de las seis de la tarde; fixture retirada.
- Notificaciones evaluadas, no implementadas: opt-in, HTTPS, service worker/Web Push y motor persistente/idempotente de servidor; sin garantías de puntualidad. IA externa no necesaria para estos casos.
- Pendiente: persistir horarios/semántica before, resolver ambigüedades y construir recordatorios antes de push. Causa específica del reporte en campo rápido no reproducida; considerar versión del proceso si persiste. No push/despliegue.

- Cierre: compilación final Webpack/TypeScript correcta, fixture retirada y diff --check sin errores. 112 pruebas aprobadas. Sin nuevas migraciones ni despliegue.


## 2026-12-04 — Iteración 5 — Microinteracciones y personalidad

- Entrada de burbujas/avisos, modal pop-up suave, menús y transición de contenido; pill activa deslizable y vacíos por contexto con identidad mexicana.
- Nuevos/reabiertos al final de vista durante sesión, sin alterar orden persistente ni filtros. Animación solo tras guardado real.
- Respeto de reduced-motion, sin dependencias ni efectos perpetuos; animaciones no retrasan acciones. Fill-mode evita dejar contextos transformados que tapen menús.
- Archivos: view-tabs.tsx, empty-state.tsx, motion.css, dashboard.tsx, layout.tsx y documentación. Sin esquema/API/permisos nuevos.
- TypeScript aprobado y UI revisada con fixture aislada retirada. Compilación final en curso. Pruebas previas de dominio:112; no se repiten al no cambiar lógica de negocio.
- Pendiente: revisión en Android físico y preferencia reducir movimiento en sistema real. Sin push/despliegue.


- Cierre de iteración5 al retomar: compilación Webpack y TypeScript completada sin errores; no rutas de QA ni despliegue.


## 2026-12-04 — Iteración 6

- Motor conversacional compartido para texto y dictado, revisión obligatoria múltiple/voz y correcciones manuales.
- SpeechRecognition es-MX opcional, sin audio almacenado; fallback teclado y aviso de posible reconocimiento remoto.
- Timing JSON nullable, recibos por propietario y POST batch atómico/idempotente. Migración aditiva aplicada; sin reinterpretar históricos.
- 139 pruebas aprobadas, integración batch Neon y smoke PostgreSQL con rollback; QA de dictado simulado/edición/descarte/confirmación. Micrófono real y dos cuentas por HTTP pendientes.
- Documentación y HANDOFF actualizados. Sin nuevas dependencias, commit, push ni despliegue. Avisos/recurrencia no programados.
- Cierre: compilación Webpack/TypeScript final aprobada, 139 pruebas aprobadas y diff --check sin errores. Fixture QA eliminada y servidor de prueba propio detenido.

## 2026-12-04 — Diagnóstico de dictado
- Separados not-allowed, service-not-allowed, audio-capture y network: ya no se atribuyen todos los rechazos al permiso del micrófono. Reporte real Chrome/localhost sin solicitud de permiso; causa aún no identificada.
- Verificación del ajuste: TypeScript y compilación final Webpack aprobados; diff --check sin errores. No se capturó audio ni se cambiaron permisos del usuario.

## 2026-12-04 — Corrección del bloqueo de micrófono
- Causa real del rechazo Chrome: Permissions-Policy microphone=() en next.config.ts. Cambiado a microphone=(self), manteniendo permiso explícito del navegador y cámara/geolocalización bloqueadas. Pendiente aceptación con voz real tras reiniciar/recargar.
- Verificado por HTTP HEAD en localhost:3000/acceso: camera=(), microphone=(self), geolocation=(). Build Webpack/TypeScript y diff --check aprobados. No se accedió al micrófono.

## 2026-12-04 — Interpretación de dictado enumerado

- Corregido caso real de facturación y cobro: dos candidatos, destinatarios preservados, mañana planeado y máximo lunes como límite; 7 permanece ambiguo.
- Infinitivos en posiciones de acción, enumeraciones habladas y conectores temporales completos; avisos ante fragmentos separados no interpretables.
- Máximo distingue cantidad/plazo; vista previa múltiple ya no mezcla fechas y categoría de todo el párrafo.
- 145 pruebas aprobadas, una integración opt-in omitida; sin cambios de datos, dependencias ni despliegue. Pendiente aceptación del usuario con voz real.
- Cierre del ajuste: build Webpack/TypeScript y diff --check aprobados. Sin escrituras de prueba a DB ni acceso automático al micrófono.

## 2026-12-04 — Separación con prefijo temporal

- Reproducido antes de corregir: dictado real facturarle a glassmore + para el siguiente lunes mandar cotización producía un solo candidato.
- Unificada validación de introducciones entre reconocimiento de infinitivos y segmentación; limpieza completa de modificadores de días. Dos candidatos con fechas independientes y categorías Finanzas/Chamba.
- Pruebas exactas y cuatro variantes más controles de finalidad/destinatario: 151 aprobadas, una integración opt-in omitida. Sin migración ni despliegue; aceptación de voz real pendiente.
- Build Webpack/TypeScript y diff --check aprobados al cerrar este arreglo.

## 2026-12-05 — Iteración 7: cláusulas y captura responsive

- Motor modular: spanish.ts + segmentation.ts + conversation.ts, conectores confirmados por acción, ámbitos de fechas y protección de objetos/finalidad/citas. Resuelto caso así como también, sin transferir horas al siguiente pendiente.
- Conteo declarado con aviso si faltan candidatos; revisión permite agregar/editar faltantes y bloquea títulos vacíos.
- Desktop captura sticky; móvil + flotante abre diálogo inferior, borrador preservado, foco/Escape y una sola instancia de formulario/micrófono.
- Corpus de 33 casos nuevos de 1–4 tareas y controles negativos; evaluación documentada de NLP.js/Chrono/spaCy, sin nuevas dependencias ni servicios.
- QA en navegador con 36 tareas ficticias, scroll desktop y 390x844 móvil: apertura/cierre, borrador, revisión de cuatro candidatos y agregar faltante. Sin guardar datos ni micrófono real; fixture eliminada, servidor propio detenido.
- Sin migraciones, commit, push ni despliegue. Android físico/teclado virtual y aceptación con voz real siguen pendientes.
- Cierre: 184 pruebas aprobadas, una integración opt-in omitida; build Webpack/TypeScript aprobado sin fixture QA; diff --check aprobado tras quitar línea vacía final.

## 2026-12-05 — Tres acciones consecutivas y horarios aproximados

- Reproducido dictado Carlos/Ulises/despensa que devolvía dos tareas. Segunda pasada conservadora separa acciones sin conjunción cuando tienen cierre/evidencia temporal; conserva mandarle facturar y pide confirmar cortes inferidos.
- Relojes aproximados con spans compartidos para limpiar títulos; precisión opcional en timing JSON, etiquetas aprox. y acción explícita para fijar hora exacta. Sin migración ni reinterpretación histórica.
- 203 pruebas aprobadas y una integración opt-in omitida; integración real batch PostgreSQL aprobada con rollback y lectura de ambos flags aproximados.
- HTML del ejemplo QA contiene tres candidatos; interacción de su diálogo no verificada en navegador. Fixture retirada; voz real pendiente. Sin nuevas dependencias, commit, push ni despliegue.
- Cierre: build Webpack/TypeScript final aprobado sin ruta QA, 203 pruebas aprobadas y diff --check sin errores. Se limpió únicamente el tipo generado de la fixture retirada; no se detuvo el servidor del usuario.

## 2026-12-05 — Etiqueta beta y continuidad sin IA

- Mini badge Beta junto al micrófono, descripción accesible y nota visible sobre interpretación de pendientes en desarrollo.
- Decisión del usuario: conservar motor actual, sin modelos locales ni APIs de IA; nuevas ampliaciones pospuestas. Caso de finales de mes documentado como pendiente real.
- CONTINUAR_CHAT.txt y documentación de continuidad actualizados. Ajuste de presentación/documentación: sin cambiar parser, datos ni dependencias.
- Verificación del badge: compilación Webpack/TypeScript aprobada; sin cambios del motor. TXT de continuidad creado en el proyecto y copia entregable en outputs.

## 2026-12-05 — Inicio core/Android
- Bloque 1 revisado y documentado. Se mantienen cambios anteriores y dictado Beta sin ampliar semántica. Plan/dominio/scheduler sin activar por decisión del usuario.

## 2026-12-10 — Continuación web desde 27ede4b
- Conservados seis commits locales; upstream no configurado, referencia local origin/master aún en663feea (no verificada contra servidor). Sin commit/push/despliegue.
- QStash integrado con outbox en Reminder, leases/CAS, lotes/horizonte/backoff y after tras mutaciones; guardado independiente del proveedor. Callback dedicado y versionado, respaldo existente reconcilia; sin nuevas migraciones ni activación externa.
- Snooze temporal ONCE preserva política futura de serie; configuración SERIES explícita. Mensajes obsoletos, errores de red y acceso directo a tema en preferencias corregidos.
- Vitest5.1.2 corrige avisos críticos de herramientas; quedan cuatro altos en árbol Prisma6. Guía docs/WEB_RELEASE.md y contexto actualizados.
- Integraciones Neon:6 core/scheduler y1 batch aprobadas; transporte simulado. Unitarias286 aprobadas en primera regresión. Resultado final de build y regresión en HANDOFF.

Cierre: build final Webpack/TypeScript aprobados,286 pruebas unitarias/mocks y7 integraciones DB separadas. Repetida integración scheduler/snooze con Vitest5 tras último ajuste. Fetch remoto confirmado0detrás/6delante; sin upstream/push. diff--check corregido.

## 2026-12-10 — UX y bienvenida
Preferencias con tarjetas, controles alineados y detalles progresivos; camote SVG animado en carga/bienvenida, retiro del hero permanente para elevar captura/lista y entradas suaves/escalonadas. Reduced-motion respetado. Sin cambios de negocio/esquema. QA de preferencias desktop/móvil390px, sin guardar ni activar permisos; fixture retirada.286 pruebas y TypeScript aprobados; Build Webpack aprobado, sin rutas QA; tipo generado residual retirado. Publicación autorizada por usuario mediante push a master y pipeline Vercel.

## 2026-12-11 — Orden y animaciones de pendientes
Orden permanente por createdAt descendente, sin prioridad/fecha que desplace nuevas al final. Creación con aparición suave arriba; completar confirma visualmente y contrae la fila, eliminar desliza y contrae tras éxito del servidor. Reduced-motion evita desplazamientos. Sin cambios de esquema ni recordatorios. Publicación solicitada por usuario.
Validación:287 pruebas unitarias/mocks aprobadas, TypeScript y build Webpack aprobados. Sin pruebas DB adicionales (sin cambios de persistencia).

## 2026-12-11 — Dropdown sobre tarjetas
Corregido apilamiento de Preferencias: la tarjeta cuyo selector está abierto se eleva sobre las demás, incluso durante su animación. Solo CSS; sin cambios de datos o lógica. Publicación solicitada por usuario.
Build final Webpack y TypeScript aprobados. No se repite suite de negocio: cambio exclusivamente CSS.

## 2026-12-11 — Guía para instalar en el celular
Subpágina pública /instalar con pasos Android/Chrome e iPhone/Safari, iconos explicativos y ayuda breve. Referencias oficiales Google/Apple consultadas; enlaces incluidos. Accesos desde landing (nav, sección y footer), cabecera de app y Preferencias. Ícono Apple reutiliza PNG existente. Sin app iOS nativa ni promesas de push/offline completo. QA desktop/móvil390px y anclas, sin desbordamiento horizontal; sin prueba de instalación física. Publicación autorizada.
Cierre: TypeScript/build aprobados; /instalar se genera estáticamente. Sin pruebas DB adicionales por ser contenido/enlaces. Sin nuevas dependencias.

## 2026-12-11 — Teclado móvil y dictado consecutivo
Captura usa VisualViewport (altura/offset/resize/scroll) para mantener el diálogo sobre el teclado, sin compensar dos veces Android cuando el layout ya se reduce. Foco solo al abrir; no reabre teclado al cambiar estado de voz. Sesiones de reconocimiento aisladas, limpieza de handlers/timers/abort, cierre de respaldo y watchdog de silencio; iOS usa una emisión por sesión. Texto reconocido se refleja en textarea en vivo, base capturada una vez y eventos viejos ignorados. Sin reglas semánticas nuevas ni audio almacenado. Pruebas con reconocimiento simulado y geometrías de viewport; iPhone físico/micrófono real no disponibles.
Cierre:299 pruebas unitarias/mocks aprobadas; TypeScript y build Webpack aprobados. Sin cambios DB ni pruebas con micrófono real. Fuentes técnicas: developer.mozilla.org/en-US/docs/Web/API/VisualViewport y /SpeechRecognition/continuous.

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

## Prioridad sugerida y selector visual
Solicitud explícita permite ampliar puntualmente prioridad: cobrar/cobros/factura/facturación sugierenHIGH; urgencia existente se conserva y negaciones/sin prisa/prioridad baja-media evitan la sugerencia. Captura texto/dictado comparten recommendPriority, servidor respeta prioridad explícita y no reinterpreta históricos.
PrioritySelect reutiliza PillSelect (iconOnly opcional, etiquetas/title y teclado): flechas abajo=Baja, raya=Media, flechas arriba=Alta. Disponible en captura, revisión múltiple, editor y tarjetas; PATCH solo prioridad desde tarjeta. Manual prevalece al editar texto. Dropdown táctil44px, redondeado, colores semánticos y opciones sin letras visibles. Clase priority-level-* evita colisión con estilos legacy priority-high que generaban fondo cuadrado; popup de tarjeta sin recorte y encima de vecinas. Se acota CSS review-pills a hijos para no pintar todos los spans internos.
Validación397 pruebas aprobadas,9DB omitidas, tipos previos aprobados. QA con datos ficticios: factura→Alta, manual Baja persiste tras editar texto, teclado seleccionaAlta y menú muestra tres íconos. Fixture retirado; compilación final se verifica al cierre. Sin cambios de DB, dependencias, scheduler ni controles de seguridad.
Cierre: build completo/TypeScript aprobados, sin ruta QA; publicación directa solicitada explícitamente.

## Editor de pendientes — rediseño UX/UI
TaskDialog ahora tiene título/organización, día+hora planeados juntos, fecha límite opcional independiente, avisos/repetición y notas/estimación visibles. Sin acordeones en este editor. Cabecera y acciones fuera de la zona de scroll; tipografía/espaciado/superficies e íconos coherentes, guardar/cancelar siempre accesibles. Confirmación de eliminación visible incluso en móvil. Editor existente no abre teclado al entrar; creación enfoca título tras showModal. Horas aproximadas/condición se muestran solo si existen; recurrenceText de referencia se conserva sin exponer un campo técnico duplicado.
RepeatControls admite inline sin cambiar su presentación en otros flujos; lenguaje Frecuencia/Empieza el/Repetir cada con unidades. Prioridad manual y categoría permanecen independientes. Aviso manual/OFF solo cambia a relativo si la anticipación está activa; apagar antes de guardar conserva la política previa. Mensaje útil cuando falta día para aviso. Sin cambios DB, parser, scheduler, dependencias ni seguridad.
Validación:397 pruebas aprobadas,9DB omitidas; TypeScript previo aprobado. QA ficticio: guardar sin cambios preserva fechas/horas/relación BEFORE/notas/estimación; quitar límite conserva plannedOn/plannedTime; creación con prioridadLOW manual, recurrenciaWEEKLY y anticipación5 produce payload correcto. Desktop y320/390px: cero acordeones, modal/body sin overflow horizontal y footer visible; se corrigió scroll de fieldset mediante wrapper propio. No pruebas físicas de teclado iOS/Android. Fixture/servidor retirados; build final/push se verifican al cierre. Publicación explícita autorizada por «termina y empuja a prod».
Cierre: build final Webpack y TypeScript aprobados, avisos de ambigüedad conservados, sin ruta QA. Publicación directa autorizada.

Corrección UX: menú de prioridad del TaskDialog se ancla al borde derecho del trigger y crece hacia dentro. QA con menú abierto en320/390/1280px: scrollWidth=clientWidth, scrollLeft0, menú dentro y sin overflow del documento. Solo CSS acotado al editor; fixture retirado.

## Mi mente — implementación local
Thought privado con captura durable, canvas orgánico y lista, filtros de importancia/categoría, archivo/edición/eliminación y conversión transaccional idempotente al core. Exportación y cascada incluidas. Migración aditiva202612280001_thoughts probada solo en PostgreSQL local. Sin IA/dependencias nuevas, sin commit/push/producción. Detalles y validación en docs/MI_MENTE.md.

Mi mente móvil: conservar cabecera y enlace Mis pendientes al abrir el teclado; respetar safe-area-inset-top. Cambio CSS local, sin publicación. Pendiente verificación física.

Mi mente — tres vistas: Lista con pills compactas; nueva vista Cerebro con núcleo, red esférica, rotación y zoom por gestos/rueda/botones; Canvas conservado. Sin dependencias ni migración adicional. Ver docs/MI_MENTE.md. QA320/390/escritorio con datos ficticios; pinch físico pendiente. Sin publicar.

PUBLICACIÓN AUTORIZADA: el usuario indicó «Me gusta, empuja Pro». Autoriza commit/push y despliegue de Mi mente completo (Canvas/Lista/Cerebro y arreglo de regreso móvil). Neon ya contiene202612280001_thoughts, finalizada y con checksum idéntico al SQL local; no se ejecutó migración productiva en esta publicación. Build Webpack/TypeScript aprobado y422 pruebas aprobadas/15 opt-in omitidas. Producción: https://encamotados.vercel.app; comprobar despliegue del nuevo HEAD tras push. No se extraen credenciales para consultar APIs.

Mi mente — historial de Actualizaciones implementado localmente: notas fechadas recientes primero, API privada paginada, idempotencia y exportación/cascada. Nueva migración aditiva202612280002_thought_updates aplicada solo en PostgreSQL local desechable. Sin commit/push ni Neon; requiere autorización específica antes de migrar/publicar. Detalles y límites: docs/MI_MENTE.md. QA temporal retirada.

PUBLICACIÓN DE ACTUALIZACIONES AUTORIZADA: usuario «Aplica la migración y empuja producción». Aplicada correctamente202612280002_thought_updates en Neon mediante db:deploy antes del push. Cambio aditivo, sin modificar pensamientos existentes. Build/TypeScript aprobados y439 pruebas aprobadas/9 opt-in omitidas. Se publica desde master; comprobar el nuevo HEAD en Vercel. No usar accesos QA ni extraer credenciales para verificar.

Actualizaciones — UX local: Enter envía solo con viewport>=701px, hover y puntero fino; Shift+Enter mantiene salto. En móvil Enter conserva salto y se envía con icono circular SendHorizontal44px, con etiqueta accesible y carga. Se ignoran composición IME y repetición de tecla; tras éxito se recupera foco desktop sin robarlo de otro campo. QA con fixture en memoria: Enter guardó1 nota y conservó foco; Shift+Enter agregó salto sin envío;390px Enter no envió y el icono guardó la segunda nota. Sin errores de consola.8 pruebas focalizadas aprobadas; fixture/rewrite/configuración temporal retirados. Sin migraciones, Neon ni publicación. Build Webpack y TypeScript aprobados, sin rutas QA.

Publicación UX autorizada: usuario «Publica, manda producción». Se publica envío con Enter solo en desktop, Shift+Enter/móvil con salto y botón circular de enviar. QA visual,8 pruebas focalizadas y build/TypeScript aprobados. Sin migración ni cambios en Neon. Verificar nuevo HEAD en Vercel tras push.

Configuración — rediseño autorizado y publicación directa solicitada. Nueva SettingsShell y settings.css de la ruta: cabecera, accesos Horario/Avisos/Cuenta, tarjetas con iconos/acentos, estado real del dispositivo, prueba de aviso visible, recordatorios agrupados, lista de dispositivos, exportación/instalación y zona de eliminación discreta. Feedback de errores de cuenta en su propia sección; horario sin cambios deshabilita Guardar. Personalización intacta. Sin APIs/modelos/dependencias/migraciones nuevas; handlers de carga, permisos y activación comprobados idénticos. QA con datos ficticios en1280/390/320px, claro/oscuro, formularios y zona horaria z-index80 sobre tarjetas; sin overflow ni errores de consola.431 pruebas aprobadas/17 DB opt-in omitidas; build Webpack/TypeScript aprobado, QA retirada. Se publica por «Empuja a prod directamente»; verificar nuevo HEAD en Vercel.

Mi mente — chat de actualizaciones autorizado para publicación directa («Actualiza todo esto, valida y empuja directo a producción»). Un único historial en globitos, reciente primero, composer fijo inferior con envío dentro del campo; sin formulario intercalado ni CTA de convertir compitiendo. Editar/archivar/convertir/eliminar pasan a Más opciones; confirmación de eliminación conservada. Campo general de captura oculto mientras está abierto el panel, sin borrar su borrador. Se preserva borrador de actualización al editar/cancelar o abrir/cancelar eliminación; Enter desktop, salto móvil e IME conservados. QA con35 notas ficticias paginadas,2 envíos, orden descendente y composer inmóvil al recorrer/cargar antiguos;320/390px, escritorio, oscuro y viewport reducido420px (simulación, no teléfono físico). Sin overflow ni errores de consola.431 pruebas aprobadas/17 integraciones DB opt-in omitidas; build/TypeScript aprobados sin fixtures QA. Sin migración, APIs, dependencias ni cambios en Neon. Se publica desde master; verificar HEAD en Vercel.
