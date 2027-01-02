import { Button } from '@ankhorage/zora/button';
import { Card } from '@ankhorage/zora/card';
import { Chip, ChipGroup } from '@ankhorage/zora/chip';
import { Grid, Screen, ScrollView } from '@ankhorage/zora/layout';
import { Modal } from '@ankhorage/zora/modal';
import { createZoraComponentRegistry } from '@ankhorage/zora/registry';
import { SearchInput } from '@ankhorage/zora/search-input';
import { TabPanel, Tabs } from '@ankhorage/zora/tabs';
import { Heading, Text } from '@ankhorage/zora/text';
import { TextInput } from '@ankhorage/zora/text-input';
import { View } from '@ankhorage/zora/view';

import { EmbeddedTargetApplication as GeneratedApplicationComponent0 } from '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication';
import { StudioAuthoringMode as GeneratedApplicationComponent3 } from '@/features/embedded-target-application/adapters/inbound/StudioAuthoringMode';
import { StudioRevisionReturn as GeneratedApplicationComponent7 } from '@/features/embedded-target-application/adapters/inbound/StudioRevisionReturn';
import { ProjectPackages as GeneratedApplicationComponent2 } from '@/features/project-packages/adapters/inbound/ProjectPackages';
import { PackageUpdater as GeneratedApplicationComponent1 } from '@/features/project-updates/adapters/inbound/PackageUpdater';
import { StudioProjectContext as GeneratedApplicationComponent4 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectContext';
import { StudioProjectDetailPane as GeneratedApplicationComponent5 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectDetailPane';
import { StudioProjectTools as GeneratedApplicationComponent6 } from '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectTools';

export const runtimeComponentRegistry = createZoraComponentRegistry({
  Button,
  Card,
  Chip,
  ChipGroup,
  Grid,
  Screen,
  ScrollView,
  Modal,
  SearchInput,
  TabPanel,
  Tabs,
  Heading,
  Text,
  TextInput,
  View,
  EmbeddedTargetApplication: GeneratedApplicationComponent0,
  PackageUpdater: GeneratedApplicationComponent1,
  ProjectPackages: GeneratedApplicationComponent2,
  StudioAuthoringMode: GeneratedApplicationComponent3,
  StudioProjectContext: GeneratedApplicationComponent4,
  StudioProjectDetailPane: GeneratedApplicationComponent5,
  StudioProjectTools: GeneratedApplicationComponent6,
  StudioRevisionReturn: GeneratedApplicationComponent7,
});
