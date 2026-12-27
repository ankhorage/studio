/*** Read the persisted project name, leaving the owner's not-found or error state intact when absent. */
export function readProjectName(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const name: unknown = Reflect.get(value, 'name');
  return typeof name === 'string' && name !== '' ? name : undefined;
}
