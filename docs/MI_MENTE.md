# Mi mente — implementación local

Estado: publicación autorizada por el usuario («Me gusta, empuja Pro»). La migración202612280001_thoughts ya está aplicada en Neon y su checksum coincide; esta publicación no requiere aplicarla de nuevo. Validación: build aprobado,422 pruebas aprobadas/15 opt-in omitidas. Las notas inferiores describen la validación local previa.

## Qué incluye

- Invitación compacta «Mi mente» en /app y página privada /app/mi-mente.
- Captura consecutiva con Enter (Shift+Enter para salto), texto original intacto y solo sugerencia de categoría. No usa IA ni interpreta fechas, horas o prioridad.
- Canvas con nodos orgánicos, color/conexiones por categoría, flotación suave, zoom y desplazamiento; alternativa de lista accesible. Sin nodo central. Paleta propia clara/oscura, independiente del fondo personalizado.
- Filtros Todos / Importantes / Sin prisa, categoría y Archivados. Sin marcar es neutral; no equivale a Sin prisa.
- Detalle para editar texto/categoría/importancia, archivar, recuperar, eliminar con confirmación y convertir en pendiente.
- Conversión transaccional e idempotente: una sola tarea por pensamiento, incluso ante concurrencia/reintentos. Reutiliza createManagedTask. No infiere fechas, recurrencia ni avisos. Importancia explícita se traduce IMPORTANT→HIGH, CALM→LOW, neutral→NORMAL. Texto largo original en descripción.
- Cola local por propietario e identificador, un envío a la vez, reintentos de red/cuota y recuperación al volver. No anuncia guardado hasta confirmación del servidor.
- Exportación de todos los pensamientos (también archivados/convertidos) y borrado en cascada al eliminar la cuenta.

## Archivos

- prisma/schema.prisma y prisma/migrations/202612280001_thoughts/migration.sql: entidad Thought, enums e índices. Migración aditiva, sin reescribir tareas existentes.
- src/lib/thoughts.ts, thought-service.ts, thought-http.ts: validación, autorización por propietario y conversión atómica.
- src/lib/thought-outbox.ts: cola durable de captura; thought-export.ts: exportación paginada en stream.
- src/app/api/thoughts/: GET/POST, PATCH/DELETE por id y POST por id/convert.
- src/components/mind-workspace.tsx, mind-canvas.tsx, thought-detail.tsx, mind-invitation.tsx, mind-icon.tsx y src/lib/mind-layout.ts.
- src/app/app/mi-mente/: página autenticada, estilos, carga y error.
- Integración puntual en dashboard, preferencias y exportación de cuenta.
- tests/thoughts.test.ts, thought-outbox.test.ts, thought-export.test.ts y thought-postgres.test.ts.

Sin dependencias nuevas ni cambios de secretos, .env, Web Push, QStash, parser o service worker. No guarda coordenadas del canvas en la base. Carga visual diferida; sin simulación React por frame, canvas pesado ni librerías gráficas nuevas.

## Migración y prueba local

1. Crear una base de desarrollo separada. Configurar DATABASE_URL y DIRECT_URL para ESA base y los valores habituales de OAuth local. No copiar ni ejecutar estas instrucciones sobre Neon de producción sin autorización.
2. Desde C:\Users\alexi\Desktop\Projects\Web_pages\encamotados ejecutar:

```powershell
npm run db:generate
npm run db:deploy
npm run dev
```

3. Entrar con Google y abrir /app; pulsar Mi mente. También disponible en http://localhost:3000/app/mi-mente.
4. Capturar varias frases con Enter. Probar «Cobrar una factura mañana a las 7»: debe conservarse como pensamiento neutral, sin tarea ni aviso.
5. Recargar; editar; marcar Importante y Sin prisa; filtrar; archivar/restaurar. Probar Lista y navegación de teclado.
6. Convertir: debe desaparecer solo tras éxito y enlazar un único pendiente. Revisar categoría, importancia y ausencia de fecha/aviso inferido.
7. Simular desconexión: capturar, recargar y volver a conectar. Los borradores conservados deben guardarse sin duplicarse. No borrar almacenamiento del sitio durante la prueba.
8. Exportar en Preferencias y comprobar thoughts. Con otra cuenta, los pensamientos ajenos no deben ser accesibles.

Verificación automática:

```powershell
npm run typecheck
npm test
npm run build
```

La suite PostgreSQL es opt-in: THOUGHT_TEST_DATABASE_URL debe apuntar exclusivamente a 127.0.0.1, base encamotados_mind_test ya migrada; rechaza otros destinos. Sin esa variable, se omite esa integración adicional. No usar la base personal para correr pruebas destructivas.

## Validación realizada

