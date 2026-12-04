import { createKnipConfig } from '@ankhorage/devtools/knip';

export default createKnipConfig({
  entry: ['metro.config.js', 'src/**/*.test.ts'],
  ignore: ['metro.empty-module.js'],
  ignoreDependencies: [
    '@ankhorage/contracts',
    '@ankhorage/navigator',
    'expo-splash-screen',
    'expo-updates',
  ],
  ignoreFiles: [
    '.prettierrc.js',
    'eslint.config.mjs',
    'eslint.local.config.mjs',
    'prettier.local.config.js',
  ],
});
