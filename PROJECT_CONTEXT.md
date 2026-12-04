# ENCAMOTADOS.COM — Contexto del proyecto

## Información general y estado real

Actualización: 2026-12-04 (America/Mexico_City). Fase 1, iteración 1; corrección de configuración de base. Objetivo: organizar y cerrar pendientes personales y laborales; «Porque la vida no se organiza en sprints». Público inicial mexicano: profesionistas, freelancers, emprendedores, parejas, familias, estudiantes y pequeños equipos. Menos cosas en la cabeza, más cosas resueltas, sin metodología obligatoria ni productividad competitiva.

Visión diferenciadora: tipos de pendientes con comportamientos propios, organización por personas, compromisos persistentes, invitados sin registro, planificación según disponibilidad, recordatorios configurables y plantillas cotidianas mexicanas. Esos diferenciadores están en roadmap, no implementados en esta iteración.

Alcance implementado en código: landing comercial con ejemplos explícitamente ilustrativos, acceso/registro Google, logout, sesiones de base, dashboard privado, CRUD de tareas, captura rápida, estados/prioridades/categorías, búsqueda y filtros locales, fechas civiles independientes, zona horaria, exportación y eliminación. Diseño responsive claro/oscuro, navegación por teclado, estados vacíos, loading/error.

Validado: cliente Prisma generado, SQL inicial generado, esquema validado con URLs ficticias, TypeScript sin errores, build de producción con Webpack exitoso, 15 pruebas de dominio/autorización. Navegador: landing renderizada y observada en claro/oscuro; servidor respondió 200 a / y /acceso. Neon ya está configurado: migración inicial aplicada el 2026-12-04 y seis modelos consultados mediante Prisma sin errores. DATABASE_URL con pooler y DIRECT_URL directa apuntan al mismo host/base (verificado sin mostrar secretos). El usuario alcanzó el callback de Google; el acceso completo, persistencia CRUD y cascadas reales todavía NO están verificados. No afirmar Fase 1 terminada. No existen usuarios o tareas de demostración en base.

Limitaciones: sin paginación (se cargan todos los pendientes del usuario); dashboard autenticado y móvil pendientes de revisión visual con datos reales; centralización de textos parcial; sin auditoría de actividades, espacios, contactos ni notificaciones; aviso legal provisional. Errores conocidos de producto: ninguno confirmado con servicios reales, que aún deben conectarse. Turbopack falló al crear junction de Prisma en Windows: scripts usan Webpack. No Git inicializado, no commits/push/despliegue.

## Stack y decisiones

Versiones instaladas: Next.js 16.5.0, React/React DOM 19.3.1, TypeScript 5.9.3, Tailwind/PostCSS 4.3.5, Prisma/client 6.19.3, next-auth 4.24.15, adaptador @next-auth/prisma-adapter 1.0.7, Zod 4.6.7, Lucide React 0.468.0, Vitest 3.2.7; Node local 22.16.0. package-lock.json fija el árbol reproducible.

Se elige la rama estable de Auth.js/next-auth 4 con proveedor Google, sin contraseñas propias ni versión beta. Prisma 6 evita una migración inicial innecesaria al driver/config de Prisma 7. PostgreSQL preparado para Neon: URL agrupada para aplicación y directa para migraciones. Neon conectado por el usuario y validado el 2026-12-04; sin despliegue ni contratación de Vercel. Webpack funciona en este entorno Windows; no cambiar stack por el fallo de Turbopack.

## Arquitectura y flujo

