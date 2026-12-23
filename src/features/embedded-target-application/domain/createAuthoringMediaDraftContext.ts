import type {
  AnkhAuthoringMediaDraft,
  AnkhAuthoringMediaDraftContext,
} from '@ankhorage/templates/authoring';

import { MEDIA_DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';

/***
 * Expose the stored URL media draft through the published context. There is no context while state
 * does not hold a draft, so no registration control is offered for it.
 */
export function createAuthoringMediaDraftContext(
  value: AnkhAuthoringMediaDraft | undefined,
  statePath: readonly string[],
): AnkhAuthoringMediaDraftContext | undefined {
  return value === undefined
    ? undefined
    : { capability: MEDIA_DRAFT_MUTATION_CAPABILITY, statePath, value };
}
