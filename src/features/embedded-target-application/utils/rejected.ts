import type { DataSourceDiagnostic } from '@ankhorage/contracts';

/*** Return one normalized Runtime diagnostic for a refused capability request. */
export function rejected(code: DataSourceDiagnostic['code'], message: string) {
  return { diagnostics: [{ code, message, severity: 'error' as const }], ok: false as const };
}
