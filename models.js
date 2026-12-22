// All model assets are local. See source/models/build.py for solid construction.
import * as T from './three/three.module.min.js'
import { OrbitControls } from './three/OrbitControls.js'
import { library } from './main.js'
import { resource } from './library.js'
const spec = library.models

const note = '按投影与题图比例重建，只用于理解结构，不可量取加工尺寸。'
export const models = Object.fromEntries(Object.entries(spec).map(([id, d]) => [id, d.tip + ' ' + note]))

const css = `
.mx-root{position:absolute;inset:0;display:flex;flex-direction:column;min-height:0;background:#fff;color:#1e3356;container-type:size;isolation:isolate;overflow:hidden;cursor:default;font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
.mx-row{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;align-items:center;padding:8px 10px 0}
.mx-group{display:inline-flex;gap:2px;padding:3px;border:1px solid #d7e4e4;border-radius:10px;background:#fff;align-items:center;flex-wrap:wrap;justify-content:center}
.mx-root button,.mx-root select{min-height:31px;display:inline-flex;align-items:center;justify-content:center;gap:4px;border:0;line-height:1.35;border-radius:7px;color:#38595f;padding:6px 10px;background:#fff;font-size:13px;cursor:pointer;white-space:nowrap;font-family:inherit}
.mx-root button:hover,.mx-root select:hover{background:#eef5f5}
.mx-root button[aria-pressed=true]{color:#224dc6;background:#e2ebff;font-weight:600}
.mx-root button[data-mx=cut][aria-pressed=true]{color:#a34c13;background:#fff0df}
.mx-root svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linejoin:round;stroke-linecap:round}
.mx-cut{background:#f8faf9;border-radius:9px;margin:7px 12px 0;padding:5px 8px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center}
.mx-cut[hidden],.mx-root [hidden]{display:none!important}
.mx-cut input{min-width:52px;flex:1;accent-color:#c36a25;padding:0;cursor:pointer;height:24px;background:none;border:0}
.mx-cut output{font:12px ui-monospace,monospace;color:#90522e;min-width:31px}
.mx-cut button{font-size:12px;padding:5px 8px}
.mx-cut select{background:white;color:#274951;font-size:12px;border:1px solid #e1e9e8}
.mx-body{position:relative;flex:1;min-height:0;overflow:hidden;user-select:none;margin:4px;touch-action:none}
.mx-body canvas{position:absolute;inset:0;display:block;width:100%;height:100%;outline:none;touch-action:none;cursor:grab}
.mx-body canvas:active{cursor:grabbing}
.mx-state{position:absolute;top:10px;left:13px;display:inline-flex;align-items:center;gap:6px;pointer-events:none;font-size:11px;color:#617e85;border-radius:5px;background:#ffffffcc;padding:2px 4px}
.mx-state:before{content:'';width:6px;height:6px;border-radius:100%;background:#55b798}
.mx-error{padding:16px;max-width:480px;line-height:1.8;margin:auto;text-align:center}
.mx-zooms{position:absolute;bottom:10px;right:10px;display:flex;flex-direction:column;border:1px solid #d9e5e5;border-radius:10px;background:#fff;gap:1px;box-shadow:0 1px 5px #1e335609;padding:2px}
.mx-zooms button{padding:7px;line-height:1.25;background:#ffffffdf;border-radius:7px;min-width:30px}
.mx-caption{font-size:12px;color:#58717a;text-align:left;line-height:1.65;border-top:1px solid #e4edeb;padding:9px 16px 11px;flex:none;background:#fafcfc;max-height:24%;overflow:auto}
.mx-caption strong{color:#175361;font-size:12px;margin-right:8px}
.mx-caption .mx-hint{display:block;color:#657f84;font-size:11px;margin-top:3px}
.mx-root .mx-axes{position:absolute;bottom:2px;left:6px;width:84px;height:84px;pointer-events:none;overflow:visible;font-size:10px}
.mx-root .mx-axes text{stroke:none;font-weight:600}
.mx-loading{position:absolute;inset:0;display:grid;place-items:center;color:#496069}
@container(max-width:540px){.mx-root button{padding:5px 8px;font-size:12px}.mx-row{gap:4px;padding:5px 4px 0}.mx-cut{gap:3px;margin:6px 4px 0}.mx-caption{padding:6px 10px}.mx-group{gap:0;padding:2px}.mx-root .mx-axes{width:66px;height:66px}}
@container(max-width:400px){.mx-root button{padding:5px 6px}.mx-root .mx-row button:not([data-mx=reset]) svg{display:none}.mx-state{top:2px;left:3px}.mx-caption .mx-hint{display:none}}
@container(max-height:385px){.mx-caption,.mx-state{display:none}.mx-row{padding-top:2px}.mx-cut{margin-top:2px;padding:2px}}
`
const ico = {
  iso: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',
  alpha: 'M11 4a8 8 0 1 0 0 16M11 4v16M14 4l3 1m-3 4 5-1m-5 5 6-2m-6 6 5-2m-5 5 3-1',
  cut: 'M6 11V5h12v6m0 5v3H6v-3M2 14h15l5-4H7z',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  fit: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  reverse: 'M4 8h16l-4-4M20 16H4l4 4',
  reset: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
}
const btn = (key, label, icon = key, title = label) =>
  '<button type="button" data-mx="' +
  key +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  (ico[icon] ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + ico[icon] + '"/></svg>' : '') +
  label +
  '</button>'
