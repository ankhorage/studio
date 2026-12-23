import type { StructureMutationPayload } from '@/types/authoringDraft';

/*** Check the resolved event payload shape; the owners still validate its path and value. */
export function isStructureMutationPayload(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & StructureMutationPayload {
  if (!isStringList(value.path)) return false;
  if (value.kind === 'set') return value.value !== undefined;
  if (value.kind === 'unset') return true;
  if (value.kind === 'rename-key')
    return typeof value.fromKey === 'string' && typeof value.toKey === 'string';
  return (
    value.kind === 'move-ordered-list-item' &&
    Array.isArray(value.expectedList) &&
    Number.isSafeInteger(value.sourceIndex) &&
    Number.isSafeInteger(value.destinationIndex)
  );
}

/*** Accept only string segments as a serialized Structure path. */
function isStringList(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}
