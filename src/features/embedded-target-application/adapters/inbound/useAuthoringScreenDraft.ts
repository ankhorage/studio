import type { StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import type { AnkhAuthoringScreenDraftContext } from '@ankhorage/templates/authoring';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createAuthoringScreenDraftExecutor } from '../../application/createAuthoringScreenDraftExecutor';
import { SCREEN_DRAFT_MUTATION_CAPABILITY } from '../../constants/screenMutation';
import { createAuthoringScreenDraftPath } from '../../domain/createAuthoringScreenDraftPath';

import { useAuthoringValueDraft } from './useAuthoringValueDraft';

const EMPTY_SCREEN_DRAFT = { id: '', name: '', rootNodeId: '' };

/*** Expose the blank screen draft of the active project revision and its Edit-only draft capability. */
export function useAuthoringScreenDraft(
  scope: EmbeddedTargetScope,
  stateAdapter: StateAdapter | undefined,
  baseExecutor: RuntimeCapabilityExecutor | undefined,
) {
  const { capabilityExecutor, path, value } = useAuthoringValueDraft({
    baseExecutor,
    capability: SCREEN_DRAFT_MUTATION_CAPABILITY,
    createExecutor: createAuthoringScreenDraftExecutor,
    createPath: createAuthoringScreenDraftPath,
    initialValue: EMPTY_SCREEN_DRAFT,
    scope,
    stateAdapter,
  });
  const screenDraft: AnkhAuthoringScreenDraftContext | undefined =
    path === undefined || value === undefined
      ? undefined
      : { capability: SCREEN_DRAFT_MUTATION_CAPABILITY, statePath: path, value };

  return { capabilityExecutor, screenDraft };
}
