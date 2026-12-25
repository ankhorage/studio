import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import manifest from './ankh.manifest';

const { root } = manifest.screens['studio-project'];

test('keeps every target canvas in one tree that no breakpoint or tool panel unmounts', () => {
  for (const id of [
    'embedded-target-application',
    'embedded-revision-preview',
    'embedded-revision-comparison',
  ]) {
    const path = findPath(root, id);
    expect(path.map((node) => node.id)).toContain('studio-editor-canvas');
    expect(path.filter((node) => node.props?.when !== undefined)).toEqual([]);
    expect(path.map((node) => node.type)).not.toContain('MasterDetail');
  }
});

test('gives the primary editor layout to the canvas and overlays the project tools', () => {
  const workspace = findPath(root, 'studio-editor-workspace').at(-1);

  expect(workspace?.children?.map(({ id, type }) => [id, type])).toEqual([
    ['studio-editor-canvas', 'View'],
    ['studio-editor-tools', 'StudioProjectTools'],
  ]);
  expect(manifest.dataBindings?.['studio-editor-tools']?.props?.open).toBeDefined();
  expect(manifest.dataBindings?.['studio-editor-tools-open']?.events?.press).toHaveLength(1);
  expect(manifest.dataBindings?.['studio-editor-tools-close']?.events?.press).toHaveLength(1);
});

test('keeps project switching, history and package updates in the scrollable tools', () => {
  for (const id of ['workspace-project-open', 'project-revision-restore', 'package-updater']) {
    expect(findPath(root, id).map((node) => node.id)).toContain('studio-editor-tools-scroll');
  }
});

/*** Return the nodes from the screen root down to one authored node. */
function findPath(node: UiNode, id: string): readonly UiNode[] {
  if (node.id === id) return [node];
  for (const child of node.children ?? []) {
    const path = findPath(child, id);
    if (path.length > 0) return [node, ...path];
  }
  return [];
}
