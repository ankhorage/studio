import type { AnkhAuthoringDraftContext } from '@ankhorage/templates/authoring';

import type { AuthoringDraft } from '@/types/authoringDraft';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';

/***
 * Expose the stored drafts through the published draft context. There is no context while state
 * does not hold the current draft, such as after a rejected write, so no control is offered for it.
 */
export function createAuthoringDraftContext(
  stored: AuthoringDraft | undefined,
  statePath: readonly string[],
  current: AuthoringDraft | undefined = stored,
): AnkhAuthoringDraftContext | undefined {
  if (stored === undefined || stored !== current) return undefined;
  const { eventBindings, propBindings, properties }: Readonly<Record<string, unknown>> = stored;
  // The state holds serializable JSON; Templates validates each value against its own descriptor.
  return {
    capability: DRAFT_MUTATION_CAPABILITY,
    eventBindings,
    propBindings,
    properties,
    statePath,
  } as AnkhAuthoringDraftContext;
}
