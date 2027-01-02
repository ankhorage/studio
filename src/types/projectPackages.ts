import type { ApmMaximizeBlocker, ApmPackageHealth } from '@ankhorage/apm/types';
import type { ZoraColorValue } from '@ankhorage/zora';

/** One direct dependency declaration of the open project's root package.json. */
export interface ProjectPackageDeclaration {
  readonly key: string;
  readonly name: string;
  readonly version: string;
}

/** A declaration together with the status that APM's evidence supports. */
export interface ProjectPackageRow extends ProjectPackageDeclaration {
  readonly statusColor: ZoraColorValue;
  readonly statusDetail: string;
  readonly statusLabel: string;
}

/** What is known about APM's package health request for one project. */
export type ProjectPackageHealth =
  | Readonly<{
      blockers: readonly ApmMaximizeBlocker[];
      packages: readonly ApmPackageHealth[];
      status: 'ready';
    }>
  | Readonly<{ reason: string; status: 'unavailable' }>
  | Readonly<{ status: 'checking' }>;
