import express from 'express'
import {randomBytes} from 'node:crypto'
import {resolve} from 'node:path'
import {mkdirSync,copyFileSync,readdirSync} from 'node:fs'
import {build} from 'vite'
import {makeApi} from './pankou.mjs'

export async function trialApp(dir,secure){
  const root=resolve(dir,'site')
  await build({mode:'trial',logLevel:'error',publicDir:false,build:{outDir:root,emptyOutDir:true}})
  mkdirSync(resolve(root,'media/previews'),{recursive:true})
  copyFileSync('public/favicon.svg',resolve(root,'favicon.svg'))
  for(const sub of ['media','media/previews']){
    for(const file of readdirSync('public/'+sub)){
      if(/^(butterfly|pipa|grape|gourd)(-[0-3])?(-[a-f0-9]+)?\.(jpg|webp)$/.test(file))
        copyFileSync('public/'+sub+'/'+file,resolve(root,sub,file))
    }
  }
  delete process.env.PANKOU_ADMIN_PASSWORD
  delete process.env.PANKOU_LOCAL_MODEL
  const api=await makeApi(dir,'',null)
  const app=express()
  app.disable('x-powered-by')
  const invite=randomBytes(24).toString('hex')
  const entry='/join/'+invite
  app.use((req,res,next)=>{
    res.set({'Referrer-Policy':'no-referrer','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
    if(req.path===entry&&req.method==='GET'){
      res.cookie('pankou_trial',invite,{httpOnly:true,secure,sameSite:'lax',maxAge:4*3600000})
      return res.redirect('/feiyi-trace/')
    }
    if(!req.headers.cookie?.split(/;\s*/).includes('pankou_trial='+invite))return res.status(403).send('请通过本次试用邀请链接进入。')
    next()
  })
  app.all('/api/pankou',api)
  app.use('/feiyi-trace',express.static(root,{index:'index.html'}))
  app.get('/feiyi-trace/{*path}',(req,res)=>{
    if(req.path.includes('.')||req.path.includes('/media/'))return res.sendStatus(404)
    res.sendFile('index.html',{root})
  })
  app.use((req,res)=>res.sendStatus(404))
  return {app,entry,close:api.close}
}
