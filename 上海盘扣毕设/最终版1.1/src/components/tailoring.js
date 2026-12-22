import { designs } from '../data/paths'

const path = d => new Path2D(d)
function fill(g,p,color) { g.fillStyle=color;g.fill(p) }
function stroke(g,p,width,color,x=0,y=0) {
  g.save()
  g.translate(x,y)
  g.lineWidth=width
  g.strokeStyle=color
  g.stroke(p)
  g.restore()
}
function shade(g,coords,colors) {
  const grad=g.createLinearGradient(...coords)
  colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
  return grad
}

// Woven rosettes use two overlapping layers of petals, with a quiet centre panel.
export function rosette(g,x,y,size) {
  g.save()
  g.translate(x,y)
  g.scale(size,size)
  const petal=path('M0 -7 C-5 -16 -24 -28 -9 -43 Q-4 -47 0 -54 Q4 -47 9 -43 C24 -28 5 -16 0 -7Z')
  const vein=path('M0 -9Q-2 -26 0 -47M0 -20Q-9 -28 -10 -36M0 -20Q9 -28 10 -36')
  for(let j=0;j<2;j++){
    for(let i=0;i<8;i++){
      fill(g,petal,'#f8d8ae0a')
      stroke(g,petal,1.1,'#fbe6c727')
      stroke(g,vein,.9,'#fcdfbc20')
      g.rotate(Math.PI/4)
    }
    g.scale(.62,.62)
    g.rotate(Math.PI/8)
  }
  g.restore()
}

export function piping(g,p,cord,w) {
  stroke(g,p,w+5,'#070a1836',1,3)
  stroke(g,p,w+2,'#08091b80')
  stroke(g,p,w,cord)
  stroke(g,p,w,'#43213435')
  stroke(g,p,w*.6,cord,0,-.6)
  stroke(g,p,w*.19,'#fff9e893',-.6,-w*.22)
}

function collar(g,fabric,cord){
  const back=path('M266 48 C279 5 521 5 534 48 L539 132 H261Z')
  fill(g,back,fabric)
  fill(g,back,shade(g,[400,15,400,110],['#040718bb','#03041855','#020719dc']))
  stroke(g,path('M266 48 C279 5 521 5 534 48'),4,cord)
  const front=path('M266 48 C280 75 333 75 374 84 Q398 88 400 110 Q402 88 426 84 C467 75 520 75 534 48 L539 121 C536 155 451 173 400 171 C349 173 264 155 261 121Z')
  g.save()
  g.shadowBlur=15;g.shadowColor='#04061bb0';g.shadowOffsetY=9
  fill(g,front,fabric)
  g.restore()
  fill(g,front,shade(g,[260,80,540,90],['#01051980','#ffffff14','#ffffff29','#10132954','#0104217a','#ffffff0f','#ffffff33','#10132945','#02041b90']))
  piping(g,path('M266 48 C280 75 333 75 374 84 Q398 88 400 110 Q402 88 426 84 C467 75 520 75 534 48'),cord,4.2)
  stroke(g,path('M261 120 C264 154 349 172 400 170 C451 172 536 154 539 120'),2.5,cord)
  stroke(g,path('M400 110V171'),6,'#050820a0')
  stroke(g,path('M402 109V169'),2,cord)
  g.setLineDash([2,3])
  stroke(g,path('M265 119 C270 150 349 166 400 164 C451 166 530 150 535 119'),.85,'#fff2d97a')
  g.setLineDash([])
}

function bead(g,x,y,r,cord){
  g.save()
  g.translate(x,y)
  const circle=new Path2D()
  circle.arc(0,0,r,0,Math.PI*2)
  fill(g,circle,cord)
  g.clip(circle)
  g.save()
  g.scale(r/50,r/50)
  for(let i=0;i<4;i++){
    const tuck=path('M-50 -12 C-22 -42 9 -27 15 -12 Q17 -5 13 -1')
    stroke(g,tuck,8,'#2b0b2730')
    stroke(g,tuck,3,'#270a2c8c')
    stroke(g,tuck,4,'#fff1f158',0,4)
    g.rotate(Math.PI/2)
  }
  g.restore()
  const lit=g.createRadialGradient(-.35*r,-.45*r,0,0,0,r)
  lit.addColorStop(0,'#fff9e6b0');lit.addColorStop(.6,'#fff1e300');lit.addColorStop(1,'#19091793')
  fill(g,circle,lit)
  g.restore()
}

