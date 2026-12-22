# Base de seguridad y alineación ISO

## Alcance y límites
Web/PWA Encamotados: navegador, Next.js/Auth.js, PostgreSQL/Neon y entrega Web Push/QStash. Alineación técnica y propuesta inicial de gestión de seguridad; sin certificación, auditoría ISO, pentest independiente ni acceso completo a políticas de proveedores. Los estándares cubren un sistema de gestión y controles organizativos además del software. No declarar “cumple ISO” por estos cambios.

Fuentes primarias: [ISO/IEC 27001](https://www.iso.org/standard/27001), [ISO/IEC 27002](https://www.iso.org/standard/75652.html), [OWASP cabeceras](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html), [Next.js CSP](https://nextjs.org/docs/app/guides/content-security-policy). La matriz usa temas de control, no sustituye el texto autorizado de los estándares ni una declaración de aplicabilidad formal.

## Matriz inicial de controles y evidencia
| Tema de control | Implementación/evidencia | Trabajo operativo pendiente |
| --- | --- | --- |
| Acceso y segregación de información | Sesiones DB Google/Auth.js; ownerId derivado de sesión; filtros de propietario, pruebas authorization/push-security/batch. Origin exacto + Fetch Metadata en mutaciones; cuota atómica persistente. | Revisar altas/bajas y roles de operadores, MFA de cuentas administrativas, revisión trimestral de accesos. No se verificaron consolas. |
| Configuración segura | CSP baseline global, nonce nuevo en /app y /acceso dinámicos; frame/object/base/form restringidos, nosniff, HSTS producción sin preload ni subdominios, permisos mínimos conservando micrófono propio. No-store en API/pantallas privadas. | Verificar cabeceras tras cada cambio CDN/dominio. Probar OAuth, push, voz y PWA físicamente después del despliegue. |
| Desarrollo y pruebas seguras | Zod estricto, límite real 20 KB de entrada, MIME JSON exacto, rechazo de codificación inesperada/UTF-8 inválido; regresiones. CI con permisos de lectura, acciones fijadas, sin secretos de producción. | Activar protección de master, revisión por otra persona y checks obligatorios desde GitHub; el YAML no los impone por sí solo. |
| Registros y privacidad | Logger Auth.js conserva códigos de evento sin metadata OAuth/errores de proveedor; debug desactivado. SW no cachea páginas privadas. | Definir centralización, retención, acceso y alertas de códigos repetidos; verificar logs de Vercel/proveedores. No registrar cuerpos, query tokens ni cabeceras Authorization. |
| Gestión de vulnerabilidades | npm audit, revisión del lockfile, parche compatible Effect, Dependabot y job semanal de auditoría que falla con alertas altas. | Resolver alertas restantes del tooling Prisma; no existe aceptación formal de riesgo. CI de auditoría puede quedar rojo hasta resolverlas. |
| Continuidad y recuperación | Arquitectura existente de scheduler con leases/versionado y recibos; mutaciones transaccionales. | Configurar backups/PITR de Neon según plan y ensayar restauración en entorno separado; proponer RPO 24h y RTO 4h para aprobación, no SLA vigente. |
| Gestión de incidentes y proveedores | Procedimiento inferior y lista de servicios. | Designar responsable y suplente; inventario contractual, regiones, retención y subencargados; canal de reporte privado y revisión legal de privacidad. |

## Política CSP y compatibilidad
Pantallas dinámicas privadas y acceso: script-src con nonce y strict-dynamic, sin unsafe-inline de scripts ni unsafe-eval en producción. Proxy sobreescribe los headers de nonce recibidos del cliente y entrega la misma política al renderer. La política estricta se aplica a cargas HTML completas: una transición cliente desde una página pública conserva la política del documento público hasta recargar. No se presenta como protección estricta universal. Autorización sigue en cada servidor/API; Proxy no es barrera de autenticación.
Páginas públicas estáticas: baseline conserva unsafe-inline para scripts del framework; no es una CSP estricta contra toda inyección inline. Estilos inline siguen permitidos por animaciones, colores y fondos locales. Solo desarrollo permite eval y WebSocket para HMR. img-src permite self/data/blob, worker-src self para PWA. No se añadió COEP/COOP que pueda alterar OAuth/PWA sin validación. No se cambian cookies, claves ni matemáticas criptográficas de bibliotecas.

## Inventario y clasificación mínima
- Restringido: credenciales de proveedores, claves privadas, cookies/sesiones y tokens de push. Solo variables de entorno/DB gestionadas; nunca repositorio, tickets o mensajes.
- Privado: identidad de cuenta, pendientes, horarios, preferencias y suscripciones. Acceso por propietario y operadores autorizados para soporte mínimo.
- Local: foto/colores de personalización en almacenamiento del navegador, compartidos por cuentas que usen ese mismo perfil. No subirlos ni tratarlos como bóveda privada.
- Público: landing, guía PWA, íconos y documentación sin datos operativos sensibles.
Servicios: GitHub (código/CI), Vercel (runtime), Neon (DB), Google (login), QStash (scheduler), proveedores push. Reconocimiento de voz puede usar servicio remoto del navegador; app no guarda audio.

## Riesgos abiertos y tratamiento propuesto
1. Dependencias transitorias de Prisma/config/deepmerge: evaluar actualización soportada de Prisma y compatibilidad; no imponer override mayor a ciegas. Código web no importa el tooling de configuración con datos de solicitudes, pero esto no elimina el hallazgo de cadena de suministro. Responsable de ingeniería debe priorizar y decidir plazo/aceptación por escrito.
2. MFA, mínimo privilegio, secretos/rotación, backups restaurables, protección de ramas, logging central y canal de reporte: no verificados; completar evidencia en consolas. No activar servicios de pago sin autorización.
3. CSP pública permite inline y estilos inline: riesgo residual documentado; migrar a hashes/SRI cuando pueda validarse sin romper render estático.
4. Aceptación física iOS/Android de dictado/push no sustituida por pruebas unitarias o simulación.

## Rutina y evidencias
Por cambio: npm ci, db:generate, typecheck, test, build, auditoría y diff revisado. Integraciones DB solo opt-in con fixtures y limpieza; no dirigir pruebas destructivas a producción. Registrar commit, resultados, alcance y rollback. Semanal: revisar alertas y CI. Mensual: revisar métricas/incidentes, prueba restauración según política acordada. Trimestral: accesos, inventario y riesgos. Responsables y frecuencia deben aprobarse organizativamente.

## Respuesta a incidentes propuesta
1. Registrar fecha UTC, síntoma y código de evento sin datos privados. Avisar al responsable designado; preservar evidencia con acceso restringido.
2. Clasificar impacto: acceso indebido, exposición de datos, indisponibilidad o pérdida de integridad. No afirmar alcance sin evidencia.
3. Contener: reversión al despliegue previo conocido, desactivar integración afectada si procede y revocar acceso comprometido. Rotación de secretos/sesiones solo mediante responsable autorizado y con impacto evaluado.
4. Corregir y validar en entorno aislado; restaurar desde copia verificada si aplica. Revisar obligaciones legales de comunicación con asesoría competente.
5. Registrar causa, medidas, tiempos y evidencia de recuperación; actualizar riesgos y acciones correctivas. No adjuntar secretos ni datos de terceros.

## Evidencia de esta iteración
- 378 pruebas unitarias/regresión aprobadas; 9 integraciones DB opt-in omitidas. TypeScript y generación Prisma aprobados tras override Effect 3.22.1. Auditoría pasó de cuatro a tres alertas altas (cadena de deepmerge/tooling); no está limpia ni aceptada formalmente.
- Compilación local de producción: /app/qa-hardening devolvió CSP nonce y 18/18 scripts con el mismo nonce; /acceso 11/11. /api/notifications/settings devolvió 401 sin sesión y cache private/no-store. Landing sigue estática con CSP baseline. Esto prueba respuestas del servidor local, no reemplaza prueba autenticada de producción.
- Navegador de prueba con datos ficticios: filtros, diálogo, cambio/cancelación de color y preparación de fondo local bajo CSP de producción; acceso mostró botón Google y no hubo errores/warnings CSP. No se aceptaron permisos ni se envió audio; no se completó OAuth ni envío push físico. Fixture y servidor temporales se retiran antes de publicar.

Mantenimiento Prisma: CLI/cliente se fijan y actualizan juntos; build verifica igualdad instalada. Dependabot agrupa minor/patch y deja saltos mayores Prisma a migración manual. Esto no remedia ni acepta las alertas altas de tooling existentes.
