/*** Read the draft manifest of a persisted Studio project record without trusting its shape. */
export function readOpenProject(
  value: unknown,
):
  | { readonly id: string; readonly manifest: unknown; readonly revisionId: string | undefined }
  | undefined {
  const id = readField(value, 'id');
  const draft = readField(readField(value, 'manifest'), 'draft');
  const manifest = readField(draft, 'manifest');
  const revisionId = readField(draft, 'revisionId');
  return typeof id === 'string' && manifest !== undefined
    ? { id, manifest, revisionId: typeof revisionId === 'string' ? revisionId : undefined }
    : undefined;
}

/*** Read one property from an unknown object value. */
function readField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}
