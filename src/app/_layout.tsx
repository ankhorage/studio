import { ExpoZoraIconFontProvider } from '@ankhorage/expo-runtime/icon-fonts';
import { Stack } from 'expo-router';

/*** Compose the generated Studio application navigation shell. */
export default function RootLayout() {
  return (
    <ExpoZoraIconFontProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ExpoZoraIconFontProvider>
  );
}
