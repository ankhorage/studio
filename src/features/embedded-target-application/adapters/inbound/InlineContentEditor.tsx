import { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, type TextStyle } from 'react-native';

/**
 * Web-only values that make the textarea take every text property from the rendered content.
 * React Native's `TextStyle` has no `inherit` or `block` values, so the web styles are widened once.
 */
const webStyles = {
  host: { display: 'block', position: 'relative' },
  sizer: { color: 'transparent' },
  input: {
    color: 'inherit',
    fontFamily: 'inherit',
    fontSize: 'inherit',
    fontStyle: 'inherit',
    fontVariant: 'inherit',
    fontWeight: 'inherit',
    height: '100%',
    left: 0,
    letterSpacing: 'inherit',
    lineHeight: 'inherit',
    outlineStyle: 'none',
    overflow: 'hidden',
    overflowWrap: 'inherit',
    position: 'absolute',
    textAlign: 'inherit',
    textDecorationLine: 'inherit',
    textShadow: 'inherit',
    textTransform: 'inherit',
    top: 0,
    whiteSpace: 'inherit',
    width: '100%',
    wordBreak: 'inherit',
  },
} as unknown as Readonly<Record<'host' | 'input' | 'sizer', TextStyle>>;

const styles = StyleSheet.create({
  ...webStyles,
  nativeInput: { margin: 0, padding: 0 },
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
  const isWeb = Platform.OS === 'web';
  const input = (
    <TextInput
      autoFocus
      multiline
      accessibilityLabel="Edit content"
      style={isWeb ? styles.input : styles.nativeInput}
      submitBehavior="blurAndSubmit"
      value={value}
      onBlur={() => onCommit(value)}
      onChangeText={setValue}
      onKeyPress={(event) => {
        if (event.nativeEvent.key === 'Escape') onCancel();
      }}
    />
  );
  if (!isWeb) return input;

  // The invisible copy is laid out by the owning component, so the editor keeps its exact size.
  // The zero-width space keeps a line box for empty content and after a trailing line break.
  return (
    <Text style={styles.host}>
      <Text aria-hidden style={styles.sizer}>{`${value}\u200b`}</Text>
      {input}
    </Text>
  );
}
