/** Response of one Studio API operation handler. */
export type StudioResponse = Readonly<{
  body: unknown;
  headers?: Readonly<Record<string, string>>;
  status?: number;
}>;
