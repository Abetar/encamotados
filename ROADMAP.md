# Roadmap

Estados: [x] implementado y validado localmente; [ ] pendiente; EN PROGRESO, BLOQUEADO y POSPUESTO se indican explícitamente. Ninguna fase completa todavía.

## Fase 1 — Fundamentos (EN PROGRESO)

- [x] Arquitectura, TypeScript estricto, diseño responsive claro/oscuro y landing honesta.
- [x] Modelo PostgreSQL, cliente Prisma y migración inicial generada.
- [x] Código de acceso Google/Auth.js, sesiones persistentes y autorización por propietario.
- [x] Código CRUD privado, captura rápida, estados, categorías, prioridades, fechas separadas y búsqueda local.
- [x] Preferencias de zona, exportación y eliminación en cascada implementadas.
- [x] Migración inicial aplicada en Neon (2026-12-04); consultas Prisma de los seis modelos exitosas.
- [x] Git/GitHub, Vercel y Google OAuth en producción confirmados por el usuario el 2026-12-04.
- [ ] Completar matriz HTTP con dos cuentas: registro/acceso/logout e imposibilidad de leer o modificar datos ajenos. OAuth productivo confirmado no sustituye esta matriz.
- [ ] Verificar CRUD persistente, exportación y eliminación contra PostgreSQL. Aceptación: datos sobreviven recarga/reinicio, exportación no incluye tokens y eliminación invalida sesiones.
- [ ] Revisión de accesibilidad y responsive en dashboard autenticado con datos reales, paginación y cobertura de preferencias/cuenta.
- [ ] Completar centralización de todos los textos, revisar errores y SEO social con imagen propia.

## Fase 2 — Organización y colaboración

- [ ] Comportamientos de seis tipos, espacios, roles e invitaciones. Aceptación: matriz de permisos probada en servidor y ausencia de exposición entre espacios.
- [ ] Mis personas y contactos externos sin comunicaciones automáticas.
- [ ] Historial de actividad, asignaciones y búsqueda autorizada en servidor con paginación.

## Fase 3 — Diferenciadores

- [ ] Seguimiento persistente y recurrencia transaccional/idempotente.
- [ ] Motor modular de recordatorios, cuotas, reintentos, silencio y zonas/DST.
- [ ] Enlaces con tokens hasheados, permisos, revocación, expiración y protección de abuso.
- [ ] Modo Encamotado determinístico: dependencias, tiempo disponible, duraciones desconocidas; ninguna fecha cambia sin aprobación.

## Fase 4 — Experiencia cotidiana

- [ ] Calendario y plantillas configurables por jurisdicción, sin fechas legales universales.
- [ ] PWA, manifest, iconos, caché de recursos públicos y pantalla sin conexión; nunca afirmar sincronización inexistente.
- [ ] Web Push y centro de notificaciones. Aceptación: revisar documentación vigente de navegadores y Android/Vercel, límites del scheduler y presupuesto; probar entregas duplicadas/expiradas y no garantizar puntualidad.
- [ ] Seguridad operativa, privacidad final, monitoreo sin datos sensibles y pruebas de integración de producción.

## Fase 5 — POSPUESTO

- [ ] WhatsApp/Telegram, voz, IA, correo, calendarios externos, empaquetado Android reutilizando web, widgets, geolocalización y Stripe. iOS nativo fuera del objetivo móvil.
- [ ] Entitlements centralizados cuando exista primer consumidor real; precios son hipótesis, no planes activos.

Siguiente iteración: aceptación de captura y acciones con sesión y Android real; cerrar límites de Fase 1 antes de colaboración. Web primero; Android empaquetado después, sin segunda implementación de negocio. iOS nativo fuera del objetivo actual.


## Iteración 2 — Experiencia móvil

- [x] UI sin sidebar, chips de filtro y categorías precargadas recomendadas por reglas locales; pruebas de clasificación y preservación manual aprobadas.
- [x] Regla CSS explícita para popup centrado en escritorio/móvil, con altura limitada y scroll.
- [ ] Verificar visualmente popup centrado y responsive con sesión real; no se marca la UX validada solo por CSS.


- [x] Selectores pill compartidos e iconos según categoría implementados; teclado y valor de formulario contemplados.
- [x] Menú e iconos verificados aisladamente en navegador desktop/móvil; teclado, Escape y FormData correctos.
- [ ] Verificar selectores dentro del modal con sesión real.

## Iteración 3 — Simplicidad inteligente

