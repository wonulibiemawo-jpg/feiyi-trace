import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {existsSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import QRCode from 'qrcode'
import {trialApp} from './trial-app.mjs'

const dir=resolve('.pankou-data/trial')
const file=resolve(dir,'control.txt')
const control='http://127.0.0.1:5198'
const mode=process.argv[2]
const token=randomBytes(24).toString('hex')
const localIp=Object.values(networkInterfaces()).flat().filter(i=>!i.internal&&i.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address)).map(i=>i.address)
let server,trial,tunnel,stopping=false,panel,expiry
async function stop(error){
  if(stopping)return
  stopping=true
  if(error){console.error(error.message);process.exitCode=1}
  clearTimeout(expiry)
  if(tunnel?.exitCode===null)tunnel.kill()
  for(const s of [server,panel])if(s?.listening){s.close();s.closeAllConnections()}
  if(existsSync(file)&&readFileSync(file,'utf8')===token)unlinkSync(file)
  await trial?.close()
  console.log('本次试用已关闭。')
}
function publicUrl(port){
  return new Promise((ok,fail)=>{
    const exe=resolve('.pankou-data/runtime/cloudflared.exe')
    tunnel=spawn(existsSync(exe)?exe:'cloudflared',['tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:'+port],{windowsHide:true,stdio:['ignore','pipe','pipe']})
    let url,connected=false,log=''
    const timeout=setTimeout(()=>fail(Error('连接 Cloudflare 超时，请检查网络或使用同 Wi-Fi 测试。')),50000)
    function onData(chunk){
      log=(log+chunk).slice(-16000)
      url=log.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/)?.[0]
      if(url&&log.includes('Registered tunnel connection')&&!connected){
        connected=true;clearTimeout(timeout);ok(url)
      }
    }
    tunnel.stdout.on('data',onData)
    tunnel.stderr.on('data',onData)
    tunnel.on('error',()=>{clearTimeout(timeout);fail(Error('无法启动 cloudflared，请检查客户端文件。'))})
    tunnel.on('exit',()=>{
      clearTimeout(timeout)
      if(connected){if(!stopping)void stop(Error('穿透连接已断开。'));return}
      const reason=/forbidden by its access permissions|permission denied/i.test(log)?'本机网络策略阻止了连接。':/no such host|lookup .* failed/i.test(log)?'域名解析失败。':'未能建立外网连接。'
      fail(Error(reason+'请检查网络，或使用同 Wi-Fi 测试。'))
    })
  })
}
async function verifyEntry(base,entry){
  // A registered connector can precede DNS propagation. Never follow an external redirect.
  for(let i=0;i<5&&!stopping;i++){
    try{
      const opts={redirect:'manual',signal:AbortSignal.timeout(5000)}
      const r=await fetch(base+entry,opts)
      const cookie=r.headers.get('set-cookie')?.split(';')[0]
      await r.body?.cancel()
      if(r.status===302&&r.headers.get('location')==='/feiyi-trace/'&&cookie==='pankou_trial='+entry.slice(6)){
        const home=await fetch(base+'/feiyi-trace/',{...opts,headers:{cookie}})
        if(home.ok&&(await home.text()).includes('id="app"'))return
      }
    }catch{}
    if(i<4)await new Promise(resolve=>setTimeout(resolve,1800))
  }
  throw Error('邀请入口或首页未通过访问检查，未生成二维码。请稍后重试。')
}
async function start(){
  if(!['lan','online','check'].includes(mode))throw Error('请选择测试模式。')
  if(mode==='lan'&&!localIp.length)throw Error('未找到局域网地址，请先连接 Wi-Fi 或网线。')
  mkdirSync(dir,{recursive:true})
  let html='正在启动…'
  panel=createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','text/html;charset=utf-8')
    if(req.headers.host!=='127.0.0.1:5198')return res.writeHead(403).end()
    if(req.method==='POST'&&req.url==='/stop'&&req.headers['x-stop']===token){
      res.end('已关闭',()=>void stop());return
    }
    if(req.url!=='/'+token)return res.writeHead(404).end()
    res.end(html)
  }).listen(5198,'127.0.0.1')
  await once(panel,'listening')
  writeFileSync(file,token)
  console.log('正在构建试用版，请保持窗口开启…')
  trial=await trialApp(resolve(dir,mode==='check'?'self-check':'participants'),mode==='online')
  if(stopping)return trial.close()
  server=createServer((req,res)=>{
    if(mode==='lan'&&!localIp.includes(req.socket.localAddress))return res.writeHead(403).end()
    trial.app(req,res)
  }).listen(0,mode==='lan'?'0.0.0.0':'127.0.0.1')
  await once(server,'listening')
  const port=server.address().port
  const bases=mode==='online'?[await publicUrl(port)]:mode==='lan'?localIp.map(ip=>'http://'+ip+':'+port):['http://127.0.0.1:'+port]
  const cards=[]
  for(const base of bases){
    if(mode!=='lan')await verifyEntry(base,trial.entry)
    if(stopping)return
    const url=base+trial.entry
    const qr=await QRCode.toDataURL(url,{width:260,margin:3})
    cards.push('<section><img alt="试用二维码" src="'+qr+'"><a href="'+url+'">'+url+'</a><button onclick="copy(this)">复制邀请链接</button></section>')
    console.log('邀请链接',url)
  }
  html=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>上海盘扣 · 邀请试用</title>
  <style>body{background:#faf7f3;text-align:center;color:#20233b;font:17px/1.7 system-ui;margin:5vh auto;padding:16px}h1{font-family:serif}section{display:inline-block;max-width:360px;padding:20px;margin:12px;background:white;border:1px solid #dbcfc7;border-radius:12px}a{display:block;overflow-wrap:anywhere;color:#844054}button{padding:12px 22px;background:#303756;color:white;border:0;border-radius:7px;cursor:pointer;margin:16px}img{max-width:100%}</style>
  <h1>上海盘扣 · 邀请试用</h1><p>${mode==='lan'?'请连接同一局域网。若有多个地址，请选择电脑当前联网的网卡。':mode==='online'?'外网临时链接已生成。请先用手机流量试开。':'本机自检'}<br>只发给受邀同学。请用昵称和临时密码，勿提交个人资料。</p>
  ${cards.join('')}<p>保持电脑联网和启动窗口开启，4 小时后自动关闭。重新启动后请分享新链接。</p>
  <button onclick="endTrial()">结束本次试用</button><script>
  async function copy(b){const url=b.previousElementSibling.href;try{await navigator.clipboard.writeText(url);b.textContent='已复制'}catch{prompt('复制以下链接',url)}}
  async function endTrial(){const r=await fetch('/stop',{method:'POST',headers:{'x-stop':location.pathname.slice(1)}});if(r.ok)document.body.textContent='已结束试用，原链接已失效。'}
  </script></html>`
  if(stopping)return
  expiry=setTimeout(()=>void stop(),4*3600000)
  const page=control+'/'+token
  console.log('本机二维码面板（请勿分享面板地址）',page)
  if(mode!=='check')spawn('rundll32.exe',['url.dll,FileProtocolHandler',page],{windowsHide:true,stdio:'ignore'}).on('error',()=>console.log('请手动打开上方本机面板'))
}
if(mode==='stop'){
  try{
    const key=readFileSync(file,'utf8')
    const res=await fetch(control+'/stop',{method:'POST',headers:{'x-stop':key},signal:AbortSignal.timeout(3000)})
    console.log(res.ok?'已关闭本次试用。':'未找到匹配的试用窗口。')
  }catch{console.log('未检测到运行中的测试面板。')}
}else{
  for(const s of ['SIGINT','SIGTERM'])process.once(s,()=>void stop())
  try{await start()}catch(e){
    await stop(e.code==='EADDRINUSE'?Error('测试面板端口已被占用。如已启动试用，请先关闭。'):e)
    if(mode==='online')console.log('备用方式：同一网络下双击「启动同WiFi测试.cmd」，异地可发送「前期材料/09 试用与验收/上海盘扣试用版.html」或版本归档中的「双击看盘扣.html」。')
  }
}
