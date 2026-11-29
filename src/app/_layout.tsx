import { Stack } from 'expo-router';

import { GeneratedRuntimeShell as NavigatorRootLayoutWrapper } from '@/generated/runtimeShell';

/** Generated from the canonical Navigator plan in ankh.config.json. */
export default function NavigatorLayout() {
  return (
    <NavigatorRootLayoutWrapper>
      <Stack initialRouteName="index" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
      </Stack>
    </NavigatorRootLayoutWrapper>
  );
}
