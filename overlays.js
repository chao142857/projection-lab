// Explicit graphic staging for multi-view answer plates. Positions are relative to teacher images.
const order = {
  20.1: [0.53, 0.56, 'ftp'],
  20.2: [0.59, 0.53, 'tfp'],
  20.3: [0.59, 0.568, 'tfp'],
  20.4: [0.59, 0.565, 'tfp'],
  20.5: [0.525, 0.63, 'ftp'],
  20.6: [0.59, 0.555, 'tfp'],
  20.7: [0.58, 0.55, 'ftp'],
  20.8: [0.55, 0.55, 'ftp'],
  21.1: [0.65, 0.606, 'ftp'],
  21.2: [0.633, 0.59, 'ftp'],
  21.3: [0.6, 0.55, 'ptf'],
  21.4: [0.65, 0.61, 'ftp'],
  28.1: [0.518, 0.4, 'tfp'],
  28.2: [0.59, 0.435, 'tfp'],
  28.3: [0.548, 0.445, 'ptf'],
  28.4: [0.51, 0.57, 'pft'],
  28.5: [0.49, 0.56, 'ftp'],
  41.1: [0.999, 0.45, 'tfp'],
  41.2: [0.999, 0.39, 'tfp'],
  42.3: [0.72, 0.53, 'tfp'],
  42.4: [0.53, 0.46, 'ftp'],
}
export const staged = (k) => !!order[k] || /^(44\.3\.|45\.)/.test(k)
export function reveal(q, step) {
  const k = q.id,
    config = order[k],
    last = step === q.steps.length - 1,
    [w, h] = q.size
  let boxes = []
  if (config) {
    const [x, y, s] = config,
      by = { f: [0, 0, x, y], t: [0, y, x, 1 - y], p: [x, 0, 1 - x, y] }
    const amount = step === 1 ? 1 : step === 2 ? 2 : 3
    boxes = s
      .slice(0, amount)
      .split('')
      .map((c) => by[c])
  } else if (k === '44.3.1' || k === '44.3.2') {
    let x = k === '44.3.1' ? 0.69 : 0.5
    boxes = [[x, 0, 1 - x, 1]]
    if (step >= 2) boxes.push([0, 0.31, x, 0.55])
  } else if (k === '44.3.3') {
    boxes = [[0, 0.26, 0.17, 0.54]]
    if (step >= 2) boxes.push([0.17, 0.25, 0.5, 0.55])
  } else if (k === '45.1') {
    boxes = [[0, 0.33, 1, 0.34]]
    if (step >= 2) boxes.push([0, 0, 1, 0.33])
  } else if (k === '45.2') {
    boxes = [[0, 0.24, 0.58, 0.32]]
    if (step >= 2) boxes.push([0, 0, 1, 0.68])
  } else if (k === '45.3') {
    boxes = [[0, 0.065, 1, 0.33]]
    if (step >= 2) boxes.push([0, 0.395, 1, 0.28])
  }
  return `<svg viewBox="0 0 ${w} ${h}"><clipPath id="plate">${(last ? [[0, 0, 1, 1]] : boxes).map(([x, y, a, b]) => `<rect x="${w * x}" y="${h * y}" width="${w * a}" height="${h * b}"/>`).join('')}</clipPath><image href="${q.answer}" clip-path="url(#plate)" width="${w}" height="${h}"/></svg>`
}
export function specific(q, step) {
  let k = q.id,
    l = q.layer
  if (!l || step < 1 || step === q.steps.length - 1) return ''
  const { w, h, r } = l,
    rect = (x, y, a, b) => `<rect x="${x}" y="${y}" width="${a}" height="${b}"/>`
  let clip = '',
    lines = ''
  if (k === '46.1') {
    const cx = 1107,
      cy = 861
    const ring = (r, color, width, dash = '') =>
      `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" fill="none"/>`
    if (step < 3) {
      lines = ring(458, '#c52f33', 6) + ring(436, '#be3e4e', 2, '30 6 3 6') + ring(409, '#257ebd', 2, '7 6')
      if (step === 2) {
        lines += `<path d="M1107 403H220M1107 425H220M1107 452H220M1107 1319H220M1107 1297H220M1107 1270H220" stroke="#2585bf" stroke-width="2" fill="none" stroke-dasharray="11 6"/>`
        clip = rect(255, 350, 195, 987)
      }
    } else clip = rect(0, 0, w, h)
  } else if (k === '40.3') {
    clip = rect(0, 700, 610, 315) + (step === 2 ? rect(720, 700, 530, 315) : '')
    lines = `<path d="M240 246V985M999 246V985M1440 246V985" stroke="#197cb2" stroke-width="2" stroke-dasharray="14 7" fill="none"/>`
  } else if (k === '43.1') {
    clip = rect(0, 0, w * 0.315, h) + (step === 2 ? rect(w * 0.47, 0, w * 0.33, h) : '')
  } else if (k === '43.2') {
    clip = rect(0, 0, 1406, h) + (step === 2 ? rect(1406, 572, 475, 551) : '')
  } else if (k === '43.3') {
    clip = rect(0, 0, w * (step === 1 ? 0.485 : 0.85), h)
  } else if (k === '43.4') {
    clip = rect(0, 0, w, h * 0.51) + (step === 2 ? rect(0, h * 0.51, w * 0.49, h * 0.5) : '')
  } else if (k === '39.2' || k === '36.4') {
    clip = rect(w * 0.38, 0, w * (step === 1 ? 0.14 : 0.31), h)
  } else if (k === '19.6') {
    let x1 = 1091,
      x2 = 1418
    clip = rect(x1 - 10, 189, 350, 46) + rect(x1 - 6, 221, 15, 420) + rect(x2 - 6, 221, 15, 420)
    if (step === 2) clip += rect(1150, 220, 149, 402) + rect(1080, 315, 354, 199)
    lines = `<path d="M475 222H1450M475 328H1450M475 509H1450M475 581H1450" stroke="#227fbd" stroke-width="2" stroke-dasharray="13 6"/>`
  } else return ''
  return `<svg viewBox="0 0 ${w} ${h}">${lines}<clipPath id="redzone">${clip}</clipPath><image href="${r}" width="${w}" height="${h}" clip-path="url(#redzone)"/></svg>`
}
