import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export class NotebookError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Fields = Record<string, unknown>
export const sessionSeconds = 60 * 60 * 24 * 7

function passwordKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key))
  })
}

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function readNote(input: Fields) {
  const { title, topic, body } = input
  if (typeof title !== 'string' || !title.trim() || title.length > 150 ||
      typeof body !== 'string' || body.length > 50000 ||
      typeof topic !== 'string' || !/^[a-z0-9-]{0,100}$/.test(topic)) {
    throw new NotebookError(400, 'Check the title, lesson and note length.')
  }
  return { title: title.trim(), topic, body }
}

export function openNotebook(directory: string) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const database = new DatabaseSync(join(directory, 'notebook.sqlite'))
  database.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS accounts (
      username TEXT PRIMARY KEY COLLATE NOCASE,
      salt TEXT NOT NULL,
      password_key BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      username TEXT NOT NULL REFERENCES accounts(username),
      expires INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      topic TEXT NOT NULL,
      author TEXT NOT NULL REFERENCES accounts(username),
      editor TEXT NOT NULL REFERENCES accounts(username),
      updated INTEGER NOT NULL,
      version INTEGER NOT NULL DEFAULT 1
    ) STRICT;
    CREATE TABLE IF NOT EXISTS revisions (
      id TEXT REFERENCES notes(id) ON DELETE CASCADE,
      version INTEGER NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      topic TEXT NOT NULL,
      editor TEXT NOT NULL,
      updated INTEGER NOT NULL,
      PRIMARY KEY(id, version)
    ) STRICT;
    CREATE TRIGGER IF NOT EXISTS keep_revision BEFORE UPDATE ON notes
    BEGIN
      INSERT INTO revisions VALUES (
        old.id, old.version, old.title, old.body, old.topic, old.editor, old.updated
      );
    END;
  `)
  const findUser = database.prepare('SELECT username, salt, password_key FROM accounts WHERE username = ?')
  const session = database.prepare('SELECT username FROM sessions WHERE token_hash = ? AND expires > ?')
  const removeSession = database.prepare('DELETE FROM sessions WHERE token_hash = ?')
  const latest = database.prepare('SELECT * FROM notes ORDER BY updated DESC, id')
  const previous = database.prepare('SELECT * FROM revisions WHERE id = ? ORDER BY version DESC')
  const update = database.prepare(`UPDATE notes SET title=?, topic=?, body=?, editor=?, updated=?, version=version+1
    WHERE id=? AND version=?`)
  const remove = database.prepare('DELETE FROM notes WHERE id=? AND version=? AND author=?')
  const author = database.prepare('SELECT author FROM notes WHERE id=?')
  const create = database.prepare(`INSERT INTO notes (id, title, topic, body, author, editor, updated)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
  let activeLogins = 0

  return {
    close: () => database.close(),
    async authenticate(input: Fields, registering: boolean, previousToken: string) {
      const name = typeof input.username === 'string' ? input.username.trim() : ''
      const password = input.password
      if (!/^[a-zA-Z0-9_-]{3,24}$/.test(name) || typeof password !== 'string' || password.length < 12 || password.length > 256) {
        throw new NotebookError(400, 'Use a username of 3–24 letters, digits, dashes or underscores and a password of 12–256 characters.')
      }
      if (activeLogins >= 2) throw new NotebookError(429, 'Sign-in is busy. Try again in a moment.')
      activeLogins++
      try {
        const user = findUser.get(name)
        const salt = user ? String(user.salt) : randomBytes(16).toString('hex')
        const key = await passwordKey(password, salt)
        if (registering) {
          const result = database.prepare('INSERT OR IGNORE INTO accounts VALUES (?, ?, ?)').run(name, salt, key)
          if (!result.changes) throw new NotebookError(409, 'That username is taken. Sign in or choose another.')
        } else if (!user || !timingSafeEqual(key, user.password_key as Uint8Array)) {
          throw new NotebookError(401, 'Check your username and password.')
        }
        const username = user ? String(user.username) : name
        const token = randomBytes(32).toString('hex')
        if (previousToken) removeSession.run(digest(previousToken))
        database.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now())
        database.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(digest(token), username, Date.now() + sessionSeconds * 1000)
        return { token, username }
      } finally {
        activeLogins--
      }
    },
    user(token: string) {
      const record = token && session.get(digest(token), Date.now())
      return record ? String(record.username) : null
    },
    logout(token: string) {
      removeSession.run(digest(token))
    },
    list: () => latest.all(),
    history: (id: string) => previous.all(id),
    write(username: string, input: Fields, id: string, method: string) {
      if (input.username !== username) throw new NotebookError(409, 'The signed-in account changed. Reopen this note before saving.')
      if (!id) {
        const note = readNote(input)
        create.run(randomUUID(), note.title, note.topic, note.body, username, username, Date.now())
        return
      }
      const existing = author.get(id)
      if (!existing) throw new NotebookError(404, 'This note was removed. You can still save your draft as a new note.')
      const version = input.version
      if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1) {
        throw new NotebookError(400, 'Missing note version.')
      }
      if (method === 'DELETE') {
        if (existing.author !== username) throw new NotebookError(403, 'Only the original author can delete this note.')
        if (remove.run(id, version, username).changes) return
      } else {
        const note = readNote(input)
        if (update.run(note.title, note.topic, note.body, username, Date.now(), id, version).changes) return
      }
      throw new NotebookError(409, 'Someone changed this note. Your draft is still here. Reopen the latest version or save a separate copy.')
    },
  }
}
