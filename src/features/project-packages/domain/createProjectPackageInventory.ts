import type { ApmInstalledPackageEvidence, ApmStatusResult } from '@ankhorage/apm/types';

import type { ProjectPackageRow } from '@/types/projectPackages';

/***
 * List the direct dependencies and devDependencies that APM read from the project's root package.json.
 *
 * Returns no inventory when APM did not resolve that manifest, so an unreadable manifest is never
 * presented as a project without packages. Status stays unknown without jointly eligible target
 * evidence.
 */
export function createProjectPackageInventory(
  value: unknown,
): Readonly<{ complete: boolean; rows: readonly ProjectPackageRow[] }> | undefined {
  if (!isStatusResult(value)) return undefined;
  const root = value.installRoots.find((candidate) =>
    candidate.packagePaths.includes(value.rootPath),
  );
  if (root === undefined) return undefined;
  const rows = root.declarations
    .filter(
      ({ kind, ownerPath }) =>
        ownerPath === 'package.json' && (kind === 'dependency' || kind === 'development'),
    )
    .map(({ kind, name }) => {
      const dependency = value.dependencies.find(
        (candidate) =>
          candidate.installRootId === root.id &&
          candidate.declaration?.ownerPath === 'package.json' &&
          candidate.declaration.kind === kind &&
          candidate.declaration.name === name,
      );
      return {
        key: `${kind}:${name}`,
        name,
        statusColor: 'neutral' as const,
        statusLabel: 'Unknown',
        version: describeVersion(dependency?.installed, dependency?.lockedVersion),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
  return { complete: root.complete, rows };
}

/*** Name the installed version, and say explicitly when only weaker or no evidence exists. */
function describeVersion(
  installed: ApmInstalledPackageEvidence | undefined,
  lockedVersion: string | undefined,
): string {
  if (installed?.state === 'present' && installed.version !== undefined) return installed.version;
  if (installed?.state === 'absent') {
    return lockedVersion === undefined
      ? 'Not installed'
      : `${lockedVersion} (locked only, not installed)`;
  }
  return lockedVersion === undefined
    ? 'Unknown'
    : `Unknown (lockfile records ${lockedVersion}, installation unverified)`;
}

/*** Check the parts of the host's APM status response that the inventory reads. */
function isStatusResult(value: unknown): value is ApmStatusResult {
  if (typeof value !== 'object' || value === null) return false;
  return (
    Reflect.get(value, 'operation') === 'status' &&
    typeof Reflect.get(value, 'rootPath') === 'string' &&
    Array.isArray(Reflect.get(value, 'installRoots')) &&
    Array.isArray(Reflect.get(value, 'dependencies'))
  );
}
