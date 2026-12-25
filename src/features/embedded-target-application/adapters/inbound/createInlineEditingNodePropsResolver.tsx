import type { AppManifest } from '@ankhorage/contracts';
import type { RuntimeNodePropsResolver } from '@ankhorage/runtime';

import type { EmbeddedTargetInlineEditing } from '@/types/embeddedTargetApplication';

import { resolveInlineContentSlot } from '../../domain/resolveInlineContentSlot';

import { InlineContentEditor } from './InlineContentEditor';

/*** Swap the edited node's content slot for the shared editor through Runtime's node-props extension point. */
export function createInlineEditingNodePropsResolver(
  manifest: AppManifest,
  screenId: string,
  inlineEditing: EmbeddedTargetInlineEditing,
): RuntimeNodePropsResolver {
  const { editing } = inlineEditing;
  if (editing?.screenId !== screenId) return ({ props }) => props;

  const slot = resolveInlineContentSlot(manifest, editing);
  return ({ node, props }) =>
    slot === undefined || node.id !== editing.nodeId
      ? props
      : {
          ...props,
          [slot.renderProperty]: (
            <InlineContentEditor
              initialValue={slot.value}
              onCancel={inlineEditing.onCancel}
              onCommit={inlineEditing.onCommit}
            />
          ),
        };
}
