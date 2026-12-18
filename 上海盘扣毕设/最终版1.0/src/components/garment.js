import { embroidery, fastener, piping, rosette } from './tailoring'

// A single atlas keeps trim and fasteners attached to the curved garment.
const width=1440,height=1440,pi=Math.PI
function material(d){
  const surface=document.createElement('canvas')
  surface.width=width
  surface.height=height
  const g=surface.getContext('2d',{willReadFrequently:true})
  g.fillStyle=d.fabric
  g.fillRect(0,0,width,height)
  if(d.pattern){
    g.globalAlpha=.62
    for(let j=0;j<16;j++)for(let i=0;i<13;i++)
      rosette(g,120*i+j%2*60,100*j,.96)
    g.globalAlpha=1
    g.save()
    g.translate(350,-100)
    g.scale(1.13,1.13)
    embroidery(g)
    g.restore()
  }
  function trim(path,w=5){piping(g,new Path2D(path),d.cord,w)}
  const hem=d.garment?514:960
  trim('M0 '+(hem-5)+' H1440',7)
  trim('M0 '+(hem-14)+' H1440',1.5)
  if(!d.garment){
    trim('M360 955 V651 M1080 955 V651',3)
  }
  // The curved opening runs from the base of the collar to the right seam.
  const shift=(d.x-400)*.56
  const edge=y=>720+shift+(d.garment?0:254*(1-Math.cos(pi*Math.max(0,Math.min(1,(y-54)/242))))/2)
  const opening=new Path2D()
  opening.moveTo(720,40)
  for(let y=54;y<=hem;y+=2)opening.lineTo(edge(y),y)
  piping(g,opening,d.cord,5)
  for(const y of [106,194,280]){
    const v=y+(d.y-328)*.115
    fastener(g,d.art,edge(v),v,d.size*.0029,d.cord,true)
  }
  // Separate bands for the raised collar and short sleeves.
  for(const y of [990,1090,1378])trim('M0 '+y+' H1440',8)
  trim('M720 990 V1090',6)
  trim('M0 1363 H1440',2)
  fastener(g,0,720,1042,.69,d.cord,true)
  return g.getImageData(0,0,width,height).data
}

const silhouette=[[45,61,53],[66,130,78],[96,168,91],[124,168,96],[172,152,108],[212,146,107],[274,125,88],[329,115,76],[358,117,79],[477,154,105],[520,156,106],[675,153,100],[825,162,103],[960,183,111]]
function radius(y,k){
  const i=silhouette.findIndex(p=>p[0]>=y)
  if(i===0)return silhouette[0][k]
  const a=silhouette[i-1],b=silhouette[i],prev=silhouette[i-2]||a,next=silhouette[i+1]||b
  const h=b[0]-a[0],t=(y-a[0])/h
  const m=(b[k]-prev[k])/(b[0]-prev[0]),n=(next[k]-a[k])/(next[0]-a[0])
  return a[k]+t*t*(3-2*t)*(b[k]-a[k])+h*t*(1-t)*((1-t)*m-t*n)
}
function garment(short){
  const points=[],faces=[]
  function panel(cols,rows,point){
    const base=points.length
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows
      const p=point(u,v),a=point(u+.0001,v),b=point(u,v+.0001)
      const ax=a[0]-p[0],ay=a[1]-p[1],az=a[2]-p[2]
      const bx=b[0]-p[0],by=b[1]-p[1],bz=b[2]-p[2]
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx
      const len=Math.hypot(x,y,z)||1
      points.push([...p,x/len,y/len,z/len])
      if(i&&j){
        const id=base+j*(cols+1)+i
        faces.push([id-cols-2,id-cols-1,id],[id-cols-2,id,id-1])
      }
    }
  }
  panel(104,88,(u,v)=>{
    const angle=(u-.5)*2*pi,y=45+v*(short?469:915)
    const folds=(.7+Math.max(0,y-480)*.009)*Math.cos(16*angle+.005*y)
      +1.6*Math.sin(10*angle-.013*y)+1.2*Math.sin(6*angle+.04*y)*Math.exp(-((y-310)**2)/12000)
    const rx=radius(Math.min(y,960),1)+folds+(short?12*Math.sin(v*pi):0)
    const rz=radius(Math.min(y,960),2)+folds
    return [rx*Math.sin(angle),y,rz*Math.cos(angle),u*1439,y]
  })
  panel(96,10,(u,v)=>{
    const a=(u-.5)*2*pi
    const notch=17*Math.exp(-Math.abs(a)*8)*(1-v)
    return [(66+v*9)*Math.sin(a),v*57+notch+5*Math.cos(a),(56+v*11)*Math.cos(a),u*1439,988+v*104]
  })
  for(const side of [-1,1]){
    panel(64,32,(u,v)=>{
      const a=(u-.5)*2*pi
      const r=19+46*Math.sin(Math.min(1,v*3)*pi/2)-v*4
      const x=Math.sin(a)*r
      return [side*(138+66*v)+x*.925,103+v*118-side*x*.38,Math.cos(a)*(r+5),u*1439,1120+262*v]
    })
  }
  return {points,faces}
}

