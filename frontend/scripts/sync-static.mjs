// 将前端构建产物同步进 Spring Boot 的 static 目录。
// 只清理旧的前端 hash 资源（js/css），保留后端的静态图片。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..')
const src = path.join(root, 'frontend', 'dist')
const dest = path.join(root, 'backend', 'src', 'main', 'resources', 'static')
const destAssets = path.join(dest, 'assets')

if (!fs.existsSync(path.join(src, 'index.html'))) {
  console.error('frontend/dist/index.html 不存在，请先执行 vite build')
  process.exit(1)
}

fs.mkdirSync(destAssets, { recursive: true })
let removed = 0
for (const name of fs.readdirSync(destAssets)) {
  if (/\.(js|css)$/i.test(name)) {
    fs.rmSync(path.join(destAssets, name), { force: true })
    removed++
  }
}
fs.cpSync(path.join(src, 'assets'), destAssets, { recursive: true, force: true })
fs.copyFileSync(path.join(src, 'index.html'), path.join(dest, 'index.html'))
for (const dir of ['covers', 'textures']) {
  const from = path.join(src, dir)
  if (fs.existsSync(from)) fs.cpSync(from, path.join(dest, dir), { recursive: true, force: true })
}
if (fs.existsSync(path.join(src, 'favicon.svg'))) fs.copyFileSync(path.join(src, 'favicon.svg'), path.join(dest, 'favicon.svg'))
console.log(`synced frontend/dist -> backend static (removed ${removed} old js/css)`)
