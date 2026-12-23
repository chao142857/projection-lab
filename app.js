import { normalized, guideCrop } from './lessons.js'
import { library } from './main.js'
import { privateBuild, resolveURL, openDocument } from './library.js'
import { renderConstruction, renderGiven, featureView } from './overlays.js'
const $ = (x) => document.querySelector(x),
  $$ = (x) => [...document.querySelectorAll(x)]
const symbols = {
  route:
    'M9 6H18a4 4 0 0 1 0 8H6a3 3 0 0 0 0 6h9M9 6a3 3 0 1 1-6 0a3 3 0 1 1 6 0M21 20a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  lock: 'M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10M12 14V17',
  menu: 'M3 6H21M3 12H21M3 18H21',
  search: 'M17 17L22 22M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11',
  timer: 'M9 2H15M12 5V2M19 7L21 5M12 9V14L15 16M21 14A9 9 0 1 1 3 14A9 9 0 1 1 21 14',
  help: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M9 9A3 3 0 1 1 13 12C12 12.4 12 13 12 14M12 17H12.1',
  x: 'M5 5L19 19M5 19L19 5',
  right: 'M9 5L16 12L9 19',
  down: 'M5 9L12 16L19 9',
  left: 'M15 5L8 12L15 19',
  next: 'M4 12H20M14 6L20 12L14 18',
  heart: 'M12 20L3 11C-1 5 7 0 12 6C17 0 25 5 21 11Z',
  book: 'M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',
  layers: 'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
  cube: 'M2 7L12 2L22 7V17L12 22L2 17ZM2 7L12 12L22 7M12 12V22',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  file: 'M5 3H15L20 8V21H5ZM14 3V9H20M9 13H16M9 17H14',
  redo: 'M3 9A9 9 0 1 1 3 16M3 3V9H9',
  shuffle: 'M3 6H6C12 6 12 18 18 18H22M19 15L22 18L19 21M3 18H6C12 18 12 6 18 6H22M19 3L22 6L19 9',
  check: 'M4 12L10 18L20 6',
  print: 'M6 8V3H18V8M6 18H3V8H21V18H18M6 14H18V22H6ZM17 11H18',
  plus: 'M5 12H19M12 5V19',
  minus: 'M5 12H19',
  fit: 'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15M9 9H15V15H9Z',
  locate: 'M4 8V4H8M16 4H20V8M20 16V20H16M8 20H4V16M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12M12 10V14M10 12H14',
  full: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
  pen: 'M3 21L4 16L17 3L21 7L8 20ZM14 6L18 10',
  move: 'M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M6 8L2 12L6 16M18 8L22 12L18 16',
  undo: 'M3 10H15C23 10 23 20 15 20H9M8 5L3 10L8 15',
  bars: 'M5 20V13M12 20V4M19 20V9',
  list: 'M3 5H4M3 12H4M3 19H4M8 5H21M8 12H21M8 19H21',
  line: 'M4 20L20 4',
  circle: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12',
  clear: 'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
}
const ic = (k, fill = false) =>
  k
    ? `<svg class="ic" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[k]}"/></svg>`
    : ''
const B = (go, label = '', icon = '', cl = '', title = '', extra = '') =>
  `<button data-go="${go}" class="${cl}" ${extra} title="${title || label}" aria-label="${title || label}">${ic(icon, icon === 'heart' && cl.includes('on'))}${label}</button>`
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const tags = ['未学', '学习中', '已掌握', '需重做'],
  types = { separate: '独立练习', copy: '照图复画', photo: '原始题图', rebuild: '重构练习' },
  stars = (n) => `<span class="stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`,
  meaning = ['', '暂未发现直接关联', '前置知识', '考法相同', '同结构变式', '原图或高度一致']
const data = normalized(library.data, library.constructions),
  { items, chapters, exams, refs } = data,
  { papers, questions, links } = exams
let viewer
try {
  viewer = await import('./models.js')
} catch (e) {
  console.warn('3D 查看器未加载', e)
}
const get = (k) => items.find((q) => q.id === k),
  exam = (k) => questions.find((q) => q.id === k),
  paper = (k) => papers.find((p) => p.id === k)
const key = privateBuild ? 'tj-mech-studio-1' : 'projection-lab-v1',
  read = () => {
    try {
      return JSON.parse(localStorage.getItem(key))
    } catch {
      return null
    }
  }
let db = read() || { v: 1, rec: {}, ink: {}, history: [] },
  q = get(db.last) || get('17.3'),
  mode = 'q',
  tab = 'learn',
  step = 0,
  slide = 0,
  idx = 0,
  filter = '',
  sort = 'ch',
  search = '',
  open = q.ch,
  group = null,
  activeExam = null,
  mock = db.mock,
  blank = false
const rec = (k) => db.rec[k] || {},
  state = (k) => rec(k).s || 0,
  known = (a) => a.filter((v) => state(v.id) === 2).length,
  percent = (a) => Math.round((100 * known(a)) / a.length)
const save = () => {
  db.mock = mock
  db.last = q.id
  try {
    localStorage.setItem(key, JSON.stringify(db))
  } catch {
    toast('存储空间不足，请先导出学习记录。')
  }
}
function update(v) {
  db.rec[q.id] = { ...rec(q.id), ...v, at: Date.now() }
  save()
}
let alarm
function toast(t) {
  clearTimeout(alarm)
  $('#flash').textContent = t
  $('#flash').classList.add('show')
  alarm = setTimeout(() => $('#flash').classList.remove('show'), 2600)
}
function popup(title, html) {
  const d = $('#dlg')
  d.innerHTML = `<div class="row"><h2>${title}</h2>${B('close', '', 'x', '', '关闭')}</div><div class="inside">${html}</div>`
  if (!d.open) d.showModal()
  d.scrollTop = 0
}
const detail = (a, b) => `<h3>${a}</h3><p>${b}</p>`
const file = (path, text) =>
  `<a class="file" target="_blank" rel="noopener" data-doc="${path}" href="${privateBuild ? path : '#'}">${ic('file')}${text} ↗</a>`
const route = [
  [
    '从相贯线到补线',
    '用三个视图定位同一个点，先看实物再补可见性。',
    '17.2 17.3 18.3 18.4 19.1.1 19.1.2 19.6 22.4 22.5 22.6',
  ],
  ['补第三视图', '先定边界，再找缺口和孔，最后补弧。', '24.1.1 24.4 25.1 25.5 25.7 25.9 26.3 26.4 26.5 26.6'],
  [
    '从全剖到半剖',
    '先会读箭头，再练主半剖、左全剖组合。',
    '33.4 34.1 34.4 35.1 36.1 36.3 37.1 38.1 38.2 39.1 39.2',
  ],
  [
    '断面与螺纹',
    '分清孔和键槽，判断螺孔、通孔、旋合区。',
    '40.1 40.2 40.3 43.1 43.2 43.3 44.3.3 45.1 45.2 45.3',
  ],
  ['齿轮与零件标注', '独立写三式，读懂粗糙度和配合符号。', '46.1 46.2 47.1 48.2 49.1 49.2 49.3 49.4'],
  ['零件图读图', '限时找基准、剖法、孔数、材料与技术要求。', '50.1 50.2 51.1 51.2 52 53.1 53.2'],
  ['装配图和拆画', '辨认件号，从相邻件中分离一个零件，补齐缺失轮廓。', '54 55 57 58.1 58.2 58.3 60.1 60.2'],
]
// Store viewport preferences separately from v1 progress, notes and strokes.
const views = new Map(),
  pendingViews = new Set()
let saveLater
function readView(id) {
  if (!views.has(id)) {
    try {
      const v = JSON.parse(localStorage.getItem(key + '.view.' + id))
      if (v) views.set(id, v)
    } catch {}
  }
  return views.get(id)
}
function flushViews() {
  for (const id of pendingViews) {
    try {
      localStorage.setItem(key + '.view.' + id, JSON.stringify(views.get(id)))
    } catch {}
  }
  pendingViews.clear()
}
function saveView(id, v) {
  views.set(id, v)
  pendingViews.add(id)
  clearTimeout(saveLater)
  saveLater = setTimeout(flushViews, 200)
}
window.addEventListener('pagehide', flushViews)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushViews()
})
const modelLabel = (i) => library.models[i.id]?.flat ? '平面模型' : library.models[i.id]?.drawing ? '空间关系' : '可旋转模型'
const solidModes = (i) =>
  [viewer?.models[i.id] && 'model', i.book?.solid && i.book.image && 'book'].filter(Boolean)
