import type { readOpenProject } from '../../domain/readOpenProject';

type EmbeddedTarget = Readonly<{
  id: string;
  manifest: unknown;
  revisionId: string | undefined;
  bundledMediaUris?: Readonly<Record<string, string>>;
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
  const rawUris = readField(value, 'mediaUris');
  const bundledMediaUris =
    typeof rawUris === 'object' && rawUris !== null
      ? Object.fromEntries(
          Object.entries(rawUris).filter(
            (entry): entry is [string, string] =>
              typeof entry[1] === 'string' &&
              /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/u.test(entry[1]),
          ),
        )
      : undefined;
  return typeof category === 'string' && typeof slug === 'string' && manifest !== undefined
    ? {
        id: `template-preview:${category}/${slug}`,
        manifest,
        revisionId: undefined,
        ...(bundledMediaUris === undefined ? {} : { bundledMediaUris }),
      }
    : undefined;
}

/*** Keep untrusted loader values at the inbound boundary before parsing the manifest. */
function readField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}
