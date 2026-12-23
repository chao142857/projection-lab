// Offline packaging check. Needs the owner's .drawkey, never a plaintext password.
import fs from 'node:fs'
import { createDecipheriv } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import path from 'node:path'
const key = fs.readFileSync(process.argv[2])
const source = process.argv[3]
assert.equal(key.length, 32)
function read(file, label) {
  const encrypted = fs.readFileSync(file)
  const decipher = createDecipheriv('aes-256-gcm', key, encrypted.subarray(0, 12))
  decipher.setAuthTag(encrypted.subarray(-16))
  decipher.setAAD(Buffer.from('projection/v1/' + label))
  return Buffer.concat([decipher.update(encrypted.subarray(12, -16)), decipher.final()])
}
const { data, assets, models } = JSON.parse(gunzipSync(read('vault/index.dat', 'index')))
const annotations = JSON.parse(gunzipSync(read('annotations.dat', 'annotations-v1')))
assert.deepEqual(
  Object.keys(annotations).sort(),
  data.items
    .filter((i) => i.stars >= 3)
    .map((i) => i.id)
    .sort(),
)
if (source)
  assert.deepEqual(annotations, JSON.parse(fs.readFileSync(path.resolve(source, 'annotations.json'))))
const required = new Set(['a/fm.jpg', 'ref/text.pdf'])
for (const item of data.items) {
  assert(item.steps.length >= 4)
  if (annotations[item.id]) {
    const { frames } = annotations[item.id]
    assert.equal(frames.length, item.steps.length)
    assert(frames.at(-1).final)
  }
  for (const input of [
    item.answer,
    item.question,
    item.layer?.r,
    item.layer?.b,
    item.extra,
    item.book.image,
    item.book.drawingImage,
    ...(item.book.images || []),
    ...(item.guide?.slides || []).map((v) => v[0]),
    item.guide?.file,
  ])
    if (input) required.add(input)
}
for (const k of Object.keys(models)) required.add('three/mesh/' + k + '.bin')
for (const exam of data.exams.questions) for (const pic of exam.images) required.add(pic)
for (const slide of data.refs.pps) required.add(slide.file)
for (const file of required) assert(Object.hasOwn(assets, file))
let count = 0
for (const [file, parts] of Object.entries(assets)) {
  const ref = source ? fs.readFileSync(path.resolve(source, file)) : null
  let pos = 0
  for (const [i, id] of parts.entries()) {
    assert.match(id, /^[0-9a-f]{32}$/)
    const block = read('vault/' + id[0] + '/' + id + '.dat', file + '/' + i)
    if (ref) assert(block.equals(ref.subarray(pos, pos + block.length)))
    pos += block.length
    count++
  }
  if (ref) assert.equal(pos, ref.length)
}
if (source) assert.deepEqual(data, JSON.parse(fs.readFileSync(path.resolve(source, 'data.json'))))
console.log(
  'Verified',
  data.items.length,
  'exercises,',
  Object.keys(annotations).length,
  'annotated exercises,',
  Object.keys(models).length,
  'models,',
  Object.keys(assets).length,
  'assets,',
  count,
  'encrypted chunks.',
)

// Independent geometry release. Check authentication, exact local data, indices,
// mesh layout, and the complete set of files included in this release.
const { createHash } = await import('node:crypto')
const readCad = id => gunzipSync(read('cad/' + id + '.dat', 'cad/' + id))
const cad = JSON.parse(readCad('index'))
assert.equal(cad.version, 2)
if (source) assert.deepEqual(cad, JSON.parse(fs.readFileSync(path.resolve(source,'cad/index.json'))))
const ids = new Set(data.items.map(q => q.id))
const built = Object.keys(cad.lessons).sort()
assert.deepEqual(Object.keys(cad.models).sort(), built)
let steps = 0
const parts = new Set()
for (const id of built) {
  assert(ids.has(id), id)
  const plan = cad.lessons[id], m = cad.models[id]
  assert(plan.frames.length > 1 && plan.frames.at(-1).end, id)
  assert(plan.frames.every(f => f.title && f.action), id)
  assert(!/<image|clipPath|\.(png|webp|jpe?g)/i.test(JSON.stringify(plan)), id)
  steps += plan.frames.length
  for (const f of plan.frames) {
    if (!f.cut) continue
    const k = String(f.cut)
    if (k === 'slope') assert(m.slope, id)
    else if (k.startsWith('v')) assert(m.versions?.[Number(k.slice(1))], id + ' ' + k)
    else assert(m.cuts?.[Number(k)], id + ' ' + k)
  }
  for (const v of [m, ...(m.versions || [])]) {
    if (v.drawing) continue
    for (const component of v.components || [v]) {
      assert.match(component.mesh, /^[a-f0-9]{20}$/)
      parts.add(component.mesh)
    }
  }
}
for (const id of parts) {
  const bytes = readCad(id)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,20),id)
  if (source) assert(bytes.equals(fs.readFileSync(path.resolve(source, 'cad', id + '.bin'))))
  const [vertices, triangles, edges, format] = [0,4,8,12].map(n=>bytes.readUInt32LE(n))
  assert(vertices && triangles && triangles % 3 === 0 && edges % 2 === 0 && format === 1)
  assert.equal(16 + vertices*24 + (triangles + edges)*4,bytes.length)
  for(let p=16+vertices*24;p<bytes.length;p+=4) assert(bytes.readUInt32LE(p)<vertices)
}
assert.deepEqual(fs.readdirSync('cad').filter(n=>!n.startsWith('.')).sort(),
                 ['index', ...parts].map(k=>k+'.dat').sort())
console.log('Current lessons', built.length, 'steps', steps, 'meshes', parts.size,
            'priority', data.items.filter(q=>q.stars>=3 && cad.lessons[q.id]).length)
