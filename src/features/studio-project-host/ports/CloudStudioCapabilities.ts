import type {
  AuthorizationAttributes,
  AuthorizationDecision,
  AuthorizationDecisionRequest,
  AuthorizationPrincipal,
} from '@ankhorage/contracts/authorization';
import type { DbResult } from '@ankhorage/contracts/db';
import type { ProjectRepository } from '@ankhorage/projects';

import type { StudioApiRequest } from './StudioProjectAccess';

/*** Describe the server-verified principal and tenant of one request. */
export type VerifiedStudioContext = Readonly<{
  attributes?: AuthorizationAttributes;
  principal: AuthorizationPrincipal;
  tenantId: string;
}>;

/*** Describe the provider capabilities a trusted host must inject for online operation. */
export type CloudStudioCapabilities = Readonly<{
  /** Evaluate the exact action and resource through the configured authorization provider. */
  authorization: Readonly<{
    decideAsync(request: AuthorizationDecisionRequest): Promise<AuthorizationDecision>;
  }>;
  /** Issue one operation-scoped credential for an explicit allow decision. */
  issueCredentialAsync(
    input: Readonly<{ decision: AuthorizationDecision; request: AuthorizationDecisionRequest }>,
  ): Promise<DbResult<Readonly<{ accessToken: string }>>>;
  /** Build a repository scoped to one verified tenant and caller-scoped credential. */
  createRepository(input: Readonly<{ accessToken: string; tenantId: string }>): ProjectRepository;
  /** Authenticate the request and resolve its verified principal and tenant. */
  resolveContextAsync(request: StudioApiRequest): Promise<undefined | VerifiedStudioContext>;
  /** Allocate an isolated trusted materialization workspace for one tenant project. */
  allocateWorkspaceAsync(input: Readonly<{ projectId: string; tenantId: string }>): Promise<string>;
}>;
