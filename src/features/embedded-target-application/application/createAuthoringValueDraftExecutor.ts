import type { DataSourceDiagnostic, StateAdapter, StateValue } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import type { ApplyAnkhMediaDraftMutationInput } from '@ankhorage/templates/authoring';

import { isStructureMutationPayload } from '../utils/isStructureMutationPayload';

/***
 * Compose one Edit-only value draft capability. Templates applies each control mutation; Studio only
 * checks request identity and scope and stores the returned value, reporting a failed state read or
 * write with the adapter's own error.
 */
export function createAuthoringValueDraftExecutor<TDraft extends object>(input: {
  readonly capability: string;
  readonly projectId: string;
  readonly revisionId: string;
  readonly stateAdapter: StateAdapter;
  readonly statePath: readonly string[];
  readonly apply: (stored: TDraft, request: ValueDraftMutationRequest) => ValueDraftResult;
}): RuntimeCapabilityExecutor {
  const { apply, capability, projectId, revisionId, stateAdapter, statePath } = input;

  return (args) => {
    if (args.capability !== capability)
      return Promise.resolve(rejected('missing-adapter', 'The draft capability is unavailable.'));
    const request = readDraftRequest(args.input, projectId, revisionId);
    if (request === undefined)
      return Promise.resolve(
        rejected('invalid-input', 'The request does not address the active draft.'),
      );
    const stored = stateAdapter.get<TDraft & StateValue>(statePath);
    if (!stored.ok) return Promise.resolve(rejected(stored.error.code, stored.error.message));
    const current = 'data' in stored ? stored.data : undefined;
    if (current === undefined)
      return Promise.resolve(rejected('invalid-input', 'There is no draft to update.'));
    const result = apply(current, request);
    if (result.status === 'rejected')
      return Promise.resolve(rejected('invalid-input', result.reason));
    const written = stateAdapter.set(statePath, result.value);
    return Promise.resolve(
      written.ok ? { data: null, ok: true } : rejected(written.error.code, written.error.message),
    );
  };
}

type ValueDraftMutationRequest = ApplyAnkhMediaDraftMutationInput['request'];

type ValueDraftResult =
  | { readonly reason: string; readonly status: 'rejected' }
  | { readonly status: 'updated'; readonly value: StateValue };

/*** Accept only a Structure mutation for the active project and loaded revision. */
function readDraftRequest(
  value: unknown,
  projectId: string,
  revisionId: string,
): undefined | ValueDraftMutationRequest {
  if (!isRecord(value) || value.projectId !== projectId || value.revisionId !== revisionId)
    return undefined;
  const { projectId: _projectId, revisionId: _revisionId, ...request } = value;
  return isDraftMutationRequest(request) ? request : undefined;
}

/*** Check the draft identity and mutation shape of one resolved draft event. */
function isDraftMutationRequest(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & ValueDraftMutationRequest {
  return (
    Array.isArray(value.draftPath) &&
    value.draftPath.every((entry) => typeof entry === 'string') &&
    isStructureMutationPayload(value)
  );
}

/*** Check the record boundary without accepting arrays as capability object input. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Return one normalized Runtime diagnostic without changing the current draft. */
function rejected(code: DataSourceDiagnostic['code'], message: string) {
  return { diagnostics: [{ code, message, severity: 'error' }], ok: false } as const;
}