// Orthographic projection with depth testing, two-sided cloth and satin highlights.
export function createDress(canvas){
  const ctx=canvas.getContext('2d')
  let mesh,kind,atlas
  function update(d){
    if(kind!==d.garment){kind=d.garment;mesh=garment(kind)}
    atlas=material(d)
  }
  function draw(angle,close){
    const w=canvas.width,h=canvas.height
    const depth=new Float32Array(w*h).fill(-Infinity)
    const frame=ctx.createImageData(w,h),out=frame.data
    const theta=angle*pi/180,c=Math.cos(theta),s=Math.sin(theta)
    const scale=Math.min(w/560,h/(close?420:kind?610:1060))
    const top=close?42*scale:(h-scale*(kind?514:960))/2
    const pts=mesh.points.map(([x,y,z,u,v,nx,ny,nz])=>{
      const d=z*c-x*s
      const X=nx*c+nz*s,Z=(nz*c-nx*s)*.993-ny*.115
      const light=Math.max(0,-.6*X-.41*ny+.69*Z)
      const shine=31*Math.pow(Math.max(0,-.38*X-.16*ny+.91*Z),16)+18*Math.pow(1-Math.abs(Z),4)
      const shade=Z<0?.24:.48+.59*light
      return [w/2+(x*c+z*s)*scale,top+(y*.993+d*.115)*scale,d*.993-y*.115,u,v,shade,Z<0?0:shine]
    })
    for(const face of mesh.faces){
      const a=pts[face[0]],b=pts[face[1]],f=pts[face[2]]
      const dx=b[0]-a[0],dy=b[1]-a[1],ex=f[0]-a[0],ey=f[1]-a[1]
      const det=dx*ey-dy*ex
      if(Math.abs(det)<.001)continue
      const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],f[0]))),x1=Math.min(w-1,Math.max(a[0],b[0],f[0]))
      const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],f[1]))),y1=Math.min(h-1,Math.max(a[1],b[1],f[1]))
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const r=((x-a[0])*ey-(y-a[1])*ex)/det,t=((y-a[1])*dx-(x-a[0])*dy)/det,q=1-r-t
        if(Math.min(r,t,q)<-.00001)continue
        const i=y*w+x,z=q*a[2]+r*b[2]+t*f[2]
        if(depth[i]>=z)continue
        depth[i]=z
        const u=q*a[3]+r*b[3]+t*f[3],v=q*a[4]+r*b[4]+t*f[4]
        const src=4*((v|0)*width+(u|0))
        const fx=u%1,fy=v%1,stride=4*width
        const shade=q*a[5]+r*b[5]+t*f[5],shine=q*a[6]+r*b[6]+t*f[6]
        for(let k=0;k<3;k++){
          const p=src+k
          const upper=atlas[p]*(1-fx)+atlas[p+4]*fx
          const lower=atlas[p+stride]*(1-fx)+atlas[p+stride+4]*fx
          out[i*4+k]=(upper*(1-fy)+lower*fy)*shade+shine
        }
        out[i*4+3]=255
      }
    }
    ctx.putImageData(frame,0,0)
  }
  return {update,draw}
}
