import type { EmbeddedTargetAuthoringTab } from '@/types/embeddedTargetApplication';

import type { AuthoringPanelLayout } from './resolveAuthoringPanelLayout';

/*** Reserve a contextual desktop surface for API information without widening ordinary inspectors. */
export function resolveAuthoringWorkspacePresentation(
  layout: AuthoringPanelLayout | undefined,
  tab: EmbeddedTargetAuthoringTab,
): 'contextual' | AuthoringPanelLayout | undefined {
  return layout !== 'sheet' && tab === 'api-admin' ? 'contextual' : layout;
}
