import {createHash} from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import './server/restore-media.mjs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
let backend=false,inline=false
export default defineConfig({
  define: {
    __LOCAL_FILMS__: JSON.stringify(['butterfly','pipa','gourd','grape'].filter(id =>
      ['mp4','jpg'].every(ext=>existsSync(new URL('./public/media/'+id+'.'+ext, import.meta.url)))
    )),
  },
  server:{watch:{ignored:['**/.pankou-data/**','**/前期材料/**']},fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.pankou-data/**','**/前期材料/**','**/*.sqlite*','**/server/**','**/*.zip']}},
  plugins: [vue(), {
    name: 'pankou-local-api',
    resolveId(id) {
      if(id==='virtual:film-stills') return '\0virtual:film-stills'
    },
    load(id) {
      if(id!=='\0virtual:film-stills') return
      const manifest=new URL('./public/media/previews/manifest.json',import.meta.url)
      const previews=existsSync(manifest)?JSON.parse(readFileSync(manifest,'utf8')):{}
      this.addWatchFile(fileURLToPath(manifest))
      const stills={}
      for(const film of ['butterfly','pipa','gourd','grape']){
        for(const suffix of ['','-0','-1','-2','-3']){
          const file=film+suffix+'.jpg'
          const url=new URL('./public/media/'+file,import.meta.url)
          this.addWatchFile(fileURLToPath(url))
          const entry=previews[file]
          const original=readFileSync(url)
          const preview=entry&&new URL(entry.name,manifest)
          const usePreview=preview&&existsSync(preview)&&entry.hash===createHash('sha256').update(original).digest('hex')
          if(usePreview)this.addWatchFile(fileURLToPath(preview))
          stills[file]=inline
            ? 'data:image/'+(usePreview?'webp':'jpeg')+';base64,'+(usePreview?readFileSync(preview):original).toString('base64')
            : 'media/'+(usePreview?'previews/'+entry.name:file)
        }
      }
      return inline?'export default '+JSON.stringify(stills)
        :'const files='+JSON.stringify(stills)+'; for(const k in files)files[k]=import.meta.env.BASE_URL+files[k]; export default files'
    },
    configResolved(config){inline=!!config.build.lib;backend=config.command==='serve'||['backend','trial'].includes(config.mode)},
    transform(code,id) {
      if (backend && id.endsWith('/data/quizSeed.js')) return 'export const questions=[]'
    },
    async configureServer(server) {
      const { makeApi } = await import('./server/pankou.mjs')
      const app=await makeApi(process.env.PANKOU_DATA_DIR)
      server.middlewares.use((req,res,next)=>req.url?.startsWith('/api/pankou')?app(req,res,next):next())
      server.httpServer?.once('close',()=>app.close())
    },
  }],
  // GitHub Pages 部署配置
  // 如果你的仓库名是 feiyi-trace，则 base 为 '/feiyi-trace/'
  // 如果使用自定义域名或 username.github.io 仓库，改为 '/'
  base: '/feiyi-trace/',
})
