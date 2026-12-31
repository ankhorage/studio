import type { AppManifest } from '@ankhorage/contracts';
import type { AppNavigatorManifest } from '@ankhorage/contracts/navigator';
import type { ExpoMediaPickerAdapter } from '@ankhorage/expo-runtime/media-picker';
import type {
  ComponentRegistry,
  RuntimeAuthoringMode,
  RuntimeAuthoringOverlayAdapter,
  RuntimeBindingResultCache,
  RuntimeBindingResultWriter,
  RuntimeCapabilityExecutor,
  RuntimeEventCapabilityResolver,
  RuntimeMediaAssetResolver,
  RuntimeRendererConfig,
} from '@ankhorage/runtime';
import type { AnkhAuthoringScreenBrowserPresentation } from '@ankhorage/templates/authoring';

/** Controlled authoring state for one project embedded in the Studio workspace. */
export interface EmbeddedTargetAuthoringState {
  readonly mode: RuntimeAuthoringMode;
  readonly selectedComponentId?: string;
}

/** The subset of an embedded navigation object the target host relies on. */
export interface EmbeddedTargetNavigation {
  getParent(): EmbeddedTargetNavigation | undefined;
  navigate(name: string, params?: object): void;
}

/** Studio tool tabs, grouped by the side of the canvas that presents them on wide layouts. */
export type EmbeddedTargetAuthoringTab =
  | 'api-admin'
  | 'bindings'
  | 'media'
  | 'navigation'
  | 'properties'
  | 'screen-detail'
  | 'screens'
  | 'theme';

/** One published authoring route that a Studio tool tab can present with host-known values. */
export interface EmbeddedTargetAuthoringSurface {
  readonly label: string;
  readonly params: EmbeddedTargetAuthoringRouteParameters;
  readonly routeId: string;
  readonly tab: EmbeddedTargetAuthoringTab;
  /** The Stack a navigation route edits; it is host state, not a published route parameter. */
  readonly navigatorPath?: readonly string[];
}

/** The canonical path values of the published authoring routes. */
export type EmbeddedTargetAuthoringRouteParameters = Readonly<
  Partial<Record<'nodeId' | 'recipeName' | 'screenId', string>>
>;

/** The host-only desktop presentation for the published screen browser. */
export type EmbeddedTargetScreenBrowserPresentation = Extract<
  AnkhAuthoringScreenBrowserPresentation,
  'card-pile' | 'vertical-list'
>;

/** Studio-owned tool presentation state. It never drives the target application's Navigator. */
export interface EmbeddedTargetAuthoringToolState {
  readonly focus: 'inspector' | 'screens';
  readonly inspectorTab: Exclude<EmbeddedTargetAuthoringTab, 'screen-detail' | 'screens'>;
  readonly screenBrowserPresentation: EmbeddedTargetScreenBrowserPresentation;
  readonly screensTab: 'screen-detail' | 'screens';
  readonly sheetOpen: boolean;
  readonly screenId?: string;
  readonly themeSurface?: string;
}

/** A node qualified by the canonical manifest screen that renders it. */
export interface EmbeddedTargetSelection {
  readonly nodeId: string;
  readonly screenId: string;
}

/** The literal content slot of a node and the prop through which Runtime renders it. */
export interface EmbeddedTargetInlineContentSlot {
  readonly property: string;
  readonly renderProperty: string;
  readonly value: string;
}

/** Inline editing coordination shared by every screen of one mounted target application. */
export interface EmbeddedTargetInlineEditing {
  readonly editing: EmbeddedTargetSelection | undefined;
  readonly selectedComponentId: string | undefined;
  readonly onBegin: (target: EmbeddedTargetSelection) => void;
  readonly onCancel: () => void;
  readonly onCommit: (value: string) => void;
}

/** Studio's ports for storing picked device media through the trusted host. */
export interface AuthoringMediaStorageHost {
  readonly executeCapability: RuntimeCapabilityExecutor;
  /** True while the host stores an upload and the live draft must not change. */
  readonly pending: { current: boolean };
  readonly pickAsync: ExpoMediaPickerAdapter['pick'];
  readonly onProjectStored: (project: unknown) => void;
}

/** Runtime state and ports owned by exactly one mounted target application. */
export interface EmbeddedTargetScope {
  readonly apiExecutor: RuntimeCapabilityExecutor;
  readonly authoringOverlayAdapter: RuntimeAuthoringOverlayAdapter;
  /** True while device media can be imported or replaced through the trusted host. */
  readonly canStoreMedia: boolean;
  readonly inlineEditing: EmbeddedTargetInlineEditing;
  /** Hides Studio's inherited Runtime scope from the target without mutating Studio. */
  readonly isolation: Pick<
    RuntimeRendererConfig,
    'bindingContext' | 'capabilityValues' | 'resultSlots'
  >;
  readonly manifest: AppManifest;
  /** Trusted-host URIs of the stored media in the loaded revision, keyed by media id. */
  readonly mediaUris: Readonly<Record<string, string>>;
  readonly navigator: AppNavigatorManifest;
  readonly registry: ComponentRegistry;
  readonly resolveEventCapability: RuntimeEventCapabilityResolver;
  readonly resultSlots: RuntimeBindingResultCache;
  readonly writeResultSlot: RuntimeBindingResultWriter;
  /** Present only while Studio owns the active project's edit authority. */
  readonly authoringExecutor?: RuntimeCapabilityExecutor;
  readonly projectId?: string;
  /** Resolves stored media of the mounted project revision; absent for template previews. */
  readonly resolveMediaAsset?: RuntimeMediaAssetResolver;
  readonly revisionId?: string;
  readonly selectedComponentId?: string;
  /** Replaces the project's selected node, shared with the authoring overlay. */
  readonly onSelectionChange: (componentId: string | undefined) => void;
}
