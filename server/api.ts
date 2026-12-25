import { createHash } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { NotebookError, openNotebook, sessionSeconds } from './notebook.ts'

async function readJson(request: IncomingMessage) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new NotebookError(415, 'Expected a JSON request.')
  }
  let size = 0
  const chunks: Buffer[] = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > 320000) throw new NotebookError(413, 'Note too large.')
    chunks.push(chunk)
  }
  try {
    const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (payload && typeof payload === 'object' && !Array.isArray(payload)) return payload
  } catch {
    throw new NotebookError(400, 'Invalid JSON.')
  }
  throw new NotebookError(400, 'Expected note details.')
}

export function createNotesApi(directory = process.env.RAMBOTS_DATA_DIR || resolve('.rambots')) {
  const notebook = openNotebook(directory)
  const attempts = new Map<string, { count: number; until: number }>()

  function limit(request: IncomingMessage) {
    const now = Date.now()
    for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key)
    const address = request.socket.remoteAddress || 'local'
    const activity = attempts.get(address) || { count: 0, until: now + 60000 }
    attempts.set(address, activity)
    if (++activity.count > 24) throw new NotebookError(429, 'Too many sign-in attempts. Wait a minute and try again.')
  }

  async function handle(request: IncomingMessage, response: ServerResponse, next: () => void) {
    const path = request.url?.split('?')[0] || ''
    if (!path.startsWith('/api/')) return next()
    response.setHeader('Content-Type', 'application/json; charset=utf-8')
    response.setHeader('Cache-Control', 'private, no-store')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    const method = request.method
    const { origin, host, cookie } = request.headers
    const secure = origin?.startsWith('https://') || request.headers['sec-fetch-site'] === 'same-origin' && request.headers['x-forwarded-proto'] === 'https'
    const token = cookie?.match(/(?:^|;\s*)rambots_session=([a-f0-9]{64})(?:;|$)/)?.[1] || ''
    function setCookie(value: string) {
      response.setHeader('Set-Cookie', `rambots_session=${value}; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=${value ? sessionSeconds : 0}${secure ? '; Secure' : ''}`)
    }
    try {
      if ((method !== 'GET' || origin) && origin !== `http://${host}` && origin !== `https://${host}`) {
        throw new NotebookError(403, 'Open the notebook on the RamCodes site.')
      }
      const site = request.headers['sec-fetch-site']
      if (site && site !== 'same-origin' && site !== 'none') throw new NotebookError(403, 'Cross-site request denied.')
      let username = notebook.user(token)
      if (method === 'POST' && (path === '/api/signup' || path === '/api/signin')) {
        limit(request)
        const result = await notebook.authenticate(await readJson(request), path === '/api/signup', token)
        username = result.username
        setCookie(result.token)
      } else if (method === 'POST' && path === '/api/signout') {
        await readJson(request)
        notebook.logout(token)
        setCookie('')
        username = null
      } else if (method !== 'GET' || path !== '/api/notes') {
        const match = path.match(/^\/api\/notes\/([a-f0-9-]{36})(\/history)?$/)
        if (!username) throw new NotebookError(401, 'Sign in to make changes.')
        if (match?.[2] && method === 'GET') {
          response.end(JSON.stringify(notebook.history(match[1])))
          return
        }
        if (path === '/api/notes' && method === 'POST' || match && !match[2] && (method === 'PUT' || method === 'DELETE')) {
          const payload = await readJson(request)
          if (notebook.user(token) !== username) throw new NotebookError(401, 'Sign in again to save your changes.')
          notebook.write(username, payload, match?.[1] || '', method)
        } else throw new NotebookError(404, 'Unknown notebook request.')
      }
      const data = JSON.stringify({ username, notes: notebook.list() })
      const tag = '"' + createHash('sha256').update(data).digest('hex') + '"'
      response.setHeader('ETag', tag)
      if (method === 'GET' && request.headers['if-none-match'] === tag) {
        response.writeHead(304).end()
      } else response.end(data)
    } catch (error) {
      response.statusCode = error instanceof NotebookError ? error.status : 500
      response.end(JSON.stringify({ error: error instanceof NotebookError ? error.message : 'The notebook is unavailable. Try again.' }))
    }
  }
  return { handle, close: notebook.close }
}
