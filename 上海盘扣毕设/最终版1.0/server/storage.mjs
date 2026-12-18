import {categories} from '../src/data/pankou.js'
import {isDeepStrictEqual} from 'node:util'

// Child rows are ordered independently of the JSON used for parent metadata.
const children={
  courses:['course_steps','steps'],
  posts:['post_images','images'],
  attempts:['attempt_details','answers']
}
async function writeItem(db,name,key,item,exists){
  const relation=children[name]
  let value=item
  if(relation){
    const [table,field]=relation
    const {[field]:data,...parent}=item
    value=JSON.stringify(parent)
    if(exists)await db.run('DELETE FROM '+table+' WHERE parent_id=?',key)
    const entries=field==='answers'?Object.entries(data||{}):(data||[]).map((v,i)=>[String(i),v])
    for(const [pos,entry] of entries)
      await db.run('INSERT INTO '+table+'(parent_id,entry_key,payload) VALUES (?,?,?)',key,pos,JSON.stringify(entry))
  }else value=JSON.stringify(item)
  if(exists) await db.run('UPDATE '+name+' SET data=? WHERE id=?',value,key)
  else await db.run('INSERT INTO '+name+'(id,data) VALUES (?,?)',key,value)
}

// The API still consumes ordered lists. Persist only changed rows, in insertion order.
const lists = {
  posts: ['owner','status'], comments:['owner','postId','parentId'], attempts:['owner'],
  events:['status'], registrations:['owner','eventId','status'], designs:['owner'], media:[], works:['category'], courses:[], questions:['course']
}
const newest = new Set(['posts','attempts','events','designs'])
function rows(state) {
  const data = {}
  for (const name of Object.keys(lists)) {
    const items = [...(state[name] || [])]
    if (newest.has(name)) items.reverse()
    data[name] = new Map(items.map(item=>[item.id ?? JSON.stringify([item.owner,item.eventId]), JSON.stringify(item)]))
  }
  for (const name of ['favorites','progress']) data[name]=new Map()
  for(const [owner,ids] of Object.entries(state.favorites))
    for(const id of ids) data.favorites.set(JSON.stringify([owner,id]),true)
  for(const [owner,courses] of Object.entries(state.progress))
    for(const [course,steps] of Object.entries(courses))
      for(const step of steps) data.progress.set(JSON.stringify([owner,course,step]),true)
  return data
}
export function storage(db) {
  async function load(){
    const state={favorites:{},progress:{}}
    for(const name of Object.keys(lists)){
      const order=newest.has(name)?'DESC':'ASC'
      state[name]=(await db.all('SELECT data FROM '+name+' ORDER BY rowid '+order)).map(r=>JSON.parse(r.data))
    }
    for(const [name,[table,field]] of Object.entries(children)){
      const parents=new Map(state[name].map(item=>[String(item.id),item]))
      for(const parent of parents.values())parent[field]??=field==='answers'?{}:[]
      for(const row of await db.all('SELECT * FROM '+table)){
        const parent=parents.get(row.parent_id)
        if(parent)parent[field][row.entry_key]=JSON.parse(row.payload)
      }
    }
    for(const row of await db.all('SELECT * FROM favorites ORDER BY owner,work'))
      (state.favorites[row.owner] ||= []).push(row.work)
    for(const row of await db.all('SELECT * FROM progress ORDER BY owner,course,step'))
      ((state.progress[row.owner] ||= {})[row.course] ||= []).push(row.step)
    return state
  }
  async function commit(state,before={}){
    for(const [name,entries] of Object.entries(rows(state))){
      const old=before[name] || new Map()
      const relation=name==='favorites'?'owner=? AND work=?':name==='progress'?'owner=? AND course=? AND step=?':null
      for(const key of old.keys()) if(!entries.has(key)){
        if(children[name]) await db.run('DELETE FROM '+children[name][0]+' WHERE parent_id=?',String(key))
        await db.run('DELETE FROM '+name+' WHERE '+(relation || 'id=?'),...(relation?JSON.parse(key):[String(key)]))
      }
      for(const [key,value] of entries){
        if(old.get(key)===value) continue
        if(relation) await db.run('INSERT INTO '+name+' VALUES ('+(name==='favorites'?'?,?':'?,?,?')+')',...JSON.parse(key))
        else await writeItem(db,name,String(key),JSON.parse(value),old.has(key))
      }
    }
  }
  return {load,commit,rows}
}

