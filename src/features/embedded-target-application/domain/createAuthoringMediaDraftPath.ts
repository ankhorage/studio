/*** Scope the transient URL media draft to the active project and loaded revision, not a selection. */
export function createAuthoringMediaDraftPath(
  projectId: string,
  revisionId: string,
): readonly string[] {
  return ['workspace', 'authoring', projectId, revisionId, 'mediaDraft'];
}