- [x] Captura de un campo con título como único requisito, Enter/agregar y texto conservado.
- [x] Motor modular de fechas relativas/explícitas es-MX y categoría/prioridad; zona de cuenta validada en servidor.
- [x] Pills editables/descartables, precedencia de null/decisiones manuales y cero reinterpretación histórica.
- [x] Señales internas de recurrencia, horario, espera, compromiso, seguimiento y contexto; no activan tipos ni motores inexistentes.
- [x] Menú contextual desde icono: editar, mover hoy/mañana, cambiar/quitar fecha planeada, duplicar y eliminar con confirmación. Vencimiento se conserva al reprogramar.
- [x] Fechas y notas del editor mediante divulgación progresiva.
- [x] 73 pruebas aprobadas y prueba PostgreSQL en transacción revertida: persistencia, owner ajeno, movimiento, copia y cascada.
- [x] Revisión local aislada de captura/descartes/Enter, menú y modal/selector centrados en escritorio y390px.
- [ ] Aceptación completa con dos cuentas y Android Chrome físico; no confundir viewport con dispositivo.
- [ ] POSPUESTO: checklists simples con persistencia y autorización del padre. Criterio: agregar/completar/reabrir, progreso discreto y aislamiento, sin jerarquías.
- [ ] POSPUESTO: undo rápido con control de versión/concurrencia antes de habilitarlo.
- [ ] POSPUESTO: recurrencias, seguimientos y nuevos tipos hasta disponer de comportamiento completo y validado.



## Iteración 4 — Lenguaje cotidiano y horarios

- [x] Creación rápida y detallada comparten interpretación; edición histórica preservada.
- [x] Variantes coloquiales de días y relativos, suscripciones y horas en palabras/formato24h con ambigüedad explícita.
- [x] 112 pruebas, TypeScript y QA aislada de editor con Netflix mañana y antes de las seis de la tarde.
- [x] Persistencia de horarios e intención antes de/a las (iteración 6); resolución am/pm/DST sigue pendiente.
- [ ] Motor de recordatorios y Web Push opt-in con scheduler servidor; no simular con temporizadores de página.


## Iteración 5 — Personalidad y movimiento

- [x] Entradas de burbujas, modal y menús; pill activa deslizante y vacíos por contexto, sin dependencias.
- [x] Reduced-motion definido; escritura real necesaria antes de mostrar un pendiente nuevo.
- [ ] Validar percepción en Android físico, reducir movimiento y captura con filtros activos.


## Iteración 6 — Captura conversacional y voz

- [x] Cerrar validación pendiente de animaciones y compilación anterior.
- [x] Motor compartido texto/voz; candidatos múltiples, fechas compartidas por grupo, correcciones y negaciones soportadas.
- [x] Revisión obligatoria múltiple/dictado; edición, descarte y reintento sin perder candidatos.
- [x] Reconocimiento de navegador es-MX, parciales, detener/cancelar, límite aproximado 60s y teclado alternativo.
- [x] Persistir horas, zona, AT/BEFORE e intención condicional/recurrencia, sin activar avisos.
- [x] Lotes atómicos privados e idempotentes, validación y pruebas reales PostgreSQL con rollback.
- [x] QA de dictado simulado, revisión/edición/descarte y confirmación.
- [ ] Micrófono/permisos reales, Chrome Android físico y aceptación HTTP con dos cuentas.
- [ ] Resolver am/pm/DST y construir scheduler/Push antes de activar recordatorios; recurrencias sin ejecución.

- [x] Diagnosticar rechazo Chrome localhost: Permissions-Policy bloqueaba micrófono. Corregido a microphone=(self). Falta aceptación con voz real tras reiniciar y recargar.


- [x] Corregir dictado enumerado real: facturación y proveedores separados; limpiar conectores y distinguir máximo como límite/cantidad.
- [x] Reconocer infinitivos en introducciones claras y avisar sobre fragmentos separados no interpretables; vista previa por candidatos.
- [ ] Repetir frase real con micrófono y confirmar dos candidatos, categoría, destinatario y fechas; ampliar reglas según fallos observados.
- [x] Reproducir y corregir segundo dictado real: prefijo para el siguiente lunes + mandar, dos candidatos independientes; controles de complementos y variantes temporales.

## Iteración 7 — Interpretación y captura accesible

