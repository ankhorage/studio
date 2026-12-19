/*** Keep project route loading in one canonical Runtime screen across chapter navigation. */
export function resolveStudioWorkspaceLoaderScreenId({
  projectId,
  screenId,
}: {
  readonly projectId: string | undefined;
  readonly screenId: string;
}): string {
  return projectId === undefined ? screenId : 'studio-project';
}
