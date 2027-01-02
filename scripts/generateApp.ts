import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { parseAppManifest } from '@ankhorage/contracts';
import {
  resolveExpoRuntimeGeneratedAppScaffold,
  resolveExpoRuntimeGeneratedAppSources,
} from '@ankhorage/expo-runtime/generated-app';
import { resolveExpoRuntimePlan } from '@ankhorage/expo-runtime/planning';
import {
  createNavigatorPlan,
  generateNavigator,
  generateWorkspaceLayout,
} from '@ankhorage/navigator';

const root = process.cwd();

// Studio's generated app does not use Navigator appearance or Auth guards; embedded targets
// resolve appearance at runtime, and target Auth is isolated from the Studio shell.
const UNUSED_GENERATED_RUNTIME_MODULES: ReadonlySet<string> = new Set([
  'src/generated/runtimeNavigatorAppearance.ts',
  'src/generated/runtimeNavigatorGuards.ts',
]);

// Studio targets its manifest's local environment, the only target that enables the explicit local API transport.
const STUDIO_RUNTIME_ENVIRONMENT = 'local';

const STUDIO_COMPONENT_REGISTRY_ENTRIES = [
  {
    exportName: 'EmbeddedTargetApplication',
    moduleSpecifier:
      '@/features/embedded-target-application/adapters/inbound/EmbeddedTargetApplication',
    type: 'EmbeddedTargetApplication',
  },
  {
    exportName: 'StudioAuthoringMode',
    moduleSpecifier: '@/features/embedded-target-application/adapters/inbound/StudioAuthoringMode',
    type: 'StudioAuthoringMode',
  },
  {
    exportName: 'StudioRevisionReturn',
    moduleSpecifier: '@/features/embedded-target-application/adapters/inbound/StudioRevisionReturn',
    type: 'StudioRevisionReturn',
  },
  {
    exportName: 'StudioProjectContext',
    moduleSpecifier: '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectContext',
    type: 'StudioProjectContext',
  },
  {
    exportName: 'StudioProjectDetailPane',
    moduleSpecifier:
      '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectDetailPane',
    type: 'StudioProjectDetailPane',
  },
  {
    exportName: 'StudioProjectTools',
    moduleSpecifier: '@/features/studio-workspace-navigation/adapters/inbound/StudioProjectTools',
    type: 'StudioProjectTools',
  },
  {
    exportName: 'ProjectPackages',
    moduleSpecifier: '@/features/project-packages/adapters/inbound/ProjectPackages',
    type: 'ProjectPackages',
  },
  {
    exportName: 'PackageUpdater',
    moduleSpecifier: '@/features/project-updates/adapters/inbound/PackageUpdater',
    type: 'PackageUpdater',
  },
] as const;

/** Generate the Runtime and Navigator files directly from Studio's canonical manifest. */
async function generateAppAsync(): Promise<void> {
  const manifest = await readCanonicalManifestAsync();
  const runtimePlan = resolveExpoRuntimePlan(manifest);
  assertNoErrors(runtimePlan.diagnostics);

  const runtimeSources = resolveExpoRuntimeGeneratedAppSources(manifest, runtimePlan, {
    componentRegistryEntries: STUDIO_COMPONENT_REGISTRY_ENTRIES,
    manifestModuleSpecifier: '../ankh.manifest',
    screenModuleSpecifier: '@/generated/runtimeManifestScreens',
  });
  assertNoErrors(runtimeSources.diagnostics);

  const navigatorPlan = createNavigatorPlan(manifest.navigator, {
    expoRouterVersion: await readInstalledExpoRouterVersionAsync(),
    platform: 'web',
  });
  assertNoErrors(navigatorPlan.diagnostics);
  const navigator = generateNavigator(navigatorPlan, runtimeSources.navigatorBindings, {
    rootDirectory: 'src/app',
    rootLayoutWrapper: {
      exportName: 'GeneratedRuntimeShell',
      module: '@/generated/runtimeShell',
    },
  });
  assertNoErrors(navigator.diagnostics);

  const runtimeScaffold = resolveExpoRuntimeGeneratedAppScaffold(manifest, runtimePlan, {
    componentRegistryEntries: STUDIO_COMPONENT_REGISTRY_ENTRIES,
    environment: STUDIO_RUNTIME_ENVIRONMENT,
  });
  const shell = runtimeScaffold.files.find(
    (file) => file.relativePath === 'src/generated/runtimeShell.tsx',
  );
  if (shell === undefined) {
    throw new Error('Expo Runtime did not generate the required Runtime shell.');
  }

  await Promise.all([
    writeGeneratedFilesAsync([
      { relativePath: 'src/ankh.manifest.ts', source: createManifestSource() },
    ]),
    writeGeneratedFilesAsync(
      runtimeSources.files
        .filter((file) => !UNUSED_GENERATED_RUNTIME_MODULES.has(file.relativePath))
        .map(replaceRuntimeScreenWithStudioRuntimeScreen),
    ),
    writeGeneratedFilesAsync(
      createStudioNavigatorFiles(
        navigator.files.map((file) => ({ relativePath: file.path, source: file.contents })),
      ),
    ),
    writeGeneratedFilesAsync(
      runtimeScaffold.files
        .filter(
          (file) =>
            file.relativePath.startsWith('src/generated/') &&
            !UNUSED_GENERATED_RUNTIME_MODULES.has(file.relativePath),
        )
        .map((file) =>
          file.relativePath === shell.relativePath
            ? {
                relativePath: file.relativePath,
                source: replaceRuntimeShellRegistryAlias(file.source),
              }
            : file,
        ),
    ),
  ]);
}

