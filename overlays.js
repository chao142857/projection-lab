// Build a cumulative construction from geometry only. No raster answer is read here.
// Drawing coordinates always stay in the coordinate system of the exercise.
const safe = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const validPath = /^[MLHVCSQTAZ0-9eE.,+\-\s]+$/i
const numeric = (v) => {
  if (!Number.isFinite(Number(v))) throw new Error('Invalid coordinate')
  return Number(v)
}

// Item-specific corrections to the exercise sheet only. They never touch a teacher original.
export function renderGiven(plan) {
  if (!plan?.given) return ''
  const { space = plan.space, ...details } = plan.given
  return renderConstruction({ space, density: plan.density, frames: [{ ...details, end: true }] }, 0, false)
    .replace(/<defs>[\s\S]*?<\/defs>/, '')
    .replace('data-construction="1"', 'data-given=""')
}

export function renderConstruction(plan, index, guides = true) {
  const {
    frames,
    space: [w, h],
  } = plan
  const u = Math.max(w, h) / (plan.density || 525)
  const path = (d, color, width, dash = '', fill = 'none', role = '') => {
    if (!d) return ''
    if (!validPath.test(d)) throw new Error('Invalid drawing path')
    const dots = dash
      ? ` stroke-dasharray="${dash
          .split(' ')
          .map((v) => v * u)
          .join(' ')}"`
      : ''
    return `<path d="${d}" stroke="${color}" stroke-width="${width * u}"${dots} fill="${fill}" fill-rule="evenodd" data-line="${role}"/>`
  }
  const text = (arr = [], color, sz, outline = false) =>
    arr
      .map(([x, y, value, s = sz, angle = 0]) => {
        const halo = outline ? `paint-order="stroke" stroke="#fff" stroke-width="${u * 3}"` : ''
        return `<text x="${numeric(x)}" y="${numeric(y)}" fill="${color}" font-size="${numeric(s) * u}" style="white-space:pre" text-anchor="middle" transform="rotate(${numeric(angle)} ${x} ${y})" ${halo}>${safe(value)}</text>`
      })
      .join('')
  const dot = (pts = []) =>
    pts
      .map(
        ([x, y, r = 2.65]) =>
          `<circle cx="${numeric(x)}" cy="${numeric(y)}" r="${numeric(r) * u}" fill="#1561d3" stroke="white" stroke-width="${u * 0.66}"/>`,
      )
      .join('')
  const accent = '#cf351e',
    base = '#173a67',
    blue = '#1772d9'
  const spacing = u * (plan.spacing || 14)
  const hatch = (name, hand) =>
    `<pattern id="${name}" width="${spacing}" height="${spacing}" patternUnits="userSpaceOnUse" patternTransform="scale(1 ${hand})"><path d="M0 ${spacing}L${spacing} 0 M${-spacing} ${spacing}L0 0 M${spacing} ${spacing}L${2 * spacing} 0" stroke="${base}" stroke-width="${0.79 * u}" stroke-linecap="square"/></pattern>`
  const head = `<svg data-construction="${index + 1}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
 <defs>${hatch('material', 1)}${hatch('neighbor', -1)}${hatch('newMaterial',1).replaceAll(base,accent)}</defs>`
  const drafts = (plan.drafts || [])
    .filter(({ from, to }) => from <= index + 1 && to >= index + 1)
    .map(({ d }) => path(d, '#64829d', 0.76, '', 'none', 'pencil'))
    .join('')
  const act = frames[index],
    show = guides && !act.end
  const aux = show
    ? `<g data-guides>${path(act.aux, blue, 0.83, '5 3', 'none', 'guide')}${path(act.line, blue, 0.88, '', 'none', 'guide')}</g>`
    : ''
  const retained = new Map()
  const paint = (s, i) => {
    const current = i === index && !act.end
    const color = current ? accent : base
    return `<g data-feature="${i + 1}" data-active="${current}">
   ${path(s.patch, 'none', 0, '', '#fff', 'paper')}
   ${path(s.hatch, 'none', 0, '', current?'url(#newMaterial)':'url(#material)', 'material')}
   ${path(s.reverseHatch, 'none', 0, '', 'url(#neighbor)', 'neighbor')}
   ${path(s.axis, '#546881', 0.72, '13 3 1 3', 'none', 'axis')}
   ${path(s.thin, color, 0.79, '', 'none', 'fine')}
   ${path(s.double, color, 0.75, '12 3 1 3 1 3', 'none', 'double')}
   ${path(s.hidden, color, 1.04, '6 3', 'none', 'hidden')}
   ${path(s.ink, color, plan.width || 1.85, '', 'none', 'contour')}
   ${path(s.fill, 'none', 0, '', color, 'filled')}
   ${path(s.cutline, color, 2.35, '', 'none', 'cut')}
   ${text(s.text, color, 11.5)}
  </g>`
  }
  if (plan.board) retained.set(-1, paint(plan.board, -1))
  for (let i = 0; i <= index; i++) {
    const s = frames[i]
    if (s.clear === true) retained.clear()
    else for (const j of s.clear || []) retained.delete(j - 1)
    retained.set(i, paint(s, i))
  }
  const focus = show
    ? `<g data-guides>${path(act.hi, '#1284c4', 2.25, '', 'none', 'focus')}${dot(act.points)}${text(act.labels, '#1258ba', 11.4, true)}</g>`
    : ''
  const baseSheet = plan.blank ? '' : renderGiven(plan)
  return baseSheet + head + drafts + aux + [...retained.values()].join('') + focus + '</svg>'
}

// The current feature uses native drawing coordinates. Keep temporary zoom out of the user's view history.
export function featureView(sheet, viewport, width, height) {
  const svg = sheet.querySelector('svg[data-construction]')
  if (!svg) return null
  const area = svg.viewBox.baseVal
  const active = svg.querySelector('[data-active=true]')
  const box = (active?.childElementCount ? active : svg.querySelector('[data-guides]:last-child') || svg).getBBox()
  const w = Math.max(.15, box.width / area.width * 1.24)
  const h = Math.max(.15, box.height / area.height * 1.24)
  const zoom = Math.min(5, (viewport.clientWidth-16)/(w*width), (viewport.clientHeight-16)/(h*height))
  if (!Number.isFinite(zoom) || zoom <= 1.1) return null
  const center = (mid, size, limit) => {
    const max = Math.max(0, .5 - limit / (2 * size * zoom))
    return Math.max(-max, Math.min(max, .5 - mid))
  }
  return {
    zoom,
    x: center((box.x + box.width / 2) / area.width, width, viewport.clientWidth),
    y: center((box.y + box.height / 2) / area.height, height, viewport.clientHeight),
  }
}
