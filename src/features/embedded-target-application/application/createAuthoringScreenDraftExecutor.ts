import type { StateAdapter } from '@ankhorage/contracts';
import {
  type AnkhAuthoringScreenDraftContext,
  applyAnkhScreenDraftMutation,
} from '@ankhorage/templates/authoring';

import { SCREEN_DRAFT_MUTATION_CAPABILITY } from '../constants/screenMutation';
import { createAuthoringScreenDraftPath } from '../domain/createAuthoringScreenDraftPath';

import { createAuthoringValueDraftExecutor } from './createAuthoringValueDraftExecutor';

/*** Compose the Edit-only blank screen draft capability over Templates' screen draft mutation. */
export function createAuthoringScreenDraftExecutor(input: {
  readonly projectId: string;
  readonly revisionId: string;
  readonly stateAdapter: StateAdapter;
}) {
  const statePath = createAuthoringScreenDraftPath(input.projectId, input.revisionId);
  return createAuthoringValueDraftExecutor<AnkhAuthoringScreenDraftContext['value']>({
    ...input,
    apply: (stored, request) =>
      applyAnkhScreenDraftMutation({
        draft: { capability: SCREEN_DRAFT_MUTATION_CAPABILITY, statePath, value: stored },
        request,
      }),
    capability: SCREEN_DRAFT_MUTATION_CAPABILITY,
    statePath,
  });
}
