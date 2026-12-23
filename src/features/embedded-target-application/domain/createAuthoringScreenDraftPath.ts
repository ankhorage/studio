/*** Scope the transient blank screen draft to the active project and loaded revision. */
export function createAuthoringScreenDraftPath(
  projectId: string,
  revisionId: string,
): readonly string[] {
  return ['workspace', 'authoring', projectId, revisionId, 'screenDraft'];
}
