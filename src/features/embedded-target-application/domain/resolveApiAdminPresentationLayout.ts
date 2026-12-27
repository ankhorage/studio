const WIDE_PRESENTATION_MIN_WIDTH = 840;

/*** Select the API presentation from the width allocated to its own container. */
export function resolveApiAdminPresentationLayout(containerWidth: number | undefined) {
  return containerWidth !== undefined && containerWidth >= WIDE_PRESENTATION_MIN_WIDTH
    ? 'wide'
    : 'narrow';
}
