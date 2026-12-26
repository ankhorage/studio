const CHUNK_SIZE = 8192;

/*** Encode picked media bytes as standard Base64 on web and native without Node-only globals. */
export function encodeMediaBase64(bytes: Uint8Array): string {
  // Chunked so that a large object never exceeds the argument limit of one call.
  const chunks = Array.from({ length: Math.ceil(bytes.byteLength / CHUNK_SIZE) }, (_, index) =>
    String.fromCharCode(...bytes.subarray(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE)),
  );
  return globalThis.btoa(chunks.join(''));
}
