import type { AppManifest, DataSourceDiagnostic, StateAdapter, UiNode } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import {
  type AnkhAuthoringDraftMutationRequest,
  applyAnkhAuthoringDraftMutation,
} from '@ankhorage/templates/authoring';

import type { AuthoringDraft } from '@/types/authoringDraft';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringBindingCapabilities } from '../domain/createAuthoringBindingCapabilities';
import { createAuthoringDraftContext } from '../domain/createAuthoringDraftContext';
import { createAuthoringDraftPath } from '../domain/createAuthoringDraftPath';
import { createAuthoringDraftStore } from '../domain/createAuthoringDraftStore';
import { isStructureMutationPayload } from '../utils/isStructureMutationPayload';

/***
 * Compose the Edit-only draft capability for one selected node. Templates applies each control
 * mutation; Studio only checks request identity and scope and stores the returned value, reporting
 * a rejected state write with the adapter's own error.
 */
export function createAuthoringDraftExecutor(input: {
  readonly manifest: AppManifest;
  readonly node: UiNode;
  readonly projectId: string;
  readonly revisionId: string;
  readonly screenId: string;
  readonly stateAdapter: StateAdapter;
}): RuntimeCapabilityExecutor {
  const { manifest, node, projectId, revisionId, screenId, stateAdapter } = input;
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, node.id);
  const store = createAuthoringDraftStore(stateAdapter, statePath);

  return (args) => {
    if (args.capability !== DRAFT_MUTATION_CAPABILITY)
      return Promise.resolve(rejected('missing-adapter', 'The draft capability is unavailable.'));
    const request = readDraftRequest(args.input, input);
    if (request === undefined)
      return Promise.resolve(
        rejected('invalid-input', 'The request does not address the selected node draft.'),
      );
    const draft: AuthoringDraft | undefined = store.getSnapshot();
    const result = applyAnkhAuthoringDraftMutation({
      authoringInputs: {
        bindingCapabilities: createAuthoringBindingCapabilities(manifest),
        screenId,
        ...(draft === undefined ? {} : { draft: createAuthoringDraftContext(draft, statePath) }),
      },
      componentDataBindingRegistry: manifest.dataBindings ?? {},
      request,
      theme: manifest.themes[manifest.activeThemeId],
      uiNode: node,
    });
    if (result.status === 'rejected')
      return Promise.resolve(rejected('invalid-input', result.reason));
    const written = stateAdapter.set(request.draftPath, result.value);
    return Promise.resolve(
      written.ok ? { data: null, ok: true } : rejected(written.error.code, written.error.message),
    );
  };
}

/*** Accept only a mutation for the active project, loaded revision, screen and node. */
function readDraftRequest(
  value: unknown,
  scope: {
    readonly node: UiNode;
    readonly projectId: string;
    readonly revisionId: string;
    readonly screenId: string;
  },
): AnkhAuthoringDraftMutationRequest | undefined {
  if (!isRecord(value)) return undefined;
  const { projectId, revisionId, ...request } = value;
  return projectId === scope.projectId &&
    revisionId === scope.revisionId &&
    isDraftMutationRequest(request) &&
    request.screenId === scope.screenId &&
    request.nodeId === scope.node.id
    ? request
    : undefined;
}

/*** Check the identity fields and mutation shape of one resolved draft event. */
function isDraftMutationRequest(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & AnkhAuthoringDraftMutationRequest {
  return (
    typeof value.nodeId === 'string' &&
    typeof value.screenId === 'string' &&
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
