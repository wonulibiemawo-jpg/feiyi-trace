import {spawn} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import mysql from 'mysql2/promise'

export async function localMysql(folder){
  const config=resolve(folder,'local-mysql.json')
  if(!existsSync(config))return ''
  const {port,password}=JSON.parse(readFileSync(config,'utf8'))
  const url={user:'pankou',password,host:'127.0.0.1',port,database:'pankou',serverPublicKey:readFileSync(resolve(folder,'mysql-data/public_key.pem'),'utf8')}
  async function ready(){
    try{
      const db=await mysql.createConnection(url)
      await db.end()
      return true
    }catch(error){
      if(!['ECONNREFUSED','PROTOCOL_CONNECTION_LOST','ECONNRESET'].includes(error.code))throw error
      return false
    }
  }
  if(await ready())return url
  const args=['--no-defaults','--log-error=pankou.err','--basedir=./runtime/mysql-8.4.11-winx64','--datadir=./mysql-data','--bind-address=127.0.0.1','--port='+port,'--mysqlx=OFF','--local-infile=OFF','--skip-log-bin','--innodb-buffer-pool-size=64M']

  const child=spawn(resolve(folder,'runtime/mysql-8.4.11-winx64/bin/mysqld.exe'),args,{cwd:folder,argv0:'runtime/mysql-8.4.11-winx64/bin/mysqld.exe',windowsHide:true,stdio:'ignore'})
  let failed
  child.on('error',e=>failed=e)
  child.unref()
  for(let i=0;i<80;i++){
    await sleep(250)
    if(failed)throw failed
    if(await ready())return url
    if(child.exitCode!==null)break
  }
  throw Error('MySQL 未就绪，请查看 .pankou-data/mysql-data 内的错误日志。')
}
