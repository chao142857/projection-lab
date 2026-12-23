// The public build never fetches plaintext resources. All URL resolution is relative to this site.
export const privateBuild = document.documentElement.hasAttribute('data-local')
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const encoder = new TextEncoder()
const encode = (s) => encoder.encode(s)
let contents, assets, master, config
const cache = new Map(),
  pending = new Map()
const limit = 80 * 1024 ** 2
let held = 0
const keyFor = (b) => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt'])
async function take(path, signal) {
  const response = await fetch(path, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw Error('资源请求失败 ' + response.status)
  return response.arrayBuffer()
}
const unlock = (data, aad, key = master) =>
  crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: data.slice(0, 12), additionalData: encode('projection/v1/' + aad) },
    key,
    data.slice(12),
  )
async function fromPass(input) {
  const key = await crypto.subtle.importKey('raw', encode(input), 'PBKDF2', false, ['deriveKey'])
  const kek = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: bytes(config.salt), iterations: config.iterations },
    key,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  return keyFor(await unlock(bytes(config.wrapped), 'wrap', kek))
}
function attachCourse(doc, book) {
  if (book.version !== 2) throw Error('请刷新题库')
  doc.constructions = book.lessons
  doc.models = { ...doc.models, ...book.models }
  return doc
}
export async function cadBytes(name, signal, key = master) {
  if (!/^(?:index|[a-f0-9]{20})$/.test(name)) throw Error('Invalid geometry id')
  if (privateBuild) return take('cad/' + name + (name === 'index' ? '.json' : '.bin'), signal)
  const body = await unlock(await take('cad/' + name + '.dat', signal), 'cad/' + name, key)
  return new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
async function indexFor(key) {
  const compressed = await unlock(await take('vault/index.dat'), 'index', key)
  const doc = await new Response(
    new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).json()
  const book = await new Response(await cadBytes('index', null, key)).json()
  attachCourse(doc, book)
  contents = doc
  assets = doc.assets
  master = key
  return contents
}
async function remember(action, key) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('projection-lab.' + location.pathname, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('state')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('state', 'readwrite'),
        store = tx.objectStore('state')
      const req =
        action === 'save'
          ? store.put(key, 'library')
          : action === 'read'
            ? store.get('library')
            : store.delete('library')
      tx.oncomplete = () => resolve(req.result)
      tx.onabort = tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
export async function lockSite() {
  try {
    await remember('clear')
  } catch {}
  location.reload()
}
export async function openLibrary() {
  if (privateBuild) {
    const data = await fetch('./data.json').then((r) => r.json())
    const { spec } = await import('./three/spec.js')
    return attachCourse({ data, models: spec }, await new Response(await cadBytes('index')).json())
  }
  const form = document.querySelector('#unlock'),
    msg = document.querySelector('#message'),
    button = form.querySelector('[type=submit]'),
    pass = document.querySelector('#pass'),
    file = form.querySelector('input[type=file]')
  if (!window.crypto?.subtle || !window.DecompressionStream) {
    msg.textContent = '请使用新版 Safari、Chrome 或 Edge，并通过 HTTPS 打开。'
    throw Error('Browser feature unavailable')
  }
  const busy = (b) => {
    button.disabled = pass.disabled = file.disabled = b
    button.querySelector('span').textContent = b ? '正在解锁…' : '进入题库'
    form.setAttribute('aria-busy', String(b))
  }
  const cached = await remember('read').catch(() => null)
  if (cached) {
    busy(true)
    try {
      return await indexFor(cached)
    } catch {
      await remember('clear').catch(() => {})
    } finally {
      busy(false)
    }
  }
  return new Promise((resolve) => {
    async function start(localKey) {
      if (button.disabled) return
      msg.textContent = ''
      busy(true)
      try {
        let key
        if (localKey) {
          if (localKey.size !== 32) throw Error('bad-key')
          key = await keyFor(await localKey.arrayBuffer())
        } else {
          config ??= await fetch('vault/config.json', { credentials: 'omit' }).then((r) => {
            if (!r.ok) throw Error('config unavailable')
            return r.json()
          })
          key = await fromPass(pass.value)
        }
        const index = await indexFor(key)
        if (document.querySelector('#remember').checked) await remember('save', key).catch(() => {})
        pass.value = ''
        file.value = ''
        resolve(index)
      } catch (e) {
        busy(false)
        file.value = ''
        msg.textContent =
          e.name === 'OperationError' || e.message === 'bad-key'
            ? '口令或解锁文件不匹配，请重试。'
            : '资料暂时无法加载，请检查网络后重试。'
        pass.focus()
        pass.select()
      }
    }
    form.onsubmit = (e) => {
      e.preventDefault()
      start()
    }
    file.onchange = () => {
      if (file.files[0]) start(file.files[0])
    }
  })
}
export function getSpec() {
  return contents?.models
}
export async function resource(path, signal) {
  if (privateBuild) return take(path, signal)
  const parts = assets[path]
  if (!parts) throw Error('Unknown resource')
  const result = []
  for (let j = 0; j < parts.length; j += 3) {
    result.push(
      ...(await Promise.all(
        parts
          .slice(j, j + 3)
          .map(async (id, i) =>
            unlock(await take('vault/' + id[0] + '/' + id + '.dat', signal), path + '/' + (i + j)),
          ),
      )),
    )
  }
  if (result.length === 1) return result[0]
  return new Blob(result).arrayBuffer()
}
const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' }
export async function resolveURL(path) {
  if (privateBuild || path === 'grid.svg') return path
  let [key, fragment] = path.split('#')
  if (!cache.has(key)) {
    if (!pending.has(key)) {
      const promise = resource(key)
        .then((buffer) => {
          while (held + buffer.byteLength > limit && cache.size > 0) {
            const old = cache.keys().next().value,
              record = cache.get(old)
            if (cache.size <= 24 && held + buffer.byteLength < 2 * limit) break
            cache.delete(old)
            held -= record.size
            setTimeout(() => URL.revokeObjectURL(record.href), 30000)
          }
          const blob = new Blob([buffer], { type: mime[key.split('.').pop()] })
          cache.set(key, { href: URL.createObjectURL(blob), size: blob.size })
          held += blob.size
        })
        .finally(() => pending.delete(key))
      pending.set(key, promise)
    }
    await pending.get(key)
  }
  const record = cache.get(key)
  cache.delete(key)
  cache.set(key, record)
  return record.href + (fragment ? '#' + fragment : '')
}
export async function openDocument(path) {
  const tab = window.open('about:blank', '_blank')
  if (tab) {
    tab.opener = null
    tab.document.title = '加载资料…'
    tab.document.body.textContent = '正在解锁资料…'
  }
  try {
    const url = await resolveURL(path)
    if (tab) tab.location.replace(url)
    else location.assign(url)
  } catch {
    if (tab) tab.document.body.textContent = '资料暂时无法加载，请返回题库重试。'
  }
}
