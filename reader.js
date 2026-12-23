import { privateBuild, resolveURL } from './library.js'
import { normalized, guideCrop } from './lessons.js'
import * as drawings from './overlays.js'

const icon = (name) => {
  const path = {
    book: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14',
    file: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h4',
    menu: 'M3 6h18M3 12h18M3 18h18',
    right: 'M9 5l7 7-7 7',
    left: 'M15 5l-7 7 7 7',
    down: 'M6 9l6 6 6-6',
    cube: 'M12 2 3 7v10l9 5 9-5V7Zm0 20V12L3 7m9 5 9-5',
    lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  }[name]
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
}
const $ = (s) => document.querySelector(s)
const prefix = privateBuild ? 'tj-mech-studio-1' : 'projection-lab-v1'
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

// The course supplies the artwork. The reader only orders the available sheets.
function pagesFor(q, course) {
  if (q.paper) return q.images.map((src, i) => ({ src, name: i ? '附图' : '题图' }))
  const pages = [{ src: q.question, name: '原题' }]
  if (q.plan) {
    q.plan.frames.forEach((frame, i) => {
      if (frame.final) return
      if (course.constructions) {
        pages.push({
          src: q.plan.blank ? null : q.question,
          space: q.plan.space,
          svg: () => drawings.renderConstruction(q.plan, i, true),
        })
      } else {
        pages.push({
          src: q.plan.white ? null : q.question,
          space: q.plan.space,
          svg: () => drawings.renderPlan(q, i),
        })
      }
    })
  } else if (!course.constructions && q.guide) {
    for (const slide of q.guide.slides) pages.push({ src: slide.image, slide })
  } else if (!course.constructions && drawings.staged?.(q.id)) {
    for (let i = 1; i < q.steps.length - 1; i++) {
      pages.push({
        src: /^4[45]\./.test(q.id) ? q.question : null,
        space: q.size,
        svg: () => drawings.reveal(q, i),
      })
    }
  } else if (!course.constructions && drawings.specific) {
    for (let i = 1; i < q.steps.length - 1; i++) {
      const svg = drawings.specific(q, i)
      if (svg) pages.push({ src: q.question, svg: () => svg })
    }
  }
  if (!course.constructions && pages.length === 1 && q.layer?.b && !/^9\.[3-8]$/.test(q.id)) {
    pages.push({ src: q.question, overlay: q.layer.b })
  }
  pages.push({ src: q.answer, name: '答案' })
  return pages
}

async function fillSheet(node, page) {
  const img = new Image()
  img.draggable = false
  img.alt = page.name || '步骤图'
  const layers = document.createElement('template')
  if (page.svg) layers.innerHTML = page.svg()
  if (page.overlay) {
    const helper = new Image()
    helper.alt = '辅助线'
    helper.src = await resolveURL(page.overlay)
    await helper.decode()
    layers.content.append(helper)
  }
  const refs = [...layers.content.querySelectorAll('image')]
  await Promise.all([
    ...refs.map(async (el) => {
      const url = await resolveURL(el.getAttribute('href'))
      const overlay = new Image()
      overlay.src = url
      await overlay.decode()
      el.setAttribute('href', url)
    }),
    page.src &&
      (async () => {
        img.src = await resolveURL(page.src)
        await img.decode()
      })(),
  ])
  if (!node.isConnected) return
  let w = img.naturalWidth || page.space?.[0],
    h = img.naturalHeight || page.space?.[1]
  if (page.slide) {
    const crop = guideCrop(page.slide, w, h)
    Object.assign(img.style, {
      width: (w / crop.w) * 100 + '%',
      height: (h / crop.h) * 100 + '%',
      left: (-crop.x / crop.w) * 100 + '%',
      top: (-crop.y / crop.h) * 100 + '%',
    })
    w = crop.w
    h = crop.h
  }
  node.style.setProperty('--ratio', w / h)
  if (page.src) node.append(img)
  node.append(layers.content)
}

