// Mesh components and optional rigid placements use the current exercise coordinate system.
import * as T from './three/three.module.min.js'
import { OrbitControls } from './three/OrbitControls.js'
import { library } from './main.js'
import { surfaceMarks } from './surface-marks.js'
import { mountDrawing } from './drawing-space.js'
import { resource, cadBytes } from './library.js'
const spec = library.models

export const models = Object.fromEntries(Object.entries(spec).map(([id, d]) => [id, d.tip]))

const css = `
.mx-root{position:absolute;inset:0;display:flex;flex-direction:column;min-height:0;background:#fff;color:#1e3356;container-type:size;isolation:isolate;overflow:hidden;cursor:default;font:13px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
.mx-row{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;align-items:center;padding:8px 10px 0}
.mx-group{display:inline-flex;gap:2px;padding:3px;border:1px solid #d7e4e4;border-radius:10px;background:#fff;align-items:center;flex-wrap:wrap;justify-content:center}
.mx-root button,.mx-root select{min-height:31px;display:inline-flex;align-items:center;justify-content:center;gap:4px;border:0;line-height:1.35;border-radius:7px;color:#38595f;padding:6px 10px;background:#fff;font-size:13px;cursor:pointer;white-space:nowrap;font-family:inherit}
.mx-root button:hover,.mx-root select:hover{background:#eef5f5}
.mx-root button[aria-pressed=true]{color:#224dc6;background:#e2ebff;font-weight:600}
.mx-root button[data-mx=cut][aria-pressed=true]{color:#a34c13;background:#fff0df}
.mx-root svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linejoin:round;stroke-linecap:round}
.mx-roll{display:flex;gap:10px;margin:6px 14px 0;align-items:center;font-size:12px;white-space:nowrap;color:#344f78}.mx-roll input{min-width:40px;height:26px;flex:1;accent-color:#285cdf}.mx-roll output{font-variant-numeric:tabular-nums;min-width:115px}
.mx-part{background:#f0f5ff;border-radius:9px;padding:3px 6px;display:flex;align-items:center;gap:5px;font-size:12px;color:#466191}.mx-part select{max-width:153px;border:0;color:#164792;background:#fff;border-radius:6px;font-size:13px;padding:5px 7px;min-height:30px}
.mx-cut{background:#f8faf9;border-radius:9px;margin:7px 12px 0;padding:5px 8px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:center}
.mx-cut[hidden],.mx-root [hidden]{display:none!important}
.mx-cut input{min-width:52px;flex:1;accent-color:#c36a25;padding:0;cursor:pointer;height:24px;background:none;border:0}
.mx-cut output{font:12px ui-monospace,monospace;color:#90522e;min-width:31px}
.mx-cut button{font-size:12px;padding:5px 8px}
.mx-cut select{background:white;color:#274951;font-size:12px;border:1px solid #e1e9e8}
.mx-body{position:relative;flex:1;min-height:0;overflow:hidden;user-select:none;margin:4px;touch-action:none}
.mx-body canvas{position:absolute;inset:0;display:block;width:100%;height:100%;outline:none;touch-action:none;cursor:grab}
.mx-body canvas:active{cursor:grabbing}
.mx-root .mx-body .mx-marks{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;stroke:none;fill:none}
.mx-state,.mx-axes,.mx-zooms{z-index:1}
.mx-root button:disabled{cursor:default;opacity:.55}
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

async function readPart(id, source, asset) {
  const cacheKey = asset || id
  const cached = viewerCache.get(cacheKey)
  if (cached) return cached
  const bytes = asset
    ? await cadBytes(asset, source.signal)
    : await resource('three/mesh/' + id + '.bin', source.signal)
  const [vertices, count, edges, format] = new Uint32Array(bytes, 0, 4)
  if (format !== 1 || (4 + vertices * 6 + count + edges) * 4 !== bytes.byteLength)
    throw new Error('几何文件数据不完整')
  const data = {
    positions: new Float32Array(bytes, 16, vertices * 6),
    tri: new Uint32Array(bytes, 16 + vertices * 24, count),
    edges: new Uint32Array(bytes, 16 + vertices * 24 + count * 4, edges),
  }
  if (viewerCache.size >= 8) viewerCache.delete(viewerCache.keys().next().value)
  viewerCache.set(cacheKey, data)
  return data
}

async function loadMesh(id, source, version = 0) {
  const def = version ? spec[id].versions[version-1] : spec[id]
  if(!def.components) return readPart(id, source, def.mesh)
  const loaded = new Map()
  const parts = await Promise.all(def.components.map(part=>{
    if(!loaded.has(part.mesh)) loaded.set(part.mesh,readPart(id,source,part.mesh))
    return loaded.get(part.mesh)
  }))
  const size = key => parts.reduce((n,p)=>n+p[key].length,0)
  const positions = new Float32Array(size('positions')), colors = new Float32Array(positions.length/2)
  const tri = new Uint32Array(size('tri')), edges = new Uint32Array(size('edges'))
  const ranges=[]
  let point=0,index=0,edge=0
  for (const [j,raw] of parts.entries()){
    const entry=def.components[j],shift=new V(...(entry.shift||[0,0,0]))
    const [a,b,c]=(entry.rot||[0,0,0]).map(n=>n*Math.PI/180)
    const rotate=new T.Matrix4().makeRotationFromEuler(new T.Euler(a,b,c,'ZYX'))
    const color=new T.Color(entry.color), tip=new V()
    for(let i=0;i<raw.positions.length;i+=6){
      tip.fromArray(raw.positions,i).applyMatrix4(rotate).add(shift).toArray(positions,6*point+i)
      tip.fromArray(raw.positions,i+3).applyMatrix4(rotate).toArray(positions,6*point+i+3)
      color.toArray(colors,3*point+i/2)
    }
    ranges.push({first:index,count:raw.tri.length,color,start:point*6,end:point*6+raw.positions.length})
    for(const n of raw.tri)tri[index++]=n+point
    for(const n of raw.edges)edges[edge++]=n+point
    point+=raw.positions.length/6
  }
  return {positions,colors,tri,edges,ranges}
}
function buildGeometry(data) {
  const geom = new T.BufferGeometry()
  const buffer = new T.InterleavedBuffer(data.positions, 6)
  geom.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0))
  geom.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3))
  if(data.colors) geom.setAttribute('color',new T.BufferAttribute(data.colors,3))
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

export function mount(container, id, saved, onChange, onError, guided = null) {
  if (spec[id]?.drawing) return mountDrawing(container,spec[id],saved,onChange,css,btn)
  let exit
  function switchTo(n, state, cut = null) {
    exit?.()
    exit = mountScene(container, id, state, (x) => onChange({ ...x, version: n }), onError, n, switchTo, cut)
  }
  const v = guided?.startsWith('v') ? Number(guided.slice(1)) + 1 : saved?.version || 0
  switchTo(v <= (spec[id].versions?.length || 0) ? v : 0, saved, guided)
  return () => exit?.()
}
// Some exercises supply a known oblique face. Its actual normal defines both a view
// and the direction of the movable section. Use extrema of the current mesh.
function variantSlope(def, version) {
  const n = (version && def.versions[version-1].slope) || def.slope
  return n?.length === 3 ? new V(...n).normalize() : null
}
function mountScene(container, id, saved, onChange, onError, version, switchTo, guided) {
  const def = spec[id]
  if (!def) return () => {}
  const root = document.createElement('div')
  root.className = 'mx-root'
  const stops = version ? [] : def.cuts || []
  const slope = variantSlope(def, version)
  const surface = version ? null : def.surface
  const variant = version ? def.versions[version - 1] : null
  const geometryLabel =
    def.unit === 'mm'
      ? '按标注毫米建模'
      : def.unit === '图上单位'
        ? '图上等比例 · 未标实际尺寸'
        : def.unit || '比例示意'
  const drive=version ? null : def.drive
  const leadScrew = drive?.type === 'leadScrew'
  const versionPicker = def.versions?.length > 3
    ? '<label class="mx-part">部件<select aria-label="选择模型或部件" data-variant></select></label>'
    : def.versions
    ? '<div class="mx-group">' +
      [def.primary || '完整模型', ...def.versions.map((v) => v.name)]
        .map((n, i) => btn('variant' + i, n))
        .join('') +
      '</div>'
    : ''
  root.innerHTML = `<style>${css}</style>
    <div class="mx-row">
      <div class="mx-group" role="group" aria-label="观察方向">${btn('iso', '轴测')}${btn('front', '主视')}${btn('top', '俯视')}${btn('left', '左视')}${def.rear ? btn('rear', def.rear) : ''}${slope ? btn('slope','正对斜面') : ''}</div>
      <div class="mx-group" role="group" aria-label="模型显示">${surface?btn('marks','点线','','显示或隐藏表面标记，剖切时暂停显示'):''}${btn('alpha', '透明')}${btn('cut', '剖切')}${btn('reset', '', 'reset', '重置模型')}</div>
    ${versionPicker}</div>
    ${drive?`<label class="mx-roll"><span>${leadScrew?'转动螺杆':'小轮转角'}</span><input type="range" min="0" max="${drive.maximum||360}" step="${drive.increment||.5}" value="0" aria-label="${leadScrew?'螺杆转数':'小齿轮转角'}"><output></output></label>`:''}
    <div class="mx-cut" hidden>
      <select aria-label="切面方向"><option value="z">前后切</option><option value="x">左右切</option><option value="y">上下切</option>${slope ? '<option value="slope">平行斜面</option>' : ''}</select>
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
    <div class="mx-caption"><strong>${geometryLabel}</strong>${variant?.caption || def.caption || (surface && '括号与虚线表示受遮挡的点、线。剖切时暂停标记。') || '单平面剖切显示实际截到的材料。规定画法见逐步讲解。'}</div>`
  container.append(root)
  const $ = (s) => root.querySelector(s)
  const picker=$('[data-variant]')
  if(picker){
    for(const title of [def.primary||'完整模型',...def.versions.map(p=>p.name)])picker.add(new Option(title))
    picker.selectedIndex=version
    picker.addEventListener('change',()=>switchTo(picker.selectedIndex,null))
  }
  const body = $('.mx-body')
  let stopped = false
  const controller = new AbortController()
  let cleanup = () => {}
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'dblclick'])
    root.addEventListener(type, (e) => e.stopPropagation(), { passive: true })
  loadMesh(id, controller, version)
    .then((data) => {
      if (stopped) return
      const renderer = borrow()
      cleanup = () => release(renderer)
      const canvas = renderer.domElement
      canvas.setAttribute('aria-label', def.title + '。拖动旋转、双指或滚轮缩放。')
      body.prepend(canvas)
      $('.mx-loading').hidden = true
      const { geom, edges, scale, center, dimensions } = buildGeometry(data)
      if (leadScrew) {
        const extra = drive.maximum * drive.lead
        center.x -= extra / 2
        dimensions.x += extra * scale
      }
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
        color: data.colors ? 0xffffff : 0x86acfa,
        vertexColors: Boolean(data.colors),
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
      const drawMarks=surface ? surfaceMarks(body,surface,mesh,camera,data) : null
      let marks=saved?.marks??true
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
      const cutShade = new T.Color(0.99,0.52,0.185)
      const capMat = new T.ShaderMaterial({
        uniforms: { shade:{value:cutShade},hand:{value:1} },
        vertexShader:
          'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: `varying vec2 q;
      uniform vec3 shade;
      uniform float hand;
      void main(){
        float d=(q.x+hand*q.y)*13.0;
        float w=max(0.001,fwidth(d));
        float v=abs(fract(d+0.5)-0.5);
        float h=1.0-smoothstep(0.0,w*1.45,v);
        gl_FragColor=vec4(mix(shade,shade*0.35,h),1.0);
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
        output = $('.mx-cut output'),
        select = $('.mx-cut select')
      const armed = (k, value) => $('[data-mx="' + k + '"]')?.setAttribute('aria-pressed', String(value))
      const groups = [...root.querySelectorAll('.mx-axes g')]
      const dirs = { iso: [-1, 0.85, 1.35], front: [0, 0, 1], top: [0, 1, 0.000001], left: [-1, 0, 0] }
      const labels = { iso: '轴测', front: '主视', top: '俯视', left: '左视' }
      if (def.rear) {
        dirs.rear = [0, 0, -1]
        labels.rear = def.rear
      }
      let lo = Infinity, hi = -Infinity
      if (slope) {
        dirs.slope = slope.toArray()
        labels.slope = '正对斜面'
        const pt = new V()
        const positions = geom.getAttribute('position')
        for (let i=0; i<positions.count; i++) {
          const q = pt.fromBufferAttribute(positions,i).sub(center).dot(slope)*scale
          lo = Math.min(lo,q)
          hi = Math.max(hi,q)
        }
      }
      function placePlane() {
        const normal = new V()
        const place = new V()
        if (axis === 'slope' && slope) {
          normal.copy(slope).multiplyScalar(-sign)
          place.copy(slope).multiplyScalar(lo+(hi-lo)*pct/100)
        } else {
          normal[axis] = sign * (axis === 'x' ? 1 : -1)
          place[axis] = dimensions[axis] * (pct / 100 - 0.5)
        }
        cap.position.copy(place)
        cap.quaternion.setFromUnitVectors(new V(0, 0, 1), normal)
        clip.setFromNormalAndCoplanarPoint(normal, place)
        if (!cut) clip.constant = 8
      }
      const rollInput=$('.mx-roll input')
      const unturned=drive?data.positions.slice():null
      function rollTo(value) {
        if(!rollInput)return
        rollInput.value=String(value)
        const angle=Number(rollInput.value)
        if (leadScrew) {
          const [carriage, spindle] = data.ranges
          const turn = -angle * Math.PI * 2
          const cs = Math.cos(turn), sn = Math.sin(turn)
          for (let j = carriage.start; j < carriage.end; j += 6) {
            data.positions[j] = unturned[j] - drive.lead * angle
          }
          for (let j = spindle.start; j < spindle.end; j += 3) {
            const offset = j % 6 === 0 ? drive.height : 0
            const y = unturned[j+1] - offset, z = unturned[j+2]
            data.positions[j+1] = cs*y - sn*z + offset
            data.positions[j+2] = sn*y + cs*z
          }
          geom.getAttribute('position').data.needsUpdate = true
          $('.mx-roll output').textContent = angle + ' 圈 · 左移 ' + angle * drive.lead + ' mm'
          return
        }
        for(const [part,range] of data.ranges.entries()){
          const [centerY,factor]=drive.members[part]
          const turn=angle*factor*Math.PI/180
          const cs=Math.cos(turn),sn=Math.sin(turn)
          for(let j=range.start;j<range.end;j+=3){
            const off=j%6===0?centerY:0
            const y=unturned[j+1]-off,z=unturned[j+2]
            data.positions[j+1]=y*cs-z*sn+off
            data.positions[j+2]=y*sn+z*cs
          }
        }
        geom.getAttribute('position').data.needsUpdate=true
        $('.mx-roll output').textContent=angle+'° · 大轮 '+(angle*drive.ratio).toFixed(1)+'°'
      }
      if(rollInput){
        rollTo(saved?.angle||0)
        rollInput.addEventListener('input',()=>{rollTo(rollInput.value);invalidate()})
      }
      function persist() {
        const state = {
          position: camera.position.toArray(),
          ...(surface?{marks}:{}),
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
          angle: rollInput?Number(rollInput.value):undefined,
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
          if(data.ranges){
            // A stencil pass per component preserves a visible interface at contact.
            const tint = new T.Color(1,0.52,0.185)
            for(const [i,r] of data.ranges.entries()){
              renderer.clearStencil()
              geom.setDrawRange(r.first,r.count)
              renderer.render(mask,camera)
              cutShade.copy(r.color).lerp(tint,0.33)
              capMat.uniforms.hand.value=i%2?-1:1
              capMat.uniformsNeedUpdate=true
              renderer.render(closure,camera)
            }
            geom.setDrawRange(0,Infinity)
          }else{
            renderer.render(mask,camera)
            renderer.render(closure,camera)
          }
        }
        drawMarks?.(marks && !cut, view)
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
        if (slice && axis !== 'slope') rect[axis] = 0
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
        if (def.versions) for (let j = 0; j <= def.versions.length; j++) armed('variant' + j, j === version)
        armed('alpha', alpha)
        if(surface){
          armed('marks',marks && !cut)
          $('[data-mx="marks"]').disabled=cut
        }
        armed('cut', cut)
        armed('slice', slice)
        armed('reverse', sign < 0)
        stops.forEach(([, p, ax], j) => armed('stop' + j, cut && (ax||def.axis) === axis && Math.abs(p - pct) < 0.01))
        select.value = axis
        slider.value = pct
        output.textContent = Math.round(pct) + '%'
        $('.mx-cut').hidden = !cut
        $('[data-mx="alpha"]').disabled = slice
        $('.mx-state').textContent =
          (slice ? '几何断面' : cut ? '剖切' : alpha ? '透明' : '正交投影') + ' · ' + (labels[view] || '自由')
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
            view = { x: 'left', y: 'top', z: 'front', slope:'slope' }[axis]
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
        if (k.startsWith('variant')) {
          const index = Number(k.slice(7))
          if (index !== version) switchTo(index, null)
          return
        }
        if (Object.hasOwn(dirs, k)) {
          if (slice) slice = false
          look(k)
          return
        }
        if (k.startsWith('stop')) {
          axis=stops[+k.slice(4)][2]||def.axis
          pct = stops[+k.slice(4)][1]
          sign=stops[+k.slice(4)][3]||1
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
          case 'marks':
            marks = !marks
            refresh()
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
            rollTo(0)
            marks = true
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
      } else if (guided === 'slope' && slope) {
        look('slope')
      } else if (guided !== null && stops[+guided]) {
        cut = true
        axis=stops[+guided][2]||def.axis
        pct = stops[+guided][1]
        sign=stops[+guided][3]||1
        look('iso')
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
