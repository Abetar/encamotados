# Seguridad de Encamotados

Aplicación web/PWA con datos privados por cuenta. Esta base técnica se orienta a prácticas de ISO/IEC 27001:2022 e ISO/IEC 27002:2022; no constituye certificación ni declaración de conformidad. El alcance y las brechas están en [docs/SECURITY_BASELINE.md](docs/SECURITY_BASELINE.md).

## Reportar un problema
Contactar en privado al responsable del proyecto antes de publicar detalles. El responsable debe habilitar y publicar un canal dedicado de reporte; todavía no está verificado. No incluir secretos, cookies, tokens ni datos reales de terceros en issues públicos. Usar datos sintéticos al reproducir problemas y no probar contra cuentas ajenas.

## Mantenimiento
- Ejecutar CI, revisar auditoría semanal y atender alertas; no ocultar hallazgos con audit-level o exclusiones arbitrarias.
- Usar la última revisión de master desplegada y verificada. Actualizaciones mayores requieren pruebas y plan de reversión.
- Los permisos en Vercel, Neon, Google, QStash y GitHub, MFA, backups/restauración y respuesta a incidentes son responsabilidad operativa; no se verifican solo leyendo este repositorio.
- No se almacenan fotos de personalización en servidor ni audio del dictado. La personalización local no está cifrada por la app: usar equipos personales y quitar el fondo en equipos compartidos.