const axisDefs = [
  ['长', '#bb654c'],
  ['高', '#138071'],
  ['宽', '#4a78b6'],
]
const V = T.Vector3
const viewerCache = new Map()

async function loadMesh(id, source) {
  const cached = viewerCache.get(id)
  if (cached) return cached
  const bytes = await resource('three/mesh/' + id + '.bin', source.signal)
  const [vertices, count, edges, version] = new Uint32Array(bytes, 0, 4)
  if (version !== 1 || (4 + vertices * 6 + count + edges) * 4 !== bytes.byteLength)
    throw new Error('几何文件数据不完整')
  const data = {
    positions: new Float32Array(bytes, 16, vertices * 6),
    tri: new Uint32Array(bytes, 16 + vertices * 24, count),
    edges: new Uint32Array(bytes, 16 + vertices * 24 + count * 4, edges),
  }
  if (viewerCache.size >= 8) viewerCache.delete(viewerCache.keys().next().value)
  viewerCache.set(id, data)
  return data
}
function buildGeometry(data) {
  const geom = new T.BufferGeometry()
  const buffer = new T.InterleavedBuffer(data.positions, 6)
  geom.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0))
  geom.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3))
  geom.setIndex(new T.BufferAttribute(data.tri, 1))
  geom.computeBoundingBox()
  const edges = new T.BufferGeometry()
  edges.setAttribute('position', geom.getAttribute('position'))
  edges.setIndex(new T.BufferAttribute(data.edges, 1))
  const size = geom.boundingBox.getSize(new V()),
    center = geom.boundingBox.getCenter(new V())
  const scale = 2 / Math.max(...size.toArray())
  return { geom, edges, center, scale, dimensions: size.multiplyScalar(scale) }
}

// Keep a single renderer reusable while visiting successive questions on iPad.
let availableRenderer
function borrow() {
  const r =
    availableRenderer ||
    new T.WebGLRenderer({ alpha: true, antialias: true, stencil: true, powerPreference: 'low-power' })
  availableRenderer = null
  r.setClearColor(0xffffff, 0)
  r.autoClear = false
  r.localClippingEnabled = true
  return r
}
function release(r) {
  r.domElement.remove()
  r.renderLists.dispose()
  if (!availableRenderer && !r.getContext().isContextLost()) {
    r.setSize(1, 1, false)
    availableRenderer = r
  } else r.dispose()
}

