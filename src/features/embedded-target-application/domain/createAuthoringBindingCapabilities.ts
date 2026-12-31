import type { AppManifest } from '@ankhorage/contracts';
import { CAPABILITIES as NAVIGATOR_CAPABILITIES } from '@ankhorage/navigator/capabilities';
import { CAPABILITIES as RUNTIME_CAPABILITIES } from '@ankhorage/runtime/capabilities';

/***
 * Published capabilities a target screen supplies: Runtime state mutations and host navigation as
 * event targets, and the federated search results Runtime exposes as read sources. Templates reads
 * each capability's `bindableAs` to decide where it is offered.
 */
const SUPPLIED_CAPABILITY_IDS: readonly string[] = [
  'navigator.navigate',
  'runtime.search',
  'runtime.search.query',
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
      SUPPLIED_CAPABILITY_IDS.includes(id),
    ),
  };
}
