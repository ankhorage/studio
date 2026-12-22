import { Button } from '@ankhorage/zora/button';
import { View } from '@ankhorage/zora/view';
import { useNavigation } from '@react-navigation/native';
import type { ReactNode } from 'react';

import type {
  EmbeddedTargetAuthoringNavigationItem,
  EmbeddedTargetNavigation,
} from '@/types/embeddedTargetApplication';

import { resolveRootNavigation } from '../../utils/resolveRootNavigation';

/***
 * Frame one embedded route with the Edit controls that open the registered authoring routes.
 *
 * The controls live inside the embedded tree because only it can reach the isolated Navigator. The
 * frame stays mounted without them so that switching to Preview keeps the route's own state.
 */
export function EmbeddedTargetAuthoringNavigation({
  children,
  items,
}: {
  readonly children: ReactNode;
  readonly items: readonly EmbeddedTargetAuthoringNavigationItem[];
}) {
  const navigation = useNavigation<EmbeddedTargetNavigation>();
  return (
    <View flex={1} minHeight={0}>
      {items.length === 0 ? null : (
        <View accessibilityLabel="Authoring navigation" direction="row" gap="xs" p="xs" wrap="wrap">
          {items.map(({ label, params, routeName }) => (
            <Button
              key={routeName}
              onPress={() => resolveRootNavigation(navigation).navigate(routeName, params)}
              size="s"
              variant="outline"
            >
              {label}
            </Button>
          ))}
        </View>
      )}
      <View flex={1} minHeight={0}>
        {children}
      </View>
    </View>
  );
}
