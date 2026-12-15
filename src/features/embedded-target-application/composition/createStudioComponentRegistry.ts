import { createComponentRegistry } from '@ankhorage/runtime';
import { ZORA_COMPONENT_REGISTRY } from '@ankhorage/zora';

import { EmbeddedTargetApplication } from '../adapters/inbound/EmbeddedTargetApplication';

/*** Compose Studio's own Runtime registry: the canonical ZORA catalog plus the embedded target host. */
export function createStudioComponentRegistry() {
  return createComponentRegistry(ZORA_COMPONENT_REGISTRY, { EmbeddedTargetApplication });
}
