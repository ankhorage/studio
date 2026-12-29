import type { DataSourceDiagnostic } from '@ankhorage/contracts';
import type { AppNavigatorManifest } from '@ankhorage/contracts/navigator';
import {
  createExpoRuntimeAuthCapabilityExecutor,
  resolveExpoRuntimeRoutePath,
} from '@ankhorage/expo-runtime/capability-bridge';
import type { RuntimeCapabilityExecutor } from '@ankhorage/runtime';

import { resolveTargetRouteChain } from '../domain/resolveTargetRouteChain';

export interface TargetNavigationPort {
  readonly navigate: (chain: readonly string[], params: Readonly<Record<string, unknown>>) => void;
}

/*** Execute the target application's capabilities inside its own navigation and API boundary. */
export function createTargetCapabilityExecutor(input: {
  readonly apiExecutor: RuntimeCapabilityExecutor;
  readonly navigation: TargetNavigationPort;
  readonly navigator: AppNavigatorManifest;
  readonly authoringExecutor?: RuntimeCapabilityExecutor;
}): RuntimeCapabilityExecutor {
  const fallback: RuntimeCapabilityExecutor = (args) => {
    if (args.capability === 'navigator.navigate') {
      return Promise.resolve(navigateTarget(args.input, input));
    }
    if (args.capability.startsWith('templates.manifest.')) {
      return input.authoringExecutor === undefined
        ? Promise.resolve(
            rejected({
              code: 'missing-adapter',
              message:
                'Templates manifest mutation authority is unavailable in this target application.',
              severity: 'error',
            }),
          )
        : input.authoringExecutor(args);
    }
    return args.capability.startsWith('api.')
      ? input.apiExecutor(args)
      : Promise.resolve(
          rejected({
            code: 'missing-adapter',
            message: `The target application has no handler for capability '${args.capability}'.`,
            severity: 'error',
          }),
        );
  };
  const executeAuth: RuntimeCapabilityExecutor = createExpoRuntimeAuthCapabilityExecutor({
    fallback,
  });
  return executeAuth;
}

/*** Resolve one `navigator.navigate` request against the target's own route tree. */
function navigateTarget(
  value: unknown,
  input: {
    readonly navigation: TargetNavigationPort;
    readonly navigator: AppNavigatorManifest;
  },
) {
  const request = readNavigateInput(value);
  if (request === undefined) {
    return rejected({
      code: 'invalid-input',
      message: "'navigator.navigate' requires a string route and optional object params.",
      severity: 'error',
    });
  }
  const { resolvedPath } = resolveExpoRuntimeRoutePath(
    request.route,
    readPrimitiveParams(request.params),
  );
  const chain = resolveTargetRouteChain(input.navigator, resolvedPath);
  if (chain === undefined) {
    return rejected({
      code: 'invalid-input',
      message: `The target application has no route for '${resolvedPath}'.`,
      severity: 'error',
    });
  }
  input.navigation.navigate(chain, request.params);
  return { data: null, ok: true } as const;
}

/*** Read the serializable `navigator.navigate` input without trusting manifest-resolved values. */
function readNavigateInput(
  value: unknown,
): undefined | { readonly params: Readonly<Record<string, unknown>>; readonly route: string } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const route: unknown = Reflect.get(value, 'route');
  const params: unknown = Reflect.get(value, 'params');
  if (typeof route !== 'string') return undefined;
  if (params === undefined || params === null) return { params: {}, route };
  return typeof params === 'object' && !Array.isArray(params)
    ? { params: Object.fromEntries(Object.entries(params)), route }
    : undefined;
}

/*** Keep only primitive values that Expo Runtime may substitute into dynamic route placeholders. */
function readPrimitiveParams(
  params: Readonly<Record<string, unknown>>,
): Record<string, number | string> {
  return Object.fromEntries(
    Object.entries(params).filter(
      (entry): entry is [string, number | string] =>
        typeof entry[1] === 'string' || typeof entry[1] === 'number',
    ),
  );
}

/*** Wrap one failed capability invocation in Runtime's diagnostic result shape. */
function rejected(diagnostic: DataSourceDiagnostic) {
  return { diagnostics: [diagnostic], ok: false } as const;
}
