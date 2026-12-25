import { Button } from '@ankhorage/zora/button';
import { ScrollView, View } from '@ankhorage/zora/view';

import type { EmbeddedTargetAuthoringTab } from '@/types/embeddedTargetApplication';

const TAB_LABELS = new Map<EmbeddedTargetAuthoringTab, string>([
  ['bindings', 'Bindings'],
  ['media', 'Media'],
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
  readonly active?: EmbeddedTargetAuthoringTab;
  readonly onSelect: (tab: EmbeddedTargetAuthoringTab) => void;
  readonly tabs: readonly EmbeddedTargetAuthoringTab[];
}) {
  return (
    // The wrapper keeps the horizontal ScrollView at its content height instead of growing.
    <View>
      <ScrollView accessibilityLabel="Authoring tools" horizontal>
        <View direction="row" gap="xs" p="xs">
          {tabs.map((tab) => (
            <Button
              key={tab}
              onPress={() => onSelect(tab)}
              size="s"
              variant={tab === active ? 'solid' : 'outline'}
            >
              {TAB_LABELS.get(tab) ?? tab}
            </Button>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
