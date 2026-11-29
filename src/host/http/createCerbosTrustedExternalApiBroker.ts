import type { RegisterTrustedExternalApiBrokerFastifyOptions } from '@ankhorage/api-fastify';
import {
  type CerbosDecisionTransport,
  createTrustedExternalBrokerCerbosAuthorizer,
  type ResolveVerifiedCerbosCaller,
} from '@ankhorage/infra-cerbos';

/*** Compose a server-only Cerbos decision boundary into the authenticated external API broker. */
export function createCerbosTrustedExternalApiBroker(
  options: Omit<RegisterTrustedExternalApiBrokerFastifyOptions, 'authorizeAsync'> & {
    readonly decideAsync: CerbosDecisionTransport;
    readonly resolveVerifiedCaller: ResolveVerifiedCerbosCaller;
  },
): RegisterTrustedExternalApiBrokerFastifyOptions {
  const authorizer = createTrustedExternalBrokerCerbosAuthorizer({
    decideAsync: options.decideAsync,
    resolveVerifiedCaller: options.resolveVerifiedCaller,
  });
  return {
    authenticateCallerAsync: options.authenticateCallerAsync,
    authorizeAsync: async (input) => await authorizer.authorizeAsync(input),
    executeOperationAsync: options.executeOperationAsync,
    resolveCredentialsAsync: options.resolveCredentialsAsync,
    resolveOperationAsync: options.resolveOperationAsync,
    resolveScopeAsync: options.resolveScopeAsync,
    validateInputAsync: options.validateInputAsync,
  };
}
