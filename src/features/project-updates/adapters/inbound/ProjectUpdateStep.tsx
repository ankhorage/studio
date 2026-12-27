import type { ReactNode } from 'react';

import { Icon } from '@ankhorage/zora/icon';
import { Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

/*** Frame one stage of the ordered updater workflow with its titled banner. */
export function ProjectUpdateStep({
  children,
  description,
  icon,
  muted = false,
  title,
  wide,
}: {
  readonly children: ReactNode;
  readonly description: string;
  readonly icon: string;
  readonly title: string;
  readonly wide: boolean;
  readonly muted?: boolean;
}) {
  return (
    <View
      accessibilityLabel={title}
      borderColor="border"
      borderWidth={1}
      flex={wide ? 1 : undefined}
      gap="s"
      minWidth={0}
      p="s"
      radius="l"
    >
      <View
        align="center"
        bg={muted ? 'textSecondary' : 'primary'}
        direction="row"
        gap="s"
        p="s"
        radius="m"
      >
        <Icon color="background" name={icon} size={20} />
        <Text color="primary" emphasis="inverse" weight="bold">
          {title}
        </Text>
      </View>
      <Text variant="bodySmall">{description}</Text>
      {children}
    </View>
  );
}
