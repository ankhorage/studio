import { Button } from '@ankhorage/zora/button';
import { ScrollView, View } from '@ankhorage/zora/view';

import type { EmbeddedTargetAuthoringTab } from '@/types/embeddedTargetApplication';

const TAB_LABELS = new Map<EmbeddedTargetAuthoringTab, string>([
  ['api-admin', 'API and admin'],
  ['bindings', 'Bindings'],
  ['media', 'Media'],
  ['navigation', 'Navigation'],
  ['properties', 'Properties'],
  ['screen-detail', 'Details'],
  ['screens', 'Screens'],
  ['theme', 'Theme'],
]);

/*** Offer one horizontally scrollable strip of authoring tool tabs. */
export function EmbeddedTargetAuthoringTabs({
  active,
  onSelect,
  tabs,
}: {
  readonly tabs: readonly EmbeddedTargetAuthoringTab[];
  readonly active?: EmbeddedTargetAuthoringTab;
  readonly onSelect: (tab: EmbeddedTargetAuthoringTab) => void;
}) {
  return (
    // The wrapper keeps the horizontal ScrollView at its content height instead of growing.
    <View>
      <ScrollView horizontal accessibilityLabel="Authoring tools">
        <View direction="row" gap="xs" p="xs">
          {tabs.map((tab) => (
            <Button
              key={tab}
              size="s"
              variant={tab === active ? 'solid' : 'outline'}
              onPress={() => onSelect(tab)}
            >
              {TAB_LABELS.get(tab) ?? tab}
            </Button>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
