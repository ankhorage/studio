import type { readOpenProject } from '../../domain/readOpenProject';

type EmbeddedTarget = Readonly<{
  id: string;
  manifest: unknown;
  revisionId: string | undefined;
}>;

type ResolveEmbeddedTargetInput = Readonly<{
  openProject: ReturnType<typeof readOpenProject>;
  preview: boolean;
  resultSlot: string | undefined;
  value: unknown;
}>;

/*** Resolve the mounted target from an open project, immutable revision, or published template. */
export function resolveEmbeddedTarget({
  openProject,
  preview,
  resultSlot,
  value,
}: ResolveEmbeddedTargetInput): EmbeddedTarget | undefined {
  if (resultSlot === undefined) return openProject;
  const manifest = readField(value, 'manifest');
  if (preview) return resolveTemplatePreviewTarget(value, manifest);
  const revisionId = readField(value, 'id');
  return openProject !== undefined && typeof revisionId === 'string' && manifest !== undefined
    ? { id: openProject.id, manifest, revisionId }
    : undefined;
}

/*** Preserve the validated published template selector as the preview mount identity. */
function resolveTemplatePreviewTarget(
  value: unknown,
  manifest: unknown,
): EmbeddedTarget | undefined {
  const category = readField(value, 'category');
  const slug = readField(value, 'slug');
  return typeof category === 'string' && typeof slug === 'string' && manifest !== undefined
    ? { id: `template-preview:${category}/${slug}`, manifest, revisionId: undefined }
    : undefined;
}

/*** Keep untrusted loader values at the inbound boundary before parsing the manifest. */
function readField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}
