import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { Text } from '@ankhorage/zora/text';

/*** Render the selected project context supplied by the owning Studio project loader. */
export function StudioProjectContext({ chapter }: { readonly chapter: string }) {
  const { resultSlots } = useRuntimeRendererConfig();
  return <Text>{`Projects / ${readProjectName(resultSlots?.openProject)} / ${chapter}`}</Text>;
}

/*** Read an optional project name from the API result without trusting the transport shape. */
function readProjectName(value: unknown): string {
  if (typeof value !== 'object' || value === null) return 'Project';
  const name: unknown = Reflect.get(value, 'name');
  return typeof name === 'string' && name !== '' ? name : 'Project';
}
