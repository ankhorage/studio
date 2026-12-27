const TIMESTAMP_FORMAT = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

/*** Present one persisted timestamp for reading, keeping an unparseable value exactly as stored. */
export function formatTimestamp(value: string): string {
  const time = Date.parse(value);
  return Number.isNaN(time) ? value : `${TIMESTAMP_FORMAT.format(time).replace(' at ', ', ')} UTC`;
}
