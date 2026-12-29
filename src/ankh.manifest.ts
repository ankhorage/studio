import { parseAppManifest } from '@ankhorage/contracts';

import manifestJson from '../ankh.config.json';

/** Generated from ankh.config.json. Do not edit manually. */
const parsed = parseAppManifest(manifestJson);
if (!parsed.ok) throw new Error(`Invalid ankh.config.json: ${parsed.message}`);
const { manifest } = parsed;

export default manifest;