export function mount(container, id, saved, onChange, onError) {
  const def = spec[id]
  if (!def) return () => {}
  const root = document.createElement('div')
  root.className = 'mx-root'
  const stops = def.cuts || []
  root.innerHTML = `<style>${css}</style>
    <div class="mx-row">
      <div class="mx-group" role="group" aria-label="观察方向">${btn('iso', '轴测')}${btn('front', '主视')}${btn('top', '俯视')}${btn('left', '左视')}</div>
      <div class="mx-group" role="group" aria-label="模型显示">${btn('alpha', '透明')}${btn('cut', '剖切')}${btn('reset', '', 'reset', '重置模型')}</div>
    </div>
    <div class="mx-cut" hidden>
      <select aria-label="切面方向"><option value="z">前后切</option><option value="x">左右切</option><option value="y">上下切</option></select>
      <input type="range" min="0.1" max="99.9" step="0.01" value="50" aria-label="剖切位置">
      <output>50%</output>${btn('reverse', '', 'reverse', '反向保留')}${btn('mid', '居中')}${btn('slice', '仅断面')}
      ${stops.map(([name], i) => btn('stop' + i, name)).join('')}
    </div>
    <div class="mx-body">
      <div class="mx-loading" role="status">正在载入实体…</div>
      <div class="mx-state">正交投影</div>
      <svg class="mx-axes" viewBox="-42 -42 84 84" aria-hidden="true">${axisDefs.map(([name, color]) => '<g><path stroke="' + color + '" stroke-width="1.7"/><text text-anchor="middle" dy=".36em" fill="' + color + '">' + name + '</text></g>').join('')}<circle r="2.5" fill="#294e55" stroke="none"/></svg>
      <div class="mx-zooms">${btn('plus', '', 'plus', '放大模型')}${btn('fit', '', 'fit', '适合窗口')}${btn('minus', '', 'minus', '缩小模型')}</div>
    </div>
    <div class="mx-caption"><strong>${def.title}</strong>${def.tip}<span class="mx-hint">按图估算比例，不能量取实际尺寸。拖动旋转，双指或滚轮缩放，双指拖动平移。</span></div>`
  container.append(root)
  const $ = (s) => root.querySelector(s)
  const body = $('.mx-body')
  let stopped = false
  const controller = new AbortController()
  let cleanup = () => {}
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'dblclick'])
    root.addEventListener(type, (e) => e.stopPropagation(), { passive: true })
  loadMesh(id, controller)
    .then((data) => {
      if (stopped) return
      const renderer = borrow()
      cleanup = () => release(renderer)
      const canvas = renderer.domElement
      canvas.setAttribute('aria-label', def.title + '。拖动旋转、双指或滚轮缩放。')
      body.prepend(canvas)
      $('.mx-loading').hidden = true
      const { geom, edges, scale, center, dimensions } = buildGeometry(data)
      const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.02, 40)
      camera.position.set(0, 0, 6)
      const controls = new OrbitControls(camera, canvas)
      controls.minZoom = 0.35
      controls.maxZoom = 12
      controls.enableDamping = false
      controls.screenSpacePanning = true
      const main = new T.Scene(),
        mask = new T.Scene(),
        closure = new T.Scene()
      const clip = new T.Plane(new V(0, 0, -1), 4)
      const planes = [clip]
      const meshMat = new T.MeshStandardMaterial({
        color: 0x86acfa,
        roughness: 0.66,
        metalness: 0.13,
        side: T.DoubleSide,
        clippingPlanes: planes,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
      const edgeMat = new T.LineBasicMaterial({ color: 0x1c3979, clippingPlanes: planes })
      const mesh = new T.Mesh(geom, meshMat),
        edge = new T.LineSegments(edges, edgeMat)
      const setTransform = (obj) => {
        obj.scale.setScalar(scale)
        obj.position.copy(center).multiplyScalar(-scale)
      }
      setTransform(mesh)
      setTransform(edge)
      main.add(mesh, edge)
      edge.renderOrder = 4
      main.add(new T.HemisphereLight(0xe4f6ff, 0x90a9b8, 1.45))
      const light = (x, y, z, col, i) => {
        const l = new T.DirectionalLight(col, i)
        l.position.set(x, y, z)
        main.add(l)
      }
      light(-4, 8, 5, 0xfff9ee, 2.1)
      light(4, 1, -6, 0xc8eaff, 1.35)
      light(1, -4, 3, 0xdceeed, 0.48)

      // Count clipped front/back boundary crossings in stencil. At any pixel with
      // a non-zero count the plane lies in material. Bores and cavities stay open.
      const maskMat = new T.MeshBasicMaterial({
        depthWrite: false,
        depthTest: false,
        colorWrite: false,
        stencilWrite: true,
        stencilFunc: T.AlwaysStencilFunc,
        clippingPlanes: planes,
      })
      const submats = [T.BackSide, T.FrontSide].map((side, j) => {
        const m = maskMat.clone()
        m.side = side
        m.clippingPlanes = planes
        m.stencilFail =
          m.stencilZFail =
          m.stencilZPass =
            j === 0 ? T.IncrementWrapStencilOp : T.DecrementWrapStencilOp
        const part = new T.Mesh(geom, m)
        setTransform(part)
        mask.add(part)
        return m
      })
      const capGeo = new T.PlaneGeometry(5, 5)
      const capMat = new T.ShaderMaterial({
        vertexShader:
          'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: `varying vec2 q;
      void main(){
        float d=(q.x+q.y)*13.0;
        float w=max(0.001,fwidth(d));
        float v=abs(fract(d+0.5)-0.5);
        float h=1.0-smoothstep(0.0,w*1.45,v);
        gl_FragColor=vec4(mix(vec3(0.99,0.52,0.185),vec3(0.58,0.142,0.04),h),1.0);
        #include <colorspace_fragment>
      }`,
        stencilWrite: true,
        stencilRef: 0,
        stencilFunc: T.NotEqualStencilFunc,
        stencilFail: T.KeepStencilOp,
        stencilZFail: T.KeepStencilOp,
        stencilZPass: T.KeepStencilOp,
        side: T.DoubleSide,
        depthTest: true,
        depthWrite: true,
      })
      const cap = new T.Mesh(capGeo, capMat)
      closure.add(cap)
      let cut = false,
        alpha = false,
        slice = false,
        sign = 1,
        axis = def.axis,
        pct = 50,
        view = 'iso',
        raf = 0,
        framing = 2.7
      const slider = $('.mx-cut input'),
        output = $('output'),
        select = $('select')
      const armed = (k, value) => $('[data-mx="' + k + '"]').setAttribute('aria-pressed', String(value))
      const groups = [...root.querySelectorAll('.mx-axes g')]
      const dirs = { iso: [-1, 0.85, 1.35], front: [0, 0, 1], top: [0, 1, 0.000001], left: [-1, 0, 0] }
      const labels = { iso: '轴测', front: '主视', top: '俯视', left: '左视' }
      function placePlane() {
        const normal = new V()
        normal[axis] = sign * (axis === 'x' ? 1 : -1)
        const place = new V()
        place[axis] = dimensions[axis] * (pct / 100 - 0.5)
        cap.position.copy(place)
        cap.quaternion.setFromUnitVectors(new V(0, 0, 1), normal)
        clip.setFromNormalAndCoplanarPoint(normal, place)
        if (!cut) clip.constant = 8
      }
      function persist() {
        const state = {
          position: camera.position.toArray(),
          target: controls.target.toArray(),
          zoom: camera.zoom,
          view,
          alpha,
          cut,
          slice,
          sign,
          axis,
          pct,
          framing,
          aspect: camera.right / camera.top,
        }
        onChange?.(state)
      }
      function render() {
        persist()
        raf = 0
        if (stopped || body.clientWidth === 0 || body.clientHeight === 0) return
        renderer.clear(true, true, true)
        if (!slice) renderer.render(main, camera)
        if (cut) {
          renderer.render(mask, camera)
          renderer.render(closure, camera)
        }
        const r = camera.quaternion.clone().invert()
        for (let i = 0; i < 3; i++) {
          const v = new V().setComponent(i, 1).applyQuaternion(r)
          let [line, text] = groups[i].children
          groups[i].style.display = Math.hypot(v.x, v.y) < 0.15 ? 'none' : ''
          line.setAttribute('d', 'M0 0L' + v.x * 23 + ' ' + -v.y * 23)
          text.setAttribute('x', v.x * 32)
          text.setAttribute('y', -v.y * 32)
        }
      }
      const invalidate = () => {
        if (!stopped && !raf) raf = requestAnimationFrame(render)
      }
      function resize() {
        const w = body.clientWidth,
          h = body.clientHeight
        if (!w || !h) return
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
        renderer.setSize(w, h, false)
        fitCamera(w / h, !view && !slice && Math.abs(camera.right / camera.top - w / h) < 0.0001)
      }
      function fitCamera(aspect, enlargeOnly = false) {
        const rect = dimensions.clone()
        if (slice) rect[axis] = 0
        camera.updateMatrixWorld(true)
        const inv = camera.matrixWorldInverse.elements
        const span = (index) =>
          Math.abs(inv[index]) * rect.x +
          Math.abs(inv[index + 4]) * rect.y +
          Math.abs(inv[index + 8]) * rect.z
        framing = Math.max(
          enlargeOnly ? framing : 0.08,
          Math.max(span(0) / aspect, span(1)) * (view === 'iso' || !view ? 1.1 : 1.24),
        )
        if (!view) framing = Math.max(framing, 0.75)
        camera.top = framing / 2
        camera.bottom = -camera.top
        camera.right = camera.top * aspect
        camera.left = -camera.right
        camera.updateProjectionMatrix()
        invalidate()
      }
      function refresh() {
        for (const k in dirs) armed(k, view === k)
        armed('alpha', alpha)
        armed('cut', cut)
        armed('slice', slice)
        armed('reverse', sign < 0)
        stops.forEach(([, p], j) => armed('stop' + j, cut && def.axis === axis && Math.abs(p - pct) < 0.01))
        select.value = axis
        slider.value = pct
        output.textContent = Math.round(pct) + '%'
        $('.mx-cut').hidden = !cut
        $('[data-mx="alpha"]').disabled = slice
        $('.mx-state').textContent =
          (slice ? '几何断面' : cut ? '剖切' : alpha ? '透明' : '正交投影') +
          ' · ' +
          (labels[view] || '自由')
        placePlane()
        meshMat.opacity = alpha ? 0.31 : 1
        meshMat.transparent = alpha
        meshMat.depthWrite = !alpha
        edgeMat.transparent = alpha
        edgeMat.opacity = alpha ? 0.72 : 1
        meshMat.needsUpdate = true
        edgeMat.needsUpdate = true
        controls.enableRotate = !slice
        invalidate()
      }
      function look(key) {
        view = key || view
        if (key || slice) {
          controls.target.set(0, 0, 0)
          camera.zoom = 1
          let dir = dirs[view] || dirs.iso
          if (view === 'iso' && id === '12.4') dir = [1, 1, 1.2]
          if (slice) {
            view = { x: 'left', y: 'top', z: 'front' }[axis]
            dir = dirs[view]
          }
          camera.position
            .set(...dir)
            .normalize()
            .multiplyScalar(7)
          camera.lookAt(controls.target)
          controls.update()
        }
        refresh()
        resize()
      }
      function changeSlice() {
        refresh()
        if (slice) look()
        else invalidate()
      }
      function toggleCut() {
        cut = !cut
        if (!cut) slice = false
        if (cut && stops.length && pct === 50 && id === '40.3') pct = stops[0][1]
        refresh()
        resize()
      }
      function act(k) {
        if (Object.hasOwn(dirs, k)) {
          if (slice) slice = false
          look(k)
          return
        }
        if (k.startsWith('stop')) {
          axis = def.axis
          pct = stops[+k.slice(4)][1]
          refresh()
          if (slice) look()
          return
        }
        switch (k) {
          case 'fit':
            camera.position.sub(controls.target)
            controls.target.set(0, 0, 0)
            camera.zoom = 1
            controls.update()
            resize()
            break
          case 'alpha':
            alpha = !alpha
            refresh()
            break
          case 'cut':
            toggleCut()
            break
          case 'mid':
            pct = 50
            refresh()
            break
          case 'reverse':
            sign *= -1
            refresh()
            break
          case 'slice':
            slice = !slice
            look(slice ? null : 'iso')
            break
          case 'plus':
          case 'minus':
            camera.zoom = T.MathUtils.clamp(camera.zoom * (k === 'plus' ? 1.25 : 0.8), 0.35, 12)
            camera.updateProjectionMatrix()
            invalidate()
            break
          case 'reset':
            cut = alpha = slice = false
            axis = def.axis
            sign = 1
            pct = 50
            look('iso')
            break
        }
      }
      root.addEventListener('click', (event) => {
        const k = event.target.closest('[data-mx]')?.dataset.mx
        if (k) {
          event.stopPropagation()
          act(k)
        }
      })
      slider.addEventListener('input', () => {
        pct = Number(slider.value)
        refresh()
      })
      select.addEventListener('change', () => {
        axis = select.value
        pct = 50
        changeSlice()
      })
      let dragging = false,
        lastQ = camera.quaternion.clone()
      controls.addEventListener('start', () => {
        dragging = true
        lastQ.copy(camera.quaternion)
      })
      controls.addEventListener('end', () => {
        dragging = false
      })
      controls.addEventListener('change', () => {
        if (dragging && view && !slice && Math.abs(lastQ.dot(camera.quaternion)) < 0.99998) {
          view = ''
          refresh()
        }
        if (!view && dragging) fitCamera(camera.right / camera.top, true)
        invalidate()
      })
      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(body)
      cleanup = () => {
        persist()
        resizeObserver.disconnect()
        cancelAnimationFrame(raf)
        controls.dispose()
        for (const part of [geom, edges, capGeo, meshMat, edgeMat, maskMat, ...submats, capMat])
          part.dispose()
        release(renderer)
      }
      if (saved?.position?.length === 3 && saved?.target?.length === 3) {
        ;({ cut, alpha, slice, sign, axis, pct, view, framing } = saved)
        controls.target.fromArray(saved.target)
        camera.position.fromArray(saved.position)
        camera.zoom = saved.zoom
        camera.right = camera.top * saved.aspect
        camera.left = -camera.right
        camera.lookAt(controls.target)
        controls.update()
        refresh()
        resize()
      } else look('iso')
    })
    .catch((e) => {
      if (stopped) return
      console.warn('三维查看器', e.message)
      cleanup()
      cleanup = () => {}
      if (onError) {
        onError()
        return
      }
      root.innerHTML =
        '<style>' +
        css +
        '</style><div class="mx-error">无法载入三维实体。请通过启动脚本打开网页，并使用支持 WebGL 2 的浏览器。也可切换到参考图查看。</div>'
    })
  return () => {
    stopped = true
    controller.abort()
    cleanup()
    root.remove()
  }
}

// Thumbnail of the current solid, sharing cached mesh data with the full viewer.
export async function preview(canvas, id) {
  const data = await loadMesh(id, new AbortController())
  if (!canvas.isConnected) return
  const { geom, edges, center, scale } = buildGeometry(data)
  const plane = new T.Scene(),
    cam = new T.OrthographicCamera(-1.7, 1.7, 1.5, -1.5, 0.1, 32)
  cam.position.set(4.7, 4.2, 7)
  cam.lookAt(0, 0, 0)
  const body = new T.Mesh(
    geom,
    new T.MeshStandardMaterial({
      color: 0x8ab1ff,
      metalness: 0.09,
      roughness: 0.63,
      polygonOffset: true,
      polygonOffsetUnits: 1,
      polygonOffsetFactor: 1,
    }),
  )
  const lines = new T.LineSegments(edges, new T.LineBasicMaterial({ color: 0x123779 }))
  body.scale.setScalar(scale)
  body.position.copy(center).multiplyScalar(-scale)
  body.add(lines)
  const sun = new T.DirectionalLight(0xfffbf1, 2.2)
  sun.position.set(-5, 9, 5)
  plane.add(body, new T.HemisphereLight(0xf8fcff, 0x7893ee, 1.85), sun)
  const r = borrow()
  try {
    r.setPixelRatio(1)
    r.setSize(340, 300, false)
    r.clear()
    r.render(plane, cam)
    canvas.getContext('2d').drawImage(r.domElement, 0, 0)
  } finally {
    geom.dispose()
    edges.dispose()
    body.material.dispose()
    lines.material.dispose()
    release(r)
  }
}
