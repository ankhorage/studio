import type {
  EmbeddedTargetAuthoringTab,
  EmbeddedTargetAuthoringToolState,
} from '@/types/embeddedTargetApplication';

/*** Focus one tool tab while the other side of the canvas keeps showing its own last tab. */
export function selectAuthoringTab(
  state: EmbeddedTargetAuthoringToolState,
  tab: EmbeddedTargetAuthoringTab,
): EmbeddedTargetAuthoringToolState {
  return tab === 'screens' || tab === 'screen-detail'
    ? { ...state, focus: 'screens', screensTab: tab }
    : { ...state, focus: 'inspector', inspectorTab: tab };
}
