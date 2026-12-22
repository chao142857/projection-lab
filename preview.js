import * as T from './three/three.module.min.js'
import { OrbitControls } from './three/OrbitControls.js'
const V = (...v) => new T.Vector3(...v)
const views = [
  [0.86, 0.67, 1.24],
  [0, 0, 1],
  [0, 1, 0],
  [-1, 0, 0],
]
export function showPart(host) {
  const surface = host.querySelector('svg')
  const scene = new T.Scene()
  const cam = new T.OrthographicCamera(-100, 100, 100, -100, 1, 1200)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: false })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  host.prepend(renderer.domElement)
  const controls = new OrbitControls(cam, renderer.domElement)
  controls.enablePan = controls.enableZoom = false
  controls.target.set(0, 34, 0)
  const solid = new T.Group()
  scene.add(solid)
  const outline = new T.LineBasicMaterial({ color: 0x1a408e })
  const blue = new T.MeshStandardMaterial({
    color: 0x95b7fb,
    roughness: 0.6,
    metalness: 0.13,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const pale = blue.clone()
  pale.color.set(0xb9d2ff)
  const band = blue.clone()
  band.color.set(0x668fea)
  function add(g, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new T.Mesh(g, mat)
    m.rotation.set(rx, ry, rz)
    m.position.set(x, y, z)
    const edges = new T.EdgesGeometry(g, 16)
    if (!solid.children.length) {
      const v = edges.getAttribute('position').array,
        filtered = []
      for (let i = 0; i < v.length; i += 6) {
        if (Math.abs(v[i + 1]) < 28 && Math.abs(v[i + 4]) < 28 && Math.abs(v[i] - v[i + 3]) > 48) continue
        filtered.push(...v.slice(i, i + 6))
      }
      edges.setAttribute('position', new T.Float32BufferAttribute(filtered, 3))
    }
    m.add(new T.LineSegments(edges, outline))
    solid.add(m)
  }
  function hole(s, x, y, r) {
    const h = new T.Path()
    h.absarc(x, y, r, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  const plate = new T.Shape()
  plate
    .moveTo(-51, -33)
    .lineTo(51, -33)
    .quadraticCurveTo(62, -33, 62, -22)
    .lineTo(62, 22)
    .quadraticCurveTo(62, 33, 51, 33)
    .lineTo(-51, 33)
    .quadraticCurveTo(-62, 33, -62, 22)
    .lineTo(-62, -22)
    .quadraticCurveTo(-62, -33, -51, -33)
  for (let x of [-47, 47]) for (let z of [-19, 19]) hole(plate, x, z, 6)
  const extrude = (s, depth) => new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 64 })
  add(extrude(plate, 12), blue, 0, 0, 0, -Math.PI / 2)
  const arch = new T.Shape()
  arch.moveTo(29, 0).lineTo(29, 35).absarc(0, 35, 29, 0, Math.PI, false).lineTo(-29, 0).closePath()
  hole(arch, 0, 35, 16)
  add(extrude(arch, 26), pale, 0, 12, -13)
  const ring = new T.Shape()
  ring.absarc(0, 0, 24, 0, Math.PI * 2, false)
  hole(ring, 0, 0, 16)
  add(extrude(ring, 7), blue, 0, 47, 13)
  add(extrude(ring, 7), blue, 0, 47, -20)
  const rib = new T.Shape()
  rib.moveTo(0, 0).lineTo(0, 26).lineTo(-18, 0).closePath()
  for (let sign of [-1, 1]) {
    add(extrude(rib, 8), band, sign * 29, 12, sign * 4, 0, sign > 0 ? Math.PI : 0)
  }
  scene.add(new T.HemisphereLight(0xf8fbff, 0x8bafff, 1.7))
  const sun = new T.DirectionalLight(0xfffefd, 2.1)
  sun.position.set(-7, 13, 9)
  scene.add(sun)
  const rim = new T.DirectionalLight(0x95c6ff, 1.6)
  rim.position.set(3, 10, -7)
  scene.add(rim)
  let active = 0,
    width,
    height
  const project = (v) => {
    let p = V(...v).project(cam)
    return [((p.x + 1) * width) / 2, ((1 - p.y) * height) / 2]
  }
  function dims() {
    const hue = '#4267a6'
    let markup = `<defs><marker id="dim" viewBox="0 0 10 6" refX="9.2" refY="3" markerWidth="9" markerHeight="6" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path fill="${hue}" d="M0 0L10 3 0 6Z"/></marker></defs>`
    function draw(a, b, val, offset) {
      const [x, y] = project(a),
        [X, Y] = project(b),
        len = Math.hypot(X - x, Y - y)
      if (len < 8) return
      let dx = (y - Y) / len,
        dy = (X - x) / len,
        angle = (Math.atan2(Y - y, X - x) * 180) / Math.PI
      const u = x + dx * offset,
        v = y + dy * offset,
        U = X + dx * offset,
        Z = Y + dy * offset
      let tx = (u + U) / 2 + dx * Math.sign(offset) * 11,
        ty = (v + Z) / 2 + dy * Math.sign(offset) * 11
      if (Math.abs(angle) > 90) angle += 180
      if (tx < 11 || ty < 10 || tx > width - 11 || ty > height - 10) return
      const ext = offset + Math.sign(offset) * 7
      markup += `<g stroke="${hue}" stroke-width=".95" fill="none"><path d="M${x},${y}l${dx * ext} ${dy * ext}M${X},${Y}l${dx * ext} ${dy * ext}" opacity=".65"/><path d="M${u},${v} L${U},${Z}" marker-start="url(#dim)" marker-end="url(#dim)"/></g><text transform="translate(${tx} ${ty})rotate(${angle})" text-anchor="middle" dy=".34em" font-size="${width > 480 ? 13 : 11}" font-family="ui-monospace,monospace" fill="${hue}">${val}</text>`
    }
    const t = Math.min(36, width * 0.062)
    if (active === 0 || active === 1 || active === 2) draw([-62, 0, 33], [62, 0, 33], '124', t)
    if (active !== 1) draw([62, 0, 33], [62, 0, -33], '66', t)
    if (active === 0 || active === 1) {
      let [x, y] = project([-10, 59, 20])
      let a = width * 0.16,
        b = height * 0.2
      markup += `<path d="M${x},${y} L${a + 46},${b} H${a - 3}" stroke="${hue}" fill="none" marker-start="url(#dim)"/><text x="${a}" y="${b - 7}" fill="${hue}" font-size="13" font-family="ui-monospace,monospace">Ø 32</text>`
      let [x1, y1] = project([0, 47, -60]),
        [x2, y2] = project([0, 47, 72])
      markup += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#2455af" stroke-dasharray="17 5 3 5" fill="none" opacity=".7"/>`
    }
    if (active === 2) draw([-47, 12, -19], [47, 12, -19], '94', -t * 1.45)
    if (active === 3) draw([0, 0, 33], [0, 76, 33], '76', t)
    surface.innerHTML = active < 0 ? '' : markup
  }
  function paint() {
    if (!width) return
    renderer.render(scene, cam)
    dims()
  }
  function setView(i) {
    active = i
    cam.up.set(0, i === 2 ? 0 : 1, i === 2 ? -1 : 0)
    cam.position.copy(
      V(...views[i])
        .normalize()
        .multiplyScalar(330)
        .add(controls.target),
    )
    cam.lookAt(controls.target)
    controls.update()
    host.parentNode.parentNode.querySelectorAll('[data-view]').forEach((b) => {
      b.classList.toggle('selected', +b.dataset.view === active)
      b.setAttribute('aria-pressed', String(+b.dataset.view === active))
    })
    paint()
  }
  host.parentNode.parentNode
    .querySelectorAll('[data-view]')
    .forEach((b) => (b.onclick = () => setView(+b.dataset.view)))
  const obs = new ResizeObserver(() => {
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    const k = Math.min(width / 197, height / 159)
    cam.left = -width / (2 * k)
    cam.right = -cam.left
    cam.top = height / (2 * k)
    cam.bottom = -cam.top
    cam.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    surface.setAttribute('viewBox', `0 0 ${width} ${height}`)
    paint()
  })
  obs.observe(host)
  controls.addEventListener('start', () => {
    active = -1
    host.parentNode.parentNode
      .querySelectorAll('[data-view]')
      .forEach((b) => b.classList.remove('selected'))
  })
  controls.addEventListener('change', paint)
  setView(0)
  return () => {
    obs.disconnect()
    controls.dispose()
    scene.traverse((c) => {
      c.geometry?.dispose()
      c.material?.dispose()
    })
    renderer.dispose()
    renderer.forceContextLoss()
  }
}
