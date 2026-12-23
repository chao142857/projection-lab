// Orthographic projection of labelled points and curves on the actual part.
// A mark is hidden when a triangle intersects its viewing ray closer to the eye.
import { Matrix4 } from './three/three.module.min.js'
const colors = ['#2b4f82','#c33816','#006d60','#6f36ad','#1a58bf','#a35300']
const ns='http://www.w3.org/2000/svg'
const create=(tag,attrs,root)=>{
 const node=document.createElementNS(ns,tag)
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
 root.append(node)
 return node
}
const pos = p=>p.slice(0,2).map(x=>x.toFixed(2)).join(' ')

export function surfaceMarks(body, def, mesh, camera, data) {
 const layer=create('svg',{'class':'mx-marks','aria-label':'表面点线。括号内的字母表示受遮挡的点，虚线表示受遮挡的线。'},body)
 const matrix=new Matrix4(), {positions:raw,tri}=data
 const pts=new Float64Array(raw.length/2)
 const rows=Array.from({length:40},()=>[])
 let W,H
 const bin=y=>Math.min(rows.length-1,Math.max(0,Math.floor(rows.length*y/H)))
 // Store only triangles facing the observer. Bucket them vertically in device-independent pixels.
 function projectGeometry() {
   const m=matrix.elements
   for(let i=0,j=0;i<raw.length;i+=6,j+=3){
     const x=raw[i],y=raw[i+1],z=raw[i+2]
     pts[j]=(1+m[0]*x+m[4]*y+m[8]*z+m[12])*W/2
     pts[j+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*H/2
     pts[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
   }
   for(const row of rows)row.length=0
   for(let i=0;i<tri.length;i+=3) {
     const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2]
     if((pts[b]-pts[a])*(pts[c+1]-pts[a+1]) >= (pts[c]-pts[a])*(pts[b+1]-pts[a+1])-1e-9)continue
     const lo=bin(Math.min(pts[a+1],pts[b+1],pts[c+1]))
     const hi=bin(Math.max(pts[a+1],pts[b+1],pts[c+1]))
     for(let j=lo;j<=hi;j++)rows[j].push(i)
   }
 }
 function project([x,y,z]){
   const m=matrix.elements
   return [(1+m[0]*x+m[4]*y+m[8]*z+m[12])*W/2,(1-m[1]*x-m[5]*y-m[9]*z-m[13])*H/2,m[2]*x+m[6]*y+m[10]*z+m[14]]
 }
 function hidden([x,y,z]){
   for(const i of rows[bin(y)]){
     const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2]
     const ax=pts[a],ay=pts[a+1],bx=pts[b]-ax,by=pts[b+1]-ay,cx=pts[c]-ax,cy=pts[c+1]-ay
     const det=bx*cy-cx*by
     const t=((x-ax)*cy-(y-ay)*cx)/det
     if(t < -1e-7 || t > 1+1e-7)continue
     const u=(bx*(y-ay)-by*(x-ax))/det
     if(u < -1e-7 || u+t>1+1e-7)continue
     if(pts[a+2]*(1-t-u)+pts[b+2]*t+pts[c+2]*u<z-.00014)return true
   }
   return false
 }
 // A straight or curved surface path uses the same depth test as its endpoints.
 function drawCurve({v,color=1},override){
   const d=['',''];let last=-1
   let a=project(v[0])
   for(const item of v.slice(1)){
     const next=project(item)
     const n=Math.max(1,Math.min(200,Math.ceil(Math.hypot(next[0]-a[0],next[1]-a[1])/5)))
     const start=a
     for(let i=1;i<=n;i++){
       const b=start.map((x,k)=>x+(next[k]-x)*i/n)
       const vis=Number(override==null ? hidden(a.map((x,k)=>(x+b[k])/2)) : override)
       if(last!==vis)d[vis]+='M'+pos(a)
       d[vis]+='L'+pos(b)
       a=b;last=vis
     }
   }
   for(const h of [1,0])if(d[h]){
     const common={d:d[h],fill:'none','stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':h?'5 4':'none'}
     create('path',{...common,stroke:'white','stroke-width':h?3.3:4.3,opacity:.82},layer)
     create('path',{...common,stroke:colors[color],'stroke-width':h?1.75:2.55,'data-covered':h},layer)
   }
 }
 function drawPoints(override){
   const marks=[]
   for(const [x,y,z,k,color=1] of def.points){
     const p=project([x,y,z])
     if(p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue
     const shade=override==null?hidden(p):override.includes(k)
     marks.push({k,color,p,shade})
   }
   const occupied=marks.map(({p:[x,y]})=>[x-6,y-6,x+6,y+6])
   marks.sort((a,b)=>a.p[2]-b.p[2])
   const groups=[]
   for(const {k,color,p,shade} of marks) {
     let g=groups.find(q=>Math.hypot(q.p[0]-p[0],q.p[1]-p[1])<3.25)
     if(!g){g={p,color,shade,labels:[]};groups.push(g)}
     const covered=shade || (Math.hypot(g.p[0]-p[0],g.p[1]-p[1])<.1 && p[2]>g.p[2]+.00014)
     g.labels.push(covered?'('+k+')':k)
   }
   for(const {p:[x,y],color,shade,labels} of groups){
     const stroke=colors[color],caption=labels.join(' '),width=caption.length*8+5
     let a=x,b=y,score=Infinity
     for(const dist of [17,32,48])for(const [dx,dy] of [[1,-1],[1,1],[-1,-1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]]){
       const i=Math.max(width/2+2,Math.min(W-width/2-2,x+(dist+width*.17)*dx))
       const j=Math.max(11,Math.min(H-11,y+dist*dy))
       const overlaps=occupied.filter(([l,t,r,b])=>i+width/2>l&&i-width/2<r&&j+10>t&&j-10<b).length
       const cost=overlaps*100+Math.abs(i-x)+Math.abs(j-y)+(dx&&dy?-14:0)
       if(cost<score){score=cost;a=i;b=j}
     }
     occupied.push([a-width/2,b-9,a+width/2,b+9])
     if(Math.hypot(a-x,b-y)>26)create('line',{x1:x,y1:y,x2:a,y2:b,stroke,'stroke-width':1},layer)
     create('circle',{cx:x,cy:y,r:5.0,fill:'#fff'},layer)
     create('circle',{cx:x,cy:y,r:3.55,stroke,fill:shade?'white':stroke,'stroke-width':1.6},layer)
     const text=create('text',{x:a,y:b,'dominant-baseline':'central','text-anchor':'middle','font-size':13,'font-weight':650,'paint-order':'stroke',stroke:'#fff','stroke-width':3.8,fill:stroke,'stroke-linejoin':'round','data-name':labels.join(' ')},layer)
     text.textContent=caption
   }
 }
 return (enabled,view)=>{
   layer.style.display=enabled?'block':'none'
   if(!enabled)return
   W=body.clientWidth;H=body.clientHeight
   if(!W||!H)return
   camera.updateMatrixWorld();mesh.updateMatrixWorld()
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
   layer.setAttribute('viewBox','0 0 '+W+' '+H)
   layer.replaceChildren()
   projectGeometry()
   // Exact end-on views use the exercise's visibility convention. Rotated
   // views always use triangle depth. This avoids flicker along a tangent ray.
   const straight=def.views?.[view]
   ;(def.lines||[]).forEach((line,i)=>drawCurve(line,straight?.lines?.[i]))
   drawPoints(straight?.hidden)
 }
}
