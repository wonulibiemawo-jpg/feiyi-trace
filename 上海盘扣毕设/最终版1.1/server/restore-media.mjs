import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'

// Run from the project root, including a checkout of the archived subdirectory.
const manifest = resolve('video-parts/manifest.json')
if (existsSync(manifest)) {
  const files = JSON.parse(readFileSync(manifest, 'utf8'))
  mkdirSync('public/media', { recursive: true })
  for (const [id, info] of Object.entries(files)) {
    if (!['butterfly', 'gourd', 'grape', 'pipa'].includes(id)) throw Error('未知视频名称')
    const file = resolve('public/media', id + '.mp4')
    if (existsSync(file)) continue
    const hash = createHash('sha256')
    const temp = file + '.' + randomUUID() + '.tmp'
    try {
      let size = 0
      for (const part of info.parts) {
        if (!/^\d{3}\.part$/.test(part)) throw Error('无效视频分段')
        const bytes = readFileSync(resolve('video-parts', id, part))
        size += bytes.length
        hash.update(bytes)
        writeFileSync(temp, bytes, { flag: 'a' })
      }
      if (size !== info.bytes || hash.digest('hex') !== info.sha256) {
        throw Error(id + ' 视频校验失败，请重新下载完整项目。')
      }
      renameSync(temp, file)
    } finally {
      if (existsSync(temp)) unlinkSync(temp)
    }
  }
}