- Cinco migraciones aplicadas en PostgreSQL 17 aislado en Docker local; ninguna en producción. Contenedor de prueba desechable retirado al terminar.
- Suite completa con integración local: 421 aprobadas, 9 integraciones previas opt-in omitidas. Incluye concurrencia de captura/conversión, rollback, aislamiento entre propietarios, eliminación en cascada, texto largo, cola y exportación.
- TypeScript y build Webpack de producción aprobados. Ruta temporal de QA y cookie de prueba retiradas.
- API real: captura201, edición200, conflicto por edición desactualizada409; conversiones simultáneas regresan el mismo taskId; exportación200 conserva espacios originales. Sin sesión401, origen ajeno403 y campos extra400.
- Navegador con backend real: 200 pensamientos, captura consecutiva, edición, archivo, conversión, navegación desde /app, claro/oscuro, anchos320/390/1280 y consola sin errores. No equivale a pruebas físicas de iOS/Android.
- Layout cubierto con 10/50/100/200 pensamientos: límites, ausencia de solapamiento y conexiones de la misma categoría.

## Límites y operación

- Texto: 5000 caracteres. Hasta 5000 filas de pensamientos por cuenta, incluidos archivados/convertidos; mensajes claros al alcanzar capacidad. 200 capturas pendientes locales.
- Canvas: 60 nodos por página, máximo120 temporal durante transición; Lista muestra100 y permite cargar más. No representa200 animaciones simultáneas.
- Sincroniza al volver a foco, abrir la página o actualizar manualmente; no es colaboración ni sincronización push en tiempo real. Edición/archivo/conversión requieren conexión.
- Borradores pendientes usan localStorage en texto plano, separados por cuenta. Si no está disponible, se avisa que no se cierre la página. Borrar datos del navegador borra borradores sin guardar. Pensamientos confirmados viven en la base.
- Sin caché offline de datos del servidor ni modificación de service worker. El canvas pausa flotación fuera de vista/en segundo plano y respeta reduced-motion.
- Eliminar un pendiente convertido deja el pensamiento como CONVERTED y taskId nulo; no permite recrearlo por reintento. No hay restauración de pensamientos eliminados.
- Exportación consulta pensamientos en lotes200 y usa streaming; la parte previa del perfil conserva la implementación existente. No garantiza una instantánea durante escrituras concurrentes.
- Pendiente aceptación en teléfonos reales y autorización explícita para migración productiva y publicación. El acceso temporal de QA fue retirado; no se entrega bypass de autenticación.

## Tres vistas — pills compactas y Cerebro

Lista ahora usa pills de ancho según contenido, punto de categoría y metadatos discretos; conserva texto completo en el detalle. Canvas original permanece sin cambios de comportamiento.

Nueva vista Cerebro: distribución esférica 3D proyectada con SVG/HTML, núcleo central, conexiones al núcleo y una red acotada entre ideas. Colores existentes por categoría, profundidad visual, etiquetas al señalar/seleccionar. Rotación por arrastre con ratón o un dedo; dos dedos ajustan zoom, rueda y botones +/−/restablecer; flechas, +/− y Home con foco en el modelo. Gestos limitados al área del modelo. Sin WebGL ni dependencias nuevas, máximo60 ideas por página, carga diferida y solo un frame programado por interacción, sin bucle de animación permanente. No modifica datos, parser, migración o scheduler.

Archivos nuevos: src/components/mind-brain.tsx, src/lib/mind-brain.ts, tests/mind-brain.test.ts. Integración en mind-workspace.tsx y mind.css.

QA con fixture local ficticio: tres vistas en escritorio y320/390px, pills entre126–202px frente a viewport390px, sin overflow horizontal. Rotación por arrastre, botones de zoom, selección/detalle y tema oscuro comprobados; consola sin errores. Pinch implementado con Pointer Events, pendiente validarlo en Android/iOS físicos. Fixture, configuración de salida y cambios automáticos de TypeScript retirados. Sin commit/push/publicación; producción intacta.

Cierre de tres vistas: build Webpack/TypeScript aprobado sin fixture QA. Regresión con maxWorkers=2: 422 aprobadas,15 integraciones opt-in omitidas (incluidas6Thought PostgreSQL ya verificadas en la iteración anterior); repetición tras timeout de una prueba Prisma existente bajo carga. Sin dependencias ni cambios de producción.

## Actualizaciones de pensamientos

Dentro de cualquier pensamiento guardado, Actualizaciones permite agregar comentarios fechados y revisar el último primero. Disponible desde Canvas, Lista y Cerebro, también en archivados. El texto se mantiene como nota: no interpreta «hoy»/«mañana», no altera status, importancia, fecha ni notificaciones del pensamiento. No genera tareas ni avisos. Requiere conexión para consultar/agregar; ante fallo conserva el texto mientras siga abierto el detalle. Cerrar el detalle descarta una nota que aún no se haya enviado.

