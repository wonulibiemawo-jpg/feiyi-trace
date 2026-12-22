import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
// Only the test harness provisions the schema. Never pass admin credentials to Vite.
export async function temporaryMysql(){
  const {localMysql}=await import('./local-mysql.mjs')
  const mysql=(await import('mysql2/promise')).default
  const config=await localMysql('.pankou-data')
  if(!config)throw Error('未找到本机 MySQL 配置')
  const {root}=JSON.parse(readFileSync('.pankou-data/local-mysql.json','utf8'))
  const db=await mysql.createConnection({...config,user:'root',password:root})
  const name='pankoutest'+randomUUID().replaceAll('-','').slice(0,20)
  const password=randomUUID()
  let schema=false,user=false
  const close=async()=>{
    try{
      if(user)await db.query("DROP USER ?@'127.0.0.1'",[name])
    }finally{
      try{if(schema)await db.query('DROP DATABASE ??',[name])}
      finally{await db.end()}
    }
  }
  try{
    await db.query('CREATE DATABASE ?? CHARACTER SET utf8mb4',[name])
    schema=true
    await db.query("CREATE USER ?@'127.0.0.1' IDENTIFIED BY ?",[name,password])
    user=true
    await db.query("GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,INDEX,ALTER ON ??.* TO ?@'127.0.0.1'",[name,name])
    const url='mysql://'+name+':'+password+'@127.0.0.1:'+config.port+'/'+name+
      '?serverPublicKey='+encodeURIComponent(config.serverPublicKey)
    return {url,close}
  }catch(error){await close();throw error}
}
