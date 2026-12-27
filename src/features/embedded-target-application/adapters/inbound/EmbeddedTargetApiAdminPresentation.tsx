import { useState } from 'react';
import { View as NativeView, StyleSheet } from 'react-native';

import type { AppManifest } from '@ankhorage/contracts';
import { Badge } from '@ankhorage/zora/badge';
import { Card } from '@ankhorage/zora/card';
import { DataTable } from '@ankhorage/zora/data-table';
import { DescriptionList } from '@ankhorage/zora/description-list';
import { Heading, Text } from '@ankhorage/zora/text';
import { View } from '@ankhorage/zora/view';

import { createApiAdminWorkflowPresentation } from '../../domain/createApiAdminWorkflowPresentation';
import { resolveApiAdminPresentationLayout } from '../../domain/resolveApiAdminPresentationLayout';

const styles = StyleSheet.create({ sidePanel: { width: 288 } });

/***
 * Present declared API operations, their API context and the capability status.
 *
 * Narrow screens read operations as cards grouped by endpoint; wider screens read one table per API.
 * The missing owner workflow stays explicitly unavailable.
 */
export function EmbeddedTargetApiAdminPresentation({
  manifest,
}: {
  readonly manifest: AppManifest;
}) {
  const { apis, reason } = createApiAdminWorkflowPresentation(manifest);
  const [containerWidth, setContainerWidth] = useState<number>();
  const layout = resolveApiAdminPresentationLayout(containerWidth);

  return (
    <NativeView onLayout={({ nativeEvent }) => setContainerWidth(nativeEvent.layout.width)}>
      <View gap="m" p="s">
        <Heading level={3}>API & Admin Information</Heading>
        {apis.length === 0 ? (
          <Text>No APIs are declared by this manifest.</Text>
        ) : layout === 'wide' ? (
          <View align="flex-start" direction="row" gap="s">
            <View flex={1} gap="s" minWidth={0}>
              <ApiEndpoints apis={apis} layout={layout} />
            </View>
            <View gap="s" style={styles.sidePanel}>
              <ApiContextList apis={apis} />
              <CapabilityStatus reason={reason} />
            </View>
          </View>
        ) : (
          <>
            <ApiEndpoints apis={apis} layout={layout} />
            <ApiContextList apis={apis} />
            <CapabilityStatus reason={reason} />
          </>
        )}
        {apis.length === 0 ? <CapabilityStatus reason={reason} /> : null}
      </View>
    </NativeView>
  );
}

type PresentedApi = ReturnType<typeof createApiAdminWorkflowPresentation>['apis'][number];
type PresentedOperation = PresentedApi['endpoints'][number]['operations'][number];

/*** Show endpoint information with the representation appropriate to its measured container. */
function ApiEndpoints({
  apis,
  layout,
}: {
  readonly apis: readonly PresentedApi[];
  readonly layout: ReturnType<typeof resolveApiAdminPresentationLayout>;
}) {
  return (
    <View gap="s">
      <Heading level={4}>API endpoints</Heading>
      {apis.map((api) =>
        layout === 'wide' ? (
          <ApiOperationTable api={api} key={api.id} />
        ) : (
          <ApiEndpointCards api={api} key={api.id} />
        ),
      )}
    </View>
  );
}

/*** Lay out one API's operations as method, path, intent and protocol columns. */
function ApiOperationTable({ api }: { readonly api: PresentedApi }) {
  return (
    <View gap="xs">
      <Text weight="semiBold">{api.name}</Text>
      <DataTable<PresentedOperation>
        columns={[
          {
            header: 'Method',
            id: 'method',
            minWidth: 96,
            renderCell: ({ row }) => <MethodBadge method={row.method} />,
          },
          {
            header: 'Path',
            id: 'path',
            minWidth: 180,
            renderCell: ({ row }) => <OperationPath operation={row} />,
          },
          { accessor: 'intent', header: 'Intent', id: 'intent', minWidth: 88 },
          {
            header: 'Protocol',
            id: 'protocol',
            minWidth: 112,
            renderCell: ({ row }) => (
              <Text variant="bodySmall">{`${row.protocol} (${api.protocol})`}</Text>
            ),
          },
        ]}
        density="compact"
        emptyDescription="This API declares no operations."
        emptyTitle="No operations"
        rowKey="key"
        rows={api.endpoints.flatMap((endpoint) => endpoint.operations)}
      />
    </View>
  );
}

/*** Group one API's operations into a readable card per declaring endpoint. */
function ApiEndpointCards({ api }: { readonly api: PresentedApi }) {
  return api.endpoints.map((endpoint) => (
    <Card compact description={api.name} key={endpoint.id} title={endpoint.name}>
      <View gap="m">
        {endpoint.operations.map((operation) => (
          <View align="flex-start" gap="xs" key={operation.key}>
            <MethodBadge method={operation.method} />
            <OperationPath operation={operation} />
            <Text variant="bodySmall">{`Intent: ${operation.intent}`}</Text>
            <Text variant="bodySmall">{`Protocol: ${operation.protocol} (${api.protocol})`}</Text>
          </View>
        ))}
      </View>
    </Card>
  ));
}

/*** Show the declared method, or state that the operation declares none. */
function MethodBadge({ method }: { readonly method: PresentedOperation['method'] }) {
  if (method === undefined) return <Text emphasis="muted">No method</Text>;
  const color = method === 'GET' ? 'primary' : method === 'POST' ? 'success' : 'neutral';
  return <Badge color={color}>{method}</Badge>;
}

/*** Show the declared path above the operation identity. */
function OperationPath({ operation }: { readonly operation: PresentedOperation }) {
  return (
    <View gap="xxs">
      <Text selectable variant="bodySmall" weight="semiBold">
        {operation.path ?? 'No path declared'}
      </Text>
      <Text selectable emphasis="muted" variant="caption">
        {operation.operationId}
      </Text>
    </View>
  );
}

/*** List what one API declares about itself. */
function ApiContext({ api }: { readonly api: PresentedApi }) {
  return (
    <Card compact description={api.description} title={api.name}>
      <DescriptionList
        items={[
          { id: 'origin', label: 'Origin', value: api.origin },
          { id: 'protocol', label: 'API protocol', value: api.protocol },
          { id: 'location', label: api.location.label, value: api.location.value },
          { id: 'endpoints', label: 'Endpoints', value: String(api.endpoints.length) },
        ]}
        layout="stacked"
      />
    </Card>
  );
}

/*** List each API's declared context without inventing missing metadata. */
function ApiContextList({ apis }: { readonly apis: readonly PresentedApi[] }) {
  return (
    <View gap="s">
      <Heading level={4}>API context</Heading>
      {apis.map((api) => (
        <ApiContext api={api} key={api.id} />
      ))}
    </View>
  );
}

/*** Keep lifecycle administration visibly unavailable without implying a capability exists. */
function CapabilityStatus({ reason }: { readonly reason: string }) {
  return (
    <View gap="s">
      <Heading level={4}>Capability status</Heading>
      <Card compact title="Lifecycle administration unavailable" tone="subtle">
        <View align="flex-start" gap="s">
          <Badge color="warning">Unavailable</Badge>
          <Text variant="bodySmall">{reason}</Text>
        </View>
      </Card>
    </View>
  );
}