function spatialMode() {
  const available = solidModes(q),
    saved = readView('space.' + q.id)
  return available.includes(saved) ? saved : available[0]
}
const filterNames = {
  new: '未学',
  doing: '学习中',
  mastered: '已掌握',
  hot: '考试关联 · 三星及以上',
  fav: '收藏',
  wrong: '错题',
  watch: '待核与提示',
  model: '可旋转模型',
  guide: '参考讲义',
  built: '逐步讲解',
}
function normalNumber(value) {
  const clean = value.normalize('NFKC').toLowerCase().replace(/\s/g, '')
  const m = clean.match(/^第?(\d+)页(?:第?(\d+(?:\.\d+)*)题?)?$/)
  return m ? m[1] + (m[2] ? '.' + m[2] : '') : clean.replace(/^p(?=\d)/, '')
}
const results = () => {
  let a = group
    ? group.map(get).filter(Boolean)
    : items.filter(
        (i) =>
          !filter ||
          {
            new: !state(i.id),
            doing: state(i.id) === 1,
            mastered: state(i.id) === 2,
            hot: i.stars >= 3,
            fav: rec(i.id).fav,
            wrong: state(i.id) === 3,
            watch: i.warning || !i.book.confirmed,
            model: viewer?.models[i.id] && !library.models[i.id].flat,
            guide: i.guide,
            built: !!i.plan,
          }[filter],
      )
  if (search.trim()) {
    const token = normalNumber(search)
    if (/^\d+(?:\.\d+)*[ab]?$/.test(token)) {
      a = get(token)
        ? a.filter((i) => i.id === token)
        : a.filter((i) => i.id.startsWith(token + '.') || i.id.match(/^\d+/)[0] === token)
    } else
      a = a.filter((i) =>
        [i.id, i.title, i.task, chapters[i.ch - 1][0]]
          .join('')
          .toLowerCase()
          .replace(/\s/g, '')
          .includes(token),
      )
  }
  return sort === 'stars' ? [...a].sort((a, b) => b.stars - a.stars) : a
}
function filters() {
  $('#filters').innerHTML = mock
    ? ''
    : `<div class="mob wrap">${B('route', '速通路线') + B('stats', '学习进度') + B('papers', '往年试卷') + B('help', '使用说明')}</div><button class="chSelect" data-go="chapters"><span>${String(q.ch).padStart(2, '0')}</span>${chapters[q.ch - 1][0]}<div class="spacer"></div>${ic('down')}</button><div class="search">${ic('search')}<input aria-label="搜索" id="search" placeholder="题号、结构或知识点" value="${esc(search)}"></div><div class="row">${[
        ['hot', '考试关联', 'layers'],
        ['wrong', '错题', 'redo'],
        ['fav', '收藏', 'heart'],
      ]
        .map(([k, v, i]) =>
          B('filter:' + k, v, i, filter === k ? 'on' : '', k === 'hot' ? '只看三星及以上' : v),
        )
        .join(
          '',
        )}</div><div class="row"><b class="catalogTitle">题目目录</b><span id="count" class="minor"></span><select id="sort" aria-label="排序"><option value="ch">${group ? '路线顺序' : '默认顺序'}</option><option value="stars" ${sort === 'stars' ? 'selected' : ''}>关联度 ↓</option></select></div>`
}
function qrow(i, rank = false) {
  const prev = items[items.indexOf(i) - 1]
  const mark = i.id.split('.')[0].replace(/[ab]/, '')
  const groupLabel =
    !rank && (!prev || prev.ch !== i.ch || prev.id.split('.')[0].replace(/[ab]/, '') !== mark)
      ? '<div class="pageLabel">第 ' + mark + ' 页</div>'
      : ''
  return (
    groupLabel +
    `<button class="qrow ${!activeExam && q.id === i.id ? 'active' : ''}" data-go="q:${i.id}" title="${esc(i.title)}"><div class="num">${i.id}</div><span>${i.title}</span>${rank ? ' <small class="gold">' + i.stars + '★</small>' : ''}${rec(i.id).fav ? ic('heart', true) : ''}<i class="dot s${state(i.id)}" title="${tags[state(i.id)]}">${state(i.id) === 2 ? ic('check') : ''}</i></button>`
  )
}
function catalog(scroll = false) {
  if (mock) {
    $('#catalog').innerHTML =
      `<div class="form"><b>模拟考试</b><br>${mock.name}<p class="minor">满分 100 分 · 95 分钟</p></div>` +
      mock.ids
        .map(
          (k, j) =>
            `<button class="qrow ${activeExam.id === k ? 'active' : ''}" data-go="exam:${k}">${j + 1}. <span>${exam(k).title}</span><small>${exam(k).points}分</small><i class="dot s${mock.done[k] ? 2 : 0}"></i></button>`,
        )
        .join('')
    $('#overall').innerHTML = B('finish', '交卷与复盘', 'check', 'primary full')
    return
  }
  const a = results()
  $('#count').textContent = a.length + ' 项'
  syncRange()
  $('#catalog').innerHTML = !a.length
    ? `<div class="empty">没有符合的条目。${B('reset', '清除筛选')}</div>`
    : sort !== 'ch' || group || search || filter
      ? a.map((i) => qrow(i, true)).join('')
      : chapters
          .map((c, j) => {
            let sub = a.filter((i) => i.ch === j + 1),
              sel = open === j + 1
            return `<button class="chapter ${sel ? 'open' : ''}" data-go="ch:${j + 1}"><span class="num">${String(j + 1).padStart(2, 0)}</span><b>${c[0]}</b><div class="spacer"></div><small>${known(sub)}/${sub.length}</small>${ic(sel ? 'down' : 'right')}</button>${sel ? sub.map((i) => qrow(i)).join('') : ''}`
          })
          .join('')
  $('#overall').innerHTML =
    `<div class="full"><div class="row"><b>已掌握 ${known(items)} / 281</b><span>${percent(items)}%</span></div><progress max="281" value="${known(items)}"></progress></div>${B('stats', '', 'bars', '', '章节进度与备份')}`
  if (scroll) requestAnimationFrame(() => $('#catalog .active')?.scrollIntoView({ block: 'center' }))
}
function go(k, m = 'q') {
  if (activeExam) review = null
  let n = get(k)
  if (!n) return
  if (!results().includes(n)) {
    sort = 'ch'
    filter = search = ''
    group = null
  }
  if (mock) return
  activeExam = null
  q = n
  blank = false
  open = q.ch
  step = idx = slide = 0
  helpers = true
  lessonCut = null
  returnToStep = false
  mode = m
  tab = 'learn'
  hidePanel()
  save()
  render(true)
}
function hidePanel() {
  document.body.classList.remove('navopen', 'coachopen')
  $('#dlg').close()
}
function reset() {
  search = filter = ''
  group = null
  sort = 'ch'
  open = q.ch
  filters()
  catalog(true)
}
function jump(delta) {
  if (activeExam) {
    let a = mock?.ids || review?.ids || questions.map((e) => e.id)
    showExam(a[(a.indexOf(activeExam.id) + delta + a.length) % a.length])
    return
  }
  let a = results(),
    k = a.indexOf(q)
  if (a.length < 2) return
  if (a.length) go(a[k < 0 ? 0 : (k + delta + a.length) % a.length].id)
}
function setmode(m) {
  if (m === 'book') {
    if (solidModes(q).includes(mode)) return
    m = spatialMode()
    if (!m) return
  } else if (m === 'solid') m = 'book'
  if ((m === 'model' || m === 'book') && !solidModes(q).includes(m)) return
  if ((m === 'drawing' && !q.book.drawingImage) || (m === 'guide' && !q.guide) || (m === 'steps' && !q.plan))
    return
  if (mode === m && !blank && idx === 0 && tab === 'learn') return
  if (m === 'model' || m === 'book') saveView('space.' + q.id, m)
  if (mode === 'steps' && (m === 'book' || m === 'model')) returnToStep = true
  if (m !== 'model') lessonCut = null
  if (!['book', 'model'].includes(m)) returnToStep = false
  blank = false
  mode = m
  idx = 0
  tab = m === 'exam' ? 'links' : 'learn'
  if (['steps', 'answer', 'book', 'model', 'guide'].includes(m) && !state(q.id)) update({ s: 1 })
  render()
}
function showExam(k) {
  activeExam = exam(k)
  mode = 'exam'
  tab = 'links'
  idx = 0
  hidePanel()
  render(true)
}
function render(scroll = false) {
  filters()
  catalog(scroll)
  head()
  coach()
  stage()
  foot()
  clock()
}
function syncRange() {
  if (mock || activeExam) return
  const list = results()
  for (const el of $$('[data-go="next"],[data-go="prev"],[data-go="random"]')) el.disabled = list.length < 2
  const label = [
    group ? '速通路线' : filterNames[filter],
    search.trim() && '搜索 “' + esc(search.trim()) + '”',
  ]
    .filter(Boolean)
    .join(' · ')
  const bar = $('#activeRange')
  if (bar)
    bar.innerHTML = label
      ? `<div class="queryBar"><span>${label} · ${list.length} 项${list.includes(q) ? '' : ' · 当前题不在范围内'}</span>${B('reset', '退出筛选', 'x', 'mini')}</div>`
      : ''
  $('#scope')?.remove()
  if (label)
    $('#filters').insertAdjacentHTML(
      'beforeend',
      `<div id="scope"><span>${label}</span>${B('reset', '清除', 'x', 'mini', '退出筛选')}</div>`,
    )
}
function head() {
  const e = activeExam
  $$('nav button').forEach((b) =>
    b.classList.toggle('current', b.dataset.go === (e ? 'papers' : group ? 'route' : 'home')),
  )
  $('#topic').innerHTML =
    `<div class="row"><div><div class="minor">${e ? (mock ? '模拟 · 第 ' + (mock.ids.indexOf(e.id) + 1) + ' 题' : paper(e.paper).name + ' · 第 ' + e.no + ' 题') + '　/　' + e.points + ' 分' : '第 ' + String(q.ch).padStart(2, '0') + ' 讲　/　' + chapters[q.ch - 1][0] + '　/　第 ' + q.id.split('.')[0].replace(/[ab]/, '') + ' 页'}</div><h1>${e ? e.title : '<span class="itemId">' + q.id + '</span>' + q.title}</h1></div><div class="flex">${e ? (mock ? '<div class="mocktime" id="mocktime"></div>' : B('papers', '换题', 'list')) : B('fav', '', 'heart', rec(q.id).fav ? 'on' : '', '收藏 F') + B('random', '', 'shuffle', '', '随机抽题 R') + B('timer', '', 'timer', '', '限时练习')}${B('print', '', 'print', '', '打印题面')}</div></div>`
  if (!e) $('#topic').insertAdjacentHTML('beforeend', '<div id="activeRange"></div>')
  $('#modes').innerHTML = e
    ? B(mock ? 'finish' : 'return', mock ? '交卷' : '返回作业', mock ? 'check' : 'left') +
      `<div class="spacer"></div>${B('panel', mock ? '答题卡' : '关联作业', 'list', 'mobile')}`
    : [
        ['q', '原题', 'file'],
        ...(solidModes(q).length ? [['book', library.models[q.id]?.flat ? '平面构造' : '立体理解', 'cube']] : []),
        ...(q.plan ? [['steps', '逐步讲解', 'layers']] : []),
        ['answer', '教师答案', 'eye'],
      ]
        .map(([k, n, i]) =>
          B(
            'mode:' + k,
            n,
            i,
            k === mode ||
              (k === 'book' && mode === 'model') ||
              (k === 'answer' && mode === 'drawing') ||
              (k === 'steps' && mode === 'guide')
              ? 'sel'
              : '',
          ),
        )
        .join('') + `<div class="spacer smhide"></div>${B('panel', '学习栏', 'list', 'mobile')}`
}
function foot() {
  const e = activeExam
  $('#footer').innerHTML =
    B('prev', '上一题', 'left', 'outline', '上一题 ←') +
    '<div class="spacer"></div>' +
    (e
      ? mock
        ? B('done', mock.done[e.id] ? '已完成' : '标为完成', 'check', mock.done[e.id] ? 'on' : 'outline')
        : B('return', '返回作业', 'book')
      : `<select id="state" aria-label="学习状态" class="${['', '', 'mastered', 'redo'][state(q.id)]}">${tags.map((t, i) => `<option value="${i}" ${i === state(q.id) ? 'selected' : ''}>${t}</option>`).join('')}</select>${B('wrong', state(q.id) === 3 ? '已入错题' : '需重做', 'redo', 'smhide ' + (state(q.id) === 3 ? 'on' : ''))}${B('master', state(q.id) === 2 ? '已掌握' : '掌握了', 'check', state(q.id) === 2 ? 'on' : 'outline')}`) +
    '<div class="spacer"></div>' +
    B('next', '下一题', 'next', 'primary', '下一题 →')
  syncRange()
}

