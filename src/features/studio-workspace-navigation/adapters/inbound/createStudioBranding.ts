import { createElement } from 'react';
import { type ColorValue, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { WorkspaceNavigatorProps } from '@ankhorage/navigator/workspace';

const styles = StyleSheet.create({ wordmark: { fontSize: 16, fontWeight: '700' } });

/*** Supply Navigator with Studio's mark and wordmark in the foreground of its plum chrome. */
export function createStudioBranding(
  color: ColorValue | undefined,
): NonNullable<NonNullable<WorkspaceNavigatorProps['presentation']>['branding']> {
  return {
    logo: createElement(
      Svg,
      { height: 24, viewBox: '0 0 24 24', width: 24 },
      createElement(Path, {
        d: 'M3 20 12 4l9 16',
        fill: 'none',
        stroke: color,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        strokeWidth: 3,
      }),
    ),
    wordmark: createElement(Text, { style: [styles.wordmark, { color }] }, 'Ankhorage Studio'),
  };
}
