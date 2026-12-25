/*** Nest leaf params under each remaining parent route as React Navigation expects. */
export function createNestedRouteParams(
  chain: readonly string[],
  params: Readonly<Record<string, unknown>>,
): object {
  if (chain.length === 0) return params;
  const [screen, ...rest] = chain;
  return { params: createNestedRouteParams(rest, params), screen };
}
