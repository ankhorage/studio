import { StudioWorkspaceRuntimeProvider } from '@/features/studio-workspace-navigation/adapters/inbound/useStudioWorkspaceNavigation';
import { GeneratedRuntimeShell } from '@/generated/runtimeShell';

function WorkspaceContent() {
  return <StudioWorkspaceRuntimeProvider />;
}

export default function NavigatorWorkspaceLayout() {
  return (
    <GeneratedRuntimeShell>
      <WorkspaceContent />
    </GeneratedRuntimeShell>
  );
}
