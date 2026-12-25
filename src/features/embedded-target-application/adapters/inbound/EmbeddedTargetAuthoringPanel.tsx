import type { StateAdapter } from '@ankhorage/contracts';
import { Button } from '@ankhorage/zora/button';
import { Text } from '@ankhorage/zora/text';
import { ScrollView, View } from '@ankhorage/zora/view';

import type {
  EmbeddedTargetAuthoringSurface,
  EmbeddedTargetAuthoringTab,
  EmbeddedTargetScope,
} from '@/types/embeddedTargetApplication';

import { EmbeddedTargetAuthoringRoute } from './EmbeddedTargetAuthoringRoute';
import { EmbeddedTargetAuthoringTabs } from './EmbeddedTargetAuthoringTabs';

const EMPTY_TAB_HINTS = new Map<EmbeddedTargetAuthoringTab, string>([
  ['bindings', 'Select an element on the canvas to edit its bindings.'],
  ['media', 'The media pool is unavailable for this project.'],
  ['properties', 'Select an element on the canvas to edit its properties.'],
  ['screen-detail', 'Select a screen to see its details and layers.'],
  ['screens', 'The screen browser is unavailable for this project.'],
  ['theme', 'Theme authoring is unavailable for this project.'],
]);

/*** Show one tool tab's published authoring surface, or say what it still needs. */
export function EmbeddedTargetAuthoringPanel({
  authoringStateAdapter,
  onSelectScreen,
  onSelectTab,
  onSelectThemeSurface,
  scope,
  surfaces,
  tab,
  tabs,
  themeSurface,
}: {
  readonly authoringStateAdapter: StateAdapter | undefined;
  readonly onSelectScreen: (screenId: string) => void;
  readonly onSelectTab: (tab: EmbeddedTargetAuthoringTab) => void;
  readonly onSelectThemeSurface: (label: string) => void;
  readonly scope: EmbeddedTargetScope;
  readonly surfaces: readonly EmbeddedTargetAuthoringSurface[];
  readonly tab: EmbeddedTargetAuthoringTab;
  readonly tabs: readonly EmbeddedTargetAuthoringTab[];
  readonly themeSurface: string | undefined;
}) {
  const offered = surfaces.filter((surface) => surface.tab === tab);
  const active = offered.find(({ label }) => label === themeSurface) ?? offered.at(0);
  return (
    <View flex={1} minHeight={0}>
      <EmbeddedTargetAuthoringTabs active={tab} onSelect={onSelectTab} tabs={tabs} />
      {offered.length > 1 ? (
        <View>
          <ScrollView accessibilityLabel="Theme sections" horizontal>
            <View direction="row" gap="xs" p="xs">
              {offered.map(({ label }) => (
                <Button
                  key={label}
                  onPress={() => onSelectThemeSurface(label)}
                  size="s"
                  variant={label === active?.label ? 'soft' : 'ghost'}
                >
                  {label}
                </Button>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}
      {active === undefined ? (
        <View p="s">
          <Text>{EMPTY_TAB_HINTS.get(tab)}</Text>
        </View>
      ) : (
        <ScrollView flex={1} minHeight={0}>
          <EmbeddedTargetAuthoringRoute
            // A new route or route value starts a fresh surface; drafts stay in the state adapter.
            key={`${active.routeId}:${JSON.stringify(active.params)}`}
            authoringStateAdapter={authoringStateAdapter}
            onSelectScreen={onSelectScreen}
            routeId={active.routeId}
            routeParameters={active.params}
            scope={scope}
          />
        </ScrollView>
      )}
    </View>
  );
}
