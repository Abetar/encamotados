# Web: operación y aceptación — 2026-12-10

## Estado comprobado
Scheduler externo conectado y desactivado por defecto. PostgreSQL es la fuente de verdad; QStash solo despierta un id/version. No se contrató, activó ni desplegó un proveedor. El entorno local tiene OAuth/DB, pero faltan VAPID, CRON_SECRET, QSTASH_TOKEN, QSTASH_CALLBACK_SECRET, SCHEDULER_APP_URL y flags de ejecución. No publicar como notificaciones operativas hasta verificar entrega real.

## Arquitectura y recuperación
- Mutaciones persistidas registran `after`: trabajo best-effort, no condiciona el guardado al proveedor. Un fallo/interrupción deja la fila en DB para reconciliar. Preferencias/zona conservan `ScheduleRefresh`, procesado por cuenta y cursor.
- `reminder-scheduler.ts`: máximo diez filas por lote, lease atómico 60s con SKIP LOCKED; confirmación CAS por id/propietario/version/lease. HTTP fuera de transacciones. Horizonte siete días menos un minuto. Se cancelan mensajes registrados que fueron reemplazados o quedaron terminales.
- No publica futuros avisos para cuentas sin dispositivos registrados. Al registrar un dispositivo se reconcilia de nuevo; evita gastar cuota por avisos que no pueden mostrarse.
- Backoff persistido: 5 minutos para errores; 60 para 429. Respaldo determina cuándo se vuelve a intentar, sin bucles de red ni polling cliente. Máximo 20s entre iteraciones; cada solicitud tiene timeout 5s. Lotes pendientes se recuperan posteriormente.
- Callback POST `/api/internal/reminders/wake`: Bearer **QSTASH_CALLBACK_SECRET dedicado**, separado de CRON_SECRET, JSON estricto, verifica id/version/estado y ejecuta solo esa tarea. Obsoleto/eliminado → 204. Secreto enviado al proveedor exclusivamente para reenviarlo por TLS. No reutiliza credenciales OAuth. Firma JWT sería alternativa futura, no está implementada ni requerida además del secreto.
- Respaldo GET/POST `/api/internal/reminders`: Bearer CRON_SECRET, runner/push configurados; worker, refresco y reconciliación. Propuesta: un schedule QStash `*/30 * * * *`, configurado por operador después de aceptar cuotas. No se creó automáticamente ni existe un vercel.json que active gasto.
- Ventana normal 15min; recuperación TASK24h/FOLLOW_UP72h desde dueAt original. TTL push ≤3600s y vigencia restante. Silencio difiere ejecución sin extender esa vigencia. No se convierten atrasos viejos en avisos nuevos.
- Caída después de aceptar QStash y antes de guardar messageId puede dejar mensaje huérfano. Dedup del proveedor dura diez minutos, no garantiza exactamente una vez. Versiones, leases, recibos y validación al mostrar previenen trabajo obsoleto. No se cancela ciegamente un id devuelto tras perder lease: podría pertenecer a la ejecución actual por deduplicación.
- Borrar tarea/cuenta elimina metadatos en cascada: mensajes externos ya publicados pueden consumir un callback hasta su vencimiento (≤7d), pero no encuentran datos ni muestran contenido. No se retiene información privada para cancelarlos.
- Recurrencias conservan políticas manuales/OFF. `reminderScope=ONCE` guarda referencia de la política en el JSON de la serie, sin migración. Posponer diez minutos afecta solo la ocurrencia. La opción explícita de aplicar a siguientes repeticiones modifica la política futura.

## Configurar después de aprobar el entorno
1. Confirmar dominio HTTPS definitivo, plan de Vercel y presupuesto/cupos; `NEXTAUTH_URL` y callback Google deben coincidir con el dominio. No usar dominios de preview para suscripciones definitivas.
2. Generar una sola vez `npm run push:keys` y `npm run scheduler:secret` en entorno privado; comandos guardan .env sin imprimir claves. No ejecutados en esta iteración. Completar VAPID_SUBJECT con contacto real.
3. Cargar variables en Vercel por su gestor de secretos. Solo NEXT_PUBLIC_VAPID_PUBLIC_KEY es pública. Conservar claves entre despliegues; no compartir .env.
4. Completar QSTASH_TOKEN, QSTASH_URL oficial, SCHEDULER_APP_URL (solo origen HTTPS), QSTASH_CALLBACK_SECRET distinto de CRON_SECRET. Flags REMINDER_RUNNER_ENABLED y EXTERNAL_SCHEDULER_ENABLED=true solo al estar listo.
5. Registrar respaldo de 30min con destino interno general, Authorization Bearer CRON_SECRET y dos reintentos. Mensajes puntuales usan automáticamente el callback dedicado. Proteger previews; ajustar protección de despliegue si bloquea callbacks, sin exponer endpoints sin autenticación.
6. Ejecutar migraciones de despliegue existentes si corresponde; no reset. Cuatro migraciones ya aplicadas según contexto y DB de integración compatible. Esta iteración no agrega ni aplica migraciones.
7. Desplegar únicamente con autorización. Verificar maxDuration=120 en endpoints internos y presupuesto de `after` del proyecto; en runtimes con menor límite, puede interrumpirse y recuperarse por respaldo. Medir antes de reducir frecuencia.

