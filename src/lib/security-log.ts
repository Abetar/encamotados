/** Log event codes only. Auth metadata may include account data or provider tokens. */
export function securityEventCode(code: string) { return /^[A-Z][A-Z0-9_]{0,79}$/.test(code) ? code : 'UNCLASSIFIED'; }
export const authLogger = {
  error(code: string) { console.error('auth_error', securityEventCode(code)); },
  warn(code: string) { console.warn('auth_warning', securityEventCode(code)); },
  debug() { /* Deliberately omit OAuth/debug payloads. */ },
};
