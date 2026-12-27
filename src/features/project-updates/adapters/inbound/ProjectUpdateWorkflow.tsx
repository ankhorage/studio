import { Fragment, type ReactNode, useState } from 'react';
import { View as NativeView } from 'react-native';

import { Icon } from '@ankhorage/zora/icon';
import { View } from '@ankhorage/zora/view';

const COLUMNS_MIN_WIDTH = 900;

/*** Lay the ordered steps out as connected columns when they fit, otherwise as a connected stack. */
export function ProjectUpdateWorkflow({
  children,
}: {
  readonly children: (wide: boolean) => readonly { readonly key: string; node: ReactNode }[];
}) {
  const [width, setWidth] = useState(0);
  const wide = width >= COLUMNS_MIN_WIDTH;
  return (
    // ZORA's View reports no layout, so a native wrapper measures the available width.
    <NativeView onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <View align="stretch" direction={wide ? 'row' : 'column'} gap="xs">
        {children(wide).map(({ key, node }, index) => (
          <Fragment key={key}>
            {index === 0 ? null : (
              <View align="center" justify="center">
                <Icon
                  color="primary"
                  name={wide ? 'arrow-forward-circle' : 'arrow-down-circle'}
                  size={20}
                />
              </View>
            )}
            {node}
          </Fragment>
        ))}
      </View>
    </NativeView>
  );
}
