import type { AuthorizationResource } from '@ankhorage/contracts/authorization';
import { deriveProjectIdentity } from '@ankhorage/projects';

import type { StudioProjectScope } from '../ports/StudioProjectAccess';

/*** Check that a path value is already the canonical project identity owned by Projects. */
export function isCanonicalProjectId(value: string): boolean {
  try {
    return deriveProjectIdentity(value) === value;
  } catch {
    return false;
  }
}

/*** Check that a tenant identifier can safely qualify a project identity. */
export function isQualifyingTenantId(value: string): boolean {
  return value.trim().length > 0 && !value.includes(':');
}

/*** Build the exact tenant-qualified resource the authorization decision and credential bind. */
export function createAuthorizationResource(
  tenantId: string,
  scope: StudioProjectScope,
): AuthorizationResource | undefined {
  if (!isQualifyingTenantId(tenantId)) return undefined;
  if (scope.kind === 'tenant') return { kind: 'tenant', id: tenantId, attributes: { tenantId } };
  if (!isCanonicalProjectId(scope.projectId)) return undefined;
  return { kind: 'project', id: `${tenantId}:${scope.projectId}`, attributes: { tenantId } };
}
