import type { ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useManifestContext } from '@ankhorage/runtime';
import { ZoraProvider } from '@ankhorage/zora';
import { BottomSheet, BottomSheetScrollView } from '@ankhorage/zora/bottom-sheet';
import { View } from '@ankhorage/zora/view';

/*** Present the selected project beside the desktop grid or immediately over the mobile grid. */
export function StudioProjectDetailPane({
  children,
  selectedProjectId,
}: {
  readonly children?: ReactNode;
  readonly selectedProjectId?: string;
}) {
  const { manifest, stateAdapter } = useManifestContext();
  const { height, width } = useWindowDimensions();
  if (width >= 1024)
    return (
      <View flex={3} minWidth={0}>
        {children}
      </View>
    );
  return (
    <GestureHandlerRootView>
      <ZoraProvider
        bottomSheet
        mode={manifest.activeThemeMode}
        themeConfig={manifest.themes[manifest.activeThemeId]}
      >
        <BottomSheet
          enableDynamicSizing={false}
          open={selectedProjectId !== undefined && selectedProjectId !== ''}
          snapPoints={['80%']}
          onDismiss={() => stateAdapter?.set(['workspace', 'selectedProject'], null)}
        >
          <BottomSheetScrollView style={{ maxHeight: height * 0.8 }}>
            {children}
          </BottomSheetScrollView>
        </BottomSheet>
      </ZoraProvider>
    </GestureHandlerRootView>
  );
}