- App Router: páginas públicas estáticas; /acceso y /app dinámicas. Componentes servidor autentican y consultan datos; componentes cliente manejan formularios y filtros.
- src/lib/tasks.ts: validación Zod, fecha local por zona y selección/orden de tareas. Sin acceso a red o UI.
- src/lib/db.ts: singleton Prisma solo servidor, sin logs de consultas ni secretos.
- src/lib/auth.ts: adaptador Prisma y sesiones de base. Primer Google login crea usuario, recuperación delegada al proveedor. Sin variables requeridas no se ofrece acceso falso.
- src/lib/http.ts: origen exacto, sesión, límite atómico por usuario/minuto en PostgreSQL y lectura JSON hasta 20 KB, independiente de Content-Length.
- Mutaciones: formulario → fetch same-origin → sesión/origen/cuota → Zod estricto → Prisma con ownerId de sesión → refresh de página servidor. updateMany/deleteMany combinan ID y propietario; 404 no distingue recurso ajeno de inexistente.
- Lectura de dashboard/exportación: filtro ownerId en servidor, ninguna consulta arbitraria por usuario desde el cuerpo. No hay GET público de tareas.
- Privacidad: tareas privadas, cookies de sesión gestionadas por Auth.js, sin caché offline, exportación no incluye Account/Session/tokens. Borrado User con cascada elimina datos asociados; RateLimit del usuario se borra en transacción.
- Motores recordatorios/recurrencias/planificación: todavía inexistentes. No cron, IA, push, cola ni microservicios. No enviar comunicaciones a contactos.
- Integraciones actuales: Google OAuth y PostgreSQL mediante configuración externa. Despliegue previsto Next.js en Vercel con migraciones controladas fuera del build.

## Árbol de archivos propios

```text
encamotados/
  .env.example                 # Solo valores ficticios
  .gitignore
  AGENTS.md
  PROJECT_CONTEXT.md
  CHANGELOG.md
  ROADMAP.md
  README.md
  package.json
  package-lock.json
  tsconfig.json
  next.config.ts               # Cabeceras y raíz de trazas
  postcss.config.mjs
  vitest.config.ts
  prisma/
    schema.prisma
    migrations/
      migration_lock.toml
      202612030001_foundations/migration.sql
  src/
    types/next-auth.d.ts       # ID del usuario en sesión
    lib/
      auth.ts
      db.ts
      http.ts
      tasks.ts
      copy.ts                 # Textos y prioridades compartidos
      categories.ts           # Catálogo y recomendación local
    components/
      brand.tsx
      theme.tsx
      pill-select.tsx          # Selector pill con teclado y opciones propias
      category-icon.tsx        # Icono según categoría
      task-dialog.tsx          # Edición modal
      auth-buttons.tsx
      dashboard.tsx
      preferences.tsx
    app/
      layout.tsx
      globals.css
      everyday.css            # UI móvil y diálogo centrado
      pill-select.css         # Selectores e iconos
      page.tsx                # Landing
      not-found.tsx
      acceso/page.tsx
      privacidad/page.tsx
      app/
        page.tsx              # Lectura privada servidor
        loading.tsx
        error.tsx
        preferencias/page.tsx
      api/
        auth/[...nextauth]/route.ts
        tasks/route.ts
        tasks/[id]/route.ts
        account/route.ts
  tests/
    tasks.test.ts
    authorization.test.ts
    categories.test.ts
    server-only.ts            # Resolución de módulo solo servidor para Node/Vitest
```

Excluidos node_modules, .next, caches/tsbuildinfo, next-env.d.ts generado, archivos temporales y cualquier archivo con secretos. Next CLI añadió bloques administrados a AGENTS.md; las reglas propias permanecen arriba.

## Modelo de datos

