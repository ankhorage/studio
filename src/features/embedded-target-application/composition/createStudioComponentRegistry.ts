import { createComponentRegistry } from '@ankhorage/runtime';
import { createZoraComponentRegistry } from '@ankhorage/zora';

import { EmbeddedTargetApplication } from '../adapters/inbound/EmbeddedTargetApplication';

/*** Compose Studio's own Runtime registry: the canonical ZORA catalog plus the embedded target host. */
export function createStudioComponentRegistry() {
  return createComponentRegistry(createZoraComponentRegistry(), { EmbeddedTargetApplication });
}
