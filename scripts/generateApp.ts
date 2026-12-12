import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { parseAppManifest } from '@ankhorage/contracts';
import {
  resolveExpoRuntimeGeneratedAppScaffold,
  resolveExpoRuntimeGeneratedAppSources,
} from '@ankhorage/expo-runtime/generated-app';
import { resolveExpoRuntimePlan } from '@ankhorage/expo-runtime/planning';
import { createNavigatorPlan, generateNavigator } from '@ankhorage/navigator';

const root = process.cwd();

// Studio's manifest declares no bundled media or Navigator branding/theme roles, so these two
// optional owner-generated modules are unreferenced and are not materialized.
const UNUSED_GENERATED_RUNTIME_MODULES: ReadonlySet<string> = new Set([
  'src/generated/runtimeBundledMedia.ts',
  'src/generated/runtimeNavigatorAppearance.ts',
]);

/** Generate the Runtime and Navigator files directly from Studio's canonical manifest. */
async function generateAppAsync(): Promise<void> {
  const manifest = await readCanonicalManifestAsync();
  const runtimePlan = resolveExpoRuntimePlan(manifest);
  assertNoErrors(runtimePlan.diagnostics);

  const runtimeSources = resolveExpoRuntimeGeneratedAppSources(manifest, runtimePlan, {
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

  const shell = resolveExpoRuntimeGeneratedAppScaffold(manifest, runtimePlan).files.find(
    (file) => file.relativePath === 'src/generated/runtimeShell.tsx',
  );
  if (shell === undefined) {
    throw new Error('Expo Runtime did not generate the required Runtime shell.');
  }

  await Promise.all([
    writeGeneratedFilesAsync([
      { relativePath: 'src/ankh.manifest.ts', source: createManifestSource(manifest) },
    ]),
    writeGeneratedFilesAsync(
      runtimeSources.files
        .filter((file) => !UNUSED_GENERATED_RUNTIME_MODULES.has(file.relativePath))
        .map(normalizeGeneratedSource),
    ),
    writeGeneratedFilesAsync(
      navigator.files.map((file) => ({ relativePath: file.path, source: file.contents })),
    ),
    writeGeneratedFilesAsync([{ relativePath: shell.relativePath, source: shell.source }]),
  ]);
}

/** Parse the only persisted Studio manifest through the published Contracts boundary. */
async function readCanonicalManifestAsync() {
  const source = await readFile(join(root, 'ankh.config.json'), 'utf8');
  const parsed = parseAppManifest(JSON.parse(source) as unknown);
  if (!parsed.ok) throw new Error(`Invalid ankh.config.json: ${parsed.message}`);
  return parsed.manifest;
}

/** Serialize the already-validated manifest into the Runtime module consumed by generated files. */
function createManifestSource(manifest: object): string {
  return `import type { AppManifest } from '@ankhorage/contracts';

/** Generated from ankh.config.json. Do not edit manually. */
const manifest: AppManifest = ${JSON.stringify(manifest, undefined, 2)};

export default manifest;
`;
}

/** Compose Studio's host registry into the owner-generated screens without changing Runtime behavior. */
function normalizeGeneratedSource(file: {
  readonly relativePath: string;
  readonly source: string;
}) {
  return file.relativePath === 'src/generated/runtimeManifestScreens.tsx'
    ? {
        ...file,
        source: composeStudioRegistry(
          file.source
            .replace("import type { AppManifest } from '@ankhorage/contracts';\n", '')
            .replace(
              'const manifest: AppManifest = runtimeManifest;',
              'const manifest = runtimeManifest;',
            ),
        ),
      }
    : file;
}

/** Swap the owner-generated ZORA registry for Studio's host registry, failing if the owner output changed. */
function composeStudioRegistry(source: string): string {
  const zoraImport = "import { createZoraComponentRegistry } from '@ankhorage/zora';";
  const zoraRegistry = 'const registry = createZoraComponentRegistry();';
  if (!source.includes(zoraImport) || !source.includes(zoraRegistry)) {
    throw new Error('Expo Runtime screen output no longer declares the ZORA component registry.');
  }
  return source
    .replace(
      zoraImport,
      "import { createStudioComponentRegistry } from '@/features/embedded-target-application/composition/createStudioComponentRegistry';",
    )
    .replace(zoraRegistry, 'const registry = createStudioComponentRegistry();');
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
