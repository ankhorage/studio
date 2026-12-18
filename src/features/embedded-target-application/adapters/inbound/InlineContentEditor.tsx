import { useState } from 'react';
import { Platform, StyleSheet, TextInput } from 'react-native';

/** Web inherits the host text family; native styling follows the host's text container. */
const styles = StyleSheet.create({
  input: {
    margin: 0,
    padding: 0,
    ...Platform.select({
      web: { color: 'inherit', fontFamily: 'inherit' },
    }),
  },
});

/*** Edit one literal content slot in place; blur or submit commits, Escape cancels. */
export function InlineContentEditor({
  initialValue,
  onCancel,
  onCommit,
}: {
  readonly initialValue: string;
  readonly onCancel: () => void;
  readonly onCommit: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <TextInput
      autoFocus
      multiline
      accessibilityLabel="Edit content"
      style={styles.input}
      submitBehavior="blurAndSubmit"
      value={value}
      onBlur={() => onCommit(value)}
      onChangeText={setValue}
      onKeyPress={(event) => {
        if (event.nativeEvent.key === 'Escape') onCancel();
      }}
    />
  );
}
