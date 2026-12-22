import {temporaryMysql} from './test-mysql.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import {reviewLink,stepKey} from '../src/data/reviewLinks.js'
import {challenge} from '../src/data/insights.js'
import { dayKey } from '../src/data/journal.js'
import { connect } from './database.mjs'
import { initialize } from './storage.mjs'
import { works,questions,courses } from '../src/data/pankou.js'
import { makeApi } from './pankou.mjs'

async function testDatabase(t){
  if(process.env.PANKOU_TEST_LOCAL_MYSQL!=='1')return ''
  const db=await temporaryMysql()
  t.after(db.close)
  return db.url
}

test('站点管理、学员访问和数据库重启',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'pankou-test-'))
  const password=randomUUID()
  process.env.PANKOU_ADMIN_PASSWORD=password
  let app,server,url
  const database=await testDatabase(t)
  async function open(){
    app=await makeApi(dir,database,{provider:'Ollama',model:'test-only'})
    server=app.listen(0,'127.0.0.1')
    await once(server,'listening')
    url='http://127.0.0.1:'+server.address().port+'/api/pankou'
  }
  async function close(){await new Promise(r=>server.close(r));await app.close()}
  await open()
  t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true})})
  const cookies={}
  async function call(actor,action,input={},status=200){
    const res=await fetch(url,{method:action?'POST':'GET',headers:{cookie:cookies[actor]||'','content-type':'application/json'},body:action?JSON.stringify({action,input}):undefined})
    const payload=await res.json()
    assert.equal(res.status,status,action+' '+(payload.message||''))
    if(res.headers.has('set-cookie'))cookies[actor]=res.headers.get('set-cookie').split(';')[0]
    return payload
  }
  const admin=await call('a','login',{name:'站点管理员',password})
  let revision=admin.state.revision
  const member=await call('u','signup',{name:'学员甲',password})
  const owner=member.state.currentId
  const edit=async (params,status=200)=>{
    const response=await call('a','content',{revision,...params},status)
    if(status===200)revision=response.state.revision
    return response
  }
  await t.test('访客与学员无权改动内容，无答案及解析泄露',async()=>{
    await call('guest','content',{},401)
    await call('u','content',{},403)
    for(const q of member.state.content.questions)assert.ok(!('answer' in q||'explanation' in q))
    assert.equal(admin.state.content.questions.length,31)
  })
  await t.test('作品更新、删除权限和点赞去重',async()=>{
    const model={art:14,garment:0,pattern:1,fabric:'#24534d',cord:'#f1cc90',x:400,y:328,size:100}
    const {id}=(await call('u','design',{model})).state.designs[0]
    await call('a','design',{id,model},404)
    await call('a','deleteDesign',{id},404)
    const result=await call('u','design',{id,model:{...model,size:80}})
    assert.equal(result.state.designs.length,1)
    assert.equal(result.state.designs[0].model.size,80)
    assert.equal((await call('u','deleteDesign',{id})).state.designs.length,0)
    for(const liked of [true,true,false]){
      const p=(await call('u','likePost',{id:'first-knot',liked})).state.posts.find(p=>p.id==='first-knot')
      assert.equal(p.likeCount,Number(liked))
      assert.equal(p.liked,liked)
      assert.ok(!('likes' in p))
    }
  })
  await t.test('每日挑战、权限隔离和学习统计',async()=>{
    assert.ok(!member.state.dashboard)
    const daily=dayKey()
    const selected=challenge(admin.state.content.questions,daily)
    assert.equal(selected.length,5)
    const answers=Object.fromEntries(selected.map(q=>[q.id,q.answer]))
    await call('u','quiz',{daily:'2000-01-01',answers},409)
    await call('u','quiz',{daily,answers:{}},400)
    const result=await call('u','quiz',{daily,answers})
    assert.equal(result.state.attempts[0].wrong.length,0)
    assert.equal((await call('a')).state.dashboard.accuracy,'100%')
  })
  await t.test('本地模型接口、人工审核权限和故障回退',async t=>{
    const request=globalThis.fetch
    let fail=false
    t.mock.method(globalThis,'fetch',(target,options)=>{
      if(target!=='http://127.0.0.1:11434/api/chat')return request(target,options)
      if(fail)throw Error('offline')
      const content=JSON.parse(options.body).messages[1].content
      return Response.json({message:{content:content.includes('纸盒')?'资料匹配':'待人工复核'}})
    })
    const ask=(actor,input)=>fetch(url+'/assist',{method:'POST',headers:{cookie:cookies[actor]||'','content-type':'application/json'},body:JSON.stringify({action:'assist',input})})
    const id='first-knot'
    assert.equal((await ask('u',{id})).status,403)
    assert.match((await (await ask('a',{id})).json()).text,/待人工复核/)
    assert.match((await (await ask('guest',{question:'蝴蝶扣需要什么材料'})).json()).text,/资料匹配/)
    fail=true
    assert.equal((await ask('a',{id})).status,503)
    assert.equal((await call('a')).state.posts.find(p=>p.id===id).status,'approved')
  })
  const work={...admin.state.content.works[0],source:'个人习作',name:'试验扣'}
  await t.test('新建、修改、并发冲突、收藏清理与关联保护',async()=>{
    const {result:{id}}=await edit({kind:'works',item:work})
    const model={workId:id,art:work.art,garment:0,pattern:1,fabric:'#24534d',cord:'#f1cc90',x:400,y:328,size:100}
    await call('u','design',{model:{...model,art:5}},400)
    const created=(await call('u','design',{model})).state.designs[0]
    assert.equal(created.model.workId,id)
    await call('u','deleteDesign',{id:created.id})
    await call('u','favorite',{id,saved:true})
    await edit({kind:'works',id,item:{...work,name:'更新后的试验扣'}})
    await edit({kind:'works',revision:1,item:work},409)
    assert.equal((await call('guest')).state.content.works.at(-1).name,'更新后的试验扣')
    await edit({kind:'works',id,remove:true})
    assert.deepEqual((await call('u')).state.favorites[owner],[])
    await edit({kind:'works',id:'butterfly',remove:true},409)
  })
  await t.test('步骤删除后进度和笔记重排，已写笔记的步骤不可误删',async()=>{
    const course='cord'
    const step={kind:'steps',course,item:{title:'测试',body:'说明',tip:'提示'}}
    const {result:{id}}=await edit(step)
    await edit({...step,id})
    const steps=(await call('a')).state.content.courses.find(c=>c.id===course).steps
    const item={course,prompt:'回看测试',options:['对','错'],answer:1,explanation:'测试',reference:stepKey(steps[id],id)}
    await edit({kind:'questions',item:{...item,reference:'invalid'}},400)
    const added=await edit({kind:'questions',item})
    assert.equal(reviewLink(item,added.state.content.courses).to,'/learn/cord?step=4#current-step')
    await call('u','step',{id:course,index:id})
    await call('u','journal',{owner,kind:'note',id:course,index:id,text:'要点'})
    await edit({kind:'steps',id,course,remove:true},409)
    await edit({kind:'steps',id:0,course,remove:true})
    const {state}=await call('u')
    assert.equal(reviewLink(item,state.content.courses).to,'/learn/cord?step=3#current-step')
    assert.equal(reviewLink({id:5,course},state.content.courses).to,'/learn/cord')
    await edit({kind:'questions',id:added.result.id,remove:true})
    assert.deepEqual(state.progress[owner][course],[id-1])
    assert.equal(state.journals[owner].notes['cord:'+(id-1)].text,'要点')
  })
  await t.test('题库增删改、服务端判分、原错题保留与持久化',async()=>{
    const item={course:'cord',prompt:'新题',options:['一','二','三'],answer:1,explanation:'选二'}
    await edit({kind:'questions',item:{...item,answer:5}},400)
    const {result:{id}}=await edit({kind:'questions',item})
    const questions=(await call('a')).state.content.questions.filter(q=>q.course==='cord')
    const answers=Object.fromEntries(questions.map(q=>[q.id,q.id===id?0:q.answer]))
    const response=await call('u','quiz',{course:'cord',answers})
    assert.deepEqual(response.state.attempts[0].wrong,[id])
    await call('a','quiz',{reviewAll:true,answers:{[id]:1}},400)
    await call('u','quiz',{reviewAll:true,answers:{[id]:1}})
    await call('u','quiz',{reviewAll:true,answers:{[id]:1}},400)
    await call('u','quiz',{retry:response.result.id,answers:{[id]:1}})
    await edit({kind:'questions',id,item:{...item,prompt:'第二版'}})
    await edit({kind:'questions',id,remove:true})
    await close();await open()
    const {state}=await call('u')
    assert.equal(state.attempts.find(a=>a.id===response.result.id).review[0].prompt,'新题')
    assert.equal(state.revision,revision)
    assert.equal(state.attempts[0].wrong.length,0)
  })
  await t.test('投稿审核、评论回复、编辑后重新审核',async()=>{
    const data={type:'作品分享',title:'琵琶扣练习',body:'刚学会了琵琶扣，分享我的制作心得。',images:[]}
    await call('u','savePost',{...data,images:['bad']},400)
    const {result:{id}}=await call('u','savePost',data)
    const visible=async()=> (await call('guest')).state.posts.some(p=>p.id===id)
    assert.equal(await visible(),false)
    await call('u','review',{id,status:'approved'},403)
    await call('a','review',{id,status:'rejected',reason:''},400)
    await call('a','review',{id,status:'approved'})
    assert.ok(await visible())
    const {state}=await call('u','comment',{id,body:'谢谢'})
    const parentId=state.comments.find(c=>c.postId===id).id
    await call('a','comment',{id,parentId,body:'很棒'})
    await call('u','savePost',{...data,id})
    assert.equal(await visible(),false)
    await call('u','comment',{id,body:'测试'},403)
  })
  await t.test('截止、满员、取消与重复报名',async()=>{
    const event={title:'测试活动',description:'体验活动',location:'上海',capacity:1,mode:'线下体验',time:'2099-10-21T12:00',deadline:'2099-10-20T12:00'}
    const {state}=await call('a','saveEvent',event)
    const id=state.events.find(e=>e.title===event.title).id
    await call('u','register',{id})
    await call('u','register',{id})
    await call('a','register',{id},409)
    await call('u','cancelRegistration',{id})
    await call('a','register',{id})
    await call('a','saveEvent',{...event,id,deadline:'2020-01-01T00:00'})
    await call('u','register',{id},409)
    await call('a','cancelEvent',{id})
    await call('u','register',{id},409)
  })
  await t.test('上传权限、格式、去重、缓存冲突、步骤关联和删除',async()=>{
    const body=readFileSync('public/media/pipa.jpg')
    async function upload(status,actor='a',data=body,remove='0'){
      const params=new URLSearchParams({id:'step-film-pipa-1',revision,credit:'本人',permission:'本人拍摄',remove})
      const res=await fetch(url+'/upload?'+params,{method:'POST',headers:{cookie:cookies[actor]},body:data})
      assert.equal(res.status,status,await res.text())
    }
    await upload(403,'u')
    await upload(415,'a','invalid')
    await upload(200)
    await upload(409)
    const {state}=await call('a')
    revision=state.revision
    const image=state.media.find(m=>m.id==='step-film-pipa-1')
    assert.equal((await fetch(url+'/files/'+image.file)).status,200)
    await upload(409)
    await upload(200,'a',null,'1')
    assert.equal((await fetch(url+'/files/'+image.file)).status,404)
  })
  await t.test('口述访谈视频位置上传与撤下（使用测试库和课程片段）',async()=>{
    const id='video-interview'
    for(const remove of ['0','1']){
      const state=(await call('a')).state
      const params=new URLSearchParams({id,revision:state.revision,credit:'测试素材',permission:'内部测试',duration:'120',remove})
      const res=await fetch(url+'/upload?'+params,{method:'POST',headers:{cookie:cookies.a},body:remove==='1'?null:readFileSync('public/media/pipa.mp4')})
      assert.equal(res.status,200,await res.text())
      const media=(await call('guest')).state.media.find(m=>m.id===id)
      assert.equal(!!media,remove==='0')
    }
  })
  await t.test('账号状态、角色、注销旧会话与日志可见范围',async()=>{
    const id=owner,login={name:'学员甲',password}
    await call('other','signup',login,409)
    await call('u','userRole',{id,role:'admin'},403)
    await call('a','userStatus',{id:admin.state.currentId,disabled:true},403)
    await call('a','userStatus',{id,disabled:true})
    await call('u','favorite',{id:'pipa',saved:true},401)
    await call('u','login',login,403)
    await call('a','userStatus',{id,disabled:false})
    await call('a','userRole',{id,role:'admin'})
    assert.ok((await call('u','login',login)).state.isAdmin)
    await call('u','userStatus',{id,disabled:true},403)
    await call('a','userRole',{id,role:'member'})
    assert.equal((await call('u')).state.currentId,'')
    assert.equal((await call('u','login',login)).state.logs,undefined)
    assert.ok((await call('a')).state.logs.some(l=>l.action_name==='禁用账号'))
  })
})

