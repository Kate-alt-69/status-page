/**
 * lib/cloudSync.ts
 *
 * Encrypts status snapshots with AES-256-GCM and authenticates them with
 * HMAC-SHA256 before uploading to the BCL backend.
 *
 * Both sides must share STATUS_CLOUD_KEY (same value in both .env files).
 * The key is hashed to 32 bytes with SHA-256 so any length passphrase works.
 *
 * Wire format (JSON POST body):
 *   { iv, ct, tag, mac, ts }
 *   — iv  : 12-byte random nonce (hex)
 *   — ct  : AES-256-GCM ciphertext (hex)
 *   — tag : GCM auth tag / 16 bytes (hex)
 *   — mac : HMAC-SHA256(key, iv||ct||tag||ts_le64) (hex)
 *   — ts  : Unix ms timestamp for replay-attack prevention
 */

import crypto from 'crypto';

const ENDPOINT =
  process.env.STATUS_CLOUD_ENDPOINT ??
  'https://api.httpsbuffcowland.in/api/v1-00-9/status/cloud';

// Derive a 32-byte AES key from the shared passphrase
function deriveKey(): Buffer {
  const raw = process.env.STATUS_CLOUD_KEY;
  if (!raw) throw new Error('STATUS_CLOUD_KEY env var not set');
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

// 8-byte little-endian representation of a timestamp
function tsBytes(ts: number): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(BigInt(ts), 0);
  return buf;
}

export async function uploadSnapshot(payload: unknown): Promise<void> {
  const key = deriveKey();
  const ts  = Date.now();

  // Encrypt
  const iv      = crypto.randomBytes(12);
  const cipher  = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plain   = Buffer.from(JSON.stringify(payload), 'utf8');
  const ct      = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag     = cipher.getAuthTag(); // 16 bytes

  // Authenticate: HMAC over iv || ct || tag || ts_le64
  const mac = crypto
    .createHmac('sha256', key)
    .update(Buffer.concat([iv, ct, tag, tsBytes(ts)]))
    .digest();

  const body = JSON.stringify({
    iv:  iv.toString('hex'),
    ct:  ct.toString('hex'),
    tag: tag.toString('hex'),
    mac: mac.toString('hex'),
    ts,
  });

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal: AbortSignal.timeout(8_000),
    cache: 'no-store',
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Cloud sync HTTP ${res.status}: ${txt}`);
  }
}