function sectionNav(i, max, prefix = 'step') {
  return `<div class="row lessonNav" aria-label="切换讲解步骤">${B(prefix + ':' + (i - 1), '', 'left', 'outline', '上一步', i ? '' : 'disabled')}<small>${i + 1} / ${max}</small>${B(prefix + ':' + (i + 1), i === max - 1 ? '核对答案' : '下一步', i === max - 1 ? 'eye' : 'next', 'primary')}</div>`
}
function refCard(i) {
  const c = chapters[i.ch - 1],
    toc = refs.toc.filter(([n]) => n.startsWith(i.ch + '-')),
    slides = refs.pps.filter((v) => v.name.startsWith(String(i.ch).padStart(2, '0')))
  return `<div class="sub">第 ${i.ch} 讲 · ${c[0]}</div>${detail(c[1], c[2])}${detail('作图规则', c[3])}<div class="note"><b>记忆要点</b><p>${c[4]}</p></div><h3>教材 · 第 7 版</h3>${toc.map(([n, p]) => file('ref/text.pdf#page=' + p, n)).join('')}${slides.length ? '<h3>课程课件</h3><small>本地静态版，动画步骤可能重叠</small>' + slides.map((s) => file(s.file, s.name + ' · ' + s.pages + ' 页')).join('') : ''}`
}
function related(e) {
  return `<div class="sub">${paper(e.paper).name} · 第 ${e.no} 题</div>${detail('题目要求', e.task)}${
    mock
      ? ''
      : `<div class="note"><b>读题提示</b><p>${e.tips}</p></div><h3>回到相关作业</h3>${links
          .filter((x) => x.exam === e.id)
          .sort((x, y) => y.stars - x.stars)
          .map(
            (x) =>
              `<div class="examcard">${B('q:' + x.hw, x.hw + '　' + get(x.hw).title, 'right', 'link full')}${stars(x.stars)}<p>${x.diff}</p>${detail('还需补练', x.extra)}</div>`,
          )
          .join('')}`
  }`
}
function linkCard(x) {
  const e = exam(x.exam),
    p = paper(e.paper)
  return `<div class="examcard"><div class="minor">${p.name}</div><b>第 ${e.no} 题 · ${e.points} 分</b><div>${stars(x.stars)} <span class="minor">${meaning[x.stars]}</span></div>${detail('作业与试卷的变化', x.diff) + detail('还需补练', x.extra)}${B('exam:' + x.exam, p.hasAnswers ? '查看原图（含解答）' : '查看试卷原图', 'file', 'link full')}</div>`
}
let helpers = true,
  lessonCut = null,
  returnToStep = false
