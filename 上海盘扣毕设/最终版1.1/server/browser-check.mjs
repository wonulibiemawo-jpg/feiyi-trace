import {temporaryMysql} from './test-mysql.mjs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { randomUUID } from 'node:crypto'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { works,courses } from '../src/data/pankou.js'

const dir=mkdtempSync(join(tmpdir(),'pankou-browser-'))
process.env.PANKOU_DATA_DIR=dir
process.env.PANKOU_MYSQL_URL=''
process.env.PANKOU_ADMIN_PASSWORD=randomUUID()
const browser=await chromium.launch()
const errors=[]
let vite,child,cleanupMysql
async function run(mode,url){
  const offline=mode==='offline'
  const p=await browser.newPage({viewport:{width:1366,height:900}})
  p.setDefaultTimeout(4200)
  p.on('pageerror',e=>errors.push([mode,p.url(),e.message]))
  p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Vue warn'))errors.push(m.text().slice(0,140))})
  p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
  await p.route('**/media/*.jpg',route=>route.abort())
  const button=name=>p.getByRole('button',{name,exact:true})
  async function go(path){
    await p.goto(url+path,{waitUntil:'domcontentloaded'})
    if(offline&&path)await p.reload()
    await p.locator('main h1').first().waitFor()
    assert.equal(await p.getByText('页面未能完整显示').count(),0,path)
  }
  await go('')
  const assertImages=async selector=>{
    await p.locator(selector).last().scrollIntoViewIfNeeded()
    await p.waitForFunction(selector=>{
      const imgs=[...document.querySelectorAll(selector)]
      return imgs.length===4&&imgs.every(i=>i.naturalWidth>0&&i.complete)
    },selector)
  }
  await assertImages('.still img')
  for(const width of [1366,390]){
    await p.setViewportSize({width,height:900})
    for(const f of ['琵琶扣','葫芦扣','葡萄钮','蝴蝶扣']){
      await p.locator('.choices button').filter({hasText:f}).click()
      await assertImages('.cards img')
      if(width===1366&&f==='琵琶扣'&&mode==='server')await p.locator('.practice').screenshot({path:join(dir,'pipa.jpg')})
      await button('重新洗牌').click()
      await assertImages('.cards img')
    }
    assert.equal(await p.evaluate(()=>document.body.scrollWidth),width)
  }
  await p.setViewportSize({width:1366,height:900})
  for(let i=0;i<4;i++){
    await p.locator('.still').nth(i).click()
    await p.waitForFunction(()=>document.querySelector('dialog video')?.currentTime>0)
    await button('关闭 ×').click()
  }
  console.log(mode,'4 videos, 16 steps and 4 covers OK')
  for(const route of ['history','works','studio','learn','community','events','account','admin','quiz',...works.map(w=>'detail/'+w.id),...courses.map(c=>'learn/'+c.id)]){
    await go(route)
    if(route.startsWith('learn/film-')){
      for(const step of await p.locator('.step-button').all()){
        await step.click()
        await p.waitForFunction(()=>document.querySelector('main figure img')?.naturalWidth>0)
      }
    }
  }
  console.log(mode,'routes OK')
  await go('account')
  await p.locator('.account-form input').first().fill('检查'+mode)
  if(!offline)await p.locator('[type=password]').first().fill(randomUUID())
  await button(offline?'进入个人中心':'注册').click()
  await button('退出登录').waitFor()
  await p.getByText(/个人学习报告/).click()
  await p.locator('.week').waitFor()
  await go('gallery')
  await button('下一件').click()
  await p.locator('.label h2').getByText('琵琶扣').waitFor()
  for(let i=0;i<3;i++)await p.getByLabel('走线进度').press('End')
  await p.getByText('一枚琵琶扣盘好了').waitFor()
  await button('蝴蝶扣怎么做？').click()
  await p.locator('.guide article').first().waitFor()
  await go('quiz?daily=1')
  await p.locator('.numbers button').nth(4).waitFor()
  assert.equal(await p.locator('.numbers button').count(),5)
  await go('studio?knot=bow-loop')
  await button('3D 试色').click()
  await p.getByLabel('展示角度').press('End')
  await button('回到正面').click()
  await p.locator('.tones summary').click()
  await p.locator('.tones button').first().click()
  await p.getByRole('button',{name:/黛蓝配月白/}).click()
  await button('存入我的设计').click()
  await p.getByText('已存入个人中心 · 作品集').first().waitFor()
  await go('account')
  await button('作品集').first().click()
  await p.getByText('继续设计或导出 ↗').first().click()
  await button('更新原作品').click()
  await p.getByText('已更新原作品').first().waitFor()
  await go('community/first-knot')
  await p.getByRole('button',{name:/点赞/}).click()
  await p.getByRole('button',{name:/已赞/}).waitFor()
  await go('detail/pipa')
  await button('收藏资料').click()
  await button('取消收藏').waitFor()
  await go('learn/film-pipa')
  await button('标记已查看').click()
  await button('已查看').waitFor()
  await go('quiz?course=film-pipa')
  const scope=p.getByLabel('答题范围')
  await p.locator('.option').first().click()
  p.once('dialog',dialog=>dialog.dismiss())
  await scope.selectOption('cord')
  assert.equal(await scope.inputValue(),'film-pipa')
  await p.locator('.option input:checked').waitFor()
  p.once('dialog',dialog=>dialog.accept())
  await scope.selectOption('cord')
  await p.waitForURL(/course=cord$/)
  await p.locator('.option input:checked').waitFor({state:'detached'})
  await scope.selectOption('film-pipa')
  await p.waitForURL(/course=film-pipa$/)
  for(let i=0;i<30;i++){
    await p.locator('.quiz-form fieldset').last().locator('label').first().click()
    if(await button('提交答卷').count()){await button('提交答卷').click();break}
    await button('下一题').click()
    await p.waitForTimeout(340)
  }
  await p.locator('.score').waitFor()
  await p.locator('.result-item a').filter({hasText:'第 2 步'}).click()
  await p.locator('.step-button[aria-current=step]').filter({hasText:'捏住环根'}).waitFor()
  await go('quiz?review=1')
  await p.locator('.quiz-form').waitFor()
  await go('events/open-studio')
  await button('模拟报名').click()
  await button('取消报名').click()
  await button('模拟报名').waitFor()
  console.log(mode,'account, favorite, study, submit, register/cancel OK')
  if(!offline){
    const res=await p.request.post(new URL('/api/pankou',url).href,{data:{action:'login',input:{name:'站点管理员',password:process.env.PANKOU_ADMIN_PASSWORD}}})
    assert.equal(res.status(),200)
    await go('admin')
    await button('进入管理页').click()
    await p.getByText('当前数据库 · '+(cleanupMysql?'MySQL':'SQLite'),{exact:true}).waitFor()
    await button('数据大屏').click()
    await button('大屏查看').click()
    await button('退出大屏').click()
    for(const name of ['制作步骤','题库管理','盘扣资料']){
      await button(name).click()
      await p.locator('.manager .record-row').first().getByText('编辑').click()
      await button('保存并发布').click()
      await p.locator('dialog').waitFor({state:'hidden'})
    }
    await button('用户管理').click()
    await p.getByPlaceholder('搜索昵称').fill('检查'+mode)
    await button('禁用').waitFor()
    await button('素材管理').click()
    await p.locator('form select').first().selectOption('step-film-pipa-0')
    await p.locator('input[type=file]').setInputFiles('public/media/pipa.jpg')
    await p.getByLabel('拍摄人或来源').fill('本地测试')
    await p.getByLabel('使用授权').fill('本人拍摄')
    await button('上传素材').click()
    await button('移除当前素材').waitFor()
    assert.ok(await p.locator('figure img').first().getAttribute('src').then(s=>s.includes('/api/pankou/files/')))
    p.once('dialog',dialog=>dialog.accept())
    await button('移除当前素材').click()
    await button('移除当前素材').waitFor({state:'hidden'})
    const endpoint=new URL('/api/pankou',url).href
    const editStep=async practice=>{
      const {state}=await (await p.request.get(endpoint)).json()
      const course='film-pipa'
      const item=state.content.courses.find(c=>c.id===course).steps[0]
      const response=await p.request.post(endpoint,{data:{action:'content',input:{kind:'steps',course,id:0,revision:state.revision,item:{...item,practice}}}})
      assert.equal(response.status(),200)
    }
    const {state}=await (await p.request.get(endpoint)).json()
    const duplicate={...state.content.works[0],course:'flower',source:'测试',name:'测试同图款'+mode}
    const added=await p.request.post(endpoint,{data:{action:'content',input:{kind:'works',revision:state.revision,item:duplicate}}})
    assert.equal(added.status(),200)
    const {result:{id}}=await added.json()
    await go('detail/'+id)
    await p.getByText('试在衣襟上').click()
    await p.locator('.caption strong').getByText(duplicate.name).waitFor()
    assert.equal(await p.locator('.samples button[aria-pressed=true]').count(),1)
    assert.match(await p.locator('.caption a').filter({hasText:'看步骤'}).getAttribute('href'),/learn\/flower$/)
    await button('存入我的设计').click()
    await p.getByText('已存入个人中心 · 作品集').first().waitFor()
    const saved=(await (await p.request.get(endpoint)).json()).state.designs[0]
    assert.equal(saved.model.workId,id)
    await go('studio?id='+saved.id)
    await p.locator('.caption strong').getByText(duplicate.name).waitFor()
    await editStep(false)
    await go('')
    await p.reload()
    await p.locator('.choices button').filter({hasText:'琵琶扣'}).click()
    await p.waitForFunction(()=>document.querySelectorAll('.cards img').length===3)
    await editStep(true)
    console.log(mode,'admin, users, upload and practice sync OK')
  }
  await p.close()
}
try{
  const modes=process.argv.length>2?process.argv.slice(2):['server','dev','offline']
  if(process.env.PANKOU_TEST_LOCAL_MYSQL==='1'&&modes.some(m=>m!=='offline')){
    const db=await temporaryMysql()
    cleanupMysql=db.close
    process.env.PANKOU_MYSQL_URL=db.url
  }
  for(const mode of modes){
    if(mode==='offline')await run(mode,pathToFileURL('双击看盘扣.html').href+'#/')
    if(mode==='dev'){
      vite=await createServer({server:{host:'127.0.0.1',port:5297}})
      await vite.listen()
      await run(mode,vite.resolvedUrls.local[0])
    }
    if(mode==='server'){
      child=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','inherit']})
      const [out]=await Promise.race([
        once(child.stdout,'data'),
        once(child,'exit').then(([code])=>{throw Error('服务未启动，退出码 '+code)})
      ])
      await run(mode,String(out).trim())
    }
  }
  assert.deepEqual(errors,[])
}finally{
  try{
    if(errors.length) console.log(errors.slice(0,5))
    await browser.close()
    if(vite) await vite.close()
    if(child&&child.exitCode===null){child.kill();await once(child,'exit')}
    rmSync(dir,{recursive:true,force:true})
  }finally{await cleanupMysql?.()}
}
