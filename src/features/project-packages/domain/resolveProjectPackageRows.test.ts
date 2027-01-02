import { describe, expect, test } from 'bun:test';

import type { ApmPackageHealth } from '@ankhorage/apm/types';

import { resolveProjectPackageRows } from './resolveProjectPackageRows';

const declaration = (name: string) => ({ key: `dependency:${name}`, name, version: '1.0.0' });

const evidence = (name: string, patch: Partial<ApmPackageHealth>): ApmPackageHealth => ({
  declaredRange: '^1.0.0',
  evidence: [],
  installRootId: '.',
  kind: 'dependency',
  name,
  ownerPath: 'package.json',
  state: 'current',
  ...patch,
});

describe('resolveProjectPackageRows', () => {
  test('maps every APM state to a distinct chip with its target or reason', () => {
    const packages = [
      evidence('current', {}),
      evidence('patch', { state: 'available', update: 'patch', targetVersion: '1.0.1' }),
      evidence('major', {
        state: 'failed',
        update: 'major',
        targetVersion: '2.0.0',
        reason: 'Install failed.',
      }),
      evidence('blocked', { state: 'blocked', reason: 'Peer conflict.' }),
      evidence('unknown', { state: 'unknown', reason: 'Not installed.' }),
    ];
    const rows = resolveProjectPackageRows(
      [...packages.map(({ name }) => declaration(name)), declaration('silent')],
      { status: 'ready', blockers: [], packages },
    );

    expect(
      rows.map(({ statusColor, statusDetail, statusLabel }) => [
        statusLabel,
        statusColor,
        statusDetail,
      ]),
    ).toEqual([
      ['up-to-date', 'success', ''],
      ['Patch available', 'warning', 'Target 1.0.1'],
      ['Major failed', 'danger', 'Target 2.0.0: Install failed.'],
      ['Blocked', 'neutral', 'Peer conflict.'],
      ['Unknown', 'neutral', 'Not installed.'],
      ['Unknown', 'neutral', 'APM reported no evidence for this package.'],
    ]);
  });

  test('never presents a pending or failed request as current', () => {
    const rows = [declaration('a')];

    expect(resolveProjectPackageRows(rows, { status: 'checking' })[0]?.statusLabel).toBe(
      'Checking',
    );
    expect(
      resolveProjectPackageRows(rows, { status: 'unavailable', reason: 'Registry offline.' })[0],
    ).toMatchObject({ statusLabel: 'Unknown', statusDetail: 'Registry offline.' });
  });
});
