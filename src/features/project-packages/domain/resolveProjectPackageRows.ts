import type { ApmPackageHealth } from '@ankhorage/apm/types';

import type {
  ProjectPackageDeclaration,
  ProjectPackageHealth,
  ProjectPackageRow,
} from '@/types/projectPackages';

type PackageStatus = Pick<ProjectPackageRow, 'statusColor' | 'statusDetail' | 'statusLabel'>;

/*** Attach to every declaration the status that APM's health evidence supports, and nothing more. */
export function resolveProjectPackageRows(
  declarations: readonly ProjectPackageDeclaration[],
  health: ProjectPackageHealth,
): readonly ProjectPackageRow[] {
  return declarations.map((declaration) => ({
    ...declaration,
    ...resolveStatus(declaration.key, health),
  }));
}

/*** Keep an unanswered, failed or silent health request visibly different from a current package. */
function resolveStatus(key: string, health: ProjectPackageHealth): PackageStatus {
  if (health.status === 'checking') return neutralStatus('Checking', '');
  if (health.status === 'unavailable') return neutralStatus('Unknown', health.reason);
  const evidence = health.packages.find(
    ({ kind, name, ownerPath }) => ownerPath === 'package.json' && `${kind}:${name}` === key,
  );
  return evidence === undefined
    ? neutralStatus('Unknown', 'APM reported no evidence for this package.')
    : describeEvidence(evidence);
}

/*** Translate one APM health record into its chip and the reason or target behind it. */
function describeEvidence({
  reason,
  state,
  targetVersion,
  update,
}: ApmPackageHealth): PackageStatus {
  const detail = [targetVersion === undefined ? undefined : `Target ${targetVersion}`, reason]
    .filter((part) => part !== undefined)
    .join(': ');
  const level =
    update === undefined ? 'Update' : `${update.charAt(0).toUpperCase()}${update.slice(1)}`;
  if (state === 'current') {
    return { statusColor: 'success', statusDetail: detail, statusLabel: 'up-to-date' };
  }
  if (state === 'available') {
    return { statusColor: 'warning', statusDetail: detail, statusLabel: `${level} available` };
  }
  if (state === 'failed') {
    return { statusColor: 'danger', statusDetail: detail, statusLabel: `${level} failed` };
  }
  return neutralStatus(state === 'blocked' ? 'Blocked' : 'Unknown', detail);
}

/*** Present a state that is neither success, an available update nor a recorded failure. */
function neutralStatus(statusLabel: string, statusDetail: string): PackageStatus {
  return { statusColor: 'neutral', statusDetail, statusLabel };
}
