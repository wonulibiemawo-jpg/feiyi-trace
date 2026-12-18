import {localMysql} from './local-mysql.mjs'
import { DatabaseSync } from 'node:sqlite'
import { resolve } from 'node:path'
import { connect } from './database.mjs'
import { storage,initialize } from './storage.mjs'

const url=process.env.PANKOU_MYSQL_URL||await localMysql(resolve('.pankou-data'))
if(!url||(typeof url==='string'&&(!url.startsWith('mysql://')||!new URL(url).pathname.slice(1)))) throw Error('请先设置 PANKOU_MYSQL_URL，指定一个空库。')
const source=new DatabaseSync(resolve(process.env.PANKOU_DATA_DIR||'.pankou-data','pankou.sqlite'),{readOnly:true})
const target=await connect(null,url)
try {
  const total=await target.tableCount()
  if(total)throw Error('目标库不为空，已停止，未更改目标库。')
  source.exec('BEGIN')
  const seed=await storage({all:sql=>source.prepare(sql).all()}).load()
  const migration={
    account_state:source.prepare('SELECT * FROM account_state').all(),
    operation_logs:source.prepare('SELECT * FROM operation_logs').all(),
    accounts:source.prepare('SELECT * FROM accounts').all(),
    journals:source.prepare('SELECT * FROM journals').all(),
    version:source.prepare('SELECT version FROM site_lock WHERE id=1').get().version
  }
  source.exec('COMMIT')
  await initialize(target,seed,migration)
  console.log('已复制并核对业务记录。原 SQLite 文件未改动，请重新登录。')
} finally {
  source.close()
  await target.close()
}
