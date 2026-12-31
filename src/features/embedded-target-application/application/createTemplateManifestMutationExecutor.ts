import {
  type AppManifest,
  type DataSourceDiagnostic,
  MEDIA_ASSET_KINDS,
  parseAppManifest,
} from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';
import {
  type AnkhAuthoringMasterDetailMutationRequest,
  type AnkhAuthoringScreenMutationRequest,
  type AnkhAuthoringThemeMutationRequest,
  appendBindingEvent,
  applyManifestMasterDetailMutation,
  applyManifestScreenMutation,
  applyManifestThemeMutation,
  createManifestMasterDetailMutationInput,
  createManifestScreenMutationInput,
  createManifestThemeMutationInput,
  moveBindingEvent,
  registerUrlMediaAsset,
  removeBindingEvent,
  removeBindingProp,
  removeMediaAsset,
  removeScreen,
  resolveManifestUiNode,
  updateManifestUiNodeProperty,
  upsertBindingProp,
  upsertScreen,
} from '@ankhorage/templates/authoring';

import {
  MASTER_DETAIL_MUTATION_CAPABILITY,
  MEDIA_MUTATION_CAPABILITIES,
} from '../constants/authoringMutation';
import {
  SCREEN_MUTATION_CAPABILITIES,
  SCREEN_REMOVAL_CAPABILITY,
} from '../constants/screenMutation';
import { THEME_MUTATION_CAPABILITY } from '../constants/themeMutation';
import { isStructureMutationPayload } from '../utils/isStructureMutationPayload';

import { applyManifestScreenCreation } from './applyManifestScreenCreation';
import { applyManifestTreeMutation } from './applyManifestTreeMutation';

const TEMPLATE_MUTATION_PREFIX = 'templates.manifest.';

/*** Compose Studio's explicit, project-scoped authority for published Templates manifest mutations. */
export function createTemplateManifestMutationExecutor(input: {
  readonly manifest: AppManifest;
  readonly projectId: string;
  readonly revisionId: string;
  readonly onManifestChange: (manifest: AppManifest) => void;
}): RuntimeCapabilityExecutor {
  return (args) => {
    if (!args.capability.startsWith(TEMPLATE_MUTATION_PREFIX))
      return Promise.resolve(unavailable());
    const request = readMutationRequest(args.input, input.projectId, input.revisionId);
    if (request === undefined)
      return Promise.resolve(
        rejected('invalid-input', 'The active project and loaded revision are required.'),
      );
    const owned =
      applyManifestTreeMutation(input.manifest, args.capability, request.payload) ??
      applyManifestScreenCreation(input.manifest, args.capability, request.payload);
    if (owned?.status === 'rejected')
      return Promise.resolve({
        diagnostics: owned.diagnostics.map((diagnostic) => ({
          ...diagnostic,
          severity: 'error' as const,
        })),
        ok: false,
      });
    const updated =
      owned === undefined
        ? applyMutation(input.manifest, args.capability, request.payload)
        : owned.manifest;
    if (updated === undefined)
      return Promise.resolve(
        rejected(
          'invalid-input',
          'The manifest mutation request is not supported for the active draft.',
        ),
      );
    input.onManifestChange(updated);
    return Promise.resolve({ data: null, ok: true });
  };
}

/*** Apply one published Templates operation and retain the draft when its result is invalid or unchanged. */
function applyMutation(
  manifest: AppManifest,
  capability: string,
  payload: Readonly<Record<string, unknown>>,
): AppManifest | undefined {
  const candidate =
    capability === MEDIA_MUTATION_CAPABILITIES.mediaUrlRegister
      ? applyMediaUrlRegistration(manifest, payload)
      : capability === MEDIA_MUTATION_CAPABILITIES.mediaRemove
        ? applyMediaRemoval(manifest, payload)
        : capability === 'templates.manifest.screen.upsert'
          ? applyScreenUpsert(manifest, payload)
          : capability === SCREEN_REMOVAL_CAPABILITY
            ? applyScreenRemoval(manifest, payload)
            : capability === 'templates.manifest.instance-property.update'
              ? applyInstancePropertyUpdate(manifest, payload)
              : capability === 'templates.manifest.binding.prop.upsert'
                ? applyBindingPropUpsert(manifest, payload)
                : capability === 'templates.manifest.binding.prop.remove'
                  ? applyBindingPropRemoval(manifest, payload)
                  : capability === 'templates.manifest.binding.event.append'
                    ? applyBindingEventAppend(manifest, payload)
                    : capability === 'templates.manifest.binding.event.remove'
                      ? applyBindingEventRemoval(manifest, payload)
                      : capability === 'templates.manifest.binding.event.move'
                        ? applyBindingEventMove(manifest, payload)
                        : capability === THEME_MUTATION_CAPABILITY
                          ? applyThemeUpdate(manifest, payload)
                          : capability === MASTER_DETAIL_MUTATION_CAPABILITY
                            ? applyMasterDetailUpdate(manifest, payload)
                            : applyScreenDetailUpdate(manifest, capability, payload);
  return candidate === undefined || candidate === manifest || !parseAppManifest(candidate).ok
    ? undefined
    : candidate;
}

