import { Stack } from 'expo-router';

import { GeneratedRuntimeShell as NavigatorRootLayoutWrapper } from '@/generated/runtimeShell';

export const unstable_settings = { anchor: 'index' };

export default function NavigatorLayout() {
  return (
    <NavigatorRootLayoutWrapper>
      <Stack>
        <Stack.Screen name="index" />
        <Stack.Screen name="projects/[projectId]" />
      </Stack>
    </NavigatorRootLayoutWrapper>
  );
}
