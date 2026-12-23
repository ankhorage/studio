import { Button } from '@ankhorage/zora/button';
import { View } from '@ankhorage/zora/view';

import type {
  EmbeddedTargetAuthoringNavigationItem,
  EmbeddedTargetNavigationContainer,
} from '@/types/embeddedTargetApplication';

import { openAuthoringRoute } from '../../application/openAuthoringRoute';

/***
 * Render the Studio-owned Edit controls that open the registered authoring routes.
 *
 * The controls are mounted beside the embedded target application, so they keep Studio's theme and
 * never become part of the target's screens. Without any openable route nothing is rendered.
 */
export function EmbeddedTargetAuthoringNavigation({
  items,
  navigation,
}: {
  readonly items: readonly EmbeddedTargetAuthoringNavigationItem[];
  readonly navigation: EmbeddedTargetNavigationContainer;
}) {
  if (items.length === 0) return null;
  return (
    <View accessibilityLabel="Authoring navigation" direction="row" gap="xs" p="xs" wrap="wrap">
      {items.map((item) => (
        <Button
          key={item.routeName}
          onPress={() => openAuthoringRoute(navigation, item)}
          size="s"
          variant="outline"
        >
          {item.label}
        </Button>
      ))}
    </View>
  );
}