/*** Keep the canonical loader result above both Navigator and its routed screen without a second read. */
function replaceRuntimeScreenWithStudioRuntimeScreen(file: {
  readonly relativePath: string;
  readonly source: string;
}): { readonly relativePath: string; readonly source: string } {
  if (file.relativePath !== 'src/generated/runtimeManifestScreens.tsx') return file;
  const runtimeImport = '  RuntimeScreen,\n';
  const studioImport =
    "import { StudioRuntimeScreen } from '@/features/studio-workspace-navigation/adapters/inbound/StudioRuntimeScreen';";
  const runtimeRender =
    '<RuntimeScreen manifest={manifest} registry={runtimeComponentRegistry} screen={screen} />';
  const studioRender =
    '<StudioRuntimeScreen manifest={manifest} registry={runtimeComponentRegistry} screen={screen} />';
  if (!file.source.includes(runtimeImport) || !file.source.includes(runtimeRender)) {
    throw new Error('Expo Runtime generated an unexpected Runtime screen module.');
  }
  return {
    relativePath: file.relativePath,
    source: file.source
      .replace(runtimeImport, '')
      .replace(
        "import type { AppManifest } from '@ankhorage/contracts';",
        `import type { AppManifest } from '@ankhorage/contracts';\n\n${studioImport}`,
      )
      .replace(runtimeRender, studioRender),
  };
}

/*** Keep Runtime's generated registry import intact across released shell shapes. */
function replaceRuntimeShellRegistryAlias(source: string): string {
  const registryImport = "import { runtimeComponentRegistry } from './runtimeComponentRegistry';";
  const registryAlias = 'const runtimeComponentRegistry = runtimeComponentRegistry;';
  if (!source.includes(registryImport)) {
    throw new Error('Expo Runtime generated an unexpected Runtime shell module.');
  }
  return source.replace(`${registryAlias}\n`, '');
}

/** Generate the released Navigator workspace layout around the canonical route screen files. */
function createStudioNavigatorFiles(
  files: readonly { readonly relativePath: string; readonly source: string }[],
): readonly { readonly relativePath: string; readonly source: string }[] {
  const workspaceLayout = generateWorkspaceLayout({
    rootDirectory: 'src/app',
    useWorkspace: {
      exportName: 'useStudioWorkspaceNavigation',
      module:
        '@/features/studio-workspace-navigation/adapters/inbound/useStudioWorkspaceNavigation',
    },
  });
  return [
    ...files.filter((file) => file.relativePath !== workspaceLayout.path),
    {
      relativePath: workspaceLayout.path,
      source: wrapWorkspaceLayoutWithRuntimeShell(workspaceLayout.contents),
    },
  ];
}

/** Keep Navigator's generated workspace layout inside the generated Runtime provider boundary. */
function wrapWorkspaceLayoutWithRuntimeShell(source: string): string {
  const expected =
    "import { useStudioWorkspaceNavigation as useWorkspaceBinding } from '@/features/studio-workspace-navigation/adapters/inbound/useStudioWorkspaceNavigation';";
  if (!source.includes(expected)) {
    throw new Error('Navigator generated an unexpected workspace layout.');
  }
  return `import { StudioWorkspaceRuntimeProvider } from '@/features/studio-workspace-navigation/adapters/inbound/useStudioWorkspaceNavigation';
import { GeneratedRuntimeShell } from '@/generated/runtimeShell';

function WorkspaceContent() {
  return <StudioWorkspaceRuntimeProvider />;
}

export default function NavigatorWorkspaceLayout() {
  return (
    <GeneratedRuntimeShell>
      <WorkspaceContent />
    </GeneratedRuntimeShell>
  );
}
`;
}

/** Parse the only persisted Studio manifest through the published Contracts boundary. */
async function readCanonicalManifestAsync() {
  const source = await readFile(join(root, 'ankh.config.json'), 'utf8');
  const parsed = parseAppManifest(JSON.parse(source) as unknown);
  if (!parsed.ok) throw new Error(`Invalid ankh.config.json: ${parsed.message}`);
  return parsed.manifest;
}

/** Reference the validated canonical JSON without reinterpreting registry key order as source style. */
function createManifestSource(): string {
  return `import { parseAppManifest } from '@ankhorage/contracts';
import manifestJson from '../ankh.config.json';

/** Generated from ankh.config.json. Do not edit manually. */
const parsed = parseAppManifest(manifestJson);
if (!parsed.ok) throw new Error(\`Invalid ankh.config.json: \${parsed.message}\`);
const manifest = parsed.manifest;

export default manifest;
`;
}

/** Read the installed Expo Router version used by Navigator's release-compatible planner. */
async function readInstalledExpoRouterVersionAsync(): Promise<string> {
  const source = await readFile(join(root, 'node_modules/expo-router/package.json'), 'utf8');
  const value = JSON.parse(source) as { readonly version?: unknown };
  if (typeof value.version !== 'string') throw new Error('Installed expo-router has no version.');
  return value.version;
}

/** Stop generation before writing files when an owner reports an error diagnostic. */
function assertNoErrors(
  diagnostics: readonly { readonly message: string; readonly severity: string }[],
) {
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === 'error');
  if (errors.length > 0) throw new Error(errors.map((diagnostic) => diagnostic.message).join('\n'));
}

/** Materialize deterministic owner-generated files below the repository root. */
async function writeGeneratedFilesAsync(
  files: readonly { readonly relativePath: string; readonly source: string }[],
): Promise<void> {
  await Promise.all(
    files.map(async (file) => {
      const path = join(root, file.relativePath);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, file.source, 'utf8');
    }),
  );
}

void generateAppAsync();
