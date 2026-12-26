import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const PREFIX = 'v1:'

function getMasterKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY?.trim()
  if (!raw) {
    throw new Error('APP_ENCRYPTION_KEY belum diatur di environment server')
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex')
  }

  const b64 = Buffer.from(raw, 'base64')
  if (b64.length === 32) {
    return b64
  }

  throw new Error('APP_ENCRYPTION_KEY harus berupa 32 byte (64 karakter hex atau base64 valid)')
}

export function encryptSecret(plainText: string): string {
  const key = getMasterKey()
  const iv = randomBytes(12)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()

  return `${PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`
}

export function decryptSecret(payload: string): string {
  if (!payload.startsWith(PREFIX)) {
    throw new Error('Format secret terenkripsi tidak valid')
  }

  const parts = payload.slice(PREFIX.length).split(':')
  if (parts.length !== 3) {
    throw new Error('Struktur payload secret tidak valid')
  }

  const [ivB64, tagB64, dataB64] = parts
  const key = getMasterKey()
  const iv = Buffer.from(ivB64, 'base64')
  const authTag = Buffer.from(tagB64, 'base64')
  const encrypted = Buffer.from(dataB64, 'base64')

  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8')
}

export function maskApiKey(plainText: string): string {
  const trimmed = plainText.trim()
  if (trimmed.length < 8) {
    return '••••'
  }
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-4)}`
}