- User: cuid, email único nullable, nombre/foto/email verificado, locale es-MX, timezone America/Mexico_City configurable. Esta zona es valor inicial explícito; puede cambiarse en preferencias.
- Account: campos estándar del adaptador Auth.js; proveedor+providerAccountId únicos; FK User indexada y cascade.
- Session: token único, caducidad, FK User indexada/cascade. Sesiones de 30 días, revocadas al borrar cuenta.
- VerificationToken: token único e identifier+token compuesto, requerido por contrato del adaptador; no hay email magic links activados.
- Task: cuid, ownerId FK cascade, título varchar(200), descripción varchar(5000), category varchar(60), kind, status, priority, dueOn/plannedOn/followUpOn varchar(10) nullable, duración nullable, completedAt y timestamps. Índice ownerId/status/dueOn. Due/planned son fechas civiles ISO YYYY-MM-DD, no instantes UTC. API valida fecha real. Estimaciones 1–1440 min; título obligatorio.
- Enums TaskStatus OPEN/DONE; Priority LOW/NORMAL/HIGH. TaskKind ACTION/WAITING/PROMISE/RECURRING/TOGETHER/IDEA reservado: API actual no acepta cambiar kind, siempre ACTION. followUpOn reservado sin lógica ni controles de UI.
- RateLimit: clave por usuario, ventana minuto e hits. Upsert SQL atómico evita divergencia entre instancias serverless. Una fila por usuario, sin acumulación por minuto.
- Migración inicial generada desde vacío; crea esquema public, tablas, enums, índices y FKs. Aplicada en Neon el 2026-12-04; las seis tablas fueron consultadas mediante Prisma. No seed. Sin restricciones comerciales activas ni cobros.

## Rutas y operaciones

| Ruta | Operación / permiso |
| --- | --- |
| / | Landing pública, SEO/Open Graph básico sin testimonios inventados |
| /acceso | Acceso Google o aviso de configuración; autenticado redirige a /app |
| /privacidad | Información provisional pública y requisitos legales pendientes |
| /app | Sesión obligatoria; lista exclusivamente Task.ownerId de sesión |
| /app/preferencias | Sesión obligatoria, perfil y zona propios |
| /api/auth/[...nextauth] | GET/POST estándar Auth.js OAuth, sesión y logout |
| /api/tasks POST | JSON título requerido, campos opcionales validados; propietario del servidor |
| /api/tasks/[id] PATCH | Campos de edición y/o status; fecha completedAt se gestiona servidor |
| /api/tasks/[id] DELETE | Elimina solo coincidencia id+propietario |
| /api/account GET | Exporta perfil/pendientes de sesión; no-store y descarga JSON |
| /api/account PATCH | Cambia timezone con identificador IANA validado mediante Intl |
| /api/account DELETE | Requiere JSON confirmation=ELIMINAR, borra datos propios en transacción |

Mutaciones propias: sesión y Origin exacto contra NEXTAUTH_URL, máximo 60 operaciones/minuto por usuario, JSON validado; errores 400/401/403/404/429/503 según ruta. No Server Actions propias. No links de invitación, APIs compartidas ni asignaciones.

## Módulos y reglas de negocio

- Acceso/perfil: implementado, pendiente validación OAuth real; lib/auth, api/auth, acceso, preferencias. Recuperación Google. Locale fijo inicial, zona editable; notificaciones/silencio pendientes.
- Pendientes/dashboard: implementado, pendiente prueba persistente; lib/tasks, api/tasks, components/dashboard, app/app. Crear con solo título; categoría libre. Fechas planeada/límite no se sustituyen. Completing/reopening conserva el resto; resueltos fuera de vistas abiertas. Búsqueda autorizada por conjunto leído del servidor, luego filtrado cliente. Sin NLP: texto capturado literalmente, no interpreta «viernes».
- Cuenta/privacidad: exportación/borrado implementados pero sin prueba PostgreSQL real; api/account y preferences. Falta prueba de cascadas e integridad con dos cuentas y revisión legal/retención.
- Landing/diseño: implementado y observado desktop; módulos posteriores descritos como futuros en FAQ. Sin precio activo ni estadísticas comerciales.
- Organización/círculos/personas/historial: pendientes Fase 2. Los resueltos no constituyen historial completo de actividad.
- Seguimiento/recordatorios/enlaces/planificación: pendientes Fase 3. No estimar carga ni sugerir fechas sin motor implementado.
- Calendario/plantillas/PWA/push: pendientes Fase 4. Sin service worker ni manifest: no afirmar que es instalable u offline todavía. Revisar soporte/plataformas/scheduler y costos vigentes en esa fase.
- Monetización/integraciones extra: Fase 5. Hipótesis $0/$49/$129 MXN hasta seis personas no habilitadas ni validadas. Crear entitlements centralizados al incorporar su primer uso real.

