import { makeApi } from './pankou.mjs'
import express from 'express'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'

const root=resolve('dist-server')
if(!existsSync(resolve(root,'index.html'))) throw Error('请先运行 npm run build:server')
const app=await makeApi(process.env.PANKOU_DATA_DIR)
app.use('/feiyi-trace',express.static(root))
app.get('/feiyi-trace/{*path}',(req,res)=>res.sendFile(resolve(root,'index.html')))
app.get('/',(req,res)=>res.redirect('/feiyi-trace/'))
const server=app.listen(Number(process.env.PORT||5190),'127.0.0.1',()=>{
  console.log('http://127.0.0.1:'+server.address().port+'/feiyi-trace/')
})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>app.close()))
