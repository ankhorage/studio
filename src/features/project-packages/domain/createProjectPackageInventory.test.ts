import { describe, expect, test } from 'bun:test';

import { createProjectPackageInventory } from './createProjectPackageInventory';

const declarations = [
  { kind: 'dependency', name: 'installed', ownerPath: 'package.json' },
  { kind: 'development', name: 'absent', ownerPath: 'package.json' },
  { kind: 'dependency', name: 'locked', ownerPath: 'package.json' },
  { kind: 'dependency', name: 'unverified', ownerPath: 'package.json' },
  { kind: 'peer', name: 'peer-only', ownerPath: 'package.json' },
  { kind: 'dependency', name: 'workspace-only', ownerPath: 'packages/a/package.json' },
];

const evidence = [
  { name: 'installed', installed: { state: 'present', version: '1.2.3' }, lockedVersion: '1.2.4' },
  { name: 'absent', installed: { state: 'absent' } },
  { name: 'locked', installed: { state: 'absent' }, lockedVersion: '2.0.0' },
  { name: 'unverified', installed: { state: 'unknown' }, lockedVersion: '3.0.0' },
];

const status = {
  operation: 'status',
  rootPath: '/project',
  installRoots: [{ id: '.', complete: true, packagePaths: ['/project'], declarations }],
  dependencies: evidence.map((entry) => ({
    ...entry,
    installRootId: '.',
    declaration: declarations.find(({ name }) => name === entry.name),
  })),
};

describe('createProjectPackageInventory', () => {
  test('lists only root dependencies and devDependencies with honest versions', () => {
    const inventory = createProjectPackageInventory(status);

    expect(inventory?.rows.map(({ name, version }) => [name, version])).toEqual([
      ['absent', 'Not installed'],
      ['installed', '1.2.3'],
      ['locked', '2.0.0 (locked only, not installed)'],
      ['unverified', 'Unknown (lockfile records 3.0.0, installation unverified)'],
    ]);
  });

  test('keeps every status unknown without target evidence', () => {
    const rows = createProjectPackageInventory(status)?.rows ?? [];

    expect(new Set(rows.map(({ statusLabel }) => statusLabel))).toEqual(new Set(['Unknown']));
  });

  test('refuses to present an unresolved manifest as empty', () => {
    expect(createProjectPackageInventory({ ...status, installRoots: [] })).toBeUndefined();
    expect(createProjectPackageInventory({ error: 'project_update_failed' })).toBeUndefined();
  });
});