function constructionNav() {
  const f = q.plan.frames[step]
  const hasAux = ['aux', 'hi', 'points', 'labels', 'line'].some((k) => f[k])
  const entries = q.steps
    .map(
      ([title], i) => `<option value="${i}" ${step === i ? 'selected' : ''}>${i + 1}　${esc(title)}</option>`,
    )
    .join('')
  const label = step === q.steps.length - 1 ? '核对答案' : '下一步'
  return `<div class="row lessonNav constructionNav" aria-label="分步作图">
 ${B('step:' + (step - 1), '', 'left', 'outline', '上一步', step ? '' : 'disabled')}
 <label class="stepPicker"><small>${step + 1} / ${q.steps.length}</small>${ic('down')}<select aria-label="跳到指定步骤" id="stepIndex">${entries}</select></label>
 ${B('step:' + (step + 1), label, step === q.steps.length - 1 ? 'eye' : 'next', 'primary')}
 </div>${hasAux ? B('helpers', '辅助线', 'layers', helpers ? 'on' : 'outline', '显示或隐藏辅助线', `aria-pressed="${helpers}"`) : ''}${f.cut && viewer?.models[q.id] ? B('showcut', f.cut === 'slope' ? '正视斜面' : f.cut[0] === 'v' ? '对照模型' : '看切面', 'cube', 'outline') : ''}`
}
function teachingFrame() {
  const f = q.plan.frames[step]
  return `<div class="lessonStep"><b>${esc(f.title)}</b><p>${esc(f.action)}</p>${f.why ? '<p class="reason"><strong>为什么</strong>' + esc(f.why) + '</p>' : ''}${f.check ? '<p class="checkline"><strong>自查</strong>' + esc(f.check) + '</p>' : ''}</div>`
}
function stepIndex() {
  if (!q.plan) return '<p class="minor">本题的几何构造正在重建。可先独立作图，再核对教师原图。</p>'
  return `<div class="row stageHeading"><b>${esc(q.plan.kind)}步骤</b><small>共 ${q.steps.length} 步</small></div><div class="steps">${q.steps.map(([t], i) => `<button class="step" data-go="step:${i}"><span class="numbers">${i + 1}</span>${esc(t)}<div class="spacer"></div>${ic('right')}</button>`).join('')}</div>${B('step:0', '从第一步开始', 'next', 'primary full learnStart')}`
}
function guideLabel(g) {
  return '参考讲义 · 独立版式'
}
function guideBody(g) {
  const info = g.slides[slide]
  return `<div class="readCopy"><h3>${esc(info.title)}</h3>${info.parts.map(([label, text]) => `<p><b>${label}</b>${esc(text)}</p>`).join('')}</div>`
}
function coach() {
  const h = $('#coach'),
    e = activeExam,
    c = chapters[q.ch - 1],
    g = q.guide,
    b = q.book
  let html = ''
  if (e) {
    html = mock
      ? `<div class="heading">本次作答</div><p>${mock.ids.filter((k) => mock.done[k]).length} / ${mock.ids.length} 题已标完成</p><div class="library">${mock.ids.map((k, i) => B('exam:' + k, String(i + 1), mock.done[k] ? 'check' : '', k === e.id ? 'primary' : mock.done[k] ? 'on' : 'outline')).join('')}</div>${related(e)}<div class="form">可在纸上作图，或用画笔标注。切题、刷新后会继续计时。</div>${B('finish', '交卷与复盘', 'check', 'primary full')}`
      : related(e)
  } else if (tab === 'info') html = refCard(q)
  else if (tab === 'links')
    html = `<div class="row">${stars(q.stars)}<b>${meaning[q.stars]}</b></div><p class="minor">限已有四组试卷，与本班命题教师可能不同。星级只表示图形与考法的接近程度。</p>${q.links.map(linkCard).join('') || '<div class="form">暂未找到直接关联，仍可按作业练习。</div>'}${B('papers', '浏览全部试卷', 'file', 'outline full')}`
  else {
    const model = viewer?.models[q.id]
    if (mode === 'q') {
      const usePreview = model && !library.models[q.id].drawing && q.ch !== 6 && q.task.length < 65
      html = `<div class="brief"><div><div class="purpose"><span class="goal">${ic('fit')}</span>本题任务</div><p>${q.task}</p>${q.type === 'separate' ? '' : '<span class="kind">' + types[q.type] + '</span>'}</div>${usePreview ? '<div class="partThumb"><canvas width="340" height="300" id="thumb"></canvas></div>' : ''}</div>${q.type === 'rebuild' ? '<p class="minor">依据现有图样重构。若缺少尺寸，以练习结构和投影为主。</p>' : ''}${stepIndex()}`
      if (g)
        html += `<div class="library shortcuts">${B('mode:guide', '参考讲义 · ' + g.slides.length + ' 页', 'book', 'link')}</div>`
      html += `<div class="sep"></div><button class="row full" data-go="tab:links" style="padding:0"><b>往年卷关联</b>${stars(q.stars)}${ic('right')}</button><small>${meaning[q.stars]}${q.links.length ? ' · ' + q.links.length + ' 道卷题' : ''}</small>`
    } else if (mode === 'steps') {
      const f = q.plan.frames[step]
      html = `<div class="sub">${esc(q.plan.kind)}　${step + 1} / ${q.steps.length}</div>${teachingFrame()}`
      if (!f.end)
        html += '<div class="constructionKey"><span>本步</span><span>已完成</span><span>辅助</span></div>'
      if (q.warning) html += '<div class="attention"><b>待核与提示</b><p>' + esc(q.warning) + '</p></div>'
    } else if (mode === 'guide' && g) {
      const info = g.slides[slide]
      html = `<div class="sub">${guideLabel(g)}</div><p class="minor">讲义的视图布局、已知线和原题可能不同。请按当前原题作图。</p>${guideBody(g)}<div class="sep"></div>${file(g.file + '#page=' + info.page, '完整讲义 · 第 ' + info.page + ' 页')}${q.id === '33.4' ? file('ref/bend.pdf', '弯管局部视图补充讲义') : ''}`
    } else if (mode === 'model') {
      const def = library.models[q.id]
      html = `<div class="heading">${esc(def.title)}</div><div class="note"><p>${esc(model)}</p></div>${def.limits ? detail('建模依据', esc(def.limits)) : ''}${def.flat || def.drawing ? '' : detail('剖切与断面', '滑杆显示单个平面切到的材料。画剖视时，还要补出切面后面能看到的轮廓，并按规定处理肋和紧固件。')}<div class="minor">拖动旋转，滚轮或双指缩放。模型用于理解结构，请按图中标注取尺寸。</div>`
    } else if (mode === 'book' || mode === 'drawing') {
      const context = ['assembly', 'context'].includes(b.kind)
      html = `<div class="sub">习题集答案 · PDF 第 ${mode === 'book' ? b.page : b.drawing} 页</div>${detail(b.confirmed ? (context ? '装配整体参照' : '图形对照') : '版本待核', b.note)}${detail('观察要点', esc(q.steps[0]?.[1] || q.task))}`
    } else if (mode === 'answer') {
      html = `<div class="heading">对照订正</div><p class="minor">${q.src} · ${q.size.join(' × ')} px</p>${q.warning ? '<div class="attention"><b>核对提示</b><p>' + q.warning + '</p></div>' : ''}${q.plan ? detail('核对重点', esc(q.plan.frames.at(-1).check || q.steps.at(-1)[1])) + B('mode:steps', '返回第 ' + (step + 1) + ' 步', 'layers', 'outline full') : ''}${file(q.answer, '单独打开教师原图')}`
    }
    if (['steps', 'answer', 'guide'].includes(mode))
      html += `<div class="attention"><b>易错点</b><p>${q.trap}</p></div>`
    html += `<h3 class="notetitle">${ic('pen')} 我的笔记</h3><textarea id="note" placeholder="记录还没画懂的线…">${esc(rec(q.id).note)}</textarea><small>自动保存在当前浏览器</small>`
  }
  h.innerHTML = `<div class="row">${
    e
      ? '<b style="padding:12px">' + (mock ? '限时作答' : '试卷解析') + '</b>'
      : [
          ['learn', '解题指导'],
          ['info', '知识点'],
          ['links', '考试关联' + (q.links.length ? ' ' + q.links.length : '')],
        ]
          .map(([k, t]) => B('tab:' + k, t, '', tab === k ? 'sel' : ''))
          .join('')
  }${B('panel', '', 'x', 'mobile', '关闭学习栏')}</div><div id="learn">${html}</div>`
  if ($('#thumb')) viewer.preview($('#thumb'), q.id).catch(() => $('#thumb')?.parentElement.remove())
}
const vp = $('#viewport'),
  sheet = $('#paper')
let zoom = 1,
  tx = 0,
  ty = 0,
  W = 1,
  H = 1,
  scale = 1,
  draw = 'move',
  color = '#175fb6',
  showInk = true,
  dispose = null,
  epoch = 0,
  currentInk,
  freehand = [],
  touches = new Map(),
  pinch,
  visiblePath,
  detailView = null,
  originX = 0,
  originY = 0
