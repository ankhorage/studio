import type { ReactNode } from 'react';
import { View as NativeView, StyleSheet, useWindowDimensions } from 'react-native';

import { View } from '@ankhorage/zora/view';

const SIDE_PANEL_MIN_WINDOW_WIDTH = 768;
const WIDE_WINDOW_WIDTH = 1024;
const styles = StyleSheet.create({
  bottom: { bottom: 0, height: '80%', left: 0, position: 'absolute', right: 0, zIndex: 1 },
  hidden: { display: 'none' },
  side: { bottom: 0, position: 'absolute', right: 0, top: 0, width: 360, zIndex: 1 },
  wide: { width: 480 },
});

/***
 * Lay the manifest-authored project tools over the editor workspace while they are open.
 *
 * Closing only hides the panel, so the canvas keeps its size and pending tool state stays mounted.
 */
export function StudioProjectTools({
  accessibilityLabel,
  children,
  open = false,
}: {
  readonly accessibilityLabel?: string;
  readonly children?: ReactNode;
  readonly open?: boolean;
}) {
  const { width } = useWindowDimensions();
  const placement =
    width >= SIDE_PANEL_MIN_WINDOW_WIDTH
      ? [styles.side, width >= WIDE_WINDOW_WIDTH ? styles.wide : undefined]
      : styles.bottom;
  return (
    <NativeView
      accessibilityLabel={accessibilityLabel}
      style={[placement, open ? undefined : styles.hidden]}
    >
      <View bg="background" borderColor="border" borderWidth={1} flex={1} p="s" radius="l">
        {children}
      </View>
    </NativeView>
  );
}
