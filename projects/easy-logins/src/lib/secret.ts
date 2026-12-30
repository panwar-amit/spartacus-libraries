/** A secret for one login. The provider gets only its hash, and puts that into the ID token. */
export async function makeSecret(): Promise<{ secret: string; nonce: string }> {
  const secret = hex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return { secret, nonce: hex(new Uint8Array(hash)) };
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
