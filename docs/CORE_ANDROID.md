# Core y Android — estado de ejecución

## Bloque 1: revisión y decisiones (2026-12-05)
Repositorio existente revisado, cambios previos conservados. Dictado Beta y parser congelado; sin IA. Se implementará Reminder independiente, recibos por dispositivo/version y preferencias por cuenta; recurrencias progresivas y seguimiento sobre la misma tarea. No se usarán temporizadores del navegador para ejecutar recordatorios.

El usuario indicó no conocer plan/URL productivos y dejar configuración pendiente. No se activa scheduler, compra, despliegue ni servicio externo. VAPID/ejecutor/dominio deberán configurarse antes de validar push extremo a extremo.

Evaluación oficial a esta fecha:
- Vercel Cron legacy: Hobby diario ±59 minutos; Pro/Enterprise por minuto. Invoca Functions y consume su cuota. https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing
- Vercel Schedules (beta): Hobby cada 15 minutos, jitter 15 minutos, 500 creaciones dinámicas y 5000 ejecuciones por periodo; Pro cada minuto, jitter 1–15 minutos. El plan del proyecto no está confirmado. https://vercel.com/docs/schedules/limits
- QStash Free: 1000 entregas/día; los reintentos también cuentan. Un tick cada 2 minutos consume 720/día antes de reintentos; cada 5 minutos 288/día. Pay-as-you-go publicado 1 USD/100k mensajes, no activado. No se ha confirmado elegibilidad contractual para operación comercial; revisar condiciones de cuenta antes de lanzar. https://upstash.com/pricing/qstash y https://upstash.com/docs/qstash/features/schedules
Ningún proveedor garantiza visualización puntual en Android. La implementación recibe ticks autenticados de un proveedor intercambiable. La frecuencia acordada debe equilibrar retraso aceptable y Neon: invocar cada 5 minutos supone 288 activaciones de DB/día y puede impedir autosuspensión; no se afirma que el servicio permanezca gratis en producción. Preferir Schedules/eventos de una sola ejecución si se habilitan y se evalúa la cuota.

## Política inicial
Automáticos desactivados hasta elección del usuario; anticipación 30 min, hora sin horario 09:00, silencio 22:00–08:00 y contenido privado oculto. Horas ambiguas/aproximadas no se convierten en avisos exactos automáticos. DST ambiguo/inexistente requiere corregir horario. Reintentos limitados y catch-up acotado; nunca enviar años de avisos vencidos al reabrir.

## Pendiente de validación externa
Plan/URL HTTPS, claves VAPID de entorno, ejecutor activo, suscripción real consentida y dispositivo Android físico. No declarar la etapa operativamente cerrada hasta verificar estos puntos.

## Bloque 2: motor persistente
Implementado `Reminder` separado de `Task.timing`, instante UTC calculado en zona IANA mediante Temporal, decisiones AUTO/OFF/manual, anticipación, silencio, DST y catch-up máximo 60 minutos. Completar/reabrir/editar usa bloqueo de fila con propietario; eliminar usa cascada. El cron recibe Bearer de 32+ caracteres y requiere activación explícita. Reclama como máximo 20 avisos con SKIP LOCKED, lease 90s y versión; hasta tres intentos, espera exponencial. No escanea todas las tareas: refresco de preferencias por propietario con cursor y lotes de 20. Índices para cola/leases y retención limitada diaria: recibos push/avisos terminales 30 días; recibos de captura 90 días. Después de 90 días una captura repetida con el mismo UUID deja de tener garantía de replay.

Pruebas: planificación, preferencias, silencio, DST, pasado/ambiguo, SSRF; PostgreSQL real con rollback para programación, cancelación y reapertura. Archivos: automation, schedule-time, reminder-plan, task-service, reminder-worker; migración aditiva `202612050001_core` aplicada a Neon. Sin cambios destructivos. El cliente Prisma ahora se genera en src/generated/prisma (ignorado) para separar la DLL del servidor anterior; ejecutar db:generate en cada instalación/build.