- [x] Evaluar documentación primaria de librerías gratuitas; decisión modular local documentada, sin instalar modelos/servicios.
- [x] Separar normalización/introducciones, segmentación con offsets y resolución por tarea; nuevos conectores y ámbitos temporales.
- [x] Caso así como también, corpus de 33 casos de 1–4 tareas y controles de objetos/finalidad/citas, negaciones/correcciones y horas independientes.
- [x] Avisar sobre cantidad declarada distinta; agregar faltantes manuales en revisión sin permitir títulos vacíos.
- [x] Desktop sticky y móvil + flotante con captura inferior; borrador único, teclado/foco y reduced-motion.
- [x] QA con Dashboard real, 36 filas ficticias, escritorio y viewport 390x844; sin escrituras ni micrófono. Fixture retirada.
- [ ] Aceptar en Android real con teclado virtual y micrófono, 2–4 tareas y fallos de red; matriz HTTP de dos cuentas.
- [ ] Ampliar corpus y medir precisión de candidatos/campos frente a alternativas antes de introducir nueva librería o servicio.

- [x] Reproducir y corregir dictado de tres acciones sin conjunción entre las dos primeras; conservar cadenas de infinitivos y marcar corte inferido.
- [x] Horas aproximadas conservadas en timing JSON y etiquetas de revisión/lista; validación y lectura PostgreSQL probadas con rollback.
- [ ] Repetir dictado Carlos/Ulises/despensa con voz real en localhost y confirmar tres candidatos, 15:00/19:00 aprox. y despensa sin hora. Revisar diálogo tras recarga; QA interactiva de este ajuste no confirmada.

## Decisión vigente — Dictado beta (2026-12-05)

- [x] Mini badge Beta junto al micrófono y explicación de que se sigue mejorando la interpretación de pendientes.
- [x] Documento compacto CONTINUAR_CHAT.txt para continuar en otro chat.
- POSPUESTO por el usuario: más mejoras del motor; sin integración de IA local o remota. La evaluación previa no autoriza implementarla.
- LIMITACIÓN ABIERTA: tres tareas con «hoy a las 9 de la noche ... a finales de mes alrededor del 30 de diciembre tengo que generar una factura ... y para mañana actualizar web» aún mezclan las dos primeras. No prometer comprensión general.

## Etapa core/Android solicitada 2026-12-05
- [x] Bloque 1: repositorio/modelo revisados, infraestructura y costos documentados en docs/CORE_ANDROID.md.
- [ ] Bloques 2–6: motor, push, recurrencia/seguimiento, PWA, aceptación. Configuración externa pendiente por instrucción del usuario.

## Estado vigente — web, 2026-12-10
- [x] Integrar scheduler externo: leases/CAS, horizonte7d, callback id/version, backoff y reconciliación tras guardado.
- [x] Mantener envío HTTP fuera de transacciones, ventanas24/72h y políticas recurrentes.
- [x] Separar snooze ONCE de cambios SERIES sin nueva migración.
- [x] Pruebas core/scheduler reales6, batch1; Vitest5 corrige avisos críticos de herramientas.
- [ ] Configuración externa y aceptación real QStash/Web Push/PWA/OAuth según docs/WEB_RELEASE.md.
- [ ] Resolver cuatro avisos altos Prisma6 antes de cierre de seguridad comercial; privacidad definitiva y plan de lanzamiento.
- [ ] Autorizar push/despliegue tras aceptación. Android/TWA excluido de esta etapa; las listas históricas no autorizan ampliar alcance.

- [x] UX preferencias, bienvenida camote y entradas animadas; QA desktop/móvil y build/286pruebas aprobados. Publicación UX autorizada2026-12-10.

- [x] Nuevos pendientes primero y animaciones de creación/finalización/eliminación con reduced-motion (2026-12-11).

- [x] Guía pública PWA Android/iPhone enlazada en landing, app y Preferencias; QA responsive y fuentes oficiales (2026-12-11).

- [x] Compensación de teclado por VisualViewport y sesiones aisladas para dictado consecutivo; pruebas simuladas.
- [ ] Aceptación física iPhone: Safari/PWA, abrir/escribir/cerrar/reabrir y dos dictados con guardado entre ambos.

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

## Mi mente — local, publicación pendiente
- [x] Captura independiente, canvas/lista accesible, filtros y detalle; conversión atómica, exportación y aislamiento. Ver docs/MI_MENTE.md.
- [ ] Aceptación en dispositivos físicos y autorización explícita para migración productiva/despliegue. No publicar por autorizaciones de iteraciones previas.

Mi mente móvil: conservar cabecera y enlace Mis pendientes al abrir el teclado; respetar safe-area-inset-top. Cambio CSS local, sin publicación. Pendiente verificación física.

Mi mente — tres vistas: Lista con pills compactas; nueva vista Cerebro con núcleo, red esférica, rotación y zoom por gestos/rueda/botones; Canvas conservado. Sin dependencias ni migración adicional. Ver docs/MI_MENTE.md. QA320/390/escritorio con datos ficticios; pinch físico pendiente. Sin publicar.

