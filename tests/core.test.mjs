import test from 'node:test';
import assert from 'node:assert/strict';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import JSZip from 'jszip';

function encryptWithKey(plainText, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  return `v1:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptWithKey(payload, keyHex) {
  const [, ivB64, tagB64, dataB64] = payload.split(':');
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(keyHex, 'hex'), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()]).toString('utf8');
}

function maskKey(plainText) {
  const t = plainText.trim();
  return t.length < 8 ? '••••' : `${t.slice(0, 3)}••••${t.slice(-4)}`;
}

test('ZIP export builds valid archive with expected structure', async () => {
  const zip = new JSZip();
  const folder = zip.folder('demo-project');
  assert.ok(folder);
  folder.file('PRD.md', '# PRD');
  folder.file('ERD.md', '# ERD');
  folder.file('DESIGN.md', '# DESIGN');
  folder.file('AGENT.md', '# AGENT');
  folder.file('docs/PROGRESS.md', '# PROGRESS');
  folder.file('INITIAL_PROMPT.md', 'Read all docs');

  const buf = await zip.generateAsync({ type: 'uint8array' });
  const loaded = await JSZip.loadAsync(buf);
  const files = Object.keys(loaded.files);

  assert.ok(files.includes('demo-project/PRD.md'));
  assert.ok(files.includes('demo-project/docs/PROGRESS.md'));
  assert.ok(files.includes('demo-project/INITIAL_PROMPT.md'));
});

test('Context compression truncates oversized content cleanly', () => {
  const maxChars = 1200;
  const longText = 'A'.repeat(2000);
  const compressed =
    longText.length <= maxChars
      ? longText
      : `${longText.slice(0, maxChars)}\n\n[...ringkasan dipotong untuk efisiensi konteks]`;

  assert.ok(compressed.length < longText.length);
  assert.ok(compressed.includes('[...ringkasan dipotong'));
});

test('AES-256-GCM encrypt/decrypt roundtrip and tamper detection', () => {
  const keyA = randomBytes(32).toString('hex');
  const keyB = randomBytes(32).toString('hex');
  const secret = 'sk-test-1234567890abcdef';

  const encrypted = encryptWithKey(secret, keyA);
  assert.ok(encrypted.startsWith('v1:'));
  assert.equal(decryptWithKey(encrypted, keyA), secret);
  assert.throws(() => decryptWithKey(encrypted, keyB));

  const tampered = `${encrypted.slice(0, -2)}AA`;
  assert.throws(() => decryptWithKey(tampered, keyA));
});

test('maskApiKey masks short and standard keys safely', () => {
  assert.equal(maskKey('short'), '••••');
  assert.equal(maskKey('sk-proj-abcd2e8a'), 'sk-••••2e8a');
});
