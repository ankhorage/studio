import { MEDIA_ASSET_KINDS, type StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import type { EmbeddedTargetScope } from '@/types/embeddedTargetApplication';

import { createAuthoringMediaDraftExecutor } from '../../application/createAuthoringMediaDraftExecutor';
import { MEDIA_DRAFT_MUTATION_CAPABILITY } from '../../constants/authoringMutation';
import { createAuthoringMediaDraftContext } from '../../domain/createAuthoringMediaDraftContext';
import { createAuthoringMediaDraftPath } from '../../domain/createAuthoringMediaDraftPath';

import { useAuthoringValueDraft } from './useAuthoringValueDraft';

const EMPTY_MEDIA_DRAFT = { kind: MEDIA_ASSET_KINDS[0], name: '', url: '' };

/*** Expose the URL media draft of the active project revision and its Edit-only draft capability. */
export function useAuthoringMediaDraft(
  scope: EmbeddedTargetScope,
  stateAdapter: StateAdapter | undefined,
  baseExecutor: RuntimeCapabilityExecutor | undefined,
) {
  const { capabilityExecutor, path, value } = useAuthoringValueDraft({
    baseExecutor,
    capability: MEDIA_DRAFT_MUTATION_CAPABILITY,
    createExecutor: createAuthoringMediaDraftExecutor,
    createPath: createAuthoringMediaDraftPath,
    initialValue: EMPTY_MEDIA_DRAFT,
    scope,
    stateAdapter,
  });

  return {
    capabilityExecutor,
    mediaDraft: path === undefined ? undefined : createAuthoringMediaDraftContext(value, path),
  };
}
