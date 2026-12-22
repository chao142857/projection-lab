// Run only on the publisher's computer. Input is the private local bank.
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, createCipheriv, createDecipheriv, pbkdf2Sync } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { once } from 'node:events'
const root = path.resolve(process.argv[2]),
  dest = path.resolve('vault')
const keyFile = path.resolve(process.argv[3])
const notesFile = path.resolve('annotations.dat')
if (fs.existsSync(dest) || fs.existsSync(keyFile) || fs.existsSync(notesFile))
  throw Error('Refusing to overwrite an existing vault, annotation file or recovery key')
const dirs = ['a', 'q', 'book', 'guide', 'ref', 'exam', 'layer', 'three/mesh']
const files = dirs.flatMap((d) =>
  fs
    .readdirSync(path.join(root, d))
    .filter((s) => /\.(jpg|png|webp|pdf|bin)$/i.test(s))
    .map((s) => d + '/' + s),
)
const data = JSON.parse(fs.readFileSync(path.join(root, 'data.json')))
const annotations = JSON.parse(fs.readFileSync(path.join(root, 'annotations.json')))
const models = JSON.parse(
  fs.readFileSync(path.join(root, 'three/spec.js'), 'utf8').split('=')[1].trim().replace(/;$/, ''),
)
if (!process.stdin.isTTY) throw Error('Interactive terminal required')
async function secret() {
  process.stdout.write('Encryption passphrase (hidden): ')
  process.stdin.setRawMode(true)
  let p = ''
  for (;;) {
    const [chunk] = await once(process.stdin, 'data')
    const t = chunk.toString()
    if (t.includes('\x03')) process.exit(1)
    p += t
    if (/[\r\n]/.test(t)) break
  }
  process.stdin.setRawMode(false)
  process.stdin.pause()
  process.stdout.write('\n')
  return p.split(/[\r\n]/)[0]
}
const pass = await secret()
if (!pass) throw Error('Empty input')
const master = randomBytes(32)
const iterations = 1500000,
  salt = randomBytes(24),
  wrapping = pbkdf2Sync(pass, salt, iterations, 32, 'sha256')
function seal(raw, context, key = master) {
  const iv = randomBytes(12),
    enc = createCipheriv('aes-256-gcm', key, iv)
  enc.setAAD(Buffer.from(context))
  const packed = Buffer.concat([iv, enc.update(raw), enc.final(), enc.getAuthTag()])
  const verify = createDecipheriv('aes-256-gcm', key, iv)
  verify.setAAD(Buffer.from(context))
  verify.setAuthTag(packed.subarray(-16))
  if (!Buffer.concat([verify.update(packed.subarray(12, -16)), verify.final()]).equals(raw))
    throw Error('Verification failed')
  return packed
}
const wrapped = seal(master, 'projection/v1/wrap', wrapping)
fs.writeFileSync(keyFile, master, { mode: 0o600, flag: 'wx' })
fs.mkdirSync(dest)
const assets = {}
let count = 0,
  total = 0
for (const file of files) {
  const bytes = fs.readFileSync(path.join(root, file)),
    parts = []
  for (let i = 0; i < bytes.length; i += 3276800) {
    const id = randomBytes(16).toString('hex'),
      enc = seal(bytes.subarray(i, i + 3276800), 'projection/v1/' + file + '/' + parts.length)
    const sub = id.slice(0, 1)
    fs.mkdirSync(path.join(dest, sub), { recursive: true })
    fs.writeFileSync(path.join(dest, sub, id + '.dat'), enc, { flag: 'wx' })
    count++
    total += enc.length
    parts.push(id)
  }
  assets[file] = parts
}
fs.writeFileSync(notesFile, seal(gzipSync(JSON.stringify(annotations)), 'projection/v1/annotations-v1'), {
  flag: 'wx',
})
const index = gzipSync(JSON.stringify({ data, assets, models }), { level: 9 })
fs.writeFileSync(path.join(dest, 'index.dat'), seal(index, 'projection/v1/index'))
fs.writeFileSync(
  path.join(dest, 'config.json'),
  JSON.stringify({
    version: 1,
    iterations,
    salt: salt.toString('base64'),
    wrapped: wrapped.toString('base64'),
  }),
)
console.log({
  assets: files.length,
  count,
  total,
  items: data.items.length,
  models: Object.keys(models).length,
})
