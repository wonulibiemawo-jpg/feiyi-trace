import { build } from 'vite'
import { writeFile } from 'node:fs/promises'

// Classic inline script avoids file:// restrictions on loading JS modules.
const [{ output }] = await build({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'import.meta.env.VITE_PANKOU_API': JSON.stringify('0'),
  },
  build: {
    write: false,
    copyPublicDir: false,
    lib: { entry: 'src/main.js', name: 'Pankou', formats: ['iife'] },
    cssCodeSplit: false,
  },
})
const script = output.find(item => item.type === 'chunk' && item.isEntry)
const css = output.find(item => item.fileName.endsWith('.css'))
if (!script || !css || output.filter(item => item.type === 'chunk').length !== 1) {
  throw new Error('离线版打包不完整')
}
await writeFile('双击看盘扣.html', `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>上海盘扣文化 · 05 离线版</title>
<style>${css.source}</style></head>
<body><div id="app"></div><script>${script.code.replace(/<\/script/gi, '<\\/script')}</script></body></html>`)
