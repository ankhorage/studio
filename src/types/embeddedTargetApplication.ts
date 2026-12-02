import type { AppManifest } from '@ankhorage/contracts';
import type {
  ComponentRegistry,
  RuntimeBindingResultCache,
  RuntimeBindingResultWriter,
  RuntimeCapabilityExecutor,
  RuntimeEventCapabilityResolver,
  RuntimeRendererConfig,
} from '@ankhorage/runtime';

/** Runtime state and ports owned by exactly one mounted target application. */
export interface EmbeddedTargetScope {
  readonly apiExecutor: RuntimeCapabilityExecutor;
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