Costo: escrituras al cambiar programación, lectura indexada por tick, sin polling cliente. Una cola constante puede impedir autosuspensión de Neon. No hay ejecutor contratado/activado.

## Bloque 3: Web Push
Implementados VAPID con web-push, registro máximo cinco dispositivos, renovación explícita al activar, revocación por cuenta, baja 404/410 y revocación local al salir. Los endpoints se restringen a proveedores HTTPS conocidos para reducir SSRF. Solo viaja un recibo opaco cifrado; el SW valida sesión actual, propietario, versión, estado y vigencia antes de mostrar contenido. Preferencia de pantalla bloqueada oculta el título por defecto. Clic abre el pendiente/seguimiento. No hay acciones rápidas de SO sin soporte fiable.

`PushDelivery.acceptedAt` significa aceptado por servicio; `shownAt` es reporte del navegador tras showNotification, no lectura por la persona. Entrega al menos una vez: un fallo después de enviar y antes de confirmar en DB puede reenviar. Topic y tag por versión reducen duplicados visibles, no garantizan exactamente una entrega. El recibo se confirma antes de enviar para evitar carreras de validación rápida del SW. Se vuelve a comprobar tarea/versión al mostrar; al cerrar sesión se cierran notificaciones existentes. Si no hay sesión o red, el mensaje se descarta de forma segura.

Pruebas con mocks de rutas/SW: cuenta actual, mensajes antiguos/cancelados, contenido oculto, permiso interno y revocación propia. Pruebas DB con transporte simulado: reintentos, 410 y recibos. **Entrega real sin validar** hasta configurar VAPID + ejecutor y consentir en navegador real. No activar claves automáticamente. Comando preparado `npm run push:keys`, no ejecutado; escribe .env sin imprimir credenciales. El protocolo Web Push no tiene tarifa propia; conserva costos de Functions/DB/tráfico del alojamiento.

## Bloque 4: recurrencias y seguimiento
Implementadas diaria/semanal/mensual/anual e intervalos 1–365, ancla civil y ocurrencia única por serie/día. Al completar se genera solo la siguiente fecha estrictamente posterior a hoy y a la ocurrencia actual; no hay acumulación de cientos de atrasos. Mes corto usa último día y recupera el ancla 29–31; bisiesto recupera 29 febrero. Un pendiente atrasado permanece hasta que el usuario lo resuelva. Cambiar la serie modifica el futuro; conservar historial. Quitar repetición deja actual, borrar actual abierto detiene la serie; borrar histórico no. Reabrir histórico no borra la siguiente ocurrencia ya existente; la clave única impide duplicarla al completar de nuevo. Aviso manual pertenece a esa ocurrencia; las siguientes usan preferencias generales.

Seguimiento usa followUpOn y Reminder FOLLOW_UP sobre la misma tarea: mañana/tres días/semana/fecha, resuelto, todavía no, quitar. No comprueba depósitos/correos. Hora de seguimiento: preferida de cuenta, sin anticipación de vencimiento. Expresión compatible de recurrencia solo es sugerencia que el usuario activa; reglas del parser congeladas.

Pruebas: meses, bisiesto, intervalos, omisión; DB confirma una próxima ocurrencia, idempotencia al completar, cancelación futura y seguimiento removible. Incremento de almacenamiento proporcional al historial realmente completado, no a horizonte futuro.

## Actualización 2026-12-10
Estado vigente y operación: consultar WEB_RELEASE.md. Web es la prioridad; Android fuera de alcance. Scheduler conectado con callback dedicado y respaldo por configurar. Recuperación actual TASK24h/FOLLOW_UP72h (reemplaza catch-up60min histórico); ONCE distingue snooze temporal de política recurrente. Validación actual y seguridad en PROJECT_CONTEXT.md.
