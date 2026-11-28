/**
 * Local secret blobs: AES-256-GCM payload wrapped by OS safeStorage (DPAPI on Windows).
 * Never writes plaintext. Refuses to persist if OS encryption is unavailable.
 */
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { safeStorage } = require('electron')

const MAGIC = Buffer.from('EZSB1')

function opaqueName(userDataPath, purpose) {
  return (
    crypto
      .createHash('sha256')
      .update(`ezsb:${purpose}:v1:${userDataPath}`)
      .digest('hex')
      .slice(0, 24) + '.dat'
  )
}

function assertEncryption() {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('OS secret encryption is unavailable; refusing to store secrets in plaintext.')
  }
}

/**
 * @param {string} plaintext
 * @returns {Buffer}
 */
function sealString(plaintext) {
  assertEncryption()
  const aesKey = crypto.randomBytes(32)
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv)
  const ciphertext = Buffer.concat([cipher.update(Buffer.from(plaintext, 'utf8')), cipher.final()])
  const tag = cipher.getAuthTag()
  const envelope = JSON.stringify({
    v: 2,
    k: aesKey.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    d: ciphertext.toString('base64'),
  })
  const wrapped = safeStorage.encryptString(envelope)
  return Buffer.concat([MAGIC, wrapped])
}

/**
 * @param {Buffer} blob
 * @returns {string}
 */
function openString(blob) {
  assertEncryption()
  let payload = blob
  if (blob.length >= 5 && blob.subarray(0, 5).equals(MAGIC)) {
    payload = blob.subarray(5)
  }
  const envelopeText = safeStorage.decryptString(payload)
  // v2 envelope
  try {
    const env = JSON.parse(envelopeText)
    if (env && env.v === 2 && env.k && env.iv && env.tag && env.d) {
      const aesKey = Buffer.from(env.k, 'base64')
      const iv = Buffer.from(env.iv, 'base64')
      const tag = Buffer.from(env.tag, 'base64')
      const ciphertext = Buffer.from(env.d, 'base64')
      const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, iv)
      decipher.setAuthTag(tag)
      return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
    }
  } catch {
    // fall through — may be legacy DPAPI-only string
  }
  return envelopeText
}

/**
 * Read a sealed file. Also accepts legacy raw safeStorage buffers / utf8 (migration).
 * @param {string} filePath
 * @returns {string | null}
 */
function readSealedFile(filePath) {
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath)
  try {
    return openString(raw)
  } catch {
    // Legacy: DPAPI string only
    try {
      if (safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(raw)
      }
    } catch {
      // ignore
    }
    // Last resort: reject plaintext rather than return secrets from an obvious file
    return null
  }
}

/**
 * @param {string} filePath
 * @param {string} plaintext
 */
function writeSealedFile(filePath, plaintext) {
  const sealed = sealString(plaintext)
  fs.writeFileSync(filePath, sealed)
}

/**
 * @param {string} userDataPath
 * @param {string} purpose
 * @param {string[]} [legacyNames]
 */
function resolveSecretPath(userDataPath, purpose, legacyNames = []) {
  const next = path.join(userDataPath, opaqueName(userDataPath, purpose))
  if (fs.existsSync(next)) return next
  for (const name of legacyNames) {
    const legacy = path.join(userDataPath, name)
    if (!fs.existsSync(legacy)) continue
    try {
      const text = readSealedFile(legacy)
      if (text != null) {
        writeSealedFile(next, text)
        try {
          fs.unlinkSync(legacy)
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
    break
  }
  return next
}

module.exports = {
  opaqueName,
  readSealedFile,
  writeSealedFile,
  resolveSecretPath,
  assertEncryption,
}
