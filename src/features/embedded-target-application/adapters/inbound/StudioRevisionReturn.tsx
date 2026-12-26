import { useCallback, useEffect } from 'react';

import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Button } from '@ankhorage/zora/button';

/***
 * Lead from revision Preview and Compare back to the current editor.
 *
 * A successful restore closes both revision canvases too, so the restored draft is what stays open.
 */
export function StudioRevisionReturn() {
  const { resultSlots, writeResultSlot } = useRuntimeRendererConfig();
  const restoredProject = resultSlots?.restoredProject;
  const viewingRevision =
    resultSlots?.previewRevision !== undefined || resultSlots?.comparisonRevision !== undefined;
  const closeRevisionViews = useCallback(() => {
    writeResultSlot?.('previewRevision', undefined);
    writeResultSlot?.('comparisonRevision', undefined);
  }, [writeResultSlot]);
  useEffect(() => {
    if (restoredProject !== undefined) closeRevisionViews();
  }, [closeRevisionViews, restoredProject]);
  return viewingRevision ? (
    <Button size="s" variant="outline" onPress={closeRevisionViews}>
      Back to current
    </Button>
  ) : null;
}
