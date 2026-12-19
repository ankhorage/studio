import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora/text';

/*** Render the selected project context supplied by the owning Studio project loader. */
export function StudioProjectContext({ chapter }: { readonly chapter: string }) {
  const { resultSlots } = useRuntimeRendererConfig();
  const projectName = readProjectName(resultSlots?.openProject);
  return projectName === undefined ? null : <Text>{`Projects / ${projectName} / ${chapter}`}</Text>;
}

/*** Read the persisted project name, leaving the owner's not-found or error state intact when absent. */
function readProjectName(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const name: unknown = Reflect.get(value, 'name');
  return typeof name === 'string' && name !== '' ? name : undefined;
}
