import { expect, test } from 'bun:test';

import type {
  AppManifest,
  BindingInvocation,
  BindingValue,
  EventBinding,
} from '@ankhorage/contracts';

import manifest from '@/ankh.manifest';

import { createAuthoringStateSources } from './createAuthoringStateSources';

const nodeId = 'create-project';

test('offers each literal path the screen events write, once, in the adapter form', () => {
  expect(
    createAuthoringStateSources(
      withEvents(nodeId, [
        write('state.set', ' user . name '),
        write('state.update', ['user', 'tags']),
        write('state.set', 'user.name'),
      ]),
    ),
  ).toEqual([
    { label: 'user.name', path: 'user.name' },
    { label: 'user.tags', path: 'user.tags' },
  ]);
});

test('offers no path that the application does not show it writes', () => {
  expect(
    createAuthoringStateSources(
      withEvents(nodeId, [
        write('state.delete', 'user.deleted'),
        write('state.set', ['user.dotted']),
        write('state.set', ''),
        { target: { capability: 'state.set', input: { path: { capability: 'context.path' } } } },
      ]),
    ),
  ).toEqual([]);
  expect(
    createAuthoringStateSources(withEvents('removed-node', [write('state.set', 'a')])),
  ).toEqual([]);
});

/*** Bind the events of one node in the fixture manifest, replacing its other data bindings. */
function withEvents(componentId: string, press: readonly EventBinding[]): AppManifest {
  return { ...manifest, dataBindings: { [componentId]: { componentId, events: { press } } } };
}

/*** Build one Runtime state write with a literal path. */
function write(capability: BindingInvocation['capability'], path: BindingValue): EventBinding {
  return { target: { capability, input: { path: { kind: 'literal', value: path } } } };
}
