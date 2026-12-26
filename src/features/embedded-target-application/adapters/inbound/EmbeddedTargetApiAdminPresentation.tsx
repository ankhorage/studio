import type { AppManifest } from '@ankhorage/contracts';
import { Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

import { createApiAdminWorkflowPresentation } from '../../domain/createApiAdminWorkflowPresentation';

/*** Present published API operation metadata while retaining the missing owner workflow as unavailable. */
export function EmbeddedTargetApiAdminPresentation({
  manifest,
}: {
  readonly manifest: AppManifest;
}) {
  const presentation = createApiAdminWorkflowPresentation(manifest);

  return (
    <View gap="s" p="s">
      <Text variant="lead">API and admin</Text>
      <Text>Unavailable</Text>
      <Text>{presentation.reason}</Text>
      {presentation.operations.length === 0 ? (
        <Text>No API operations are declared by this manifest.</Text>
      ) : (
        presentation.operations.map((operation) => (
          <View
            gap="xs"
            key={`${operation.apiId}:${operation.endpointId}:${operation.operationId}`}
          >
            <Text>{operation.operationId}</Text>
            <Text>{`${operation.apiName ?? operation.apiId} / ${operation.endpointName ?? operation.endpointId}`}</Text>
            <Text>{`${operation.method ?? operation.protocol} ${operation.path ?? operation.endpointId} · ${operation.intent}`}</Text>
          </View>
        ))
      )}
    </View>
  );
}
