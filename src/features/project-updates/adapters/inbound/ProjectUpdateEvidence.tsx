import { useState } from 'react';

import { Button } from '@ankhorage/zora/button';
import { Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

/*** Render one returned APM result as readable lines, with the verbatim result on request. */
export function ProjectUpdateEvidence({
  result,
  summary,
}: {
  readonly result: unknown;
  readonly summary:
    undefined | { readonly facts: readonly string[]; readonly problems: readonly string[] };
}) {
  const [expanded, setExpanded] = useState(false);
  if (summary === undefined) return null;
  return (
    <View gap="xs">
      {summary.facts.map((fact, index) => (
        <Text selectable key={`${index}:${fact}`} variant="bodySmall">
          {fact}
        </Text>
      ))}
      {summary.problems.length === 0 ? null : (
        <View borderColor="warning" borderWidth={1} gap="xs" p="s" radius="m">
          <Text weight="semiBold">Blockers and findings</Text>
          {summary.problems.map((problem, index) => (
            <Text selectable key={`${index}:${problem}`} variant="bodySmall">
              {`• ${problem}`}
            </Text>
          ))}
        </View>
      )}
      <Button size="s" variant="ghost" onPress={() => setExpanded((current) => !current)}>
        {expanded ? 'Hide returned evidence' : 'Show returned evidence'}
      </Button>
      {expanded ? (
        <Text selectable variant="code">
          {JSON.stringify(result, null, 2)}
        </Text>
      ) : null}
    </View>
  );
}
