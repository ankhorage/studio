/*** Scope one node's transient input drafts to the active project, loaded revision and screen. */
export function createAuthoringDraftPath(
  projectId: string,
  revisionId: string,
  screenId: string,
  nodeId: string,
): readonly string[] {
  return ['workspace', 'authoring', projectId, revisionId, 'draft', screenId, nodeId];
}
