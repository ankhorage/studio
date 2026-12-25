import { describe, expect, test } from 'bun:test';

import {
  type AppManifest,
  parseAppManifest,
  type SerializableValue,
  type ThemeConfig,
  type UiNode,
} from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { resolveManifestUiNode } from '@ankhorage/templates/authoring';

import manifest from '@/ankh.manifest';
import type { AuthoringDraft } from '@/types/authoringDraft';

import { DRAFT_MUTATION_CAPABILITY } from '../constants/authoringMutation';
import { createAuthoringDraftContext } from '../domain/createAuthoringDraftContext';
import { createAuthoringDraftPath } from '../domain/createAuthoringDraftPath';
import { createAuthoringDraftSeeds } from '../domain/createAuthoringDraftSeeds';
import { createLiveAuthoringConfiguration } from '../domain/createLiveAuthoringConfiguration';
import { reconcileAuthoringDraft } from '../domain/reconcileAuthoringDraft';

import { createAuthoringDraftExecutor } from './createAuthoringDraftExecutor';
import { createTemplateManifestMutationExecutor } from './createTemplateManifestMutationExecutor';

const projectId = 'studio-project';
const revisionId = 'revision-1';
const nodeId = 'color-card';
const legacyBackground = '#112233';

describe('authoring draft colors against the active theme', () => {
  test('accepts a paint string and a generated role on a legacy theme', async () => {
    const harness = createHarness(createColorManifest());

    expect(await harness.set([], '#445566')).toEqual({ data: null, ok: true });
    expect(harness.read()).toBe('#445566');
    const reference = { color: 'primary', step: 500 };
    expect(await harness.set([], reference)).toEqual({ data: null, ok: true });
    expect(harness.read()).toEqual(reference);
  });

  test('rejects a custom definition name that the legacy theme does not declare', async () => {
    const harness = createHarness(createColorManifest());

    expect(await harness.set([], { color: 'accent', step: 500 })).toMatchObject({ ok: false });
    expect(harness.read()).toBe(legacyBackground);
  });

  test('accepts a swatch reference to a custom definition, including its alpha', async () => {
    const harness = createHarness(createColorManifest(withAccentDefinition));

    expect(await harness.set([], { color: 'accent', step: 300 })).toEqual({
      data: null,
      ok: true,
    });
    expect(await harness.set(['alpha'], 0.4)).toEqual({ data: null, ok: true });
    expect(harness.read()).toEqual({ alpha: 0.4, color: 'accent', step: 300 });
  });

  test('keeps the draft when a swatch reference is invalid', async () => {
    const harness = createHarness(createColorManifest(withAccentDefinition));
    const reference = { color: 'accent', step: 300 };
    await harness.set([], reference);

    const invalidReferences: readonly SerializableValue[] = [
      { color: 'missing', step: 300 },
      { color: 'accent', step: 999 },
      { alpha: 1.5, color: 'accent', step: 300 },
      { color: 'accent', opacity: 0.5, step: 300 },
    ];
    for (const invalid of invalidReferences) {
      expect(await harness.set([], invalid)).toMatchObject({ ok: false });
    }
    expect(harness.read()).toEqual(reference);
  });

  test('persists a swatch reference and projects it again', async () => {
    const source = createColorManifest(withAccentDefinition);
    const harness = createHarness(source);
    const reference = { alpha: 0.4, color: 'accent', step: 300 };
    await harness.set([], reference);
    const updated: AppManifest[] = [];
    const submit = createTemplateManifestMutationExecutor({
      manifest: source,
      onManifestChange: (next) => updated.push(next),
      projectId,
      revisionId,
    });

    expect(
      await submit({
        capability: 'templates.manifest.instance-property.update',
        input: {
          nodeId,
          projectId,
          property: 'bg',
          revisionId,
          screenId: harness.screenId,
          value: harness.read() ?? null,
        },
      }),
    ).toEqual({ data: null, ok: true });

    const persisted = parseAppManifest(JSON.parse(JSON.stringify(updated[0])));
    if (!persisted.ok) throw new Error('Expected a valid persisted manifest.');
    const { node } = readCard(persisted.manifest);
    expect(node.props?.bg).toEqual(reference);
    const seeds = createAuthoringDraftSeeds(persisted.manifest, node);
    expect(seeds.properties.bg).toEqual(reference);
    const context = createAuthoringDraftContext(
      reconcileAuthoringDraft(undefined, seeds),
      harness.statePath,
    );
    const configuration = createLiveAuthoringConfiguration(
      persisted.manifest,
      projectId,
      revisionId,
      { nodeId, screenId: harness.screenId },
      true,
      context,
    );
    expect(configuration.authoringInputs).toContainEqual({
      availability: 'available',
      name: 'bg',
      operation: 'instancePropertyUpdate',
    });
    // The offered swatch names include the definition of the active theme.
    expect(JSON.stringify(configuration)).toContain('{"label":"accent","value":"accent"}');
  });
});

/*** Add one colored Card to the fixture screen, optionally with a changed active theme. */
function createColorManifest(changeTheme = (theme: ThemeConfig) => theme): AppManifest {
  const { [manifest.activeThemeId]: theme } = manifest.themes;
  const [screen] = Object.values(manifest.screens);
  const card: UiNode = { id: nodeId, props: { bg: legacyBackground }, type: 'Card' };
  return {
    ...manifest,
    screens: {
      ...manifest.screens,
      [screen.id]: {
        ...screen,
        root: { ...screen.root, children: [...(screen.root.children ?? []), card] },
      },
    },
    themes: { ...manifest.themes, [theme.id]: changeTheme(theme) },
  };
}

/*** Declare one named color anchor beside the generated mappings. */
function withAccentDefinition(theme: ThemeConfig): ThemeConfig {
  return {
    ...theme,
    colors: {
      definitions: { accent: '#ff8800' },
      mapping: { dark: { strategy: 'generated' }, light: { strategy: 'generated' } },
    },
  };
}

/*** Resolve the added Card through the published node lookup. */
function readCard(source: AppManifest) {
  const resolution = resolveManifestUiNode(source, nodeId);
  if (resolution.status !== 'resolved') throw new Error('Expected the color card.');
  return resolution.resolved;
}

/*** Seed the Card drafts and drive its background control through the draft capability. */
function createHarness(source: AppManifest) {
  const { node, screenId } = readCard(source);
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const statePath = createAuthoringDraftPath(projectId, revisionId, screenId, nodeId);
  stateAdapter.set(
    statePath,
    reconcileAuthoringDraft(undefined, createAuthoringDraftSeeds(source, node)),
  );
  const execute = createAuthoringDraftExecutor({
    manifest: source,
    node,
    projectId,
    revisionId,
    screenId,
    stateAdapter,
  });
  return {
    read: () => {
      const result = stateAdapter.get<AuthoringDraft>(statePath);
      return result.ok && 'data' in result ? result.data?.properties.bg : undefined;
    },
    screenId,
    set: (path: string[], value: SerializableValue) =>
      execute({
        capability: DRAFT_MUTATION_CAPABILITY,
        input: {
          draftPath: [...statePath, 'properties', 'bg'],
          kind: 'set',
          nodeId,
          path,
          projectId,
          property: 'bg',
          revisionId,
          screenId,
          value,
        },
      }),
    statePath,
  };
}
