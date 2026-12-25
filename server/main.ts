import { createServer } from 'node:http'
import sirv from 'sirv'
import { createNotesApi } from './api.ts'

const api = createNotesApi()
const assets = sirv('dist', { etag: true })
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)

const server = createServer((request, response) => {
  void api.handle(request, response, () => {
    const url = request.url ?? '/'
    // Keep bookmarks from earlier local builds working.
    const prefix = /^\/(?:ramcodes|rambotcodes|rambots)(?=\/|\?|$)/i
    const local = url.replace(prefix, '')
    if (!local || local.startsWith('?')) {
      response.writeHead(302, { Location: '/RamCodes/' + local }).end()
      return
    }
    request.url = local
    assets(request, response)
  })
})
server.once('close', api.close)
server.listen(port, host, () => console.log(`RamCodes running at http://${host}:${port}/RamCodes/`))
