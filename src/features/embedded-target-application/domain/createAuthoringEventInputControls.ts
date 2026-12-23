import type {
  AppManifest,
  BindingExpression,
  ComponentDataBindingRegistry,
  EventBinding,
  UiNode,
} from '@ankhorage/contracts';
import { collectBindingCapabilityOptions, findBindingCapabilityOption } from '@ankhorage/runtime';
import type { AnkhAuthoringDraftContext } from '@ankhorage/templates/authoring';
import { projectStructure } from '@ankhorage/zora/structure-projection';

import { createAuthoringBindingCapabilities } from './createAuthoringBindingCapabilities';

/***
 * Compose controls for the declared input fields of each event draft's selected capability. ZORA
 * projects a literal-only narrowing of `EventBinding.target.input`, so every emitted mutation is one
 * that `applyAnkhAuthoringDraftMutation` accepts for the same draft. A field without a literal editor,
 * or already holding another expression, is named as such and its value is left untouched.
 */
export function createAuthoringEventInputControls(input: EventInputControlsInput): {
  readonly bindings: ComponentDataBindingRegistry;
  readonly nodes: readonly UiNode[];
} {
  const options = collectBindingCapabilityOptions(
    createAuthoringBindingCapabilities(input.manifest),
  );
  const controls = Object.entries(input.draft.eventBindings ?? {}).flatMap(([eventName, draft]) => {
    const option = findBindingCapabilityOption(options, draft.target.capability);
    return option === undefined || option.inputFields.length === 0
      ? []
      : [createEventControls(input, eventName, draft, option)];
  });
  return {
    bindings: Object.fromEntries(controls.flatMap(({ bindings }) => Object.entries(bindings))),
    nodes: controls.map(({ node }) => node),
  };
}

/*** Compose one event's editable fields followed by the fields whose editor is unavailable. */
function createEventControls(
  input: EventInputControlsInput,
  eventName: string,
  draft: EventBinding,
  option: CapabilityOption,
) {
  const id = `studio-event-input-${encodeURIComponent(input.node.id)}-${encodeURIComponent(eventName)}`;
  const fields = option.inputFields.map((field) => ({
    ...field,
    current: Object.entries(draft.target.input ?? {}).find(([name]) => name === field.name)?.[1],
    title: field.required ? `${field.label} (required)` : field.label,
  }));
  const editable = fields.flatMap((field) => {
    const editor = readLiteralEditor(field.value.type, field.current);
    return editor === undefined ? [] : [{ ...field, ...editor }];
  });
  const notes = fields
    .filter(({ name }) => !editable.some((field) => field.name === name))
    .map(({ current, name, title, value }) =>
      createText(
        `${id}-field-${encodeURIComponent(name)}`,
        current === undefined
          ? `${title}: no editor is available for ${value.type} values.`
          : `${title}: the existing ${'kind' in current ? current.kind : 'capability'} expression is kept.`,
      ),
    );
  const projection =
    editable.length === 0 ? undefined : projectFields(input, eventName, id, editable);
  return {
    bindings: projection?.ok ? projection.bindings : {},
    node: {
      id,
      type: 'View',
      props: { direction: 'column', gap: 's' },
      children: [
        createText(`${id}-label`, `${eventName} inputs: ${option.label}`),
        ...(projection === undefined
          ? []
          : projection.ok
            ? [projection.node]
            : [createText(`${id}-error`, projection.diagnostics.map((d) => d.message).join(' '))]),
        ...notes,
      ],
    } satisfies UiNode,
  };
}

/*** Project the editable fields of one event draft as optional literal expressions. */
function projectFields(
  input: EventInputControlsInput,
  eventName: string,
  idPrefix: string,
  fields: readonly EditableField[],
) {
  const { draft, node, projectId, revisionId, screenId } = input;
  const statePath = [...draft.statePath, 'eventBindings', eventName];
  const literal = (value: string | readonly string[]) => ({
    kind: 'literal' as const,
    value: typeof value === 'string' ? value : [...value],
  });
  return projectStructure({
    idPrefix,
    mode: 'edit',
    mutationCapability: draft.capability,
    mutationContext: {
      draftPath: literal(statePath),
      eventName: literal(eventName),
      nodeId: literal(node.id),
      projectId: literal(projectId),
      revisionId: literal(revisionId),
      screenId: literal(screenId),
    },
    presentation: {
      'target/input': { label: 'Declared inputs' },
      ...Object.fromEntries(
        fields.map(
          ({ name, title }) =>
            [`target/input/${encodeURIComponent(name)}`, { label: title }] as const,
        ),
      ),
    },
    statePath,
    structure: createInputStructure(fields),
    value: {
      target: {
        input: Object.fromEntries(
          fields.flatMap(({ literal: current, name }) =>
            current === undefined ? [] : [[name, { kind: 'literal', value: current }]],
          ),
        ),
      },
    },
  });
}

/***
 * Describe only `target.input` of an event draft. `input` is not optional here, so no control can
 * remove the whole map together with expressions these fields do not show.
 */
function createInputStructure(fields: readonly EditableField[]): ProjectedStructure {
  const object = (entries: ObjectFields): ProjectedStructure => ({
    kind: 'object',
    fields: entries,
  });
  const inputs = Object.fromEntries(
    fields.map(({ name, type }) => [
      name,
      {
        optional: true,
        value: object({
          kind: { value: { kind: 'enum', values: ['literal'] } },
          value: { value: { kind: 'scalar', type } },
        }),
      },
    ]),
  );
  return object({ target: { value: object({ input: { value: object(inputs) } }) } });
}

/*** Name the literal editor of a declared field, only while it can show the current expression. */
function readLiteralEditor(
  type: CapabilityOption['inputFields'][number]['value']['type'],
  current: BindingExpression | undefined,
) {
  if (type !== 'boolean' && type !== 'number' && type !== 'string') return undefined;
  if (current === undefined) return { literal: undefined, type };
  if (!('kind' in current) || current.kind !== 'literal') return undefined;
  const { value } = current;
  return (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') &&
    typeof value === type
    ? { literal: value, type }
    : undefined;
}

/*** Show one explanatory line. */
function createText(id: string, text: string): UiNode {
  return { id, type: 'Text', props: { text } };
}

interface EventInputControlsInput {
  readonly draft: AnkhAuthoringDraftContext;
  readonly manifest: AppManifest;
  readonly node: UiNode;
  readonly projectId: string;
  readonly revisionId: string;
  readonly screenId: string;
}
type CapabilityOption = ReturnType<typeof collectBindingCapabilityOptions>[number];
type ProjectedStructure = Parameters<typeof projectStructure>[0]['structure'];
type ObjectFields = Extract<ProjectedStructure, { readonly kind: 'object' }>['fields'];
type EditableField = CapabilityOption['inputFields'][number] & {
  readonly literal: boolean | number | string | undefined;
  readonly title: string;
  readonly type: 'boolean' | 'number' | 'string';
};
