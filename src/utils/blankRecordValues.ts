/*** Return a record with the same keys whose values are all undefined, so a merge hides the original values. */
export function blankRecordValues(
  record: Readonly<Record<string, unknown>> | undefined,
): Record<string, undefined> {
  return Object.fromEntries(Object.keys(record ?? {}).map((key) => [key, undefined]));
}
