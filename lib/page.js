// English Workbench · Host 侧的页面路由
//   GET /english-workbench/  → 单文件工作台（lib/workbench.html，构建时从 dist-standalone 复制）
// 页面本身是纯前端（HashRouter + localStorage），这里只负责把 HTML 发出去。

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const BASE = '/english-workbench'

const here = path.dirname(fileURLToPath(import.meta.url))

function loadHtml() {
  // 每次请求都读盘，避免进程内缓存导致重建 workbench.html 后不生效
  return readFileSync(path.join(here, 'workbench.html'), 'utf8')
}

export function createHandler() {
  return async function handler(req, res) {
    const method = req.method || 'GET'
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('method not allowed')
      return
    }
    try {
      const html = loadHtml()
      res.writeHead(200, {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      })
      res.end(method === 'HEAD' ? undefined : html)
    } catch (error) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
      res.end(`workbench.html 未找到：请先运行 scripts/build-dsh-plugin.sh（${String(error && error.message ? error.message : error)}）`)
    }
  }
}
