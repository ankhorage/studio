import type { AppManifest } from '@ankhorage/contracts';
import { CAPABILITIES as NAVIGATOR_CAPABILITIES } from '@ankhorage/navigator/capabilities';
import { CAPABILITIES as RUNTIME_CAPABILITIES } from '@ankhorage/runtime/capabilities';

/** Published capabilities a target screen executes: Runtime state mutations and host navigation. */
const EXECUTABLE_CAPABILITY_IDS: readonly string[] = [
  'navigator.navigate',
  'state.delete',
  'state.set',
  'state.update',
];

/***
 * Select the owner catalogs from which event binding targets are offered: the published Runtime and
 * Navigator descriptors a target screen executes, and the API operations the manifest declares.
 */
export function createAuthoringBindingCapabilities(manifest: AppManifest) {
  return {
    apis: manifest.infra.apis ?? {},
    capabilities: [...RUNTIME_CAPABILITIES, ...NAVIGATOR_CAPABILITIES].filter(({ id }) =>
      EXECUTABLE_CAPABILITY_IDS.includes(id),
    ),
  };
}
