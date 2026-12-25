import type { StateAdapter } from '@ankhorage/contracts';
import {
  type AnkhAuthoringMediaDraft,
  applyAnkhMediaDraftMutation,
} from '@ankhorage/templates/authoring';

import { MEDIA_DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringMediaDraftPath } from '../domain/createAuthoringMediaDraftPath';

import { createAuthoringValueDraftExecutor } from './createAuthoringValueDraftExecutor';

/*** Compose the Edit-only URL media draft capability over Templates' media draft mutation. */
export function createAuthoringMediaDraftExecutor(input: {
  readonly projectId: string;
  readonly revisionId: string;
  readonly stateAdapter: StateAdapter;
}) {
  const statePath = createAuthoringMediaDraftPath(input.projectId, input.revisionId);
  return createAuthoringValueDraftExecutor<AnkhAuthoringMediaDraft>({
    ...input,
    apply: (stored, request) =>
      applyAnkhMediaDraftMutation({
        draft: { capability: MEDIA_DRAFT_MUTATION_CAPABILITY, statePath, value: stored },
        request,
      }),
    capability: MEDIA_DRAFT_MUTATION_CAPABILITY,
    statePath,
  });
}
