import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createNotesApi } from '../server/api.ts'

const directory = mkdtempSync(join(tmpdir(), 'rambots-test-'))
let api = createNotesApi(directory)
const server = createServer((request, response) => api.handle(request, response, () => response.writeHead(404).end()))
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
async function request(path, method, body, status, cookie = '', headers = {}) {
  const response = await fetch(origin + '/api/' + path, {
    method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', cookie, origin, ...headers },
  })
  assert.equal(response.status, status, method + ' ' + path + ' returned ' + response.status)
  return {
    data: status === 304 ? null : await response.json(),
    cookie: response.headers.get('set-cookie')?.split(';')[0],
    headers: response.headers,
  }
}

try {
  const first = { username: 'coder_1', password: 'temporary-example-01' }
  const second = { username: 'coder-2', password: 'temporary-example-02' }
  const draft = { title: 'Practice', topic: 'project', body: 'DIO 2', username: first.username }
  const initial = await request('notes', 'GET', undefined, 200)
  assert.deepEqual(initial.data, { notes: [], username: null })
  await request('notes', 'GET', undefined, 304, '', { 'If-None-Match': initial.headers.get('etag') })
  await request('notes', 'POST', draft, 401)
  await request('signup', 'POST', first, 403, '', { origin: 'https://example.org' })
  await request('signup', 'POST', { ...first, password: 'too short' }, 400)
  const owner = await request('signup', 'POST', first, 200)
  assert.match(owner.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  assert.equal(owner.data.username, first.username)
  await request('signup', 'POST', { ...first, username: 'CODER_1' }, 409)
  await request('notes', 'POST', { ...draft, title: ' ' }, 400, owner.cookie)
  await request('notes', 'POST', { ...draft, body: 'x'.repeat(50001) }, 400, owner.cookie)
  const created = await request('notes', 'POST', draft, 200, owner.cookie)
  const note = created.data.notes[0]
  assert.equal(note.version, 1)
  assert.equal(note.author, first.username)
  const path = 'notes/' + note.id
  const guest = await request('notes', 'GET', undefined, 200)
  assert.equal(guest.data.username, null)
  assert.equal(guest.data.notes[0].body, draft.body)
  assert.notEqual(guest.headers.get('etag'), initial.headers.get('etag'))
  await request(path, 'PUT', note, 401)
  await request(path, 'DELETE', note, 401)
  await request(path + '/history', 'GET', undefined, 401)
  const teammate = await request('signup', 'POST', second, 200)
  const change = { ...draft, username: second.username, version: 1, body: 'DIO 3' }
  await request(path, 'PUT', { ...change, username: first.username }, 409, teammate.cookie)
  const edited = await request(path, 'PUT', change, 200, teammate.cookie)
  assert.equal(edited.data.notes[0].version, 2)
  assert.equal(edited.data.notes[0].editor, second.username)
  assert.equal(edited.data.notes[0].author, first.username)
  await request(path, 'PUT', { ...draft, version: 1 }, 409, owner.cookie)
  await request(path, 'DELETE', { ...change, version: 2 }, 403, teammate.cookie)
  await request(path, 'DELETE', { ...draft, version: 1 }, 409, owner.cookie)
  const history = await request(path + '/history', 'GET', undefined, 200, teammate.cookie)
  assert.equal(history.data[0].body, draft.body)
  await request('signout', 'POST', {}, 200, owner.cookie)
  await request('notes', 'POST', draft, 401, owner.cookie)
  api.close()
  api = createNotesApi(directory)
  const persisted = await request('notes', 'GET', undefined, 200, teammate.cookie)
  assert.deepEqual(persisted.data, edited.data)
  await request('signin', 'POST', { ...first, password: second.password }, 401)
  const again = await request('signin', 'POST', first, 200)
  const restored = await request(path, 'PUT', { ...draft, version: 2 }, 200, again.cookie)
  assert.equal(restored.data.notes[0].version, 3)
  const deleted = await request(path, 'DELETE', { ...draft, version: 3 }, 200, again.cookie)
  assert.deepEqual(deleted.data.notes, [])
  assert.deepEqual((await request(path + '/history', 'GET', undefined, 200, again.cookie)).data, [])
  await request(path, 'PUT', change, 404, teammate.cookie)
  console.log('Team Notes passed with two users, guest access, revisions, conflicts, persistence and deletion.')
} finally {
  server.close()
  api.close()
  rmSync(directory, { recursive: true, force: true })
}
