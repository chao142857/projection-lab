import { openLibrary, privateBuild, lockSite } from './library.js'
const gate = document.getElementById('gate')
const studio = new URLSearchParams(location.search).get('studio') === '1'
if (!studio) {
  document.body.classList.add('reading', 'locked')
  const sheet = document.createElement('link')
  sheet.rel = 'stylesheet'
  sheet.href = './reader.css'
  document.head.append(sheet)
}
let dispose,
  loaded = false
if (gate && !privateBuild) {
  const field = document.querySelector('#pass'),
    peek = document.querySelector('#peek')
  peek.onclick = () => {
    const show = field.type === 'password'
    field.type = show ? 'text' : 'password'
    peek.setAttribute('aria-pressed', String(show))
    peek.setAttribute('aria-label', show ? '隐藏口令' : '显示口令')
  }
  document.querySelector('#about').onclick = () => document.querySelector('#intro-help').showModal()
  document.querySelector('#dismiss').onclick = () => document.querySelector('#intro-help').close()
  document.querySelector('#lock').onclick = lockSite
  if (studio) {
    import('./preview.js')
      .then(({ showPart }) => {
        if (!loaded) dispose = showPart(document.querySelector('#object'))
      })
      .catch(() => {
        if (loaded) return
        document.querySelector('.views').hidden = true
        document.querySelector('#object').innerHTML = '<img src="support.svg" alt="带孔支座的正投影">'
        document.querySelector('.gatefoot').textContent = '图 01　带孔支座 · 主视图'
      })
  }
} else if (location.protocol === 'file:') {
  document.body.innerHTML =
    '<div class="inside"><h2>请用同目录下的「启动题库.command」打开本机题库</h2></div>'
  throw Error('Requires HTTP')
}
export const library = await openLibrary()
loaded = true
dispose?.()
gate?.remove()
if (studio) {
  document.body.classList.remove('locked')
  import('./app.js')
} else {
  import('./reader.js')
    .then(({ startReader }) => startReader(library))
    .catch((error) => {
      console.error(error)
      const retry = document.createElement('button')
      retry.textContent = '题库界面加载失败，点击刷新'
      retry.onclick = () => location.reload()
      document.body.replaceChildren(retry)
    })
}