export function fastener(g,art,x,y,size,cord,mounted=false){
  g.save()
  g.translate(x,y);g.scale(size,size);g.translate(-220,-130)
  g.lineCap=g.lineJoin='round'
  const grape=art===11
  const horizontal='M106 117 H192 Q221 93 242 113 Q258 130 242 147 Q221 167 192 143 H106 M238 117 H334 M238 143 H334'
  const clasp='M115 126 Q150 117 191 115 C247 72 258 184 191 145 Q161 141 115 134 M244 118 Q287 118 325 123 M244 142 Q287 142 325 137'
  const shape=path(art===0 ? horizontal : grape && mounted ? clasp : grape?'M210 93 Q216 154 189 220 M230 93 Q228 169 244 221':designs[art])
  const w=art===5?12:16
  g.save()
  g.shadowColor='#04051899';g.shadowBlur=8;g.shadowOffsetY=6
  stroke(g,shape,w+2,'#130d19a0')
  g.restore()
  stroke(g,shape,w,cord)
  stroke(g,shape,w,'#270c244d')
  stroke(g,shape,w*.79,cord,-.7,-1.2)
  stroke(g,shape,w*.36,'#fff3e04a',-1.5,-2)
  stroke(g,shape,w*.11,'#fff9ed8a',-2,-2.6)
  if(grape && mounted) bead(g,220,130,34,cord)
  else if(grape) bead(g,220,79,41,cord)
  else if(![2,5,10].includes(art)) bead(g,220,130,23,cord)
  g.restore()
}

// Flat silk embroidery on the shoulder, kept clear of the closures.
export function embroidery(g){
  g.save()
  g.globalAlpha=.67
  const stem=path('M4 490 Q124 450 160 344 Q188 261 262 230 M130 402 Q188 347 259 372 M157 352 Q166 270 128 241 M174 307 Q207 277 254 300')
  stroke(g,stem,2.5,'#afa18b')
  const leaf=path('M0 0Q10 -29 41 -37Q34 -8 0 0Z')
  for(const [x,y,a] of [[91,436,-1.1],[144,383,1],[161,332,-2],[198,368,.2],[207,293,-.8],[229,249,1],[156,303,-1.15]]){
    g.save()
    g.translate(x,y);g.rotate(a)
    fill(g,leaf,shade(g,[0,0,41,-37],['#99a8b52c','#c6cbc4c0']))
    stroke(g,path('M0 0L33 -30'),.85,'#f2d7b2')
    g.restore()
  }
  const petal=path('M0 0 C-24 -18 -25 -40 -7 -45 Q0 -42 6 -46 C29 -45 20 -13 0 0Z')
  for(const [x,y,r] of [[100,429,.53],[161,340,.87],[259,372,.48],[248,296,.34],[134,249,.44],[264,226,.62]]){
    g.save()
    g.translate(x,y);g.scale(r,r);g.rotate(y)
    for(let i=0;i<5;i++){
      g.rotate(Math.PI*.4)
      fill(g,petal,shade(g,[0,0,8,-46],['#ad839572','#ecc1cfdf']))
      stroke(g,petal,.9,'#ffe3c6c0')
      for(let j=-2;j<=2;j++) stroke(g,path('M0 0 Q'+j*9+' -24 '+j*6+' -39'),.65,'#ffead07c')
      stroke(g,path('M0 0L5 -18M0 0L-4 -12'),1.5,'#ffd091')
    }
    g.restore()
  }
  g.restore()
}

export function fabricLayer(g,{fabric,cord,pattern,garment},full=false){
  g.save()
  g.lineJoin=g.lineCap='round'
  const body=path(full?'M-22 567 L26 251 Q33 197 92 178 L275 112 H525 L708 178 Q767 197 774 251 L822 567Z':'M0 0H800V600H0Z')
  fill(g,body,fabric)
  g.save()
  g.clip(body)
  fill(g,body,shade(g,[0,190,800,250],['#05041877','#ffffff10','#0d0b273f','#ffffff15','#ffffff06','#0b0b2136','#ffffff19','#0c071e32','#07061d86']))
  fill(g,body,shade(g,[350,90,450,590],['#03091e61','#ffffff08','#1310272a','#03051b45']))
  if(full) embroidery(g)
  else if(pattern){
    for(let j=0;j<6;j++)for(let i=-1;i<7;i++){
      const x=64+i*140+(j%2)*70, y=35+j*116
      g.globalAlpha=Math.min(.86,Math.abs(x-400)/240)
      rosette(g,x,y,full ? .69 : .92)
    }
    g.globalAlpha=1
  }
  for(let y=0;y<650;y+=2.7)stroke(g,path('M0 '+y+'l800 -49'),.65,'#fff4eb0b')
  if(full){
    const sleeve=path('M85 181 Q161 286 121 562 M715 181 Q639 286 679 562')
    stroke(g,sleeve,4,'#0d0b253d')
    stroke(g,sleeve,1,'#fef3d841',1.5,0)
  }
  const front=path(full?'M400 135 V207 C400 338 640 329 681 567':garment?'M400 95V610':'M400 95V328 C400 480 630 470 820 558')
  g.save()
  g.shadowColor='#0803199a';g.shadowBlur=14;g.shadowOffsetX=5;g.shadowOffsetY=6
  stroke(g,front,17,fabric)
  g.restore()
  stroke(g,front,17,'#0a081830')
  piping(g,front,cord,full?3:4.5)
  g.setLineDash([2.5,4])
  stroke(g,front,1.1,'#ffe4c789',-7,7)
  g.restore()
  if(!full){g.translate(-320,-135);g.scale(1.8,1.68)}
  collar(g,fabric,cord)
  g.restore()
}