export async function initialize(connection, seed, migration) {
  const mysql=connection.engine==='mysql'
  const key=mysql?'VARCHAR(191) COLLATE utf8mb4_bin':'TEXT'
  const text=mysql?'LONGTEXT':'TEXT'
  const statements=[
    'CREATE TABLE IF NOT EXISTS categories(name '+key+' PRIMARY KEY)',
    'CREATE TABLE IF NOT EXISTS account_state(owner '+key+' PRIMARY KEY, joined VARCHAR(32), disabled INTEGER NOT NULL DEFAULT 0)',
    'CREATE TABLE IF NOT EXISTS operation_logs(id '+key+' PRIMARY KEY, actor '+key+' NOT NULL, action_name VARCHAR(60), target_id '+key+', created VARCHAR(32))',
    ...Object.values(children).map(([table])=>'CREATE TABLE IF NOT EXISTS '+table+'(parent_id '+key+',entry_key '+key+',payload '+text+' NOT NULL,PRIMARY KEY(parent_id,entry_key))'),
    'CREATE TABLE IF NOT EXISTS site_lock(id INTEGER PRIMARY KEY, version INTEGER NOT NULL)',
    (mysql?'INSERT IGNORE':'INSERT OR IGNORE')+' INTO site_lock VALUES (1,0)',
    'CREATE TABLE IF NOT EXISTS accounts(id '+key+' PRIMARY KEY,name '+key+' UNIQUE NOT NULL,password TEXT NOT NULL,role TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS sessions(token '+key+' PRIMARY KEY,user_id '+key+' NOT NULL,expires BIGINT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS journals(owner '+key+' PRIMARY KEY,data '+text+' NOT NULL)',
    'CREATE TABLE IF NOT EXISTS favorites(owner '+key+',work '+key+',PRIMARY KEY(owner,work))',
    'CREATE TABLE IF NOT EXISTS progress(owner '+key+',course '+key+',step INTEGER,PRIMARY KEY(owner,course,step))'
  ]
  for(const [name,fields] of Object.entries(lists)){
    const extra=fields.map(f=>', '+f+' '+key+' GENERATED ALWAYS AS ('+
      (mysql?"JSON_UNQUOTE(JSON_EXTRACT(data,'$."+f+"'))":"json_extract(data,'$."+f+"')")+') STORED').join('')
    const serial=mysql?'rowid BIGINT AUTO_INCREMENT PRIMARY KEY, id '+key+' UNIQUE':'id TEXT PRIMARY KEY'
    statements.push('CREATE TABLE IF NOT EXISTS '+name+'('+serial+',data '+text+' NOT NULL'+extra+
      (name==='registrations'?', UNIQUE(owner,eventId)':'')+
      (mysql?fields.map(f=>', INDEX ('+f+')').join(''):'')+')')
    if(!mysql) for(const f of fields) statements.push('CREATE INDEX IF NOT EXISTS '+name+'_'+f+' ON '+name+'('+f+')')
  }
  await connection.init(mysql?statements.map(q=>q.startsWith('CREATE TABLE')?q+' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4':q):statements)
  await connection.transaction(async db=>{
    const ignore=mysql?'INSERT IGNORE':'INSERT OR IGNORE'
    for(const category of categories)await db.run(ignore+' INTO categories(name) VALUES (?)',category)
    // Row 2 marks the content pack independently of editor revisions.
    const installed=await db.get('SELECT version FROM site_lock WHERE id=2')
    if(!installed) await db.run('INSERT INTO site_lock VALUES (2,1)')
    if((await db.get('SELECT version FROM site_lock WHERE id=1')).version) {
      if(migration) throw Error('目标库已初始化，迁移已停止。')
      if(!installed){
        for(const [table,items] of [['works',seed.works.filter(w=>w.art>=12)],['questions',seed.questions.filter(q=>String(q.id).startsWith('judge-'))]]){
          for(const item of items){
            if(!await db.get('SELECT id FROM '+table+' WHERE id=?',item.id))
              await writeItem(db,table,item.id,item,false)
          }
        }
        await db.run('UPDATE site_lock SET version=version+1 WHERE id=1')
      }
      for(const [name,[,field]] of Object.entries(children)){
        for(const row of await db.all('SELECT id,data FROM '+name)){
          const item=JSON.parse(row.data)
          if(Object.hasOwn(item,field))await writeItem(db,name,row.id,item,true)
        }
      }
      return
    }
    const existing=!mysql && (await db.get('PRAGMA user_version')).user_version
    let base=existing?{}:seed
    if(!mysql&&!existing&&await db.get("SELECT name FROM sqlite_master WHERE name='records'")){
      base=JSON.parse((await db.get('SELECT data FROM records WHERE id=1')).data)
      await db.exec('ALTER TABLE records RENAME TO records_backup')
    }
    await storage(db).commit({favorites:{},progress:{},...base,works:seed.works,courses:seed.courses,questions:seed.questions})
    if(migration){
      for(const row of migration.accounts)
        await db.run('INSERT INTO accounts(id,name,password,role) VALUES (?,?,?,?)',row.id,row.name,row.password,row.role)
      for(const row of migration.journals)
        await db.run('INSERT INTO journals(owner,data) VALUES (?,?)',row.owner,row.data)
      for(const table of ['account_state','operation_logs']){
        for(const row of migration[table]||[]){
          const fields=table==='account_state'?['owner','joined','disabled']:['id','actor','action_name','target_id','created']
          await db.run('INSERT INTO '+table+' ('+fields.join(',')+') VALUES ('+fields.map(()=>'?').join(',')+')',...fields.map(k=>row[k]))
        }
      }
      for(const table of ['accounts','journals']){
        const key=table==='accounts'?'id':'owner'
        const actual=await db.all('SELECT * FROM '+table)
        if(actual.length!==migration[table].length||actual.some(row=>!isDeepStrictEqual({...row}, {...migration[table].find(v=>v[key]===row[key])})))throw Error('账号或日志迁移校验失败')
      }
      const saved=await storage(db).load()
      for(const [table,values] of Object.entries(rows(seed))){
        const imported=rows(saved)[table]
        if(values.size!==imported.size || [...values].some(([key,value])=>!imported.has(key)|| !isDeepStrictEqual(JSON.parse(value),JSON.parse(imported.get(key)))))
          throw Error('迁移校验未通过 '+table)
      }
    }
    if(!mysql) await db.exec('PRAGMA user_version=2')
    await db.run('UPDATE site_lock SET version=? WHERE id=1',migration?.version??1)
  })
}
