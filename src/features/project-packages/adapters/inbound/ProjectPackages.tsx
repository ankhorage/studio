import { useEffect, useEffectEvent, useState } from 'react';

import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { DataTable } from '@ankhorage/zora/data-table';
import { Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

import { readOpenProject } from '@/features/embedded-target-application/domain/readOpenProject';
import type { ProjectPackageRow } from '@/types/projectPackages';

import { createProjectPackageInventory } from '../../domain/createProjectPackageInventory';

type PackagesState =
  | Readonly<{ reason: string; status: 'unavailable' }>
  | Readonly<{ status: 'loading' }>
  | Readonly<{ status: 'ready' } & NonNullable<ReturnType<typeof createProjectPackageInventory>>>;

/*** Render the read-only package inventory of the currently open project. */
export function ProjectPackages() {
  const { resultSlots } = useRuntimeRendererConfig();
  const project = readOpenProject(resultSlots?.openProject);
  return project === undefined ? null : (
    <ProjectPackageTable key={`${project.id}:${project.revisionId}`} projectId={project.id} />
  );
}

/*** Load one project's inventory through the authorized host and show it in a bounded table. */
function ProjectPackageTable({ projectId }: Readonly<{ projectId: string }>) {
  const { executeCapability } = useRuntimeRendererConfig();
  const [state, setState] = useState<PackagesState>({ status: 'loading' });

  const readAsync = useEffectEvent(() => readPackagesAsync(executeCapability, projectId));
  useEffect(() => {
    const controller = new AbortController();
    void readAsync().then((next) => {
      if (!controller.signal.aborted) setState(next);
    });
    return () => controller.abort();
  }, [projectId]);

  if (state.status === 'loading') return <Text>Reading project packages…</Text>;
  if (state.status === 'unavailable') return <Text selectable>{state.reason}</Text>;
  return (
    <View flex={1} gap="s" minHeight={0}>
      <Text emphasis="muted" variant="bodySmall">
        Status is unknown: no jointly eligible update target has been established.
      </Text>
      {state.complete ? null : (
        <Text variant="bodySmall">The package inventory is incomplete.</Text>
      )}
      <DataTable<ProjectPackageRow>
        columns={[
          { accessor: 'name', header: 'Package', id: 'name', minWidth: 200 },
          { accessor: 'version', header: 'Version', id: 'version', minWidth: 160 },
          {
            cell: { color: 'statusColor', kind: 'badge', label: 'statusLabel' },
            header: 'Status',
            id: 'status',
            minWidth: 140,
          },
        ]}
        density="compact"
        emptyDescription="package.json declares no dependencies or devDependencies."
        emptyTitle="No packages"
        rowKey="key"
        rows={state.rows}
      />
    </View>
  );
}

/*** Request APM status for one project and turn a refusal into a readable reason. */
async function readPackagesAsync(
  executeCapability: ReturnType<typeof useRuntimeRendererConfig>['executeCapability'],
  projectId: string,
): Promise<PackagesState> {
  if (executeCapability === undefined) {
    return { status: 'unavailable', reason: 'Host unavailable.' };
  }
  const result = await executeCapability({
    capability: 'api.studio-workspace.apm.status',
    input: { projectId },
  });
  if (!result.ok) {
    return {
      status: 'unavailable',
      reason: result.diagnostics.map(({ message }) => message).join('\n'),
    };
  }
  const inventory = createProjectPackageInventory(result.data);
  return inventory === undefined
    ? { status: 'unavailable', reason: 'The project package.json could not be inventoried.' }
    : { status: 'ready', ...inventory };
}
