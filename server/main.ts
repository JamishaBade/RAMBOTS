import { createServer } from 'node:http'
import sirv from 'sirv'
import { createNotesApi } from './api.ts'

const api = createNotesApi()
const assets = sirv('dist', { etag: true })
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)

const server = createServer((request, response) => {
  void api.handle(request, response, () => {
    if (/^\/rambots(?:\?|$)/i.test(request.url || '')) {
      response.writeHead(302, { Location: request.url!.replace(/^\/rambots/i, '/RamBots/') }).end()
      return
    }
    request.url = request.url?.replace(/^\/rambots\//i, '/')
    assets(request, response)
  })
})
server.once('close', api.close)
server.listen(port, host, () => console.log(`Rambots running at http://${host}:${port}`))
