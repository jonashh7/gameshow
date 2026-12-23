// Krypterer en video til public/<navn>/video.bin og skriver nøglen ud. Se src/core/sealedVideo.ts.
// Nøglen må ikke i repoet: gem den i rundens config.videoKey i databasen.
// Brug: node scripts/seal-video.mjs video.mp4 public/finale/video.bin
import { createCipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const [from, to] = process.argv.slice(2)
const key = randomBytes(32)
const iv = randomBytes(12)
const cipher = createCipheriv('aes-256-gcm', key, iv)
writeFileSync(to, Buffer.concat([iv, cipher.update(readFileSync(from)), cipher.final(), cipher.getAuthTag()]))
console.log(key.toString('base64'))
