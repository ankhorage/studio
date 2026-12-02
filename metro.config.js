import { getDefaultConfig } from 'expo/metro-config.js';

// The embedded target application mounts its own React Navigation tree through
// `@ankhorage/navigator/embedded`. Expo Router redirects `@react-navigation/core` to its bundled
// fork, which that independent tree cannot use, so Studio opts out of that redirect.
process.env.EXPO_ROUTER_DISABLE_RN_NAVIGATION_CHECK = '1';

export default getDefaultConfig(import.meta.dirname);