test('旧库只补一次新增图鉴与判断题，保留编辑和下架结果',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'pankou-upgrade-'))
  const db=await connect(dir,await testDatabase(t))
  t.after(async()=>{await db.close();rmSync(dir,{recursive:true,force:true})})
  const seed={works,questions,courses,favorites:{},progress:{}}
  await initialize(db,{...seed,works:[{...works[0],name:'自定义名称'}],questions:questions.slice(0,28)})
  await db.transaction(async tx=>tx.run('DELETE FROM site_lock WHERE id=2'))
  await initialize(db,seed)
  await db.transaction(async tx=>{
    assert.equal((await tx.all('SELECT id FROM works')).length,4)
    assert.equal(JSON.parse((await tx.get('SELECT data FROM works WHERE id=?',works[0].id)).data).name,'自定义名称')
    assert.equal((await tx.all('SELECT id FROM questions')).length,31)
    await tx.run('DELETE FROM questions WHERE id=?','judge-fit')
  })
  await initialize(db,seed)
  await db.transaction(async tx=>assert.equal((await tx.all('SELECT id FROM questions')).length,30))
})
test('DeepSeek 展馆问答、文本初审及限流，使用模拟接口',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'pankou-ai-'))
  const key=randomUUID()
  const password=randomUUID()
  const previous=process.env.PANKOU_ADMIN_PASSWORD
  process.env.PANKOU_ADMIN_PASSWORD=password
  const app=await makeApi(dir,'',{provider:'DeepSeek',model:'deepseek-flash',apiKey:key})
  const server=app.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async()=>{
    if(previous===undefined)delete process.env.PANKOU_ADMIN_PASSWORD
    else process.env.PANKOU_ADMIN_PASSWORD=previous
    await new Promise(r=>server.close(r))
    await app.close()
    rmSync(dir,{recursive:true,force:true})
  })
  const url='http://127.0.0.1:'+server.address().port+'/api/pankou'
  const request=globalThis.fetch
  let code=200,body,calls=0
  t.mock.method(globalThis,'fetch',(target,options)=>{
    if(String(target).startsWith(url))return request(target,options)
    assert.equal(target,'https://api.deepseek.com/chat/completions')
    assert.equal(options.headers.Authorization,'Bearer '+key)
    const payload=JSON.parse(options.body)
    assert.equal(payload.model,'deepseek-flash')
    assert.equal(payload.thinking.type,'disabled')
    body=JSON.parse(payload.messages[1].content)
    calls++
    if(!code)throw Error('offline')
    return Response.json({choices:[{message:{content:'测试结果'}}]},{status:code})
  })
  const post=(path,payload,cookie='')=>fetch(url+path,{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(payload)})
  const ask=(input,cookie)=>post('/assist',{action:'assist',input},cookie)
  const state=await (await fetch(url)).json()
  assert.equal(state.state.assistantProvider,'DeepSeek')
  assert.ok(!JSON.stringify(state).includes(key))
  assert.equal((await ask({id:'first-knot'})).status,403)
  await ask({question:'天气预报'})
  assert.equal(calls,0)
  const q={question:'蝴蝶扣怎么做？'}
  assert.match((await (await ask(q)).json()).text,/测试结果/)
  assert.equal(body.sources.length,4)
  const login=await post('',{action:'login',input:{name:'站点管理员',password}})
  const cookie=login.headers.get('set-cookie').split(';')[0]
  assert.equal((await ask({id:'first-knot'},cookie)).status,200)
  assert.deepEqual(Object.keys(body).sort(),['body','title'])
  for(const status of [401,402,429,0]){
    code=status
    assert.equal((await ask(q)).status,status===429?429:503)
  }
  code=200
  for(let i=0;i<4;i++)assert.equal((await ask(q)).status,200)
  assert.equal((await ask(q)).status,429)
  assert.equal(calls,10)
})
