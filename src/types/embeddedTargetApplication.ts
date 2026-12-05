import type { AppManifest } from '@ankhorage/contracts';
import type {
  ComponentRegistry,
  RuntimeBindingResultCache,
  RuntimeBindingResultWriter,
  RuntimeCapabilityExecutor,
  RuntimeEventCapabilityResolver,
  RuntimeRendererConfig,
} from '@ankhorage/runtime';
import type { RuntimeAuthoringMode } from '@ankhorage/runtime';

/** Controlled authoring state for one project embedded in the Studio workspace. */
export interface EmbeddedTargetAuthoringState {
  readonly mode: RuntimeAuthoringMode;
  readonly selection?: EmbeddedTargetSelection;
}

/** The canonical manifest location selected through the embedded Runtime authoring overlay. */
export interface EmbeddedTargetSelection {
  readonly nodeId: string;
  readonly screenId: string;
}

/** Runtime state and ports owned by exactly one mounted target application. */
export interface EmbeddedTargetScope {
  readonly apiExecutor: RuntimeCapabilityExecutor;
  readonly authoringOverlayConfig: Pick<RuntimeRendererConfig, 'disableActions' | 'wrapNode'>;
  /** Hides Studio's inherited Runtime scope from the target without mutating Studio. */
  readonly isolation: Pick<
    RuntimeRendererConfig,
    'bindingContext' | 'capabilityValues' | 'resultSlots'
  >;
  readonly manifest: AppManifest;
  readonly registry: ComponentRegistry;
  readonly resolveEventCapability: RuntimeEventCapabilityResolver;
  readonly resultSlots: RuntimeBindingResultCache;
  readonly writeResultSlot: RuntimeBindingResultWriter;
}
