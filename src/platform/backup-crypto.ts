import { maxFileBytes, maxPlainBytes, validatePayload, type BackupPayload } from '../domain/backup-model'
import { JournalError } from '../domain/journal'

const magic = 'CareerDiaryBackup'
const iterations = 600_000
const encoder = new TextEncoder()
const format = { magic, version: 1, kdf: 'PBKDF2-SHA-256', iterations, cipher: 'AES-256-GCM', tagLength: 128 } as const
type Envelope = typeof format & { salt: string; iv: string; ciphertext: string }
type Header = Omit<Envelope, 'ciphertext'>

function base64(bytes: Uint8Array) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary)
}

function decode(value: unknown, min: number, max = min) {
  if (typeof value !== 'string' || value.length > Math.ceil(max / 3) * 4 || value.length % 4) throw new JournalError('The backup encoding is invalid.')
  let binary: string
  try { binary = atob(value) } catch { throw new JournalError('The backup encoding is invalid.') }
  if (binary.length < min || binary.length > max || btoa(binary) !== value) throw new JournalError('The backup encoding is invalid.')
  return Uint8Array.from(binary, char => char.charCodeAt(0))
}

function aad(header: Header) {
  return encoder.encode(JSON.stringify([header.magic, header.version, header.kdf, header.iterations, header.cipher, header.tagLength, header.salt, header.iv]))
}

export function passwordStrength(password: string) {
  if (Array.from(password).length < 14 || encoder.encode(password).length > 1024) return 'unsupported'
  if (/^(.)\1+$/u.test(password) || /^(password|careerdiary|123456|qwerty)/iu.test(password)) return 'weak'
  return Array.from(password).length >= 20 ? 'long' : 'minimum'
}

async function keyFor(password: string, salt: Uint8Array<ArrayBuffer>, usage: 'encrypt' | 'decrypt') {
  if (!globalThis.crypto?.subtle) throw new JournalError('Encrypted backups require a secure browser context.')
  const bytes = encoder.encode(password)
  try {
    if (!bytes.length || bytes.length > 1024) throw new JournalError('Enter a password of at most 1,024 UTF-8 bytes.')
    const material = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey'])
    return await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, material,
      { name: 'AES-GCM', length: 256 }, false, [usage])
  } finally { bytes.fill(0) }
}

export async function encryptBackup(payload: BackupPayload, password: string) {
  if (['unsupported', 'weak'].includes(passwordStrength(password))) throw new JournalError('Choose a stronger password or a passphrase of at least 14 characters.')
  const plaintext = encoder.encode(JSON.stringify(validatePayload(payload)))
  try {
    if (plaintext.length > maxPlainBytes) throw new JournalError('This backup is too large. Select a smaller date range or fewer entries.')
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const header = { ...format, salt: base64(salt), iv: base64(iv) }
    const key = await keyFor(password, salt, 'encrypt')
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, tagLength: format.tagLength, additionalData: aad(header) }, key, plaintext)
    return JSON.stringify({ ...header, ciphertext: base64(new Uint8Array(encrypted)) } satisfies Envelope)
  } finally { plaintext.fill(0) }
}

export function inspectEnvelope(text: string) {
  if (text.length > maxFileBytes || encoder.encode(text).length > maxFileBytes) throw new JournalError('The backup exceeds the 16 MiB file limit.')
  let value: Partial<Envelope>
  try { value = JSON.parse(text) } catch { throw new JournalError('Choose a valid CareerDiary encrypted backup file.') }
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.magic !== magic) throw new JournalError('This is not a CareerDiary encrypted backup.')
  if (Object.keys(value).length !== 9 || Object.entries(format).some(([key, expected]) => value[key as keyof Envelope] !== expected)) {
    throw new JournalError('This backup uses an unsupported encryption format.')
  }
  const salt = decode(value.salt, 16)
  const iv = decode(value.iv, 12)
  const ciphertext = decode(value.ciphertext, 17, maxPlainBytes + 16)
  const header = { ...format, salt: value.salt!, iv: value.iv! }
  return { header, salt, iv, ciphertext }
}

export async function decryptBackup(envelope: ReturnType<typeof inspectEnvelope>, password: string) {
  const key = await keyFor(password, envelope.salt, 'decrypt')
  let plaintext: Uint8Array
  try {
    plaintext = new Uint8Array(await crypto.subtle.decrypt({
      name: 'AES-GCM', iv: envelope.iv, tagLength: format.tagLength, additionalData: aad(envelope.header),
    }, key, envelope.ciphertext))
  } catch {
    throw new JournalError('The password is incorrect or the backup was damaged or modified.')
  }
  try {
    let value: unknown
    try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plaintext)) }
    catch { throw new JournalError('The decrypted backup is not valid CareerDiary data.') }
    return validatePayload(value)
  } finally { plaintext.fill(0) }
}
