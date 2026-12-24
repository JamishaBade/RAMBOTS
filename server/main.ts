import { createServer } from 'node:http'
import sirv from 'sirv'
import { createNotesApi } from './api.ts'

const api = createNotesApi()
const assets = sirv('dist', { etag: true })
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3000)

const server = createServer((request, response) => {
  void api.handle(request, response, () => {
    if (request.url === '/RAMBOTS') {
      response.writeHead(302, { Location: '/RAMBOTS/' }).end()
      return
    }
    request.url = request.url?.replace(/^\/RAMBOTS\//, '/')
    assets(request, response)
  })
})
server.once('close', api.close)
server.listen(port, host, () => console.log(`Rambots running at http://${host}:${port}`))
