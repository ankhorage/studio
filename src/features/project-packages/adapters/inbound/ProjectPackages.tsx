import { useEffect, useEffectEvent, useState } from 'react';

import type { ApmMaximizeResult } from '@ankhorage/apm/types';
import { useRuntimeRendererConfig } from '@ankhorage/runtime';
import { DataTable } from '@ankhorage/zora/data-table';
import { Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

import { readOpenProject } from '@/features/embedded-target-application/domain/readOpenProject';
import type { ProjectPackageHealth, ProjectPackageRow } from '@/types/projectPackages';

import { createProjectPackageInventory } from '../../domain/createProjectPackageInventory';
import { resolveProjectPackageRows } from '../../domain/resolveProjectPackageRows';

type ExecuteCapability = ReturnType<typeof useRuntimeRendererConfig>['executeCapability'];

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

/*** Load one project's inventory first, then add APM's slower registry-backed health evidence. */
function ProjectPackageTable({ projectId }: Readonly<{ projectId: string }>) {
  const { executeCapability } = useRuntimeRendererConfig();
  const [state, setState] = useState<PackagesState>({ status: 'loading' });
  const [health, setHealth] = useState<ProjectPackageHealth>({ status: 'checking' });

  const readInventoryAsync = useEffectEvent(() => readPackagesAsync(executeCapability, projectId));
  const readEvidenceAsync = useEffectEvent(() => readHealthAsync(executeCapability, projectId));
  useEffect(() => {
    const controller = new AbortController();
    void readInventoryAsync().then((next) => {
      if (!controller.signal.aborted) setState(next);
    });
    void readEvidenceAsync().then((next) => {
      if (!controller.signal.aborted) setHealth(next);
    });
    return () => controller.abort();
  }, [projectId]);

  if (state.status === 'loading') return <Text>Reading project packages…</Text>;
  if (state.status === 'unavailable') return <Text selectable>{state.reason}</Text>;
  return (
    <View flex={1} gap="s" minHeight={0}>
      <HealthNotice health={health} />
      {state.complete ? null : (
        <Text variant="bodySmall">The package inventory is incomplete.</Text>
      )}
      <DataTable<ProjectPackageRow>
        columns={[
          { accessor: 'name', header: 'Package', id: 'name', minWidth: 200 },
          { accessor: 'version', header: 'Version', id: 'version', minWidth: 160 },
          {
            accessor: 'statusLabel',
            cell: {
              children: [
                { color: 'statusColor', kind: 'badge', label: 'statusLabel' },
                { kind: 'text', value: 'statusDetail', variant: 'caption' },
              ],
              direction: 'column',
              gap: 'xxs',
              kind: 'stack',
            },
            filterable: true,
            header: 'Status',
            id: 'status',
            minWidth: 200,
          },
        ]}
        density="compact"
        emptyDescription="package.json declares no dependencies or devDependencies."
        emptyTitle="No packages"
        rowKey="key"
        rows={resolveProjectPackageRows(state.rows, health)}
      />
    </View>
  );
}

/*** Say whether health is still being checked, could not be established, or is blocked. */
function HealthNotice({ health }: Readonly<{ health: ProjectPackageHealth }>) {
  if (health.status === 'checking') {
    return <Text variant="bodySmall">Checking package status against the registry…</Text>;
  }
  const reasons =
    health.status === 'unavailable'
      ? [`Package status is unavailable. ${health.reason}`]
      : health.blockers.map(({ reason }) => reason);
  return reasons.length === 0 ? null : (
    <Text selectable variant="bodySmall">
      {reasons.join('\n')}
    </Text>
  );
}

/*** Request APM status for one project and turn a refusal into a readable reason. */
async function readPackagesAsync(
  executeCapability: ExecuteCapability,
  projectId: string,
): Promise<PackagesState> {
  const result = await executeProjectReadAsync(
    executeCapability,
    'api.studio-workspace.apm.status',
    projectId,
  );
  if (!result.ok) return { status: 'unavailable', reason: result.reason };
  const inventory = createProjectPackageInventory(result.data);
  return inventory === undefined
    ? { status: 'unavailable', reason: 'The project package.json could not be inventoried.' }
    : { status: 'ready', ...inventory };
}

/*** Request APM's read-only package health for one project. */
async function readHealthAsync(
  executeCapability: ExecuteCapability,
  projectId: string,
): Promise<ProjectPackageHealth> {
  const result = await executeProjectReadAsync(
    executeCapability,
    'api.studio-workspace.apm.health',
    projectId,
  );
  if (!result.ok) return { status: 'unavailable', reason: result.reason };
  return isHealthResponse(result.data)
    ? { status: 'ready', blockers: result.data.blockers, packages: result.data.packages }
    : { status: 'unavailable', reason: 'APM returned no package health.' };
}

/*** Execute one project-scoped read through the host, never throwing at the screen. */
async function executeProjectReadAsync(
  executeCapability: ExecuteCapability,
  capability: `${string}.${string}`,
  projectId: string,
): Promise<Readonly<{ data: unknown; ok: true }> | Readonly<{ ok: false; reason: string }>> {
  if (executeCapability === undefined) return { ok: false, reason: 'Host unavailable.' };
  try {
    const result = await executeCapability({ capability, input: { projectId } });
    return result.ok
      ? { ok: true, data: result.data }
      : { ok: false, reason: result.diagnostics.map(({ message }) => message).join('\n') };
  } catch {
    return { ok: false, reason: 'The host request failed.' };
  }
}

/*** Check the parts of the host's health response that the table reads. */
function isHealthResponse(
  value: unknown,
): value is Pick<ApmMaximizeResult, 'blockers' | 'packages'> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray(Reflect.get(value, 'blockers')) &&
    Array.isArray(Reflect.get(value, 'packages'))
  );
}
