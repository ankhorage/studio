import type { DataSourceDiagnostic, StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import {
  type AnkhAuthoringMediaDraft,
  applyAnkhMediaDraftMutation,
  type ApplyAnkhMediaDraftMutationInput,
} from '@ankhorage/templates/authoring';

import { MEDIA_DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringMediaDraftContext } from '../domain/createAuthoringMediaDraftContext';
import { createAuthoringMediaDraftPath } from '../domain/createAuthoringMediaDraftPath';
import { isStructureMutationPayload } from '../utils/isStructureMutationPayload';

/***
 * Compose the Edit-only URL media draft capability. Templates applies each control mutation; Studio
 * only checks request identity and scope and stores the returned value, reporting a failed state
 * read or write with the adapter's own error.
 */
export function createAuthoringMediaDraftExecutor(input: {
  readonly projectId: string;
  readonly revisionId: string;
  readonly stateAdapter: StateAdapter;
}): RuntimeCapabilityExecutor {
  const { projectId, revisionId, stateAdapter } = input;
  const statePath = createAuthoringMediaDraftPath(projectId, revisionId);

  return (args) => {
    if (args.capability !== MEDIA_DRAFT_MUTATION_CAPABILITY)
      return Promise.resolve(rejected('missing-adapter', 'The draft capability is unavailable.'));
    const request = readMediaDraftRequest(args.input, projectId, revisionId);
    if (request === undefined)
      return Promise.resolve(
        rejected('invalid-input', 'The request does not address the active media draft.'),
      );
    const stored = stateAdapter.get<AnkhAuthoringMediaDraft & Record<string, string>>(statePath);
    if (!stored.ok) return Promise.resolve(rejected(stored.error.code, stored.error.message));
    const draft = createAuthoringMediaDraftContext(stored.data, statePath);
    if (draft === undefined)
      return Promise.resolve(rejected('invalid-input', 'There is no media draft to update.'));
    const result = applyAnkhMediaDraftMutation({ draft, request });
    if (result.status === 'rejected')
      return Promise.resolve(rejected('invalid-input', result.reason));
    const written = stateAdapter.set(statePath, result.value);
    return Promise.resolve(
      written.ok ? { data: null, ok: true } : rejected(written.error.code, written.error.message),
    );
  };
}

/*** Accept only a Structure mutation for the active project and loaded revision. */
function readMediaDraftRequest(
  value: unknown,
  projectId: string,
  revisionId: string,
): ApplyAnkhMediaDraftMutationInput['request'] | undefined {
  if (!isRecord(value) || value.projectId !== projectId || value.revisionId !== revisionId)
    return undefined;
  const { projectId: _projectId, revisionId: _revisionId, ...request } = value;
  return isMediaDraftMutationRequest(request) ? request : undefined;
}

/*** Check the draft identity and mutation shape of one resolved draft event. */
function isMediaDraftMutationRequest(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & ApplyAnkhMediaDraftMutationInput['request'] {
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
