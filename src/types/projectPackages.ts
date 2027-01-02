import type { ZoraColorValue } from '@ankhorage/zora';

/** One direct dependency declaration of the open project's root package.json. */
export interface ProjectPackageRow {
  readonly key: string;
  readonly name: string;
  readonly statusColor: ZoraColorValue;
  readonly statusLabel: string;
  readonly version: string;
}
