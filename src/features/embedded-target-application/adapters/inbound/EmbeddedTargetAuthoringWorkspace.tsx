import { type Dispatch, type ReactNode, type SetStateAction, useMemo, useState } from 'react';
import { View as NativeView, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { StateAdapter } from '@ankhorage/contracts';
import { useManifestContext } from '@ankhorage/runtime';
import { ZoraProvider } from '@ankhorage/zora';
import { BottomSheet, BottomSheetScrollView } from '@ankhorage/zora/bottom-sheet';
import { View } from '@ankhorage/zora/view';

import type {
  EmbeddedTargetAuthoringTab,
  EmbeddedTargetAuthoringToolState,
  EmbeddedTargetNavigation,
  EmbeddedTargetScope,
} from '@/types/embeddedTargetApplication';

import { createAuthoringSurfaces } from '../../domain/createAuthoringSurfaces';
import { createLiveAuthoringConfiguration } from '../../domain/createLiveAuthoringConfiguration';
import { resolveAuthoringPanelLayout } from '../../domain/resolveAuthoringPanelLayout';
import { resolveAuthoringWorkspacePresentation } from '../../domain/resolveAuthoringWorkspacePresentation';
import { resolveTargetScreenRouteChain } from '../../domain/resolveTargetScreenRouteChain';
import { selectAuthoringTab } from '../../domain/selectAuthoringTab';
import { createNestedRouteParams } from '../../utils/createNestedRouteParams';

import { EmbeddedTargetAuthoringPanel } from './EmbeddedTargetAuthoringPanel';
import { EmbeddedTargetAuthoringTabs } from './EmbeddedTargetAuthoringTabs';

const SHEET_HEIGHT_RATIO = 0.8;
const SCREEN_TABS = ['screens', 'screen-detail'] as const;
const INSPECTOR_TABS = ['properties', 'bindings', 'theme', 'media', 'api-admin'] as const;
const ALL_TABS = [...SCREEN_TABS, ...INSPECTOR_TABS];
const PANEL_FRAME = {
  bg: 'surface',
  borderColor: 'border',
  borderWidth: 1,
  minHeight: 0,
  radius: 'l',
} as const;
const styles = StyleSheet.create({
  canvasHidden: { display: 'none' },
  inspector: { width: 300 },
  root: { flex: 1, minHeight: 0 },
  screenTools: { width: 240 },
});

/***
 * Place Studio's authoring tools around the one live target canvas passed as children.
 *
 * The tools exist only under Edit authority. The canvas keeps its position in the tree when a tool is
 * opened, switched or closed and when the layout changes, so the target is never remounted.
 */
export function EmbeddedTargetAuthoringWorkspace({
  authoringStateAdapter,
  children,
  navigation,
  onToolsChange,
  scope,
  tools,
}: {
  readonly authoringStateAdapter: StateAdapter | undefined;
  readonly children: ReactNode;
  readonly navigation: EmbeddedTargetNavigation & { isReady(): boolean };
  readonly onToolsChange: Dispatch<SetStateAction<EmbeddedTargetAuthoringToolState>>;
  readonly scope: EmbeddedTargetScope;
  /** Owned by the caller, so it outlives this workspace when a new revision replaces it. */
  readonly tools: EmbeddedTargetAuthoringToolState;
}) {
  const { manifest: studioManifest } = useManifestContext();
  const { height } = useWindowDimensions();
  const [width, setWidth] = useState<number>();
  const { authoringExecutor, manifest, projectId, revisionId, selectedComponentId } = scope;
  const screenId = Object.values(manifest.screens).find(({ id }) => id === tools.screenId)?.id;
  const surfaces = useMemo(
    () =>
      authoringExecutor === undefined || projectId === undefined || revisionId === undefined
        ? undefined
        : createAuthoringSurfaces(
            createLiveAuthoringConfiguration(manifest, projectId, revisionId, {
              nodeId: selectedComponentId,
            }).routes,
            { screenId, selectedComponentId },
          ),
    [authoringExecutor, manifest, projectId, revisionId, screenId, selectedComponentId],
  );
  const layout = surfaces === undefined ? undefined : resolveAuthoringPanelLayout(width);
  const focusedTab = tools.focus === 'screens' ? tools.screensTab : tools.inspectorTab;
  const presentation = resolveAuthoringWorkspacePresentation(layout, focusedTab);
  const selectTab = (tab: EmbeddedTargetAuthoringTab) =>
    onToolsChange((current) => selectAuthoringTab(current, tab));
  const selectScreen = (selectedScreenId: string) => {
    onToolsChange((current) => ({
      ...selectAuthoringTab(current, 'screen-detail'),
      screenId: selectedScreenId,
    }));
    const chain = resolveTargetScreenRouteChain(manifest.navigator, selectedScreenId);
    if (chain === undefined || !navigation.isReady()) return;
    const [first, ...rest] = chain;
    navigation.navigate(first, createNestedRouteParams(rest, {}));
  };
  const renderPanel = (
    tab: EmbeddedTargetAuthoringTab,
    tabs: readonly EmbeddedTargetAuthoringTab[],
  ) => (
    <EmbeddedTargetAuthoringPanel
      authoringStateAdapter={authoringStateAdapter}
      scope={scope}
      screenBrowserPresentation={tools.screenBrowserPresentation}
      surfaces={surfaces ?? []}
      tab={tab}
      tabs={tabs}
      themeSurface={tools.themeSurface}
      onSelectScreen={selectScreen}
      onSelectScreenBrowserPresentation={(screenBrowserPresentation) =>
        onToolsChange((current) => ({ ...current, screenBrowserPresentation }))
      }
      onSelectTab={selectTab}
      onSelectThemeSurface={(themeSurface) =>
        onToolsChange((current) => ({ ...current, themeSurface }))
      }
    />
  );

  return (
    <ZoraProvider
      bottomSheet
      mode={studioManifest.activeThemeMode}
      themeConfig={studioManifest.themes[studioManifest.activeThemeId]}
    >
      {/* The sheet's gestures and the screen carousel need a root, which the app shell lacks. */}
      <GestureHandlerRootView style={styles.root}>
        {/* ZORA's View reports no layout, so a native wrapper measures the shared area. */}
        <NativeView
          style={styles.root}
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        >
          <View
            direction={presentation === 'sheet' ? 'column' : 'row'}
            flex={1}
            gap={presentation === 'sheet' ? undefined : 's'}
            minHeight={0}
          >
            {presentation === 'split' ? (
              <View {...PANEL_FRAME} accessibilityLabel="Screen tools" style={styles.screenTools}>
                {renderPanel(tools.screensTab, SCREEN_TABS)}
              </View>
            ) : null}
            <View
              {...PANEL_FRAME}
              flex={1}
              key="canvas"
              minWidth={0}
              style={presentation === 'contextual' ? styles.canvasHidden : undefined}
            >
              {children}
            </View>
            {presentation === 'split' || presentation === 'side' ? (
              <View {...PANEL_FRAME} accessibilityLabel="Inspector" style={styles.inspector}>
                {presentation === 'split'
                  ? renderPanel(tools.inspectorTab, INSPECTOR_TABS)
                  : renderPanel(focusedTab, ALL_TABS)}
              </View>
            ) : null}
            {presentation === 'contextual' ? (
              <View {...PANEL_FRAME} accessibilityLabel="API and admin workspace" flex={1}>
                {renderPanel('api-admin', ALL_TABS)}
              </View>
            ) : null}
            {presentation === 'sheet' ? (
              <>
                <EmbeddedTargetAuthoringTabs
                  tabs={ALL_TABS}
                  onSelect={(tab) =>
                    onToolsChange((current) => ({
                      ...selectAuthoringTab(current, tab),
                      sheetOpen: true,
                    }))
                  }
                />
                <BottomSheet
                  enableDynamicSizing={false}
                  open={tools.sheetOpen}
                  snapPoints={[`${SHEET_HEIGHT_RATIO * 100}%`]}
                  onDismiss={() => onToolsChange((current) => ({ ...current, sheetOpen: false }))}
                >
                  <BottomSheetScrollView style={{ maxHeight: height * SHEET_HEIGHT_RATIO }}>
                    {renderPanel(focusedTab, ALL_TABS)}
                  </BottomSheetScrollView>
                </BottomSheet>
              </>
            ) : null}
          </View>
        </NativeView>
      </GestureHandlerRootView>
    </ZoraProvider>
  );
}
