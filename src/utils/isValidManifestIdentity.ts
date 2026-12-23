/*** Accept a non-empty, untrimmed-whitespace-free identity that is safe to use as a registry key. */
export function isValidManifestIdentity(identity: string): boolean {
  return (
    identity.length > 0 &&
    identity === identity.trim() &&
    !['__proto__', 'constructor', 'prototype'].includes(identity)
  );
}
