import type { AppManifest } from '@ankhorage/contracts';
import type { AppNavigatorManifest } from '@ankhorage/contracts/navigator';
import type {
  ComponentRegistry,
  RuntimeAuthoringMode,
  RuntimeAuthoringOverlayAdapter,
  RuntimeBindingResultCache,
  RuntimeBindingResultWriter,
  RuntimeCapabilityExecutor,
  RuntimeEventCapabilityResolver,
  RuntimeRendererConfig,
} from '@ankhorage/runtime';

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

/** The embedded Navigator container, as Studio-owned chrome outside the target tree reaches it. */
export interface EmbeddedTargetNavigationContainer {
  isReady(): boolean;
  navigate(name: string, params?: object): void;
}

/** One Edit control that opens a registered authoring route. */
export interface EmbeddedTargetAuthoringNavigationItem {
  readonly label: string;
  readonly params?: { readonly nodeId?: string; readonly recipeName?: string };
  readonly routeName: string;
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

/** Runtime state and ports owned by exactly one mounted target application. */
export interface EmbeddedTargetScope {
  readonly apiExecutor: RuntimeCapabilityExecutor;
  /** Present only while Studio owns the active project's edit authority. */
  readonly authoringExecutor?: RuntimeCapabilityExecutor;
  readonly authoringOverlayAdapter: RuntimeAuthoringOverlayAdapter;
  readonly inlineEditing: EmbeddedTargetInlineEditing;
  /** Hides Studio's inherited Runtime scope from the target without mutating Studio. */
  readonly isolation: Pick<
    RuntimeRendererConfig,
    'bindingContext' | 'capabilityValues' | 'resultSlots'
  >;
  readonly manifest: AppManifest;
  readonly navigator: AppNavigatorManifest;
  /** Replaces the project's selected node, shared with the authoring overlay. */
  readonly onSelectionChange: (componentId: string | undefined) => void;
  readonly projectId?: string;
  readonly registry: ComponentRegistry;
  readonly resolveEventCapability: RuntimeEventCapabilityResolver;
  readonly resultSlots: RuntimeBindingResultCache;
  readonly revisionId?: string;
  readonly selectedComponentId?: string;
  readonly writeResultSlot: RuntimeBindingResultWriter;
}
