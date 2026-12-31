import type { StateAdapter } from '@ankhorage/contracts';
import { Button } from '@ankhorage/zora/button';
import { SegmentedControl } from '@ankhorage/zora/segmented-control';
import { Text } from '@ankhorage/zora/text';
import { ScrollView, View } from '@ankhorage/zora/view';

import type {
  EmbeddedTargetAuthoringSurface,
  EmbeddedTargetAuthoringTab,
  EmbeddedTargetScope,
  EmbeddedTargetScreenBrowserPresentation,
} from '@/types/embeddedTargetApplication';

import { EmbeddedTargetApiAdminPresentation } from './EmbeddedTargetApiAdminPresentation';
import { EmbeddedTargetAuthoringRoute } from './EmbeddedTargetAuthoringRoute';
import { EmbeddedTargetAuthoringTabs } from './EmbeddedTargetAuthoringTabs';

const EMPTY_TAB_HINTS = new Map<EmbeddedTargetAuthoringTab, string>([
  ['bindings', 'Select an element on the canvas to edit its bindings.'],
  ['media', 'The media pool is unavailable for this project.'],
  ['navigation', 'This project has no stack navigator to configure.'],
  ['properties', 'Select an element on the canvas to edit its properties.'],
  ['screen-detail', 'Select a screen to see its details and layers.'],
  ['screens', 'The screen browser is unavailable for this project.'],
  ['theme', 'Theme authoring is unavailable for this project.'],
]);

/*** Show one tool tab's published authoring surface, or say what it still needs. */
export function EmbeddedTargetAuthoringPanel({
  authoringStateAdapter,
  onSelectScreen,
  onSelectScreenBrowserPresentation,
  onSelectTab,
  onSelectThemeSurface,
  scope,
  surfaces,
  tab,
  tabs,
  themeSurface,
  screenBrowserPresentation,
}: {
  readonly authoringStateAdapter: StateAdapter | undefined;
  readonly scope: EmbeddedTargetScope;
  readonly screenBrowserPresentation: EmbeddedTargetScreenBrowserPresentation;
  readonly surfaces: readonly EmbeddedTargetAuthoringSurface[];
  readonly tab: EmbeddedTargetAuthoringTab;
  readonly tabs: readonly EmbeddedTargetAuthoringTab[];
  readonly themeSurface: string | undefined;
  readonly onSelectScreen: (screenId: string) => void;
  readonly onSelectScreenBrowserPresentation: (
    presentation: EmbeddedTargetScreenBrowserPresentation,
  ) => void;
  readonly onSelectTab: (tab: EmbeddedTargetAuthoringTab) => void;
  readonly onSelectThemeSurface: (label: string) => void;
}) {
  const offered = surfaces.filter((surface) => surface.tab === tab);
  const active = offered.find(({ label }) => label === themeSurface) ?? offered.at(0);
  return (
    <View flex={1} minHeight={0}>
      <EmbeddedTargetAuthoringTabs active={tab} tabs={tabs} onSelect={onSelectTab} />
      {tab === 'screens' ? (
        <View p="xs" when={{ base: false, md: true }}>
          <SegmentedControl
            items={[
              { label: 'List', value: 'vertical-list' },
              { label: 'Cards', value: 'card-pile' },
            ]}
            size="s"
            value={screenBrowserPresentation}
            onValueChange={(value) =>
              onSelectScreenBrowserPresentation(value === 'card-pile' ? value : 'vertical-list')
            }
          />
        </View>
      ) : null}
      {tab === 'api-admin' || offered.length <= 1 ? null : (
        <View>
          <ScrollView
            horizontal
            accessibilityLabel={tab === 'navigation' ? 'Navigation stacks' : 'Theme sections'}
          >
            <View direction="row" gap="xs" p="xs">
              {offered.map(({ label }) => (
                <Button
                  key={label}
                  size="s"
                  variant={label === active?.label ? 'soft' : 'ghost'}
                  onPress={() => onSelectThemeSurface(label)}
                >
                  {label}
                </Button>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
      <ScrollView flex={1} minHeight={0}>
        {tab === 'api-admin' ? (
          <EmbeddedTargetApiAdminPresentation manifest={scope.manifest} />
        ) : active === undefined ? (
          <View p="s">
            <Text>{EMPTY_TAB_HINTS.get(tab)}</Text>
          </View>
        ) : (
          <EmbeddedTargetAuthoringRoute
            authoringStateAdapter={authoringStateAdapter}
            // A new route or route value starts a fresh surface; drafts stay in the state adapter.
            key={`${active.routeId}:${JSON.stringify([active.params, active.navigatorPath])}`}
            navigatorPath={active.navigatorPath}
            routeId={active.routeId}
            routeParameters={active.params}
            scope={scope}
            screenBrowserPresentation={screenBrowserPresentation}
            onSelectScreen={onSelectScreen}
          />
        )}
      </ScrollView>
    </View>
  );
}
