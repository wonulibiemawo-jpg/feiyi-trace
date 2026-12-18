import express from 'express'
import {createHash,randomUUID} from 'node:crypto'
import {mkdirSync,createWriteStream} from 'node:fs'
import {open,unlink,copyFile,constants} from 'node:fs/promises'
import {join} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {Transform} from 'node:stream'
import {storage} from './storage.mjs'
import {mediaTargets} from '../src/data/media.js'

function fail(status,message){throw Object.assign(Error(message),{status})}
function format(buf){
  if(buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&buf.toString('ascii',12,16)==='IHDR')return 'png'
  if(buf.subarray(0,3).toString('hex')==='ffd8ff')return 'jpg'
  if(buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,12)==='WEBP')return 'webp'
  if(buf.toString('ascii',4,8)==='ftyp'&&/^(isom|iso[2-9]|mp4[12]|avc1|M4V )/.test(buf.toString('ascii',8,12)))return 'mp4'
  if(buf.subarray(0,4).toString('hex')==='1a45dfa3'&&buf.includes('webm'))return 'webm'
}
export function installUploads(app,folder,conn,identify,log){
  const dir=join(folder,'uploads')
  mkdirSync(dir,{recursive:true})
  const route='/api/pankou/files'
  app.use(route,(req,res,next)=>{
    res.setHeader('X-Content-Type-Options','nosniff')
    next()
  },express.static(dir,{index:false,redirect:false,dotfiles:'deny'}))
  app.post('/api/pankou/upload',async(req,res)=>{
    const temp=join(dir,'.'+randomUUID())
    let created
    try{
      async function authorize(db){
        const {user}=await identify(db,req)
        if(user?.role!=='admin'||req.headers['sec-fetch-site']==='cross-site')fail(403,'需要管理员权限。')
        return user
      }
      await conn.transaction(authorize)
      const {id,remove,credit,permission}=req.query
      const video=typeof id==='string'&&id.startsWith('video-')
      const max=(video?200:8)*1024*1024
      let file,bytes=0
      if(remove!=='1'){
        if(typeof credit!=='string'||!credit.trim()||credit.length>100||typeof permission!=='string'||!permission.trim()||permission.length>100)fail(400,'请填写素材来源和使用授权说明。')
        if(!Number(req.headers['content-length'])||Number(req.headers['content-length'])>max)fail(413,'文件为空或超过大小限制。')
        const hash=createHash('sha256')
        await pipeline(req,new Transform({transform(chunk,_,next){
          bytes+=chunk.length
          if(bytes>max)return next(Object.assign(Error('文件过大。'),{status:413}))
          hash.update(chunk)
          next(null,chunk)
        }}),createWriteStream(temp,{flags:'wx'}))
        const input=await open(temp,'r')
        const header=Buffer.alloc(128)
        try{await input.read(header,0,128,0)}finally{await input.close()}
        const ext=format(header)
        if(!ext||bytes<32||video!==['mp4','webm'].includes(ext))fail(415,'文件格式不符，请检查图片或视频。')
        file=hash.digest('hex')+'.'+ext
      }
      const result=await conn.transaction(async db=>{
        const user=await authorize(db)
        const version=(await db.get('SELECT version FROM site_lock WHERE id=1')).version
        if(Number(req.query.revision)!==version)fail(409,'内容有变动，请刷新后再上传。')
        const store=storage(db),state=await store.load(),before=store.rows(state)
        const target=mediaTargets(state.works,state.courses).find(t=>t.id===id)
        if(!target)fail(404,'展示位置不存在。')
        const old=state.media.find(m=>m.id===id)
        if(!file&&!old)fail(404,'该位置没有上传素材。')
        if(file&&file===old?.file&&credit===old?.credit&&permission===old?.permission)fail(409,'该位置已关联相同文件和来源。')
        state.media=state.media.filter(m=>m.id!==id)
        if(file){
          try{await copyFile(temp,join(dir,file),constants.COPYFILE_EXCL);created=file}catch(e){if(e.code!=='EEXIST')throw e}
          const duration=Number(req.query.duration)
          if(video&&(!Number.isFinite(duration)||duration<=0))fail(400,'无法读取视频时长。')
          state.media.push({id,file,bytes,credit:credit.trim(),permission:permission.trim(),uploaded:true,duration:video?Math.ceil(duration):undefined})
        }
        await store.commit(state,before)
        await db.run('UPDATE site_lock SET version=version+1 WHERE id=1')
        await log(db,user.id,file?(old?'替换素材':'上传素材'):'移除素材',target.name)
        return old?.uploaded&&old.file!==file?old.file:null
      })
      created=null
      if(result)await conn.transaction(async db=>{
        const used=(await storage(db).load()).media.some(m=>m.file===result)
        if(!used&&/^[a-f0-9]{64}[.](jpg|png|webp|mp4|webm)$/.test(result))await unlink(join(dir,result)).catch(()=>{})
      })
      res.json({ok:true})
    }catch(e){
      if(!e.status)console.error('Upload failed',e.code||e.name,e.stack?.split('\n')[1])
      if(created)await unlink(join(dir,created)).catch(()=>{})
      res.status(e.status||500).json({message:e.status?e.message:'素材保存失败，请重试。'})
    }finally{await unlink(temp).catch(()=>{})}
  })
}
