import { Stack } from 'expo-router';

import { GeneratedRuntimeShell as NavigatorRootLayoutWrapper } from '@/generated/runtimeShell';

export default function NavigatorLayout() {
  return (
    <NavigatorRootLayoutWrapper>
      <Stack initialRouteName="index">
        <Stack.Screen name="index" />
        <Stack.Screen name="projects/[projectId]" />
      </Stack>
    </NavigatorRootLayoutWrapper>
  );
}
