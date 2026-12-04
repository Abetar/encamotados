# Encamotados

Primera iteración de la Fase 1: landing, acceso con Google y pendientes privados en PostgreSQL. No hay cobros, datos precargados ni modo de autenticación simulado.

## Configuración local

Requiere Node.js 22.12 o superior y una base PostgreSQL accesible (Neon recomendado).

1. `npm ci`
2. Copiar `.env.example` a `.env` y configurar las variables. Nunca subir `.env`.
3. `DATABASE_URL`: conexión agrupada de Neon. `DIRECT_URL`: conexión directa para migraciones. Conservar los parámetros TLS indicados por Neon.
4. Crear un cliente OAuth de Google tipo aplicación web. Registrar `http://localhost:3000/api/auth/callback/google` como URI de redirección. Configurar `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.
5. Generar `NEXTAUTH_SECRET` con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` y guardarlo únicamente en el entorno. `NEXTAUTH_URL` debe coincidir exactamente con el origen de la aplicación.
6. `npm run db:generate` y `npm run db:deploy`.
7. `npm run dev`. Abrir http://localhost:3000.

El primer acceso de Google registra la cuenta. Recuperación mediante Google; no se almacenan contraseñas. Sin configuración completa, /acceso muestra instrucciones y /app redirige. No existe un seed de usuarios o pendientes.

## Verificación

`npm run typecheck`, `npm test`, `npm run build`. Las pruebas de autorización usan dobles de sesión y base para verificar filtros y rechazos; no sustituyen pruebas contra PostgreSQL y OAuth reales.

Prueba manual requerida tras conectar servicios: entrar con dos cuentas; crear/editar/completar/reabrir/eliminar; probar IDs cruzados (404); cambiar zona; exportar; eliminar una cuenta de prueba y comprobar cascadas. Revisar móvil, teclado y modo oscuro en sesión autenticada.

## Vercel (sin despliegue automático)

Importar este directorio como raíz del proyecto Next.js. Configurar las seis variables de `.env.example` para cada entorno, ajustar NEXTAUTH_URL al dominio de ese entorno y registrar su callback en Google. Usar bases separadas para preview y producción. Ejecutar `npm run db:deploy` desde un paso controlado antes del despliegue; `npm run build` no aplica migraciones. Cambios destructivos de esquema requieren revisión y respaldo. El dominio encamotados.com y su OAuth deberán configurarse al autorizar el lanzamiento.

Webpack se usa en dev/build porque Turbopack no pudo crear una junction de Prisma dentro del sandbox Windows. Prisma 6 estable se conserva por compatibilidad con el adaptador estable de Auth.js; no se usa la versión beta de next-auth.

## Alcance y seguridad

Las tareas son privadas. Solo ACTION está habilitado; tipos posteriores están reservados en el esquema. Las fechas límite y planeadas son fechas civiles independientes. No hay recordatorios, colaboración, PWA ni almacenamiento offline todavía.

La cuota de escritura se persiste en PostgreSQL por usuario y minuto. La autenticación delega identidad y recuperación en Google; falta integrar protección contra abuso perimetral del proveedor de hosting antes del lanzamiento. No activar cache público para /app o /api. Sesiones de base de datos y protección CSRF de Auth.js; mutaciones propias requieren Origin exacto. Respuestas de error no incluyen detalles de infraestructura.

No es un lanzamiento comercial. El texto de privacidad es provisional: definir responsable, domicilio, contacto ARCO, finalidades, transferencias, conservación, respaldos y contratos con proveedores mediante revisión legal mexicana. Validar restricciones y precios vigentes de Neon/Vercel al contratar; no se ha contratado ningún servicio ni confirmado tarifas.

Referencias técnicas consultadas: [Next.js instalación](https://nextjs.org/docs/app/getting-started/installation), [Auth.js](https://authjs.dev/getting-started), [adaptador Prisma](https://authjs.dev/getting-started/adapters/prisma). Las versiones efectivas se fijan en package-lock.json; no migrar a ejemplos beta sin revisar compatibilidad.