## Sistema de diseño

Paleta clara: blanco, superficie #f8f8fa, tinta #252134, secundario #716d7d, morado #6b42b5, lila #f0eafa, durazno #faeee6 y verde #357363. Tokens CSS en globals.css con equivalente oscuro; switch persiste solo preferencia de tema en localStorage. Tipografía de sistema Arial/Helvetica para evitar descargas. Lucide para iconos, marca de brote abstracta; no mascota todavía.

Landing editorial en dos columnas, ejemplos declarados; dashboard de listas con sidebar y navegación horizontal móvil. Controles con foco visible, skip link, diálogo nativo modal para edición, cancelación Escape, confirmación de borrar, estados de carga/error y reduced-motion. Limitación: textos secundarios de preview pueden estar por debajo de 14px y requieren revisión de accesibilidad. Theme se aplica al montar: posible destello inicial claro; accesos sin Theme no inicializan preferencia tras carga directa. La centralización de textos en copy.ts es parcial.

## Configuración, infraestructura y costos

Variables (solo nombres): DATABASE_URL, DIRECT_URL, NEXTAUTH_URL, NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET. Procedimiento y OAuth callback en README.md. npm ci → db:generate → db:deploy → dev; build/start para producción. db:migrate para crear migraciones durante desarrollo; no ejecutar en producción. Sin seed, cron, servicios de email o secretos incluidos.

Neon mantendrá PostgreSQL; Google autenticará; Vercel ejecutará Next.js. No se contrataron ni verificaron precios de planes: objetivo de bajo costo, cuotas/costos por confirmar al configurar. Riesgos: pooling y conexiones, volumen de datos sin paginación, límites de funciones, retención de respaldos, exposición por OAuth mal configurado, rate limiting perimetral pendiente. Alternativas descartadas para esta iteración: infraestructura distribuida, IA para captura, autenticación beta, bases simuladas y publicación en otro stack/hosting.

## Calidad y seguridad

15 pruebas Vitest: título/defaults, campos prohibidos, fechas reales, duración, parche vacío y no destructivo, zonas, filtros, sesión obligatoria, origen, cuota, filtro propietario en update/delete, owner del servidor, límite de cuerpo y errores sin secretos. Los tests de rutas usan dobles de Prisma/sesión; no prueban transacciones de PostgreSQL ni Google. TypeScript y producción compilan. Prisma validate pasó con URLs ficticias, sin conexión ni migración remota. Landing desktop clara/oscura y viewport móvil de 390px revisados en navegador local; /acceso mostró correctamente la ausencia de servicios. Dashboard autenticado y su responsive aún pendientes. Corregido aviso de Next sobre scroll-behavior mediante atributo documentado en layout.

Controles presentes: Prisma parametriza consultas; Zod estricto evita asignación masiva; ID+owner impide mutar recursos ajenos; sesiones persistentes, origen/CSRF, cuota atómica, límites de payload y campos, cabeceras de seguridad y errores genéricos. Pendientes antes de público: pruebas reales dos usuarios, limitación de abuso de OAuth a nivel plataforma, CSP revisada con Next/Auth, revisión legal mexicana y aviso final, monitoreo seguro, estrategia de backups/retención, carga/paginación, revisión dependencias y accesibilidad. No garantía de auditoría de seguridad completa.

## Roadmap y deuda

ROADMAP.md contiene estados y aceptación. Prioridad inmediata cerrar Fase 1 con PostgreSQL y OAuth reales, pruebas de persistencia/exportación/borrado, paginación y accesibilidad móvil. Después tipos/círculos/permisos y personas. Construir historial antes de seguimientos; recurrencias/idempotencia antes de push; planificación determinística después de duraciones/dependencias. Ningún cron o notificación implementado. No desplegar por defecto.

## Ubicación del proyecto

Directorio de trabajo acordado: C:\Users\alexi\Desktop\Projects\Web_pages\encamotados. Trasladado desde el directorio de entregas de Codex por instrucción del usuario. Usar esta ubicación para las siguientes iteraciones.

