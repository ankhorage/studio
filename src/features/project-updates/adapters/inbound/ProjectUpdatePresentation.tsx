import type { Dispatch, SetStateAction } from 'react';

import { Button } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Icon } from '@ankhorage/zora/icon';
import { Switch } from '@ankhorage/zora/switch';
import { Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import {
  type ProjectUpdateLifecycleState,
  projectUpdateLifecycleState,
} from '../../domain/projectUpdateLifecycleState';
import { summarizeProjectUpdateEvidence } from '../../domain/summarizeProjectUpdateEvidence';

import { ProjectUpdateEvidence } from './ProjectUpdateEvidence';
import { ProjectUpdateStep } from './ProjectUpdateStep';
import { ProjectUpdateWorkflow } from './ProjectUpdateWorkflow';

interface ProjectUpdatePresentationProps {
  readonly canApply: boolean;
  readonly onChange: Dispatch<SetStateAction<ProjectUpdateLifecycleState>>;
  readonly projectLabel: string;
  readonly state: ProjectUpdateLifecycleState;
  readonly onApply: () => void;
  readonly onInspect: () => void;
  readonly onPlan: () => void;
  readonly onRecover: () => void;
  readonly onVerify: () => void;
}

/*** Present the Package Updater header, ordered evidence workflow and recovery notice. */
export function ProjectUpdatePresentation(props: ProjectUpdatePresentationProps) {
  const { projectLabel, state, onInspect } = props;
  const hasOperation = state.operationId.trim() !== '';
  return (
    <Card>
      <View gap="m">
        <View align="center" direction="row" gap="s">
          <Icon color="primary" name="cube-outline" size={32} />
          <View flex={1} gap="xs" minWidth={0}>
            <Text accessibilityRole="header" variant="lead" weight="bold">
              Package Updater
            </Text>
            {projectLabel === '' ? null : <Text variant="caption">{projectLabel}</Text>}
          </View>
        </View>
        <Text variant="bodySmall">
          Update the current project using returned inventory and evidence to apply and verify
          eligible changes.
        </Text>
        <Text variant="caption">
          Ordered evidence workflow: Inspect → Review → Apply → Verify → Resume recovery
          (conditional)
        </Text>
        <ProjectUpdateWorkflow>{(wide) => createSteps(props, wide)}</ProjectUpdateWorkflow>
        <View borderColor="warning" borderWidth={1} p="s" radius="m">
          <Text variant="bodySmall">
            {hasOperation
              ? 'Resume recovery uses the operation ID shown and the permissions set under Apply.'
              : 'Resume recovery is conditional and cannot be used without an operation ID.'}
          </Text>
        </View>
        <Button leadingIcon={{ name: 'layers-outline' }} onPress={onInspect}>
          Run package updater
        </Button>
      </View>
    </Card>
  );
}

/*** Compose the five workflow stages from the current lifecycle state. */
function createSteps(props: ProjectUpdatePresentationProps, wide: boolean) {
  const { canApply, state, onApply, onChange, onPlan, onRecover, onVerify } = props;
  const summary = summarizeProjectUpdateEvidence(state);
  const hasOperation = state.operationId.trim() !== '';
  const setPermission = (change: Partial<ProjectUpdateLifecycleState['permissions']>) =>
    onChange((current) =>
      projectUpdateLifecycleState.setPermissions(current, { ...current.permissions, ...change }),
    );
  return [
    {
      key: 'inspect',
      node: (
        <ProjectUpdateStep
          description="Inspect returned inventory and status. Run package updater only inspects."
          icon="search-outline"
          title="Inspect"
          wide={wide}
        >
          {summary.status === undefined ? <Text variant="caption">Not inspected.</Text> : null}
          <ProjectUpdateEvidence result={state.status} summary={summary.status} />
        </ProjectUpdateStep>
      ),
    },
    {
      key: 'review',
      node: (
        <ProjectUpdateStep
          description="Review the update plan and identify blockers."
          icon="document-text-outline"
          title="Review"
          wide={wide}
        >
          <Button variant="outline" onPress={onPlan}>
            Review plan
          </Button>
          <Text selectable variant="bodySmall">{`Plan ID: ${state.planId ?? 'not returned'}`}</Text>
          <ProjectUpdateEvidence result={state.plan} summary={summary.plan} />
          <Button
            disabled={state.plan === undefined}
            variant="outline"
            onPress={() => onChange(projectUpdateLifecycleState.toggleReviewed)}
          >
            {state.reviewed ? 'Plan reviewed' : 'Confirm plan review'}
          </Button>
        </ProjectUpdateStep>
      ),
    },
    {
      key: 'apply',
      node: (
        <ProjectUpdateStep
          description="Apply the reviewed plan with explicit permissions."
          icon="settings-outline"
          title="Apply"
          wide={wide}
        >
          <Text weight="semiBold">Permissions</Text>
          <PermissionSwitch
            allowed={state.permissions.ownerCode}
            label="Owner code"
            onChange={(ownerCode) => setPermission({ ownerCode })}
          />
          <PermissionSwitch
            allowed={state.permissions.lifecycleScripts}
            label="Lifecycle scripts"
            onChange={(lifecycleScripts) => setPermission({ lifecycleScripts })}
          />
          <PermissionSwitch
            allowed={state.permissions.externalEffects}
            label="External effects"
            onChange={(externalEffects) => setPermission({ externalEffects })}
          />
          <Button disabled={!canApply} onPress={onApply}>
            Apply reviewed plan
          </Button>
          <ProjectUpdateEvidence result={state.execution} summary={summary.execution} />
        </ProjectUpdateStep>
      ),
    },
    {
      key: 'verify',
      node: (
        <ProjectUpdateStep
          description="Verify the update using returned operation evidence."
          icon="checkmark-circle-outline"
          title="Verify"
          wide={wide}
        >
          {summary.verification === undefined ? (
            <Text variant="caption">Waiting for returned operation evidence.</Text>
          ) : null}
          <ProjectUpdateEvidence result={state.verification} summary={summary.verification} />
          <Button disabled={!hasOperation} variant="outline" onPress={onVerify}>
            Verify operation
          </Button>
        </ProjectUpdateStep>
      ),
    },
    {
      key: 'recover',
      node: (
        <ProjectUpdateStep
          description="Conditionally resume recovery only when an operation ID is available."
          icon="refresh-outline"
          muted={!hasOperation}
          title="Resume recovery"
          wide={wide}
        >
          <Text variant="bodySmall">
            {hasOperation ? `Operation ID: ${state.operationId}` : 'Unavailable: no operation ID.'}
          </Text>
          <TextInput
            accessibilityLabel="APM operation ID"
            placeholder="APM operation ID"
            value={state.operationId}
            onChangeText={(operationId) =>
              onChange((current) =>
                projectUpdateLifecycleState.setOperationId(current, operationId),
              )
            }
          />
          <Button disabled={!hasOperation} variant="outline" onPress={onRecover}>
            Resume recovery
          </Button>
        </ProjectUpdateStep>
      ),
    },
  ];
}

/*** Render one explicit, opt-in execution permission. */
function PermissionSwitch({
  allowed,
  label,
  onChange,
}: {
  readonly allowed: boolean;
  readonly label: string;
  readonly onChange: (allowed: boolean) => void;
}) {
  return (
    <Switch accessibilityLabel={label} checked={allowed} onCheckedChange={onChange}>
      {`${label}: ${allowed ? 'allowed' : 'not allowed'}`}
    </Switch>
  );
}
