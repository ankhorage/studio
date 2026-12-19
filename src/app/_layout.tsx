import { WorkspaceNavigator } from '@ankhorage/navigator/workspace';

import { useStudioWorkspaceNavigation as useWorkspaceBinding } from '@/features/studio-workspace-navigation/adapters/inbound/useStudioWorkspaceNavigation';
import { GeneratedRuntimeShell } from '@/generated/runtimeShell';

function WorkspaceContent() {
  const workspace = useWorkspaceBinding();
  return <WorkspaceNavigator {...workspace} />;
}

export default function NavigatorWorkspaceLayout() {
  return (
    <GeneratedRuntimeShell>
      <WorkspaceContent />
    </GeneratedRuntimeShell>
  );
}