PUBLICACIÓN AUTORIZADA: el usuario indicó «Me gusta, empuja Pro». Autoriza commit/push y despliegue de Mi mente completo (Canvas/Lista/Cerebro y arreglo de regreso móvil). Neon ya contiene202612280001_thoughts, finalizada y con checksum idéntico al SQL local; no se ejecutó migración productiva en esta publicación. Build Webpack/TypeScript aprobado y422 pruebas aprobadas/15 opt-in omitidas. Producción: https://encamotados.vercel.app; comprobar despliegue del nuevo HEAD tras push. No se extraen credenciales para consultar APIs.

Mi mente — historial de Actualizaciones implementado localmente: notas fechadas recientes primero, API privada paginada, idempotencia y exportación/cascada. Nueva migración aditiva202612280002_thought_updates aplicada solo en PostgreSQL local desechable. Sin commit/push ni Neon; requiere autorización específica antes de migrar/publicar. Detalles y límites: docs/MI_MENTE.md. QA temporal retirada.

PUBLICACIÓN DE ACTUALIZACIONES AUTORIZADA: usuario «Aplica la migración y empuja producción». Aplicada correctamente202612280002_thought_updates en Neon mediante db:deploy antes del push. Cambio aditivo, sin modificar pensamientos existentes. Build/TypeScript aprobados y439 pruebas aprobadas/9 opt-in omitidas. Se publica desde master; comprobar el nuevo HEAD en Vercel. No usar accesos QA ni extraer credenciales para verificar.

Actualizaciones — UX local: Enter envía solo con viewport>=701px, hover y puntero fino; Shift+Enter mantiene salto. En móvil Enter conserva salto y se envía con icono circular SendHorizontal44px, con etiqueta accesible y carga. Se ignoran composición IME y repetición de tecla; tras éxito se recupera foco desktop sin robarlo de otro campo. QA con fixture en memoria: Enter guardó1 nota y conservó foco; Shift+Enter agregó salto sin envío;390px Enter no envió y el icono guardó la segunda nota. Sin errores de consola.8 pruebas focalizadas aprobadas; fixture/rewrite/configuración temporal retirados. Sin migraciones, Neon ni publicación. Build Webpack y TypeScript aprobados, sin rutas QA.

Publicación UX autorizada: usuario «Publica, manda producción». Se publica envío con Enter solo en desktop, Shift+Enter/móvil con salto y botón circular de enviar. QA visual,8 pruebas focalizadas y build/TypeScript aprobados. Sin migración ni cambios en Neon. Verificar nuevo HEAD en Vercel tras push.

Configuración — rediseño autorizado y publicación directa solicitada. Nueva SettingsShell y settings.css de la ruta: cabecera, accesos Horario/Avisos/Cuenta, tarjetas con iconos/acentos, estado real del dispositivo, prueba de aviso visible, recordatorios agrupados, lista de dispositivos, exportación/instalación y zona de eliminación discreta. Feedback de errores de cuenta en su propia sección; horario sin cambios deshabilita Guardar. Personalización intacta. Sin APIs/modelos/dependencias/migraciones nuevas; handlers de carga, permisos y activación comprobados idénticos. QA con datos ficticios en1280/390/320px, claro/oscuro, formularios y zona horaria z-index80 sobre tarjetas; sin overflow ni errores de consola.431 pruebas aprobadas/17 DB opt-in omitidas; build Webpack/TypeScript aprobado, QA retirada. Se publica por «Empuja a prod directamente»; verificar nuevo HEAD en Vercel.

Mi mente — chat de actualizaciones autorizado para publicación directa («Actualiza todo esto, valida y empuja directo a producción»). Un único historial en globitos, reciente primero, composer fijo inferior con envío dentro del campo; sin formulario intercalado ni CTA de convertir compitiendo. Editar/archivar/convertir/eliminar pasan a Más opciones; confirmación de eliminación conservada. Campo general de captura oculto mientras está abierto el panel, sin borrar su borrador. Se preserva borrador de actualización al editar/cancelar o abrir/cancelar eliminación; Enter desktop, salto móvil e IME conservados. QA con35 notas ficticias paginadas,2 envíos, orden descendente y composer inmóvil al recorrer/cargar antiguos;320/390px, escritorio, oscuro y viewport reducido420px (simulación, no teléfono físico). Sin overflow ni errores de consola.431 pruebas aprobadas/17 integraciones DB opt-in omitidas; build/TypeScript aprobados sin fixtures QA. Sin migración, APIs, dependencias ni cambios en Neon. Se publica desde master; verificar HEAD en Vercel.