const statusBox = document.createElement('div')
statusBox.id = 'sceneStatus'
statusBox.hidden = true
statusBox.setAttribute('role', 'status')
vp.append(statusBox)
function message(text, retry = false) {
  currentInk = null
  visiblePath = null
  sheet.hidden = true
  sheet.innerHTML = ''
  sheet.style.cssText = ''
  $('#tools').innerHTML = document.body.classList.contains('focus') ? B('full', '退出全屏', 'full') : ''
  statusBox.hidden = false
  statusBox.innerHTML =
    '<div class="form">' +
    esc(text) +
    '</div>' +
    (retry ? B('retry', '重新加载', 'redo', 'link') : B('mode:q', '返回题面', 'left', 'outline'))
  vp.style.cursor = 'default'
}
function transform(restore = false) {
  if (!visiblePath || !currentInk || !vp.clientWidth || !vp.clientHeight) return
  const saved = restore && (detailView || readView(visiblePath))
  if (saved) zoom = saved.zoom
  scale = Math.min((vp.clientWidth - 24) / W, (vp.clientHeight - 20) / H) * zoom
  if (saved) {
    tx = saved.x * W * scale
    ty = saved.y * H * scale
  }
  if (!restore) {
    const next = { zoom, x: tx / (W * scale), y: ty / (H * scale) }
    if (detailView) detailView = next
    else saveView(visiblePath, next)
  }
  sheet.style.transform = `translate(${(vp.clientWidth - scale * W) / 2 + tx}px,${(vp.clientHeight - scale * H) / 2 + ty}px) scale(${scale})`
  if ($('#zoom')) $('#zoom').textContent = Math.round(zoom * 100) + '%'
}
new ResizeObserver(() => transform(true)).observe(vp)
function mag(z, cx = vp.clientWidth / 2, cy = vp.clientHeight / 2) {
  z = Math.max(0.5, Math.min(12, z))
  tx = (tx * z) / zoom + (cx - vp.clientWidth / 2) * (1 - z / zoom)
  ty = (ty * z) / zoom + (cy - vp.clientHeight / 2) * (1 - z / zoom)
  zoom = z
  transform()
}
function fit() {
  detailView = null
  zoom = 1
  tx = ty = 0
  transform()
  $('[data-go="detail"]')?.setAttribute('aria-pressed', 'false')
}
function feature() {
  if (!visiblePath || mode !== 'steps' || !currentInk) return null
  const unit = Math.min((vp.clientWidth - 24) / W, (vp.clientHeight - 20) / H)
  return featureView(sheet, vp, W * unit, H * unit)
}
function detailZoom() {
  if (!detailView && !feature()) return
  detailView = detailView ? null : feature()
  transform(true)
  tools()
}
function tools() {
  const icon = (go, k, t, c = '') => B(go, '', k, c, t),
    drawing = draw !== 'move'
  $('#tools').innerHTML =
    '<div class="toolGroup zoomGroup">' +
    icon('minus', 'minus', '缩小 −') +
    '<button data-go="fit" id="zoom" title="适应窗口">100%</button>' +
    icon('plus', 'plus', '放大 +') +
    icon('fit', 'fit', '还原视图 0', 'smhide') +
    '</div><div class="toolGroup pens">' +
    [
      ['move', '平移'],
      ['pen', '自由画笔 P'],
      ['line', '直线 L'],
      ['circle', '圆 C'],
    ]
      .map(([k, t]) => icon('draw:' + k, k, t, draw === k ? 'on' : ''))
      .join('') +
    (drawing
      ? `<select id="inkcolor" class="brush" aria-label="笔迹颜色">${['#175fb6', '#192936', '#df4f42', '#009477'].map((k, j) => `<option value="${k}" ${k === color ? 'selected' : ''}>${['蓝', '黑', '红', '绿'][j]}</option>`).join('')}</select>`
      : '') +
    icon('undo', 'undo', '撤销 ⌘Z') +
    icon('clear', 'clear', '清除本图笔迹') +
    '</div><div class="toolGroup extras">' +
    (feature() || detailView ? B('detail', detailView ? '返回' : '看本步', 'locate', 'mini link',
      '放大本步，再点恢复原视野 Z', 'aria-pressed="' + !!detailView + '"') : '') +
    icon('full', 'full', '全屏 F11 / Esc') +
    (!activeExam && mode === 'q' && !blank ? B('blank', '方格纸', '', 'mini link') : '') +
    '</div>'
  vp.style.cursor = drawing ? 'crosshair' : 'grab'
  transform(true)
}
async function stage() {
  detailView = null
  dispose?.()
  dispose = null
  let id = ++epoch
  vp.querySelector('#sheetModel')?.remove()
  sheet.innerHTML = ''
  sheet.hidden = false
  sheet.style.cssText = ''
  statusBox.hidden = true
  statusBox.replaceChildren()
  visiblePath = null
  freehand = []
  $('#tools').replaceChildren()
  touches.clear()
  currentInk = null
  vp.classList.remove('loading')
  const ctx = $('#context'),
    b = q.book,
    e = activeExam,
    g = q.guide
  const countdown = !mock && db.end ? '<b id="timer" class="timer"></b>' + B('stopTimer', '结束计时') : ''
  let src = q.question,
    ctxHtml = '',
    inkKey = q.id
  if (e) {
    src = e.images[idx]
    inkKey = (mock ? 'sim' + mock.start : review ? 'sim' + review.start : 'exam') + e.id + '-' + idx
    ctxHtml = `${e.hasAnswers ? '已含答案 · ' : ''}${e.sourcePage} ${e.images.map((v, i) => B('image:' + i, i ? '附图 ' + i : '题图', '', idx === i ? 'on' : 'outline')).join('')}`
  } else if (mode === 'steps' && q.plan) {
    ctxHtml = constructionNav()
    if (q.plan.blank) inkKey = q.id + '-construction'
  } else if (mode === 'guide' && g) {
    ctxHtml =
      sectionNav(slide, g.slides.length, 'slide') +
      (q.plan ? B('mode:steps', '返回步骤', 'left', 'outline') : B('mode:q', '返回原题', 'left', 'outline')) +
      `<div class="readerInline">${guideBody(g)}</div>`
    src = g.slides[slide].image
    inkKey = src
  } else if (mode === 'book' || mode === 'drawing' || mode === 'model') {
    const has = !!viewer?.models[q.id]
    ctxHtml =
      mode === 'drawing'
        ? B('mode:answer', '返回教师答案', 'left', 'outline') + ' 习题集参考答案'
        : has && b.solid
          ? B('mode:model', modelLabel(q), 'cube', mode === 'model' ? 'on' : 'outline') +
            B('mode:solid', '静态立体图', 'layers', mode === 'book' ? 'on' : 'outline')
          : '<span class="resourceLabel">' + (has ? modelLabel(q) : '静态立体图') + '</span>'
    if (q.plan && returnToStep) ctxHtml += B('mode:steps', '返回第 ' + (step + 1) + ' 步', 'left', 'link')
    if (mode === 'model' && has) {
      ctx.innerHTML = ctxHtml + countdown
      sheet.style.display = 'none'
      $('#tools').innerHTML = B('full', '全屏', 'full')
      vp.insertAdjacentHTML('beforeend', '<div id="sheetModel"></div>')
      try {
        const viewId = 'camera.' + q.id
        const guided = lessonCut !== null
        dispose = viewer.mount(
          $('#sheetModel'),
          q.id,
          lessonCut === null ? readView(viewId) : null,
          (v) => {
            if (!guided) saveView(viewId, v)
          },
          () => {
            if (id !== epoch) return
            vp.querySelector('#sheetModel')?.remove()
            message('三维模型加载失败。请检查网络和浏览器的 WebGL 支持。', true)
          },
          lessonCut,
        )
      } catch {
        vp.querySelector('#sheetModel')?.remove()
        message('当前设备无法载入模型。请检查 WebGL 支持。', true)
      }
      return
    }
    if (mode === 'book' && !b.solid) {
      src = null
      ctxHtml += ' 尚无已确认的独立实体图。'
    } else {
      src = mode === 'drawing' ? b.drawingImage : b.images?.[idx] || b.image
      if (mode === 'book' && b.images?.length > 1)
        ctxHtml += b.images.map((_, i) => B('image:' + i, '' + (i + 1), '', i === idx ? 'on' : '')).join('')
    }
    inkKey = src
  } else if (mode === 'answer') {
    src = q.answer
    ctxHtml =
      B('toggleInk', showInk ? '隐藏笔迹' : '叠加笔迹', 'eye', 'outline') +
      (q.warning ? B('warning', '核对提示', '', 'tag warm') : '') +
      ' 教师原图' +
      (b.drawingImage ? B('mode:drawing', b.confirmed ? '参考答案' : '待核参考', 'file', 'outline') : '')
    if (q.type === 'photo' || q.question.startsWith('book/')) inkKey += '-answer'
  } else if (q.type !== 'separate') {
    ctxHtml =
      '<span class="narrowtask">' +
      types[q.type] +
      ' · ' +
      q.task +
      '</span>' +
      (q.extra ? B('extra', '查看立体参照') : '')
    if (idx && q.extra) src = q.extra
  }
  if (!e && mode === 'q') {
    if (blank) {
      src = 'grid.svg'
      inkKey = q.id + '-grid'
      ctxHtml = '方格草稿 · 笔迹随题保存 ' + B('blank', '回到题图', 'left', 'outline')
    }
  }
  if (!e && mode === 'steps' && q.plan) ctxHtml += '<div class="microstep">' + teachingFrame() + '</div>'
  ctx.innerHTML = ctxHtml + countdown
  if (!src) return message('本题暂无可用图纸。')
  const planned = !e && mode === 'steps' && q.plan
  const frame = planned && q.plan.blank
  const markup = planned
    ? renderConstruction(q.plan, step, helpers)
    : !e && mode === 'q' && !blank && src === q.question ? renderGiven(q.plan) : ''
  let overlay = markup,
    actualURL
  const loader = setTimeout(() => {
    if (id === epoch) vp.classList.add('loading')
  }, 260)
  const stop = () => {
    clearTimeout(loader)
    if (id === epoch) vp.classList.remove('loading')
  }
  const failed = () => {
    stop()
    if (id === epoch) message('图纸加载失败，请检查网络后重试。', true)
  }
  try {
    const resources = [
      ...new Set([src, ...Array.from(markup.matchAll(/(?:src|href)="([^"]+)"/g), (m) => m[1])]),
    ]
    const urls = await Promise.all(resources.map(resolveURL))
    if (id !== epoch) {
      stop()
      return
    }
    actualURL = urls[0]
    overlay = markup.replace(
      /(src|href)="([^"]+)"/g,
      (_, attr, path) => attr + '="' + urls[resources.indexOf(path)] + '"',
    )
  } catch {
    failed()
    return
  }
  const img = new Image()
  img.alt = e ? e.title : q.title
  img.draggable = false
  img.onload = () => {
    stop()
    if (id !== epoch) return
    W = frame ? q.plan.space[0] : img.naturalWidth
    H = frame ? q.plan.space[1] : img.naturalHeight
    sheet.style.cssText = `width:${W}px;height:${H}px`
    originX = originY = 0
    if (!e && mode === 'guide') {
      const crop = guideCrop(g.slides[slide], W, H)
      const origW = W,
        origH = H
      originX = crop.x
      originY = crop.y
      W = crop.w
      H = crop.h
      sheet.style.cssText = `width:${W}px;height:${H}px`
      img.className = 'lessonGraphic'
      Object.assign(img.style, {
        width: origW + 'px',
        height: origH + 'px',
        left: -originX + 'px',
        top: -originY + 'px',
      })
      const frame = document.createElement('div')
      frame.className = 'figureCrop'
      frame.append(img)
      sheet.append(frame)
    } else if (!frame) sheet.append(img)
    if (overlay) sheet.insertAdjacentHTML('beforeend', overlay)
    if (!e && mode === 'q' && q.type === 'rebuild' && !blank && q.question.startsWith('book/')) inkKey = src
    if (!e && idx && q.extra && mode === 'q' && !blank) inkKey = src
    if (!e && src === q.answer && q.type !== 'photo' && !q.question.startsWith('book/')) inkKey = q.id
    currentInk = inkKey
    visiblePath = 'paper.' + q.id + '.' + inkKey + '.' + W + 'x' + H
    sheet.insertAdjacentHTML('beforeend', `<svg id="sketch" viewBox="${originX} ${originY} ${W} ${H}"></svg>`)
    paint()
    if (readView(visiblePath)) transform(true)
    else fit()
    tools()
  }
  img.onerror = failed
  img.src = actualURL
}

