# Roadmap

Estados: [x] implementado y validado localmente; [ ] pendiente; EN PROGRESO, BLOQUEADO y POSPUESTO se indican explícitamente. Ninguna fase completa todavía.

## Fase 1 — Fundamentos (EN PROGRESO)

- [x] Arquitectura, TypeScript estricto, diseño responsive claro/oscuro y landing honesta.
- [x] Modelo PostgreSQL, cliente Prisma y migración inicial generada.
- [x] Código de acceso Google/Auth.js, sesiones persistentes y autorización por propietario.
- [x] Código CRUD privado, captura rápida, estados, categorías, prioridades, fechas separadas y búsqueda local.
- [x] Preferencias de zona, exportación y eliminación en cascada implementadas.
- [x] Migración inicial aplicada en Neon (2026-12-04); consultas Prisma de los seis modelos exitosas.
- [ ] EN PROGRESO: reintentar y probar OAuth real tras corregir tabla Account faltante. Aceptación: acceso/registro/cierre de sesión con dos cuentas, ninguna puede leer o mutar datos de otra.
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
- [ ] Web Push y centro de notificaciones. Aceptación: revisar documentación oficial vigente de iOS/Android/Vercel, límites del scheduler y presupuesto; probar entregas duplicadas/expiradas y no garantizar puntualidad.
- [ ] Seguridad operativa, privacidad final, monitoreo sin datos sensibles y pruebas de integración de producción.

## Fase 5 — POSPUESTO

- [ ] WhatsApp/Telegram, voz, IA, correo, calendarios externos, apps nativas, widgets, geolocalización y Stripe.
- [ ] Entitlements centralizados cuando exista primer consumidor real; precios son hipótesis, no planes activos.

No hay funciones descartadas. Siguiente iteración: conectar entorno de desarrollo PostgreSQL/Google, ejecutar aceptación de Fase 1 y cerrar sus limitaciones antes de colaboración.


## Iteración 2 — Experiencia móvil

- [x] UI sin sidebar, chips de filtro y categorías precargadas recomendadas por reglas locales; pruebas de clasificación y preservación manual aprobadas.
- [x] Regla CSS explícita para popup centrado en escritorio/móvil, con altura limitada y scroll.
- [ ] Verificar visualmente popup centrado y responsive con sesión real; no se marca la UX validada solo por CSS.


- [x] Selectores pill compartidos e iconos según categoría implementados; teclado y valor de formulario contemplados.
- [x] Menú e iconos verificados aisladamente en navegador desktop/móvil; teclado, Escape y FormData correctos.
- [ ] Verificar selectores dentro del modal con sesión real.


