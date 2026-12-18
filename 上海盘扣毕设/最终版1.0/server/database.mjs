import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import mysql from 'mysql2/promise'

// Serialize access to the single SQLite handle. MySQL uses a transactional row lock
// because the existing business layer commits a diff against a complete snapshot.
export async function connect(folder, url) {
  if(url){
    const pool=mysql.createPool(url)
    try {
      await pool.query('SELECT 1')
    } catch(e){ await pool.end(); throw e }
    return {
      engine:'mysql', close:()=>pool.end(),
      async tableCount(){return (await pool.query('SHOW TABLES'))[0].length},
      async transaction(fn){
        const client=await pool.getConnection()
        const db={
          async all(sql,...args){return (await client.execute(sql,args))[0]},
          async get(sql,...args){return (await db.all(sql,...args))[0]},
          async run(sql,...args){await client.execute(sql,args)},
          async exec(sql){await client.query(sql)}, engine:'mysql'
        }
        try{
          await client.beginTransaction()
          await db.get('SELECT id FROM site_lock WHERE id=1 FOR UPDATE')
          const result=await fn(db)
          await client.commit()
          return result
        }catch(e){await client.rollback();throw e}
        finally{client.release()}
      },
      async init(statements){for(const sql of statements) await pool.query(sql)}
    }
  }
  mkdirSync(folder,{recursive:true})
  const raw=new DatabaseSync(resolve(folder,'pankou.sqlite'))
  raw.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000')
  const db={engine:'sqlite',exec:sql=>raw.exec(sql)}
  for(const op of ['all','get','run']) db[op]=(sql,...args)=>raw.prepare(sql)[op](...args)
  let queue=Promise.resolve()
  return {engine:'sqlite',close:()=>raw.close(),init:statements=>statements.forEach(db.exec),
    transaction(fn){
      const task=queue.then(async()=>{
        raw.exec('BEGIN IMMEDIATE')
        try{const result=await fn(db);raw.exec('COMMIT');return result}
        catch(e){raw.exec('ROLLBACK');throw e}
      })
      queue=task.catch(()=>{})
      return task
    }}
}
