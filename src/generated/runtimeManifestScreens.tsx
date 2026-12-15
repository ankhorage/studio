import type { AppManifest } from '@ankhorage/contracts';
import { RuntimeScreen } from '@ankhorage/runtime';
import { Button, ButtonGroup } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Screen } from '@ankhorage/zora/layout';
import { MasterDetail } from '@ankhorage/zora/master-detail';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { Heading, Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import { EmbeddedTargetApplication as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication';

import runtimeManifest from '../ankh.manifest';

const manifest: AppManifest = runtimeManifest;
const registry = createZoraComponentRegistry({
  Button,
  ButtonGroup,
  Card,
  Screen,
  MasterDetail,
  Heading,
  Text,
  TextInput,
  View,
  EmbeddedTargetApplication: GeneratedApplicationComponent0,
});

function createManifestScreen(screenId: string) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  if (screen === undefined) {
    throw new Error(`Generated Runtime screen binding is missing manifest screen '${screenId}'.`);
  }
  return function ManifestScreen() {
    return <RuntimeScreen manifest={manifest} registry={registry} screen={screen} />;
  };
}

export const ManifestScreen0 = createManifestScreen('studio-project');
export const ManifestScreen1 = createManifestScreen('studio-workspace');