## Costos estimados, no medidos
Fuentes consultadas 2026-12-10: [QStash precios](https://upstash.com/pricing/qstash), [publish/dedup/reintentos](https://upstash.com/docs/qstash/api-reference/messages/publish-a-message), [Neon precios](https://neon.com/pricing), [Vercel términos](https://vercel.com/legal/terms), [Upstash términos](https://upstash.com/trust/terms).

QStash Free: 1000 intentos de entrega/día, retraso7d, diez schedules activos. Cada retry cuenta; uno inicial+dos retries son hasta tres. Deduplicación devuelve el messageId anterior durante diez minutos. PAYG publicado1USD/100000 mensajes, no activado. No confundir un mensaje puntual con un schedule periódico. Revisar las condiciones de la cuenta antes de uso comercial; no se afirma elegibilidad contractual por existir cuota gratis.

Modelo: 3 avisos por usuario/día +48 entregas de respaldo. Incluye TASK/FOLLOW_UP; excluye reprogramaciones, pruebas, huérfanos y cambios de hora.

| Usuarios | Intentos normales/día | Con dos retries en todos | Free |
|---|---:|---:|---|
| 10 | 78 | 234 | Dentro del cupo teórico |
| 100 | 348 | 1044 | Puede exceder en incidentes |
| 300 | 948 | 2844 | Sin margen útil |

Neon Free publicado:100CUh/proyecto/mes,1GB y5GB egreso, suspensión tras5min inactivo. A0.25CU, respaldo aislado48/día ×5min ×30d ≈30CUh/mes, **no medición**. Actividad uniforme cada5min puede llegar a180CUh/mes a0.25CU; eventos se solapan y tamaños pueden subir. Otros proyectos tienen consumos propios. Reducir despertares exige respaldo menos frecuente a costa de recuperación más lenta; no se promete0cómputo cuando no hay usuarios conectados.

Costos fijos adicionales activados:0MXN. No garantía de producción gratuita. Vercel Hobby está limitado por sus términos a uso personal/no comercial; el plan real no se confirmó. Un lanzamiento comercial podría necesitar plan autorizado. Functions, egreso y almacenamiento también consumen cuotas. Sin costos de IA.

## Auditoría web
| Área | Estado |
|---|---|
| CRUD, categorías, captura individual/múltiple | Implementados; suite y batch DB verificadas |
| Voz/semántica | Beta y revisión obligatoria; reglas conservadas, fallos conocidos no ocultados |
| Fechas, horarios, recurrencia, seguimiento | Implementados; Temporal/DST y DB verificados |
| Programación externa | Código y DB con transporte simulado; activación/E2E pendientes |
| Push/multidispositivo | Propietario, versión, revocación y expiración implementados; falta entrega real |
| UX | Sin sidebar; desktop sticky, móvil FAB/diálogo, pills; corregidos mensajes obsoletos y snooze de serie |
| PWA | Manifest/iconos/SW, instalación discreta, actualización opt-in y fallback offline estático; sin sincronización offline |
| Seguridad | Origen/sesión/cuota/JSON estricto, consultas propias; callback dedicado; exportación sin secretos y cascadas DB |
| Rendimiento | Cola indexada/bounded, sin polling cliente. Lista aún carga todas las tareas propias: paginación de servidor pendiente para volumen alto; no truncar silenciosamente datos |
| Lanzamiento | Aviso de privacidad provisional: faltan datos reales del responsable/contacto. No inventarlos |

Vitest actualizado de3 a5.1.2 (Node≥22.12 compatible), elimina avisos críticos de tinypool/mocker. Quedan cuatro avisos altos del árbol Prisma6/config/effect/deepmerge; npm propone Prisma7, cambio mayor no aplicado. CLI/config no recibe entradas HTTP del producto; esto reduce superficie, no elimina avisos. No ejecutar servidores de pruebas públicos. Resolver actualización de Prisma con migración compatible y regresiones antes de cierre de seguridad comercial; no aplicar `audit fix --force`.

## Checklist de aceptación y publicación
- [ ] Variables y plan confirmados; límites/cuotas y respaldo configurados sin cargos automáticos no autorizados.
- [ ] HTTPS: Google login, sesión persistida y logout en navegador e instalación PWA.
- [ ] Dos cuentas: id ajeno en tareas, dispositivos, mensajes y exportación no revela ni modifica datos; eliminación solo de cuenta de prueba.
- [ ] Activar avisos por clic; rechazo no insiste, CRUD sigue funcionando. Dos dispositivos; revocar uno, salir/cambiar de cuenta y comprobar que no recibe contenido anterior.
- [ ] Aviso real con app cerrada y pantalla bloqueada: revisar contenido oculto/visible, clic correcto, horario y demora real. Distinguir acceptedAt de shownAt; ninguno demuestra lectura humana.
- [ ] Modificar/completar/eliminar antes de aviso, callback antiguo y retry duplicado no muestran aviso viejo. Apagar runner y recuperarlo dentro/fuera de24/72h.
- [ ] Recurrencia31/29feb, OFF/manual, cambio futuro y posponer solo una ocurrencia; seguimiento mañana/todavía no/resuelto.
- [ ] Captura móvil con teclado físico/virtual, FAB, Escape/foco, claro/oscuro, borrador ante red caída; dictado beta en dispositivo propio.
- [ ] Instalar PWA, modo standalone, offline sin datos privados cacheados, actualización con borrador sin recarga involuntaria.
- [ ] Revisar privacidad definitiva y avisos Prisma; pruebas/build finales aprobados; autorizar push/despliegue.

No se verificó Android físico, micrófono real, OAuth productivo ni entrega real QStash/Web Push en esta iteración. Pruebas con mocks o viewport no sustituyen esos pasos. Android/TWA/Google Play permanecen fuera del alcance actual.

## Resultado de verificaciones
286 pruebas unitarias/mocks aprobadas;7 integraciones PostgreSQL separadas aprobadas (6core/scheduler+1batch), scheduler/snooze repetido con Vitest5 tras último ajuste. TypeScript y build final Webpack aprobados. Sin rutas QA, sin cambios de esquema. diff--check aprobado. Fetch remoto0detrás/6delante; sin upstream ni publicación.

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