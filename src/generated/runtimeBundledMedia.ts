import type { ExpoBundledMediaRegistry } from '@ankhorage/expo-runtime/bundled-media';

declare const require: (path: string) => ExpoBundledMediaRegistry[string];

export const bundledMediaRegistry: ExpoBundledMediaRegistry = {};
