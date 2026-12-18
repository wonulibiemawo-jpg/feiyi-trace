// Encode the 20 teaching stills without changing their dimensions or originals.
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {films} from '../src/data/films.js'
const browser=await chromium.launch()
try{
  const page=await browser.newPage()
  const folder='public/media/previews'
  mkdirSync(folder,{recursive:true})
  const manifest={}
  for(const film of films)for(const suffix of ['','-0','-1','-2','-3']){
    const file=film.id+suffix+'.jpg'
    const bytes=readFileSync('public/media/'+file)
    const encoded=await page.evaluate(async data=>{
      const img=new Image()
      img.src='data:image/jpeg;base64,'+data
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.naturalWidth
      canvas.height=img.naturalHeight
      canvas.getContext('2d').drawImage(img,0,0)
      return canvas.toDataURL('image/webp',.81).split(',')[1]
    },bytes.toString('base64'))
    const result=Buffer.from(encoded,'base64')
    if(result.length>=bytes.length)continue
    const hash=createHash('sha256').update(bytes).digest('hex')
    const name=film.id+suffix+'-'+hash.slice(0,10)+'.webp'
    writeFileSync(folder+'/'+name,result)
    manifest[file]={name,hash}
  }
  writeFileSync(folder+'/manifest.json',JSON.stringify(manifest,null,2))
}finally{await browser.close()}