// Pan, pinch and double-click stay on the paper, with no floating drawing toolbar.
function gestures(view, el, position) {
  const touches = new Map()
  let { k = 1, x = 0, y = 0 } = position
  function paint() {
    const dx = Math.max(0, (el.offsetWidth * k - view.clientWidth) / 2)
    const dy = Math.max(0, (el.offsetHeight * k - view.clientHeight) / 2)
    x = Math.max(-dx, Math.min(x, dx))
    y = Math.max(-dy, Math.min(y, dy))
    el.style.transform = `translate(${x}px,${y}px) scale(${k})`
    view.classList.toggle('enlarged', k > 1)
  }
  function zoom(factor, cx, cy) {
    const r = view.getBoundingClientRect(),
      z = Math.max(1, Math.min(k * factor, 10))
    const u = cx - r.left - r.width / 2,
      v = cy - r.top - r.height / 2
    x = u + ((x - u) * z) / k
    y = v + ((y - v) * z) / k
    k = z
    paint()
  }
  view.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY)
  }
  view.ondblclick = (e) => zoom(k > 1 ? 1 / k : 2, e.clientX, e.clientY)
  view.onpointerdown = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return
    view.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, [e.clientX, e.clientY])
  }
  view.onpointermove = (e) => {
    const a = touches.get(e.pointerId)
    if (!a) return
    const next = [e.clientX, e.clientY]
    touches.set(e.pointerId, next)
    if (touches.size === 2) {
      const b = [...touches.values()].find((p) => p !== next)
      const distance = (p) => Math.hypot(p[0] - b[0], p[1] - b[1])
      if (distance(a) > 1) zoom(distance(next) / distance(a), (next[0] + b[0]) / 2, (next[1] + b[1]) / 2)
    } else if (touches.size === 1) {
      x += next[0] - a[0]
      y += next[1] - a[1]
      paint()
    }
  }
  view.onlostpointercapture = view.onpointerup = view.onpointercancel = (e) => touches.delete(e.pointerId)
  const resize = new ResizeObserver(paint)
  resize.observe(view)
  paint()
  return () => {
    resize.disconnect()
    Object.assign(position, { k, x, y })
    view.onwheel =
      view.onpointerdown =
      view.onpointermove =
      view.onpointerup =
      view.onpointercancel =
      view.onlostpointercapture =
      view.ondblclick =
        null
  }
}

function picture(view, page, positions = new Map()) {
  const sheet = document.createElement('div')
  sheet.className = 'rd-sheet'
  view.replaceChildren(sheet)
  let disconnect
  const show = () => {
    view.setAttribute('aria-busy', 'true')
    fillSheet(sheet, page)
      .then(() => {
        if (!sheet.isConnected) return
        const key =
          (page.slide ? 'guide' : page.src ? 'image' : 'svg') + sheet.style.getPropertyValue('--ratio')
        if (!positions.has(key)) positions.set(key, {})
        disconnect = gestures(view, sheet, positions.get(key))
      })
      .catch(() => {
        if (!sheet.isConnected) return
        const retry = document.createElement('button')
        retry.textContent = '图片加载失败，点击重试'
        retry.onclick = () => {
          retry.remove()
          show()
        }
        view.append(retry)
      })
      .finally(() => {
        if (sheet.isConnected) view.removeAttribute('aria-busy')
      })
  }
  show()
  return () => disconnect?.()
}

