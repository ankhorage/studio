import type { AppManifest, BindingInvocation, UiNode } from '@ankhorage/contracts';

import { readBindingInvocation } from '@/utils/readBindingInvocation';

/** Runtime capabilities that write an application state entry; a delete alone proves no value. */
const STATE_WRITE_CAPABILITY_IDS: readonly string[] = ['state.set', 'state.update'];

/***
 * List the state paths the target application writes: each literal path of a Runtime state write
 * bound to an event of a node on a manifest screen. Computed paths, reads and persistence
 * declarations are not offered, because none of them shows that the application supplies a value.
 */
export function createAuthoringStateSources(manifest: AppManifest) {
  const nodeIds = new Set(
    Object.values(manifest.screens).flatMap(({ root }) => collectNodeIds(root)),
  );
  const paths = Object.values(manifest.dataBindings ?? {})
    .filter(({ componentId }) => nodeIds.has(componentId))
    .flatMap(({ events }) => Object.values(events ?? {}).flat())
    .flatMap(({ target }) => readWrittenPath(readBindingInvocation(target)) ?? []);
  return [...new Set(paths)].sort().map((path) => ({ label: path, path }));
}

/*** Collect the IDs of one node and of its children, slot and empty-repeat descendants. */
function collectNodeIds(node: UiNode): readonly string[] {
  const descendants = [
    ...(node.children ?? []),
    ...Object.values(node.slots ?? {}).flat(),
    ...(node.repeat?.empty ?? []),
  ];
  return [node.id, ...descendants.flatMap(collectNodeIds)];
}

/*** Read the literal path of one state write in the dotted form the Runtime state adapter reads. */
function readWrittenPath(invocation: BindingInvocation | undefined): string | undefined {
  if (invocation === undefined || !STATE_WRITE_CAPABILITY_IDS.includes(invocation.capability))
    return undefined;
  const expression = invocation.input?.path;
  if (expression === undefined || !('kind' in expression) || expression.kind !== 'literal')
    return undefined;
  const { value } = expression;
  const segments: readonly unknown[] =
    typeof value === 'string' ? value.split('.') : [value].flat();
  // A dotted or non-text segment of an array path has no equivalent dotted form.
  if (!segments.every(isPathSegment)) return undefined;
  const path = segments
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join('.');
  return path === '' ? undefined : path;
}

/*** Accept a path segment that stays one segment once joined with dots. */
function isPathSegment(segment: unknown): segment is string {
  return typeof segment === 'string' && !segment.includes('.');
}
