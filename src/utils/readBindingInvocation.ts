import type { BindingInvocation, EventBinding } from '@ankhorage/contracts';

/***
 * Read an event target as a single capability invocation. Federated searches, search continuations
 * and collection invocations name no one capability of their own, so they yield nothing.
 */
export function readBindingInvocation(
  target: EventBinding['target'],
): BindingInvocation | undefined {
  return 'capability' in target ? target : undefined;
}
