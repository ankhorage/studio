import { type AppManifest, MEDIA_ASSET_KINDS } from '@ankhorage/contracts';
import type { ExpoMediaPickerSelection } from '@ankhorage/expo-runtime/media-picker';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { AUTHORING_MEDIA_MAX_BYTES } from '@/constants/authoringMedia';
import type { AuthoringMediaStorageHost } from '@/types/embeddedTargetApplication';

import {
  STORAGE_UPLOAD_CAPABILITY,
  STORAGE_UPLOAD_OPERATION,
} from '../constants/authoringMutation';
import { encodeMediaBase64 } from '../domain/encodeMediaBase64';
import { readOpenProject } from '../domain/readOpenProject';
import { isRecord } from '../utils/isRecord';
import { rejected } from '../utils/rejected';

interface MediaStorageExecutorInput extends AuthoringMediaStorageHost {
  readonly baseExecutor: RuntimeCapabilityExecutor;
  readonly manifest: AppManifest;
  readonly projectId: string;
  readonly revisionId: string;
}

/***
 * Add device import and stored-asset replacement to the Edit-only authoring executor. The trusted
 * host stores the bytes and saves the revision, so other mutations are refused while it does: the
 * saved project replaces the live draft.
 */
export function createAuthoringMediaStorageExecutor(
  input: MediaStorageExecutorInput,
): RuntimeCapabilityExecutor {
  return (args) => {
    if (input.pending.current)
      return Promise.resolve(rejected('adapter-error', 'A media upload is still in progress.'));
    return args.capability === STORAGE_UPLOAD_CAPABILITY
      ? uploadPickedMediaAsync(input, args.input)
      : input.baseExecutor(args);
  };
}

/*** Pick one device file and hand it to the trusted host for the loaded project revision. */
async function uploadPickedMediaAsync(input: MediaStorageExecutorInput, value: unknown) {
  const request = readUploadRequest(input, value);
  if (request === undefined)
    return rejected('invalid-input', 'The request does not address stored media of this revision.');
  const { replaced } = request;
  const picked = await input.pickAsync({
    source: 'file',
    // A generic file asset accepts any family; every other kind keeps its own.
    ...(replaced === undefined || replaced.kind === 'file' ? {} : { mediaKinds: [replaced.kind] }),
  });
  if (!picked.ok) {
    return picked.reason === 'cancelled'
      ? ({ data: null, ok: true } as const)
      : rejected('adapter-error', `The media file could not be picked: ${picked.reason}.`);
  }
  const body = createUploadBody(picked.selection, replaced);
  return body === undefined
    ? rejected('invalid-input', 'The selected file has no usable content type or is too large.')
    : storeMediaAsync(input, body);
}

/*** Store one upload under a lock and publish the project revision the host saved for it. */
async function storeMediaAsync(
  input: MediaStorageExecutorInput,
  body: Readonly<Record<string, string>>,
) {
  const { executeCapability, onProjectStored, pending, projectId, revisionId } = input;
  // A second picker may have finished first; only one upload may address a revision.
  if (pending.current) return rejected('adapter-error', 'A media upload is still in progress.');
  pending.current = true;
  try {
    const stored = await executeCapability({
      capability: STORAGE_UPLOAD_OPERATION,
      input: { body, projectId, revisionId },
    });
    if (!stored.ok) return stored;
    if (readOpenProject(stored.data)?.id !== projectId)
      return rejected('invalid-provider-response', 'The media host returned no saved project.');
    onProjectStored(stored.data);
    return { data: null, ok: true } as const;
  } finally {
    pending.current = false;
  }
}

/*** Accept an import, or the replacement of one stored asset, for the loaded project revision. */
function readUploadRequest(
  { manifest, projectId, revisionId }: MediaStorageExecutorInput,
  value: unknown,
) {
  if (!isRecord(value) || value.projectId !== projectId || value.revisionId !== revisionId)
    return undefined;
  const { mediaId } = value;
  if (mediaId === undefined) return { replaced: undefined };
  const replaced = Object.values(manifest.media?.assets ?? {}).find(({ id }) => id === mediaId);
  return replaced?.source.kind === 'storage' && replaced.kind === value.kind
    ? { replaced }
    : undefined;
}

/***
 * Shape the trusted host's upload request. A replacement keeps the asset identity, kind and name so
 * that every existing reference stays valid.
 */
function createUploadBody(
  selection: ExpoMediaPickerSelection,
  replaced: undefined | { readonly id: string; readonly kind: string; readonly name: string },
): Readonly<Record<string, string>> | undefined {
  const kind = MEDIA_ASSET_KINDS.find((entry) => entry === (replaced?.kind ?? selection.kind));
  // Only a generic file may be declared as opaque bytes; no other content type is guessed.
  const contentType =
    selection.contentType ?? (kind === 'file' ? 'application/octet-stream' : undefined);
  const { byteLength } = selection.body;
  if (kind === undefined || contentType === undefined) return undefined;
  if (byteLength === 0 || byteLength > AUTHORING_MEDIA_MAX_BYTES) return undefined;
  return {
    contentType,
    data: encodeMediaBase64(selection.body),
    fileName: selection.name,
    kind,
    name: replaced?.name ?? selection.name,
    ...(replaced === undefined ? {} : { mediaId: replaced.id }),
  };
}
