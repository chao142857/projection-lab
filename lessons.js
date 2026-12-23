// The original catalog and full handouts remain intact. Only the reading view is normalized.
const sheetEnd = { 0: 603, 1: 582, 3: 611, 4: 611, 5: 613, 6: 616, 7: 624, 8: 624, 9: 624, 10: 624 }
const clean = (txt) =>
  txt
    .replace(/按你照片中/g, '按题图中')
    .replace(/你画的/g, '')
    .replace(/照片/g, '题图')
    .replace(/只告诉我们/g, '只给出')
    .replace(/让我们从/g, '从')
    .replace(/([\u3400-\u9fff]) +(?=[\u3400-\u9fff，。；])/g, '$1')
    .replace(/；/g, '。')
    .trim()
function measured(index, body) {
  // This reference is a three-page dimensioning sheet, not a progressive projection.
  const content = body.replace(/^.+? A B C A /, 'A ')
  return [
    ['辨认三个定位角', 0.119, 0.57, content.split('题图里的')[0].split('照片里的')[0]],
    ['按基准逐段取尺', 0.12, 0.617, body.slice(body.lastIndexOf('主视图左侧台')).split('左视图的线长')[0]],
    ['复核三视图', 0.19, 0.63, body.split('50 mm ').at(-1)],
  ][index]
}
export function guideFor(raw) {
  if (!raw) return null
  const group = Number(raw.file.match(/g(\d+)/)[1])
  const slides = []
  for (const [offset, [image, label, content]] of raw.slides.entries()) {
    let top = 0.105,
      bottom = (sheetEnd[group] - 6) / 841.89,
      title,
      parts
    if (group === 2) {
      let text
      ;[title, top, bottom, text] = measured(offset, content)
      parts = [['作图', clean(text)]]
    } else {
      const match = label.match(/步骤\s*\d+\s*\/\s*\d+\s*(.*)/)
      if (!match || !content.includes('为什么')) continue
      title = clean(match[1].split('p19.6')[0])
      const [draw, rest] = content.split('为什么')
      const [why, check] = rest.split('自查')
      parts = [
        ['作图', clean(draw)],
        ['依据', clean(why)],
        ['自查', clean(check)],
      ]
    }
    slides.push({ image, title, parts, top, bottom, page: raw.start + offset })
  }
  return slides.length ? { ...raw, slides } : null
}
export function normalized(source, constructions = {}) {
  const items = source.items.map((q) => {
    const plan = constructions[q.id]
    return {
      ...q,
      plan,
      book:plan?.bookNote?{...q.book,note:plan.bookNote}:q.book,
      guide: guideFor(q.guide),
      title: plan?.title || q.title,
      trap: plan?.trap || q.trap,
      task: plan?.task || q.task.replace('按照片尺寸', '按题图尺寸'),
      warning: [q.warning, plan?.notice].filter(Boolean).join(' '),
      steps: plan ? plan.frames.map((f) => [f.title, f.action]) : [],
      links: q.links.map((l) => ({
        ...l,
        diff: l.diff.replace(/截图|照片/g, '卷题'),
        extra: l.extra.replace(/截图|照片/g, '卷题'),
      })),
    }
  })
  const tidy = (s) =>
    s
      .replace(/截图卷/g, '试卷')
      .replace(/用户提供的四张截图/g, '四幅试卷图')
      .replace(/截图|照片/g, '卷图')
  const exams = {
    ...source.exams,
    papers: source.exams.papers.map((p) => ({
      ...p,
      name: tidy(p.name),
      source: tidy(p.source),
      note: tidy(p.note),
    })),
    questions: source.exams.questions.map((e) => ({
      ...e,
      tips: tidy(e.tips),
      sourcePage: tidy(e.sourcePage),
    })),
    links: items.flatMap((q) => q.links),
  }
  return { ...source, items, exams }
}
export function guideCrop(s, W, H) {
  const x = Math.floor(0.045 * W),
    y = Math.floor(s.top * H)
  return { x, y, w: W - 2 * x, h: Math.ceil(s.bottom * H) - y }
}