Modelo ThoughtUpdate: id único de reintento, thoughtId con cascada, texto de hasta2000 caracteres y fecha del servidor. API GET/POST /api/thoughts/[id]/updates, sesión y autorización por propietario, origen/cuota/cuerpo/validación estricta; lectura30 registros por página, orden createdAt/id descendente y cursor validado dentro del pensamiento. Escritura transaccional, idempotente, protegida ante conversión/eliminación simultánea. El cliente bloquea las acciones del pensamiento mientras confirma el envío. Comentarios son adiciones históricas, sin editar/eliminar individualmente en esta iteración; se pueden agregar correcciones como otra actualización.

Exportación incluye thoughtUpdates (thoughtId relaciona cada nota) en lotes200 filtrados por propietario. Archivar conserva el historial; eliminar pensamiento/cuenta lo elimina en cascada. Convertir conserva el historial asociado al Thought original y en exportación; no lo copia a los comentarios de tareas ni agrega fechas. No habilita escritura nueva sobre un Thought convertido.

Archivos: prisma/schema.prisma; prisma/migrations/202612280002_thought_updates/migration.sql; src/lib/thought-updates.ts, thought-update-service.ts, thought-export.ts; src/app/api/thoughts/[id]/updates/route.ts; src/components/thought-updates.tsx, thought-detail.tsx; mind.css; tests/thought-updates.test.ts, thought-postgres.test.ts, thought-export.test.ts. Sin dependencias nuevas. .gitattributes preserva bytes del SQL nuevo para checksums reproducibles en Windows/Linux.

Migración aditiva probada con las seis migraciones en PostgreSQL17 Docker local desechable. QA real: GET200/POST201, nueva actualización primero, persistencia después de recargar, tres notas conservadas, detalle dentro de320/390px y consola sin errores. Pruebas cubren autorización, validación, paginación, deduplicación concurrente, invariancia de pensamiento/tareas/avisos, archivo/conversión, cascada y exportación por lotes. No se probaron teléfonos físicos. Resultados finales en PROJECT_CONTEXT.md.

Publicación y migración autorizadas explícitamente por el usuario. La migración202612280002_thought_updates se aplicó correctamente en Neon antes del push; comprobar el nuevo HEAD en Vercel. Reiniciar el servidor local antes de npm run db:generate si Windows mantiene bloqueado el motor DLL de Prisma. La generación local escribió el cliente actualizado pero no pudo reemplazar esa DLL en uso; se verificó que el binario existente es idéntico al paquete Prisma6.19.3 fijado y se probó el cliente contra la DB aislada. Ningún secreto/.env fue modificado.

Cierre de Actualizaciones:439 pruebas aprobadas/9 integraciones previas omitidas; incluye8 pruebas PostgreSQL de pensamientos y notas. Build Webpack y TypeScript aprobados con ruta /api/thoughts/[id]/updates y sin QA. Última nota destacada antes del formulario para verla al abrir el detalle. Sin commit/push, sin migración ni cambios en Neon. Cliente/motor Prisma6.19.3 verificados funcionalmente; bloqueo DLL local documentado en docs/MI_MENTE.md.

Actualizaciones — UX local: Enter envía solo con viewport>=701px, hover y puntero fino; Shift+Enter mantiene salto. En móvil Enter conserva salto y se envía con icono circular SendHorizontal44px, con etiqueta accesible y carga. Se ignoran composición IME y repetición de tecla; tras éxito se recupera foco desktop sin robarlo de otro campo. QA con fixture en memoria: Enter guardó1 nota y conservó foco; Shift+Enter agregó salto sin envío;390px Enter no envió y el icono guardó la segunda nota. Sin errores de consola.8 pruebas focalizadas aprobadas; fixture/rewrite/configuración temporal retirados. Sin migraciones, Neon ni publicación. Build Webpack y TypeScript aprobados, sin rutas QA.

Publicación UX autorizada: usuario «Publica, manda producción». Se publica envío con Enter solo en desktop, Shift+Enter/móvil con salto y botón circular de enviar. QA visual,8 pruebas focalizadas y build/TypeScript aprobados. Sin migración ni cambios en Neon. Verificar nuevo HEAD en Vercel tras push.

## Chat continuo de actualizaciones
La experiencia actual reemplaza la distribución anterior: todas las notas van juntas, de reciente a antigua, en globitos; el composer permanece abajo separado del área de historial. La única acción principal es Enviar. Las otras acciones están en Más opciones del encabezado, con controles de teclado/Escape y confirmación antes de eliminar. El historial sigue paginado y los nuevos envíos vuelven al inicio del hilo; se conserva el borrador al alternar edición o cancelar eliminación. Validación y publicación autorizada documentadas en la última entrada de PROJECT_CONTEXT.md. Sin cambios de datos o migración.
