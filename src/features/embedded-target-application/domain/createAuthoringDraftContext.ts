import type { AnkhAuthoringDraftContext } from '@ankhorage/templates/authoring';

import type { AuthoringDraft } from '@/types/authoringDraft';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';

/*** Expose the stored drafts through the published draft context. */
export function createAuthoringDraftContext(
  draft: AuthoringDraft,
  statePath: readonly string[],
): AnkhAuthoringDraftContext {
  const { eventBindings, propBindings, properties }: Readonly<Record<string, unknown>> = draft;
  // The state holds serializable JSON; Templates validates each value against its own descriptor.
  return {
    capability: DRAFT_MUTATION_CAPABILITY,
    eventBindings,
    propBindings,
    properties,
    statePath,
  } as AnkhAuthoringDraftContext;
}
