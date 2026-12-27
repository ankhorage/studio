// Widths of the area shared by the canvas and the tools, not of the window around it.
const SIDE_PANEL_MIN_WIDTH = 600;
const SPLIT_PANELS_MIN_WIDTH = 800;

export type AuthoringPanelLayout = 'sheet' | 'side' | 'split';

/*** Choose how the authoring tools sit around the canvas; an unmeasured area shows no tools yet. */
export function resolveAuthoringPanelLayout(
  width: number | undefined,
): AuthoringPanelLayout | undefined {
  if (width === undefined) return undefined;
  if (width >= SPLIT_PANELS_MIN_WIDTH) return 'split';
  return width >= SIDE_PANEL_MIN_WIDTH ? 'side' : 'sheet';
}
