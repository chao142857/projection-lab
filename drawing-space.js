// Orthonormal projections for profiles, points, lines and planes with no physical thickness.
import * as T from './three/three.module.min.js'
import { OrbitControls } from './three/OrbitControls.js'
const V = T.Vector3
const colors = ['#153c75', '#ce4e23', '#07826f', '#8543b2', '#607998', '#1376db']
const dirs = { front:[0,0,1], iso:[-1.1,.81,1.6], top:[0,1,1e-7], left:[-1,0,0] }
const orth = (key) => ['front','left','top'].includes(key)
const within = (n, low, high) => Math.max(low, Math.min(high, n))
const dash = { hidden:[6,3], axis:[14,3,1,3], double:[14,3,1,3,1,3], guide:[5,4], construction:[5,4] }
const style = { ink:'#193c70', axis:'#048095', double:'#923498', hidden:'#bf4d89', thin:'#446084', construction:'#287cd6', guide:'#327bdd' }
const presets = ['ink','axis','hidden','double','thin','construction']
function planar(ctx, plate, project, scale, guides, opacity) {
  const [a,b] = project([0,0,0]), [x,y] = project([1,0,0]), [u,v] = project([0,-1,0])
  ctx.save()
  ctx.transform(x-a,y-b,u-a,v-b,a,b)
  ctx.lineJoin='round';ctx.lineCap='round'
  const d=plate.weight || Math.max(...plate.box.slice(-2))/360
  const stroke=(key,path)=>{
    if(!path || (!guides && (key==='construction'||key==='guide'))) return
    const thick=key==='ink'
    ctx.lineWidth=Math.max((thick?1.9:.8)/scale,(thick?1.65:.73)*d)
    ctx.strokeStyle=style[key]||colors[0]
    ctx.globalAlpha=opacity
    ctx.setLineDash((dash[key]||[]).map(n=>n*d))
    ctx.stroke(new Path2D(path))
  }
  for(const label of ['hatch','reverseHatch']){
    if(!plate[label])continue
    ctx.save()
    ctx.clip(new Path2D(plate[label]),'evenodd')
    if(label==='reverseHatch')ctx.scale(-1,1)
    ctx.strokeStyle='#607998';ctx.lineWidth=Math.max(.7/scale,d*.55)
    const t=Math.max(...plate.box.map(Math.abs))*3
    ctx.beginPath()
    for(let i=-t;i<=t;i+=plate.spacing||d*11){ctx.moveTo(i-t,t);ctx.lineTo(i+t,-t)}
    ctx.stroke();ctx.restore()
  }
  for(const key of presets)stroke(key,plate[key])
  ctx.restore()
}
function shape(ctx, panel, project, showAux, showLabels, view, alpha) {
  const line=(p,color,width,pattern=[],fill='')=>{
    if(!p.length)return
    ctx.beginPath()
    ctx.moveTo(...p[0].slice(0,2))
    for(const t of p.slice(1))ctx.lineTo(...t.slice(0,2))
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.setLineDash(pattern);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
  }
  const dot=(v,col,r)=>{
    ctx.beginPath();ctx.arc(v[0],v[1],r,0,Math.PI*2);ctx.setLineDash([])
    ctx.fillStyle=col;ctx.fill()
    ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke()
  }
  const points=(panel.points||[]).map(([x,y,z,k,p=1])=>({coords:[x,y,z],screen:project([x,y,z]),k,p}))
  const traces=panel.lines||[]
  const solids=traces.filter(p=>p.type==='plane').map(p=>({...p,screen:p.v.map(project)}))
  const depth=p=>p.screen.reduce((s,t)=>s+t[2],0)/p.screen.length
  solids.sort((a,b)=>depth(b)-depth(a))
  if(showAux && panel.rays && !orth(view)){
    const rect=panel.rays
    for(const f of rect.frames||[])line(f.map(project),'#b6cfef',.85,[],'#dcecff35')
    for(const {coords,screen} of points){
      for(const k of rect.directions||[0,1,2]){
        const q=coords.slice()
        q[k]=rect.origin[k]
        const s=project(q)
        line([s,screen],'#78a4d0',.87,[5,4])
        dot(s,'#6596cb',2.9)
      }
    }
  }
  for(const p of solids) {
    const color=colors[p.color||0]
    line(p.screen,color,1.75,[],color+(alpha?'17':'34'))
  }
  for(const p of traces){
    if(p.type==='plane'||(p.type==='guide'&&!showAux))continue
    const color=colors[p.color||0]
    line(p.v.map(project),color,p.width||(['guide','axis'].includes(p.type)?1:2.05),dash[p.type]||[])
  }
  points.sort((a,b)=>b.screen[2]-a.screen[2])
  const used=[]
  for(const p of points)dot(p.screen,colors[p.p],4.1)
  if(showLabels)for(const {k,p,screen:[x,y]} of points.slice().reverse()){
    if(!k)continue
    let tx=x+9,ty=y-9
    while(used.some(([a,b])=>Math.abs(a-tx)<17 && Math.abs(b-ty)<15))ty+=17
    used.push([tx,ty])
    ctx.font='600 14px -apple-system, BlinkMacSystemFont, sans-serif'
    ctx.lineWidth=3.6;ctx.strokeStyle='white';ctx.strokeText(k,tx,ty)
    ctx.fillStyle=colors[p];ctx.fillText(k,tx,ty)
  }
}
export function mountDrawing(container,def,saved,onChange,css,btn){
  const root=document.createElement('div')
  root.className='mx-root'
  const flat=!!def.flat
  const panels=def.drawing
  root.innerHTML=`<style>${css}</style><div class="mx-row">
    <div class="mx-group">${flat ? btn('front','正看')+btn('iso','斜看') : btn('iso','轴测')+btn('front','主视')+btn('top','俯视')+btn('left','左视')}</div>
    <div class="mx-group">${btn('guides',flat?'构造线':'投影线')+(!flat?btn('names','点名')+btn('alpha','透明'):'')+btn('reset','','reset','重置视角')}</div>
    ${panels.length>1?'<label class="mx-part">图形<select data-variant aria-label="查看图形"></select></label>':''}
    </div><div class="mx-body"><canvas aria-label="几何模型，拖动旋转或缩放"></canvas>
    <div class="mx-state"></div><div class="mx-zooms">${btn('plus','','plus','放大模型')+btn('fit','','fit','适合窗口')+btn('minus','','minus','缩小模型')}</div></div>
    <div class="mx-caption"><strong></strong><span></span></div>`
  container.append(root)
  const $=s=>root.querySelector(s)
  const body=$('.mx-body'), canvas=$('canvas'), ctx=canvas.getContext('2d')
  const picker=$('select')
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1e6)
  const ctl=new OrbitControls(camera,canvas)
  ctl.minZoom=.2;ctl.maxZoom=12;ctl.screenSpacePanning=true;ctl.enableDamping=false
  let current=panels[saved?.version]?saved.version:0, view=saved?.view??(flat?'front':'iso')
  let guides=saved?.guides??true,names=saved?.names??true,alpha=saved?.alpha??false
  let target=new V(),span=1,w=0,h=0,raf=0,stopped=false,drag=false
  const calc=()=>{
    const p=panels[current]
    if(p.box){
      const [x,y,W,H]=p.box
      target.set(x+W/2,-y-H/2,0)
      span=Math.max(W,H)
    }else{
      const all=[...(p.points||[]),...(p.lines||[]).flatMap(l=>l.v),...(p.rays?.frames||[]).flat()]
      const box=new T.Box3().setFromPoints(all.map(v=>new V().fromArray(v)))
      box.getCenter(target)
      span=Math.max(1,box.getSize(new V()).length())
    }
    $('.mx-caption strong').textContent=def.unit
    $('.mx-caption span').textContent=p.caption||def.tip
    $('.mx-state').textContent=p.name
    $('[data-mx=guides]').hidden=!(flat?p.construction:(p.rays||p.lines?.some(l=>l.type==='guide')))
    if(picker)picker.selectedIndex=current
  }
  const persist=()=>onChange({version:current,position:camera.position.toArray(),target:ctl.target.toArray(),zoom:camera.zoom,view,guides,names,alpha})
  const render=()=>{
    raf=0;if(stopped||!w||!h)return
    camera.updateMatrixWorld()
    const project=(p)=>{const v=new V().fromArray(p).project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2,v.z]}
    ctx.clearRect(0,0,w,h);ctx.lineJoin='round';ctx.lineCap='round'
    const scale=w*camera.zoom/(camera.right-camera.left)
    if(flat)planar(ctx,panels[current],project,scale,guides,1)
    else shape(ctx,panels[current],project,guides,names,view,alpha)
    for(const el of root.querySelectorAll('[data-mx]')){
      const key=el.dataset.mx
      if(dirs[key]||['alpha','names','guides'].includes(key))el.setAttribute('aria-pressed',String(key===view||!!({alpha,names,guides})[key]))
    }
    persist()
  }
  const changed=()=>{if(drag)view='';if(!raf&&!stopped)raf=requestAnimationFrame(render)}
  const resize=()=>{
    w=body.clientWidth;h=body.clientHeight
    if(!w||!h)return
    const s=Math.min(devicePixelRatio||1,2)
    canvas.width=Math.round(w*s);canvas.height=Math.round(h*s);ctx.setTransform(s,0,0,s,0,0)
    const p=panels[current]
    const a=w/h
    const half=flat?Math.max(p.box[2]/a,p.box[3])*.62:Math.max(span/a,span)*.57
    camera.left=-half*a;camera.right=half*a;camera.top=half;camera.bottom=-half
    camera.updateProjectionMatrix();changed()
  }
  const look=k=>{
    view=k
    camera.position.set(...dirs[k]).normalize().multiplyScalar(4*span).add(target)
    ctl.target.copy(target);camera.zoom=1;camera.lookAt(target);ctl.update();resize()
  }
  ctl.addEventListener('start',()=>{drag=true})
  ctl.addEventListener('end',()=>{drag=false})
  ctl.addEventListener('change',changed)
  if(picker){
    for(const p of panels)picker.add(new Option(p.name))
    picker.onchange=()=>{current=picker.selectedIndex;calc();look(flat?'front':'iso')}
  }
  calc()
  if(saved?.position?.length===3&&saved.target?.length===3&&saved.position.every(Number.isFinite)&&saved.target.every(Number.isFinite)){
    camera.position.fromArray(saved.position);ctl.target.fromArray(saved.target)
    camera.zoom=within(Number(saved.zoom)||1,.2,12);camera.lookAt(ctl.target);ctl.update();resize()
  }else look(view||'front')
  for(const t of ['pointerdown','pointermove','pointerup','wheel','dblclick'])root.addEventListener(t,e=>e.stopPropagation(),{passive:true})
  root.addEventListener('click',e=>{
    const key=e.target.closest('[data-mx]')?.dataset.mx
    if(!key)return
    if(dirs[key])look(key)
    if(key==='guides')guides=!guides
    if(key==='names')names=!names
    if(key==='alpha')alpha=!alpha
    if(key==='plus'||key==='minus')camera.zoom=within(camera.zoom*(key==='plus'?1.25:.8),.2,12)
    if(key==='fit'){ctl.target.copy(target);camera.zoom=1;camera.lookAt(target);ctl.update()}
    if(key==='reset'){guides=names=true;alpha=false;look(flat?'front':'iso')}
    camera.updateProjectionMatrix();changed()
  })
  const obs=new ResizeObserver(resize);obs.observe(body)
  return ()=>{stopped=true;persist();cancelAnimationFrame(raf);obs.disconnect();ctl.dispose();root.remove()}
}