function paint() {
  const node = $('#sketch')
  if (!node) return
  node.replaceChildren()
  if (!showInk && mode === 'answer') return
  const ns = 'http://www.w3.org/2000/svg'
  for (let stroke of [...(db.ink[currentInk] || []), ...freehand]) {
    const [kind, shade, size, ...p] = stroke,
      node2 = document.createElementNS(ns, kind === 'circle' ? 'circle' : 'polyline')
    const opt =
      kind === 'circle'
        ? { cx: p[0], cy: p[1], r: Math.hypot(p[0] - p[2], p[1] - p[3]) }
        : { points: p.join(' ') }
    for (const [k, v] of Object.entries({
      ...opt,
      stroke: shade,
      'stroke-width': size,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      fill: 'none',
    }))
      node2.setAttribute(k, v)
    node.append(node2)
  }
}
function coords(e) {
  const r = sheet.getBoundingClientRect()
  return [
    originX + Math.round((e.clientX - r.left) / scale),
    originY + Math.round((e.clientY - r.top) / scale),
  ]
}
function pair() {
  let [[a, b], [c, d]] = [...touches.values()]
  return [(a + c) / 2, (b + d) / 2, Math.hypot(a - c, b - d)]
}
vp.onpointerdown = (e) => {
  if (!currentInk || e.button > 1) return
  vp.setPointerCapture(e.pointerId)
  touches.set(e.pointerId, [e.clientX, e.clientY])
  if (touches.size >= 2) {
    pinch = pair()
    freehand = []
    paint()
    return
  }
  if (draw !== 'move') {
    const p = coords(e)
    freehand = [[draw, color, Math.max(1, Math.round(1.75 / scale)), ...p, ...p]]
    showInk = true
  }
}
vp.onpointermove = (e) => {
  if (!touches.has(e.pointerId)) return
  const [x, y] = touches.get(e.pointerId)
  touches.set(e.pointerId, [e.clientX, e.clientY])
  if (touches.size >= 2) {
    let [a, b, d] = pair(),
      r = vp.getBoundingClientRect()
    mag((zoom * d) / Math.max(1, pinch[2]), a - r.left, b - r.top)
    tx += a - pinch[0]
    ty += b - pinch[1]
    pinch = [a, b, d]
    transform()
    return
  }
  if (freehand.length) {
    let s = freehand[0]
    if (s[0] !== 'pen') s.length = 5
    s.push(...coords(e))
    paint()
  } else {
    tx += e.clientX - x
    ty += e.clientY - y
    transform()
  }
}
vp.onpointerup = vp.onpointercancel = (e) => {
  if (!touches.has(e.pointerId)) return
  touches.delete(e.pointerId)
  if (currentInk && freehand.length) {
    ;(db.ink[currentInk] ??= []).push(freehand[0])
    freehand = []
    save()
    paint()
  }
}
vp.addEventListener(
  'wheel',
  (e) => {
    if (!currentInk) return
    e.preventDefault()
    let r = vp.getBoundingClientRect()
    mag(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0025)), e.clientX - r.left, e.clientY - r.top)
  },
  { passive: false },
)
function showRoute() {
  popup(
    '期末速通路线',
    `<p>从相贯线起步。建议每天一个单元，已掌握的题会跳过。最后留一套 95 分钟整卷，按错题回查。</p>${B('group:all', '开始速通', 'next', 'primary full')}${route
      .map(([name, goal, s], i) => {
        let ids = s.split(' '),
          a = ids.map(get)
        return `<div class="route"><div class="row"><h3>0${i + 1}　${name}</h3>${B('group:' + i, '学习 ' + known(a) + '/' + a.length, 'right', 'mini link')}</div><p>${goal}</p><div class="library">${a.map((o) => B('q:' + o.id, o.id, state(o.id) === 2 ? 'check' : '', 'pill', o.title)).join('')}</div></div>`
      })
      .join('')}${B('mock', '整卷计时', 'timer', 'primary full')}`,
  )
}
function stats() {
  popup(
    '学习进度',
    `<div class="trio">${[
      ['已掌握', known(items)],
      ['需重做', items.filter((i) => state(i.id) === 3).length],
      ['已收藏', items.filter((i) => rec(i.id).fav).length],
    ]
      .map(([t, n]) => `<div class="form"><small>${t}</small><div class="big">${n}</div></div>`)
      .join('')}</div>
 <div class="library">${B('filter:new', '未学', '', 'outline') + B('filter:doing', '学习中', '', 'outline') + B('filter:mastered', '已掌握', 'check', 'outline') + B('filter:wrong', '错题本', 'redo', 'link') + B('filter:fav', '我的收藏', 'heart', 'link') + B('filter:watch', '待核与提示', 'help', 'outline') + B('filter:model', '可旋转模型', 'cube', 'outline') + B('filter:built', '逐步讲解', 'layers', 'outline') + B('filter:guide', '参考讲义', 'book', 'outline')}</div>
 ${chapters
   .map(([c], j) => {
     let a = items.filter((o) => o.ch === j + 1)
     return `<button class="listlink" data-go="chapter:${j + 1}"><span class="num">${String(j + 1).padStart(2, '0')}</span><div class="full">${c}<progress max="${a.length}" value="${known(a)}"></progress></div><small>${known(a)} / ${a.length}</small>${ic('right')}</button>`
   })
   .join('')}
 <h3>模考记录</h3>${db.history.map((m, i) => B('history:' + i, new Date(m.start).toLocaleDateString() + '　' + esc(m.name) + '　' + (m.score == null ? '未自评' : m.score + ' 分'), 'timer', 'listlink')).join('') || '<small>交卷后可按题复盘与自评。</small>'}
 <h3>本地记录</h3><p>记录保存在此浏览器与访问地址下。更换设备、清除网站数据前请导出。导入会先请求确认。</p><div class="library">${B('export', '导出记录', 'file', 'primary') + B('import', '导入备份', 'file', 'outline') + B('printWrong', '打印错题', 'print', 'outline')}</div>`,
  )
}
function paperList(k = 'a') {
  let p = paper(k)
  popup(
    '往年试卷 · 4 组 30 题',
    `<div class="library">${papers.map((v) => B('papers:' + v.id, v.name, '', v.id === k ? 'on' : 'outline')).join('')}</div><div class="form"><p>${p.note}</p>${p.id === 'd' ? '<div class="flex wrap">' + [1, 2, 3, 4].map((n) => file('ref/paper-d-' + n + '.png', '题图 ' + n)).join('') + '</div>' : file('ref/paper-' + p.id + '.pdf', '查看完整原卷 PDF')}</div>${questions
      .filter((v) => v.paper === k)
      .map(
        (v) =>
          `<button class="listlink" data-go="exam:${v.id}"><span class="numbers">${v.no}</span><div class="full"><b>${v.title}</b><small>${v.points} 分　·　${v.images.length} 张题图</small></div>${ic('right')}</button>`,
      )
      .join(
        '',
      )}${p.hasAnswers ? '<small>含解答的卷图仅用于订正，未纳入盲练。</small>' : B('start:' + k, '用本卷模考', 'timer', 'primary full')}<h3>关联度怎么读</h3>${[5, 4, 3, 2, 1].map((n) => `<div class="row">${stars(n)}<div>${meaning[n]}</div><small>${items.filter((a) => a.stars === n).length} 项</small></div>`).join('')}<p class="minor">按每个作业图项最高关联计。没有把重复照片或多条关联当作额外试题，也不代表命题概率。</p>`,
  )
}
function mockDialog() {
  popup(
    '95 分钟模拟考试',
    `<p>100 分，建议准备铅笔和纸张。开考后隐藏解题与作业答案。交卷后可按原图和比对提示自评。计时使用绝对截止时间，刷新不暂停。</p><div class="note"><b>跨卷组题</b><p>沿用两份 A 卷的板块分值。剖视 20 分，投影、齿轮、螺纹和断面共 40 分，拆画与零件读图各 20 分。</p>${B('start:mix', '随机组卷并开始', 'shuffle', 'primary full')}</div>${papers
      .filter((p) => !p.hasAnswers)
      .map((p) => B('start:' + p.id, p.name + ' · 开始', 'timer', 'listlink'))
      .join('')}<small>含解答的卷图不参加组卷。题图缩放不会自动还原试卷的打印比例。</small>`,
  )
}
function start(k) {
  if (mock) return
  const rand = () => (Math.random() < 0.5 ? 'a' : 'b')
  let ids =
    k === 'mix'
      ? [rand() + '1', 2, 3, 4, 5, 6, rand() + '7', rand() + '8']
      : questions.filter((e) => e.paper === k).map((e) => e.id)
  if (k === 'mix') {
    let set = rand()
    ids = ids.map((x, i) => (typeof x === 'number' ? (x === 2 || x === 6 ? rand() : set) + x : x))
    if (new Set(ids.map((s) => s[0])).size === 1) ids[0] = (set === 'a' ? 'b' : 'a') + '1'
  }
  const t = Date.now()
  mock = { name: k === 'mix' ? '跨卷组合练习' : paper(k).name, ids, start: t, end: t + 5700000, done: {} }
  delete db.end
  save()
  showExam(mock.ids[0])
}
function finish() {
  let m = mock
  if (!m) return
  m.submitted = Date.now()
  db.history.unshift(m)
  mock = null
  save()
  go(q.id)
  historyView(0)
}
function historyView(i) {
  const m = db.history[i]
  popup(
    '模考复盘 · ' + esc(m.name),
    `<p>已完成 ${m.ids.filter((k) => m.done[k]).length} / ${m.ids.length}　用时 ${Math.min(95, Math.ceil((m.submitted - m.start) / 60000))} 分钟　${m.score == null ? '待自评' : '自评 ' + m.score + ' 分'}</p><div class="note">按各题分值自评，点题名可查看自己的标记、试卷原题和关联作业。没有官方答案的卷题提供复习提示。</div>${m.ids
      .map((k, j) => {
        let e = exam(k)
        return `<div class="row"><button class="step" style="flex:1" data-go="review:${i},${k}">${j + 1}. ${e.title} ${ic('right')}</button><input class="mockscore" type="number" min="0" max="${e.points}" value="${m.scores?.[j] ?? ''}" aria-label="第${j + 1}题得分"> / ${e.points}</div>`
      })
      .join('')}${B('score:' + i, '保存自评', 'check', 'primary full')}<p class="minor" id="msg"></p>`,
  )
}
function clock() {
  let now = Date.now(),
    target = new Date('2026-12-30T18:30:00+08:00').getTime(),
    d = Math.ceil((target - now) / 86400000)
  $('#examdate').innerHTML = `<b>${d > 0 ? '距考试 ' + d + ' 天' : '考试安排'}</b>12 月 30 日　18:30`
  const remain = (end) => {
    let t = Math.max(0, Math.ceil((end - now) / 1000))
    return [Math.floor(t / 60), t % 60].map((n) => String(n).padStart(2, '0')).join(':')
  }
  if (mock) {
    if ($('#mocktime')) $('#mocktime').textContent = remain(mock.end)
    if (now >= mock.end) finish()
  }
  if (db.end) {
    if ($('#timer')) $('#timer').textContent = remain(db.end)
    if (now >= db.end) {
      delete db.end
      save()
      stage()
      popup(
        '练习时间到',
        '<p>先检查孔口、切线和视图对应，再核对原图。</p>' +
          B('mode:answer', '查看教师答案', 'eye', 'primary full'),
      )
    }
  }
}
function help() {
  popup(
    '使用说明与快捷键',
    `<p>从 17.3 开始。滚轮、双指或 ± 缩放，拖动平移。画笔、直线和圆的笔迹随题存储。先独立作图，再按空格切换教师答案。</p>${[
      ['← / →', '切题'],
      ['空格 / A', '答案与原题'],
      ['1 / 2 / 3 / 4', '原题、立体、步骤、答案'],
      ['[ / ]', '上一步、下一步'],
      ['Z', '放大当前步骤 / 返回'],
      ['P / L / C / V', '画笔、直线、圆、平移'],
      ['⌘Z', '撤销一笔'],
      ['F / R', '收藏、随机抽题'],
      ['0 / Esc', '重置缩放、退出全屏'],
      ['⌘P', '打印题面'],
    ]
      .map(([k, t]) => `<div class="row" style="margin-top:9px"><kbd>${k}</kbd>${t}</div>`)
      .join(
        '',
      )}<div class="form">计数以老师 281 个图项为单位，包含多解、分图、整页和临摹，不代表 281 道独立大题。原题来自教师答案的分层处理，重构练习按已知图样复原。需要 1∶1 精确取尺时以纸本尺寸为准。</div>${file('a/fm.jpg', '老师习题集封面') + file('ref/s0.pdf', '课件 · 绪论') + file('ref/text.pdf', '机械制图教材 · 第 7 版')}${B('stats', '导入导出学习记录', 'bars', 'link full')}`,
  )
}