/*** Delegate a Stack's master-detail projection request to Templates, which validates the navigator. */
function applyMasterDetailUpdate(
  manifest: AppManifest,
  payload: Readonly<Record<string, unknown>>,
) {
  if (!isMasterDetailMutationRequest(payload)) return undefined;
  const result = applyManifestMasterDetailMutation(
    manifest,
    createManifestMasterDetailMutationInput(payload),
  );
  return result.status === 'updated' ? result.manifest : undefined;
}

/*** Check the Stack route path beside the shared mutation payload shape. */
function isMasterDetailMutationRequest(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & AnkhAuthoringMasterDetailMutationRequest {
  return (
    Array.isArray(value.navigatorPath) &&
    value.navigatorPath.every((entry) => typeof entry === 'string') &&
    isStructureMutationPayload(value)
  );
}

/*** Delegate a URL media registration to Templates, which validates the URL and assigns identity. */
function applyMediaUrlRegistration(
  manifest: AppManifest,
  payload: Readonly<Record<string, unknown>>,
) {
  const kind = MEDIA_ASSET_KINDS.find((entry) => entry === payload.kind);
  const { name, url } = payload;
  if (kind === undefined || typeof name !== 'string' || typeof url !== 'string') return undefined;
  const result = registerUrlMediaAsset(manifest, { kind, name, url });
  return result.ok ? result.manifest : undefined;
}

/*** Delegate removal to Templates, which rejects a missing or still-referenced media asset. */
function applyMediaRemoval(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  const mediaId = readString(payload, 'mediaId');
  if (mediaId === undefined) return undefined;
  const result = removeMediaAsset(manifest, mediaId);
  return result.ok ? result.manifest : undefined;
}

/*** Delegate a screen-detail projection request to Templates through its matching host capability. */
function applyScreenDetailUpdate(
  manifest: AppManifest,
  capability: string,
  payload: Readonly<Record<string, unknown>>,
) {
  if (!isScreenMutationRequest(payload) || !isPermittedScreenProjection(capability, payload))
    return undefined;
  const result = applyManifestScreenMutation(manifest, createManifestScreenMutationInput(payload));
  return result.status === 'updated' ? result.manifest : undefined;
}

/*** Check the screen identity and path beside the shared mutation payload shape. */
function isScreenMutationRequest(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & AnkhAuthoringScreenMutationRequest {
  return (
    readString(value, 'screenId') !== undefined &&
    Array.isArray(value.pathPrefix) &&
    value.pathPrefix.every((entry) => typeof entry === 'string') &&
    isStructureMutationPayload(value)
  );
}

/*** Bind each screen capability to its own projection so neither can write through the other. */
function isPermittedScreenProjection(
  capability: string,
  { path, pathPrefix }: AnkhAuthoringScreenMutationRequest,
) {
  if (capability === SCREEN_MUTATION_CAPABILITIES.screenMetadata)
    return pathPrefix.length === 0 && path[0] !== 'requires';
  return (
    capability === SCREEN_MUTATION_CAPABILITIES.screenRequirements &&
    pathPrefix.length === 1 &&
    pathPrefix[0] === 'requires'
  );
}

/*** Delegate a resolved Theme or component recipe projection request for the draft's active theme to Templates. */
function applyThemeUpdate(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  if (!isThemeMutationRequest(payload)) return undefined;
  const { themeId } = payload;
  if (
    themeId !== manifest.activeThemeId ||
    readRecordEntry(manifest.themes, themeId)?.id !== themeId
  )
    return undefined;
  const result = applyManifestThemeMutation(manifest, createManifestThemeMutationInput(payload));
  return result.status === 'updated' ? result.manifest : undefined;
}

/*** Check the Theme identity and path beside the shared mutation payload shape. */
function isThemeMutationRequest(
  value: Readonly<Record<string, unknown>>,
): value is Readonly<Record<string, unknown>> & AnkhAuthoringThemeMutationRequest {
  return (
    typeof value.themeId === 'string' &&
    Array.isArray(value.pathPrefix) &&
    value.pathPrefix.every((entry) => typeof entry === 'string') &&
    isStructureMutationPayload(value)
  );
}

/*** Delegate a screen insert or replacement to Templates after checking its serializable identity. */
function applyScreenUpsert(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  const screen = readScreen(manifest, payload.screen);
  return screen === undefined ? undefined : upsertScreen(manifest, screen).manifest;
}

/*** Delegate removal only when Templates confirms the screen is not routed and was actually removed. */
function applyScreenRemoval(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  const screenId = readString(payload, 'screenId');
  if (screenId === undefined) return undefined;
  const result = removeScreen(manifest, screenId);
  return result.ok ? result.manifest : undefined;
}

/*** Delegate a literal instance property update to Templates' metadata-aware mutation. */
function applyInstancePropertyUpdate(
  manifest: AppManifest,
  payload: Readonly<Record<string, unknown>>,
) {
  const nodeId = readString(payload, 'nodeId');
  const property = readString(payload, 'property');
  const screenId = readOptionalString(payload, 'screenId');
  if (nodeId === undefined || property === undefined || screenId === null) return undefined;
  const result = updateManifestUiNodeProperty(manifest, {
    nodeId,
    property,
    screenId,
    value: payload.value,
  });
  return result.status === 'updated' ? result.manifest : undefined;
}

/*** Resolve one qualified node before using Templates to author its prop binding registry entry. */
function applyBindingPropUpsert(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  const propName = readString(payload, 'propName');
  const node = resolveMutationNode(manifest, payload);
  if (propName === undefined || node === undefined) return undefined;
  const binding = readPropBinding(manifest, node.id, node.type, propName, payload.binding);
  return binding === undefined
    ? undefined
    : {
        ...manifest,
        dataBindings: upsertBindingProp(manifest.dataBindings ?? {}, node, propName, binding),
      };
}

/*** Resolve one qualified node before removing its existing prop binding through Templates. */
function applyBindingPropRemoval(
  manifest: AppManifest,
  payload: Readonly<Record<string, unknown>>,
) {
  const propName = readString(payload, 'propName');
  const node = resolveMutationNode(manifest, payload);
  if (propName === undefined || node === undefined) return undefined;
  return {
    ...manifest,
    dataBindings: removeBindingProp(manifest.dataBindings ?? {}, node, propName),
  };
}

/*** Append one event action only after the target node and event name have been resolved in this draft. */
function applyBindingEventAppend(
  manifest: AppManifest,
  payload: Readonly<Record<string, unknown>>,
) {
  const eventName = readString(payload, 'eventName');
  const node = resolveMutationNode(manifest, payload);
  if (eventName === undefined || node === undefined) return undefined;
  const binding = readEventBinding(manifest, node.id, node.type, eventName, payload.binding);
  return binding === undefined
    ? undefined
    : {
        ...manifest,
        dataBindings: appendBindingEvent(manifest.dataBindings ?? {}, node, eventName, binding),
      };
}

/*** Remove one existing event action only after its canonical target node and integer index are verified. */
function applyBindingEventRemoval(
  manifest: AppManifest,
  payload: Readonly<Record<string, unknown>>,
) {
  const eventName = readString(payload, 'eventName');
  const { index } = payload;
  const node = resolveMutationNode(manifest, payload);
  if (eventName === undefined || !isSafeInteger(index) || node === undefined) return undefined;
  return {
    ...manifest,
    dataBindings: removeBindingEvent(manifest.dataBindings ?? {}, node, eventName, index),
  };
}

/*** Move one existing event action only after both positions address the active draft's binding sequence. */
function applyBindingEventMove(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  const eventName = readString(payload, 'eventName');
  const { sourceIndex } = payload;
  const { destinationIndex } = payload;
  const node = resolveMutationNode(manifest, payload);
  if (
    eventName === undefined ||
    !isSafeInteger(sourceIndex) ||
    !isSafeInteger(destinationIndex) ||
    node === undefined
  )
    return undefined;
  return {
    ...manifest,
    dataBindings: moveBindingEvent(
      manifest.dataBindings ?? {},
      node,
      eventName,
      sourceIndex,
      destinationIndex,
    ),
  };
}

/*** Resolve exactly one current manifest node, optionally constrained to the requested loaded screen. */
function resolveMutationNode(manifest: AppManifest, payload: Readonly<Record<string, unknown>>) {
  const nodeId = readString(payload, 'nodeId');
  const screenId = readOptionalString(payload, 'screenId');
  if (nodeId === undefined || screenId === null) return undefined;
  const result = resolveManifestUiNode(manifest, nodeId, screenId);
  return result.status === 'resolved' ? result.resolved.node : undefined;
}

/*** Decode an input screen through the complete manifest parser before invoking the Templates helper. */
function readScreen(manifest: AppManifest, value: unknown) {
  if (!isRecord(value)) return undefined;
  const screenId = readString(value, 'id');
  if (screenId === undefined) return undefined;
  const candidate: unknown = {
    ...manifest,
    screens: withRecordEntry<unknown>(manifest.screens, screenId, value),
  };
  const parsed = parseAppManifest(candidate);
  return parsed.ok
    ? Object.values(parsed.manifest.screens).find(({ id }) => id === screenId)
    : undefined;
}

/*** Decode a prop binding through its canonical manifest placement before delegating its mutation. */
function readPropBinding(
  manifest: AppManifest,
  componentId: string,
  componentType: string,
  propName: string,
  value: unknown,
) {
  const binding = parseComponentBinding(manifest, {
    componentId,
    componentType,
    section: 'props',
    name: propName,
    entry: value,
  });
  return readRecordEntry(binding?.props ?? {}, propName);
}

/*** Decode an event action through its canonical manifest placement before delegating its mutation. */
function readEventBinding(
  manifest: AppManifest,
  componentId: string,
  componentType: string,
  eventName: string,
  value: unknown,
) {
  const binding = parseComponentBinding(manifest, {
    componentId,
    componentType,
    section: 'events',
    name: eventName,
    entry: [value],
  });
  return readRecordEntry(binding?.events ?? {}, eventName)?.[0];
}

/*** Parse the manifest with one component binding entry placed, then read that component back. */
function parseComponentBinding(
  manifest: AppManifest,
  placement: {
    readonly componentId: string;
    readonly componentType: string;
    readonly entry: unknown;
    readonly name: string;
    readonly section: 'events' | 'props';
  },
) {
  const { componentId, componentType, section, name, entry } = placement;
  const current = readRecordEntry(manifest.dataBindings ?? {}, componentId);
  const candidate: unknown = {
    ...manifest,
    dataBindings: {
      ...withRecordEntry<unknown>(manifest.dataBindings ?? {}, componentId, {
        ...current,
        componentId,
        componentType,
        [section]: withRecordEntry<unknown>(
          (section === 'props' ? current?.props : current?.events) ?? {},
          name,
          entry,
        ),
      }),
    },
  };
  const parsed = parseAppManifest(candidate);
  return parsed.ok ? readRecordEntry(parsed.manifest.dataBindings ?? {}, componentId) : undefined;
}

/*** Read a request whose project and revision prove it belongs to the live Studio draft. */
function readMutationRequest(value: unknown, projectId: string, revisionId: string) {
  if (!isRecord(value) || value.projectId !== projectId || value.revisionId !== revisionId)
    return undefined;
  const { projectId: _projectId, revisionId: _revisionId, ...payload } = value;
  return { payload };
}

/*** Read a required non-empty string field from an untrusted Runtime capability input. */
function readString(value: Readonly<Record<string, unknown>>, key: string) {
  const field = readRecordEntry(value, key);
  return typeof field === 'string' && field.length > 0 ? field : undefined;
}

/*** Read an optional string field while distinguishing malformed fields from absent fields. */
function readOptionalString(value: Readonly<Record<string, unknown>>, key: string) {
  const field = readRecordEntry(value, key);
  return field === undefined
    ? undefined
    : typeof field === 'string' && field.length > 0
      ? field
      : null;
}

/*** Check safe integer input before using it as an event binding sequence index. */
function isSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

/*** Check the record boundary without accepting arrays as capability object input. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Read one record entry without indexing a dynamic field name. */
function readRecordEntry<T>(value: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.entries(value).find(([entryKey]) => entryKey === key)?.[1];
}

/*** Return an immutable record with one validated dynamic entry. */
function withRecordEntry<T>(value: Readonly<Record<string, T>>, key: string, entry: T) {
  return Object.fromEntries([
    ...Object.entries(value).filter(([entryKey]) => entryKey !== key),
    [key, entry],
  ]);
}

/*** Return Runtime's explicit unavailable result when a target has not received host authoring authority. */
function unavailable() {
  return rejected(
    'missing-adapter',
    'Templates manifest mutation authority is unavailable in this target application.',
  );
}

/*** Return one normalized Runtime diagnostic without changing the current draft. */
function rejected(code: DataSourceDiagnostic['code'], message: string) {
  return { diagnostics: [{ code, message, severity: 'error' }], ok: false } as const;
}