## Iteración 2 — Interfaz cotidiana (2026-12-04)

Dashboard sin sidebar, columna única, filtros en chips, captura con categoría sugerida y pendientes redondeados. Catálogo precargado y recomendación determinística compartida entre captura y servidor; sin coincidencia usa Otros. Selección manual y categorías anteriores se conservan; no se reclasifican registros existentes. Notas y detalles secundarios plegables. Archivos nuevos: src/lib/categories.ts, src/components/task-dialog.tsx, src/app/everyday.css y tests/categories.test.ts (agregarlos al árbol anterior). Modificados dashboard.tsx, tasks.ts, layout.tsx y tests/tasks.test.ts. 33 pruebas y TypeScript pasaron. Regeneración de Prisma bloqueada por DLL usada por servidor Windows; no cambió esquema. Compilación final y revisión visual autenticada siguen pendientes de confirmación. Computer Use no pudo identificar con certeza la URL de Chrome.

Corrección posterior: popup centrado explícitamente con position:fixed, inset:0 y margin:auto en escritorio y móvil. Se eliminó variante móvil anclada abajo; límites de viewport y scroll interno evitan recortes. Sin cambios de datos, API o permisos.

## HANDOFF — CONTINUACIÓN DEL PROYECTO

Última intervención: selectores PillSelect reutilizables en captura, filtros, edición (categoría/prioridad) y zona horaria; menú propio con opciones redondeadas, teclado, Escape, clic exterior y valor mediante input oculto de formulario. CategoryIcon muestra iconos Lucide al extremo derecho de pendientes; categorías desconocidas usan LayoutGrid. Archivos propios añadidos al árbol. Sin cambios de datos ni permisos. TypeScript y compilación de producción aprobados. Menú e iconos observados en página temporal aislada (retirada), escritorio y 390px; selección con flecha/Enter, envío FormData y Escape correctos. No se alteraron datos reales. Revisión del selector dentro del modal con sesión real pendiente. Revisar modal y viewport móvil con sesión real.

El desarrollo quedó en Fase 1/iteración 1: código base compilable y pruebas locales pasando. El 2026-12-04 se corrigió P2021 (public.Account inexistente) aplicando 202612030001_foundations en Neon; consultas Prisma a Account, User, Session, Task, RateLimit y VerificationToken exitosas. Falta reintentar OAuth y aceptación end-to-end. El aviso de hidratación aportado contiene atributos de extensiones (data-gr-ext-installed/data-new-gr-c-s-check-loaded/cz-shortcut-listen); no se cambió código ni se suprimieron avisos. Últimos cambios: esquema PATCH separado tras detectar defaults destructivos, pruebas de autorización, Webpack por fallo Windows, documentación persistente y revisión de landing. Consultar CHANGELOG.md para la validación real.

Archivos para continuar: README.md, .env.example, prisma/schema.prisma y migración; src/lib/auth.ts/http.ts/tasks.ts; src/app/api/tasks y api/account; dashboard/preferences y pruebas. Decisiones tomadas: estable next-auth 4/Prisma 6, Google OAuth, fechas civiles, tareas privadas, cero datos simulados, sin deploy ni cobros. No reemplazar stack ni reescribir landing/CRUD por preferencia de estilo; ampliar con cambios dirigidos.

Siguiente paso: reintentar acceso desde /acceso con Google y ejecutar matriz de aceptación de README. La migración ya está aplicada; no resetear la base. Los secretos permanecen en .env; no copiarlos a chats ni documentación. Probar exportación/borrado con datos descartables, rechazo de IDs cruzados y persistencia tras recarga. Faltan pruebas de account/preferences y revisión dashboard móvil autenticado. Si otro asistente continúa acceso, solicitar auth.ts, schema/migration y configuración SOLO nombres; para CRUD, tasks/http/rutas/dashboard/tests; para nuevas fases, solicitar este contexto y roadmap antes del subconjunto relevante. Nunca solicitar valores de secretos.