let review = null
async function printPages(a) {
  if (!a.length) {
    popup('打印练习', '<p>当前没有可打印的题目。</p>')
    return
  }
  if (a.some((x) => x.hasAnswers)) {
    popup('此图含答案', '<p>这组题图含有作答痕迹，已排除在无答案打印之外。</p>')
    return
  }
  $('#dlg').close()
  const images = a.flatMap((i) => i.images || [i.question]),
    resolved = new Map()
  try {
    for (let i = 0; i < images.length; i += 5) {
      await Promise.all(images.slice(i, i + 5).map(async (k) => resolved.set(k, await resolveURL(k))))
    }
  } catch {
    toast('图纸未加载完成，请稍后重试')
    return
  }
  $('#print').innerHTML = a
    .map((i) =>
      (i.images || [i.question])
        .map(
          (src, j) =>
            `<section class="printpage"><h2>${i.paper ? paper(i.paper).name + ' · 第 ' + i.no + ' 题' : i.id + ' · ' + types[i.type]} ${j ? '附图' : ''}</h2><p>${esc(i.task || "")}</p><div class="printDrawing"><img src="${resolved.get(src)}">${renderGiven(i.plan)}</div><small>同济 · 机械制图（卓）　按尺寸数值作图，页面缩放不保证比例。</small></section>`,
        )
        .join(''),
    )
    .join('')
  try {
    await Promise.all($$('#print img').map((im) => im.decode()))
    window.print()
  } catch {
    toast('请等待图片载入后重试')
  }
}
function changeState(n) {
  update({ s: n })
  catalog()
  foot()
  toast(tags[n])
}
function stepTo(n, slideMode = false) {
  if (slideMode ? !q.guide : !q.plan) return
  tab = 'learn'
  helpers = true
  const max = slideMode ? q.guide.slides.length : q.steps.length
  if (n >= max) return setmode('answer')
  if (slideMode) slide = Math.max(n, 0)
  else step = Math.max(n, 0)
  let target = slideMode ? 'guide' : 'steps'
  if (mode !== target) setmode(target)
  else {
    coach()
    stage()
  }
  if (innerWidth <= 920) document.body.classList.remove('coachopen')
}
function action(a, k, el) {
  if (!currentInk && ['draw', 'undo', 'clear', 'erase', 'plus', 'minus', 'fit'].includes(a)) return

  if (a === 'close') {
    $('#dlg').close()
    return
  }
  if (a !== 'score' && a !== 'beginTimer') $('#dlg').close()
  if (
    mock &&
    [
      'q',
      'tab',
      'mode',
      'mock',
      'filter',
      'return',
      'route',
      'stats',
      'help',
      'papers',
      'random',
      'home',
      'timer',
      'import',
      'export',
      'chapter',
      'step',
      'group',
    ].includes(a)
  ) {
    toast('正在模考，交卷后可继续学习。')
    return
  }
  switch (a) {
    case 'nav':
      document.body.classList.remove('coachopen')
      document.body.classList.toggle('navopen')
      break
    case 'panel':
      document.body.classList.remove('navopen')
      document.body.classList.toggle('coachopen')
      break
    case 'home':
      reset()
      go(q.id)
      break
    case 'q':
      go(k)
      break
    case 'ch':
      open = open === +k ? 0 : +k
      catalog()
      break
    case 'chapters':
      popup(
        '按讲次浏览',
        chapters
          .map(([title], j) =>
            B(
              'chapter:' + (j + 1),
              String(j + 1).padStart(2, '0') +
                '　' +
                title +
                '　·　' +
                items.filter((i) => i.ch === j + 1).length +
                ' 项',
              'right',
              'listlink',
            ),
          )
          .join(''),
      )
      break
    case 'chapter':
      reset()
      go(items.find((i) => i.ch === +k).id)
      break
    case 'helpers':
      helpers = !helpers
      stage()
      break
    case 'showcut':
      if (mode === 'steps' && q.plan && viewer?.models[q.id]) {
        lessonCut = q.plan.frames[step].cut
        setmode('model')
      }
      break
    case 'mode':
      if (k === 'steps' && mode === 'guide' && el?.closest('#modes')) return
      document.body.classList.remove('coachopen')
      setmode(k)
      break
    case 'tab':
      tab = k
      coach()
      break
    case 'step':
      stepTo(+k)
      break
    case 'slide':
      stepTo(+k, true)
      break
    case 'fav':
      update({ fav: !rec(q.id).fav })
      head()
      catalog()
      toast(rec(q.id).fav ? '已收藏' : '取消收藏')
      break
    case 'wrong':
      changeState(state(q.id) === 3 ? 1 : 3)
      break
    case 'master':
      changeState(state(q.id) === 2 ? 1 : 2)
      break
    case 'filter':
      group = null
      filter = filter === k ? '' : k
      search = ''
      sort = filter === 'hot' ? 'stars' : 'ch'
      filters()
      catalog()
      if (results().length && (!results().includes(q) || activeExam)) go(results()[0].id)
      else if (!results().length && innerWidth <= 1100) document.body.classList.add('navopen')
      break
    case 'reset':
      reset()
      break
    case 'next':
    case 'prev':
      jump(a === 'next' ? 1 : -1)
      break
    case 'random': {
      let pool = results().filter((i) => i !== q)
      if (!pool.length) return toast('当前列表中没有其他题目')
      go(pool[Math.floor(Math.random() * pool.length)].id)
      break
    }
    case 'stats':
      stats()
      break
    case 'route':
      showRoute()
      break
    case 'group':
      reset()
      group = k === 'all' ? route.flatMap((r) => r[2].split(' ')) : route[+k][2].split(' ')
      go(group.find((id) => state(id) !== 2) || group[0])
      toast('速通路线 · ' + group.length + ' 项')
      break
    case 'papers':
      paperList(k || activeExam?.paper || 'a')
      break
    case 'exam':
      review = null
      showExam(k)
      break
    case 'return':
      review = null
      go(q.id)
      break
    case 'mock':
      mockDialog()
      break
    case 'start':
      start(k)
      break
    case 'done':
      mock.done[activeExam.id] = !mock.done[activeExam.id]
      save()
      catalog()
      coach()
      foot()
      break
    case 'finish':
      popup(
        '确认交卷',
        `<p>已标记完成 ${mock.ids.filter((v) => mock.done[v]).length} / ${mock.ids.length} 题，交卷后计时结束，笔迹保留。</p>${B('submit', '交卷并复盘', 'check', 'primary full') + B('close', '继续作答', '', 'full')}`,
      )
      break
    case 'submit':
      finish()
      break
    case 'history':
      historyView(+k)
      break
    case 'review': {
      let [n, v] = k.split(',')
      review = db.history[n]
      showExam(v)
      break
    }
    case 'score': {
      let m = db.history[+k],
        scores = $$('.mockscore')
      if (scores.some((i) => i.value === '' || !i.checkValidity())) {
        $('#msg').textContent = '请逐题填写 0 到本题满分之间的整数。'
        return
      }
      m.scores = scores.map((i) => +i.value)
      m.score = m.scores.reduce((a, b) => a + b, 0)
      save()
      historyView(+k)
      break
    }
    case 'image':
      idx = +k
      stage()
      break
    case 'warning':
      popup('原图核对提示', `<p>${q.warning}</p>`)
      break
    case 'extra':
      idx = 1 - idx
      stage()
      break
    case 'help':
      help()
      break
    case 'timer':
      popup(
        '单题限时练习',
        `<p>为本题设定时长，切换视图仍会计时。</p><div class="library">${[5, 10, 15, 20].map((n) => B('limit:' + n, n + ' 分钟', '', 'outline')).join('')}</div><div class="row"><input id="minutes" type="number" min="1" max="180" placeholder="自定分钟" aria-label="自定分钟">${B('beginTimer', '开始', 'timer', 'primary')}</div>`,
      )
      break
    case 'beginTimer':
      k = $('#minutes').value
      if (!k || !$('#minutes').checkValidity()) return $('#minutes').focus()
      $('#dlg').close()
    case 'limit':
      db.end = Date.now() + 60000 * Number(k)
      save()
      if (mode === 'q' && !blank) {
        stage()
        clock()
      } else setmode('q')
      break
    case 'stopTimer':
      delete db.end
      save()
      stage()
      break
    case 'blank':
      blank = !blank
      draw = blank ? 'line' : 'move'
      stage()
      break
    case 'draw':
      draw = k
      tools()
      break
    case 'retry':
      stage()
      break
    case 'plus':
      mag(zoom * 1.25)
      break
    case 'minus':
      mag(zoom / 1.25)
      break
    case 'fit':
      if (currentInk) {
        fit()
        tools()
      } else $('#sheetModel [data-mx=fit]')?.click()
      break
    case 'detail':
      detailZoom()
      break
    case 'undo':
      db.ink[currentInk]?.pop()
      save()
      paint()
      break
    case 'clear':
      if (db.ink[currentInk]?.length)
        popup('清除本图笔迹？', B('erase', '确认清除', '', 'primary') + B('close', '取消'))
      break
    case 'erase':
      delete db.ink[currentInk]
      save()
      paint()
      break
    case 'toggleInk':
      showInk = !showInk
      stage()
      break
    case 'full':
      document.body.classList.toggle('focus')
      transform(true)
      break
    case 'print':
      if (!activeExam && (filter || search || group) && results().length > 1) {
        popup(
          '打印练习',
          B('printOne', '当前题面', 'print', 'outline full') +
            B('printList', '当前列表 · ' + results().length + ' 项', 'list', 'primary full'),
        )
        break
      }
    case 'printOne':
      printPages([activeExam || q])
      break
    case 'printList':
      printPages(results())
      break
    case 'printWrong':
      printPages(items.filter((i) => state(i.id) === 3))
      break
    case 'export': {
      let link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' }))
      link.download = '机械制图-学习记录-' + new Date().toISOString().slice(0, 10) + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
      break
    }
    case 'import':
      $('#import').click()
      break
    case 'apply':
      db = pending
      pending = null
      mock = null
      delete db.mock
      delete db.end
      reset()
      go(db.last || '17.3')
      save()
      toast('已恢复学习记录')
      break
  }
}
let pending = null
$('#import').onchange = async (e) => {
  let f = e.target.files[0]
  if (!f) return
  e.target.value = ''
  try {
    const v = JSON.parse(await f.text())
    if (
      v.v !== 1 ||
      !get(v.last) ||
      !v.rec ||
      !v.ink ||
      !Array.isArray(v.history) ||
      Object.entries(v.rec).some(([k, r]) => !get(k) || ![0, 1, 2, 3].includes(r.s ?? 0)) ||
      Object.values(v.ink).some(
        (a) =>
          !Array.isArray(a) ||
          a.some(
            (s) =>
              !Array.isArray(s) ||
              !['pen', 'line', 'circle'].includes(s[0]) ||
              !/^#[0-9a-f]{6}$/i.test(s[1]) ||
              !s.slice(2).every(Number.isFinite),
          ),
      ) ||
      v.history.some(
        (m) =>
          !m.done ||
          !m.ids.every((k) => !!exam(k)) ||
          !(m.score == null || Number.isFinite(m.score)) ||
          !(m.scores == null || m.scores.every(Number.isFinite)),
      )
    )
      throw Error()
    pending = v
    popup(
      '恢复本地备份',
      `<p>备份含 ${Object.keys(v.rec).length} 条学习记录，${v.history.length} 次模考。导入后替换本浏览器现有记录。未交卷的计时不恢复。</p>${B('apply', '确认替换', '', 'primary') + B('close', '取消')}`,
    )
  } catch {
    popup('无法导入', '请选择本题库导出的有效 JSON 备份。现有记录已保留。')
  }
}
document.onclick = (e) => {
  const reference = e.target.closest('[data-doc]')
  if (reference && !privateBuild) {
    e.preventDefault()
    openDocument(reference.dataset.doc)
    return
  }
  let t = e.target.closest('[data-go]')
  if (!t) {
    if (e.target === $('#dlg') && !e.target.firstElementChild?.contains(e.target)) {
      let r = e.target.getBoundingClientRect()
      if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
        e.target.close()
    } else if (e.target.closest('#center')) hidePanel()
    return
  }
  const [a, k] = t.dataset.go.split(':')
  action(a, k, t)
}
document.oninput = (e) => {
  const t = e.target
  if (t.id === 'search') {
    search = t.value
    catalog()
  } else if (t.id === 'note') update({ note: t.value })
}
document.addEventListener('change', (e) => {
  let t = e.target
  if (t.id === 'sort') {
    sort = t.value
    catalog()
  }
  if (t.id === 'stepIndex') stepTo(+t.value)
  if (t.id === 'state') changeState(+t.value)
  if (t.id === 'inkcolor') color = t.value
})
document.onkeydown = (e) => {
  if (e.target.id === 'search' && !e.isComposing) {
    if (e.key === 'Enter' && results().length === 1) {
      e.preventDefault()
      go(results()[0].id)
    }
    if (e.key === 'Escape') reset()
    return
  }
  if ($('#dlg').open || e.target.closest('input,select,textarea,[contenteditable]')) return
  if (e.key === 'Escape') {
    hidePanel()
    document.body.classList.remove('focus')
    return
  }
  if (e.altKey) return
  const k = e.key.toLowerCase()
  if ((e.ctrlKey || e.metaKey) && !['p', 'z'].includes(k)) return
  let a =
    e.ctrlKey || e.metaKey
      ? k === 'p'
        ? 'print'
        : 'undo'
      : {
          arrowleft: 'prev',
          arrowright: 'next',
          '+': 'plus',
          '=': 'plus',
          '-': 'minus',
          0: 'fit',
          z: 'detail',
          1: 'mode:q',
          2: 'mode:book',
          3: mode === 'guide' ? 'mode:guide' : 'mode:steps',
          4: 'mode:answer',
          a: 'mode:' + (mode === 'answer' ? 'q' : 'answer'),
          ' ': 'mode:' + (mode === 'answer' ? 'q' : 'answer'),
          p: 'draw:pen',
          v: 'draw:move',
          l: 'draw:line',
          c: 'draw:circle',
          f: 'fav',
          r: 'random',
          f11: 'full',
          '?': 'help',
        }[k]
  if (['[', ']'].includes(k) && !activeExam) {
    e.preventDefault()
    stepTo((mode === 'guide' ? slide : step) + (k === '[' ? -1 : 1), mode === 'guide')
    return
  }
  if (a) {
    e.preventDefault()
    if (activeExam && /^(mode|step|fav|random)/.test(a)) return
    action(...a.split(':'))
  }
}
$$('[data-i]').forEach((b) => b.insertAdjacentHTML('afterbegin', ic(b.dataset.i)))
if (mock) {
  activeExam = exam(mock.ids[0])
  tab = 'links'
  mode = 'exam'
}
function fromLink(){
 if(mock)return false
 const address=new URLSearchParams(location.hash.slice(1))
 const item=get(address.get('q'))
 if(!item)return false
 q=item;activeExam=null;open=q.ch;step=slide=idx=0;tab='learn';mode='q';blank=false
 sort='ch';filter=search='';group=null;lessonCut=null;returnToStep=false;helpers=true
 const n=Number(address.get('step'))
 if(q.plan&&Number.isInteger(n)&&n>=1&&n<=q.steps.length){step=n-1;mode='steps'}
 else if(address.get('view')==='model'&&viewer?.models[q.id])mode='model'
 else if(address.get('view')==='answer')mode='answer'
 hidePanel()
 return true
}
window.addEventListener('hashchange',()=>{if(fromLink())render(true)})
setInterval(clock,1000)
fromLink()
render(true)