export function startReader(course) {
  const { items, chapters, exams } = normalized(course.data, course.constructions || course.annotations)
  const entries = [items, exams.questions]
  const groups = [
    chapters.map(([name], i) => ({ name, items: items.filter((q) => q.ch === i + 1) })),
    exams.papers.map((p) => ({
      name: p.name.replace('截图卷', '试卷').replace('（含答案）', ' · 含答案'),
      items: exams.questions.filter((e) => e.paper === p.id),
    })),
  ]
  const lock = $('#lock')
  const root = document.createElement('div')
  root.id = 'reader'
  root.innerHTML = `
 <div class="rd-mask"></div>
 <div id="rd-side" role="navigation" aria-label="题目目录">
   <div class="rd-tabs" role="group" aria-label="板块">
    <button data-tab="0">${icon('book')}练习册</button>
    <button data-tab="1">${icon('file')}期末真题</button>
   </div>
   <div class="rd-list"></div>
 </div>
 <div class="rd-main" role="main">
   <button class="rd-menu" aria-label="题目目录" aria-controls="rd-side" aria-expanded="false">${icon('menu')}<span></span></button>
   <div class="rd-stage">
    <div class="rd-image"></div>
    <div class="rd-model" hidden></div>
   </div>
   <div class="rd-dock">
    <button class="rd-back">${icon('left')}<span></span></button>
    <div class="rd-pos" aria-live="polite"></div>
    <button class="rd-next"><span></span>${icon('right')}</button>
    <button class="rd-toggle" aria-pressed="false" aria-controls="rd-solid">${icon('cube')}<span></span></button>
   </div>
 </div>`
  document.body.replaceChildren(root)
  document.body.classList.remove('locked')
  const list = $('.rd-list'),
    toggle = $('.rd-toggle'),
    side = $('#rd-side'),
    model = $('.rd-model'),
    menu = $('.rd-menu')
  model.id = 'rd-solid'
  if (!privateBuild && lock) {
    lock.innerHTML = icon('lock')
    lock.className = 'rd-lock'
    side.append(lock)
  }
  const old = read(prefix)
  const saved = read(prefix + '.reader')
  const find = (b, id) => entries[b].find((q) => q.id === id)
  const cursors = [0, 1].map((b) => ({
    q: find(b, saved?.[b]?.id) || find(b, old?.last) || find(b, '17.3') || entries[b][0],
    i: saved?.[b]?.i || 0,
  }))
  let tab = saved?.tab === 1 ? 1 : 0,
    opened,
    q,
    pages,
    i,
    releasePaper,
    releaseModel,
    modelOn = false,
    version = 0
  const positions = new Map()
  const small = matchMedia('(max-width: 700px)')
  const questionName = (item) => (item.paper ? '第 ' + item.no + ' 题' : item.id)
  const hasModel = () => !q.paper && Object.hasOwn(course.models, q.id)
  const still = () => !q.paper && ((q.book?.solid && q.book.image) || q.extra)
  function drawer(show) {
    root.classList.toggle('rd-open', show)
    side.inert = small.matches && !show
    $('.rd-main').inert = small.matches && show
    menu.setAttribute('aria-expanded', String(show))
    if (show) {
      reveal()
      ;(list.querySelector('[aria-current]') || side.querySelector('[aria-pressed=true]')).focus({
        preventScroll: true,
      })
    }
  }
  menu.onclick = () => drawer(true)
  $('.rd-mask').onclick = () => drawer(false)
  small.addEventListener('change', () => drawer(false))
  function reveal() {
    const active = list.querySelector('[aria-current]')
    if (!active) return
    const rect = active.getBoundingClientRect(),
      bounds = list.getBoundingClientRect()
    if (rect.top < bounds.top || rect.bottom > bounds.bottom) active.scrollIntoView({ block: 'center' })
  }
  function directory() {
    for (const b of root.querySelectorAll('[data-tab]'))
      b.setAttribute('aria-pressed', String(+b.dataset.tab === tab))
    const at = list.scrollTop
    list.replaceChildren()
    for (const [j, group] of groups[tab].entries()) {
      const row = document.createElement('div'),
        btn = document.createElement('button')
      row.className = 'rd-unit'
      btn.className = 'rd-chapter'
      btn.setAttribute('aria-expanded', String(opened === j))
      const name = document.createElement('span')
      name.textContent = group.name
      if (!tab) {
        const n = document.createElement('span')
        n.className = 'rd-number'
        n.textContent = String(j + 1).padStart(2, '0')
        btn.append(n)
      }
      btn.append(name)
      btn.insertAdjacentHTML('beforeend', icon('down'))
      btn.onclick = () => {
        opened = opened === j ? -1 : j
        directory()
        const el = list.children[j].firstElementChild
        el.focus({ preventScroll: true })
        if (opened === j) {
          const unit = list.children[j]
          unit.scrollIntoView({ block: unit.offsetHeight > list.clientHeight ? 'start' : 'nearest' })
        } else el.scrollIntoView({ block: 'nearest' })
        if (opened === j) reveal()
      }
      row.append(btn)
      if (opened === j) {
        const grid = document.createElement('div')
        grid.className = 'rd-grid'
        for (const item of group.items) {
          const n = document.createElement('button')
          n.dataset.id = item.id
          n.textContent = item.paper ? item.no : item.id
          n.title = questionName(item) + ' ' + item.title
          if (q === item) n.setAttribute('aria-current', 'true')
          n.onclick = () => select(tab, item, item === q ? i : 0)
          grid.append(n)
        }
        row.append(grid)
      }
      list.append(row)
    }
    list.scrollTop = at
  }
  function hideModel() {
    version++
    releaseModel?.()
    releaseModel = null
    model.replaceChildren()
    model.hidden = true
    modelOn = false
    toggle.setAttribute('aria-pressed', 'false')
  }
  async function showModel() {
    if (!hasModel() && !still()) return
    const id = ++version
    modelOn = true
    model.hidden = false
    toggle.setAttribute('aria-pressed', 'true')
    if (!hasModel()) {
      releaseModel = picture(model, { src: still(), name: '立体图' })
      return
    }
    const failed = () => {
      if (id !== version) return
      const retry = document.createElement('button')
      retry.textContent = '模型加载失败，点击重试'
      retry.onclick = () => {
        hideModel()
        showModel()
      }
      model.replaceChildren(retry)
    }
    try {
      const viewer = await import('./models.js')
      if (id !== version) return
      const key = prefix + '.reader.camera.' + q.id
      let last, timer
      const dispose = viewer.mount(
        model,
        q.id,
        read(key),
        (v) => {
          last = v
          clearTimeout(timer)
          timer = setTimeout(() => write(key, v), 250)
        },
        failed,
      )
      releaseModel = () => {
        dispose()
        clearTimeout(timer)
        if (last) write(key, last)
      }
    } catch {
      failed()
    }
  }
  toggle.onclick = () => (modelOn ? hideModel() : showModel())
  function show() {
    const seq = entries[tab]
    const a = $('.rd-back'),
      b = $('.rd-next')
    const page = pages[i],
      last = i === pages.length - 1
    a.disabled = !i && q === seq[0]
    b.disabled = last && q === seq.at(-1)
    a.querySelector('span').textContent = !i ? '上一题' : tab ? '上一张' : '上一步'
    b.querySelector('span').textContent = last
      ? '下一题'
      : tab
        ? '下一张'
        : i === pages.length - 2
          ? '看答案'
          : '下一步'
    $('.rd-pos').textContent = page.name || i + ' / ' + (pages.length - 2)
    const name = questionName(q)
    menu.querySelector('span').textContent = name
    document.title =
      name + ' · ' + groups[tab][q.paper ? exams.papers.findIndex((p) => p.id === q.paper) : q.ch - 1].name
    toggle.hidden = !hasModel() && !still()
    toggle.querySelector('span').textContent = hasModel() ? '立体模型' : '立体图'
    cursors[tab] = { q, i }
    write(prefix + '.reader', { tab, ...cursors.map((c) => ({ id: c.q.id, i: c.i })) })
    releasePaper?.()
    releasePaper = picture($('.rd-image'), page, positions)
    if (location.hash.startsWith('#q=')) {
      const part = page.name === '答案' ? '&view=answer' : i ? '&step=' + i : ''
      history.replaceState(
        null,
        '',
        location.pathname + location.search + (tab ? '' : '#q=' + encodeURIComponent(q.id) + part),
      )
    }
  }
  function select(b, item, index = 0, spatial = false) {
    const changeTab = b !== tab,
      changed = item !== q
    const keep = spatial || (!changeTab && modelOn)
    if (changed) {
      hideModel()
      releasePaper?.()
      releasePaper = null
      positions.clear()
    }
    tab = b
    q = item
    pages = pagesFor(q, course)
    i =
      index === 'answer'
        ? pages.length - 1
        : Number.isInteger(index) && index > 0 && index < pages.length
          ? index
          : 0
    opened = groups[b].findIndex((g) => g.items.includes(q))
    if (changeTab) list.scrollTop = 0
    directory()
    drawer(changeTab && small.matches && root.classList.contains('rd-open'))
    reveal()
    show()
    if (keep && !modelOn) showModel()
  }
  function move(d) {
    const pos = i + d
    if (pos >= 0 && pos < pages.length) {
      if (q.paper) positions.clear()
      i = pos
      show()
      return
    }
    const seq = entries[tab]
    const item = seq[seq.indexOf(q) + d]
    if (item) select(tab, item, d < 0 ? 'answer' : 0)
  }
  $('.rd-back').onclick = () => move(-1)
  $('.rd-next').onclick = () => move(1)
  for (const b of root.querySelectorAll('[data-tab]'))
    b.onclick = () => {
      const t = +b.dataset.tab
      if (tab !== t) select(t, cursors[t].q, cursors[t].i)
    }
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'Escape' && root.classList.contains('rd-open')) {
      drawer(false)
      menu.focus()
      return
    }
    if (root.classList.contains('rd-open')) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      move(e.key === 'ArrowRight' ? 1 : -1)
    }
    if (e.key === 'Escape' && modelOn) hideModel()
  })
  function fromHash() {
    const params = new URLSearchParams(location.hash.slice(1)),
      item = find(0, params.get('q'))
    if (!item) return false
    const view = params.get('view')
    select(0, item, view === 'answer' ? 'answer' : Number(params.get('step')), view === 'model')
    return true
  }
  window.addEventListener('hashchange', fromHash)
  if (!fromHash()) select(tab, cursors[tab].q, cursors[tab].i)
}
