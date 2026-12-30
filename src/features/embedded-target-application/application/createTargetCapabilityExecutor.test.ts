import { expect, test } from 'bun:test';

import manifest from '@/ankh.manifest';

import { createTargetCapabilityExecutor } from './createTargetCapabilityExecutor';

test('keeps Templates mutation authority unavailable to ordinary target applications', async () => {
  const execute = createTargetCapabilityExecutor({
    apiExecutor: () => Promise.resolve({ data: null, ok: true }),
    navigation: { navigate: () => undefined },
    navigator: manifest.navigator,
  });

  expect(await execute({ capability: 'templates.manifest.instance-property.update' })).toEqual({
    diagnostics: [
      {
        code: 'missing-adapter',
        message: 'Templates manifest mutation authority is unavailable in this target application.',
        severity: 'error',
      },
    ],
    ok: false,
  });
});

test('keeps target Auth unavailable without a selected Auth port', async () => {
  const execute = createTargetCapabilityExecutor({
    apiExecutor: () => Promise.resolve({ data: null, ok: true }),
    navigation: { navigate: () => undefined },
    navigator: manifest.navigator,
  });
  expect(
    await execute({
      capability: 'auth.signIn',
      input: { identifier: { kind: 'email', value: 'a@example.com' }, password: 'secret' },
    }),
  ).toEqual({
    diagnostics: [
      { code: 'missing-auth-config', message: 'Authentication is unavailable.', severity: 'error' },
    ],
    ok: false,
  });
});
