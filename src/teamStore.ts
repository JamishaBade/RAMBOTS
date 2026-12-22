export type SourceFile = { path: string; text: string }

export type Season = {
  year: string
  name: string
  files: SourceFile[]
  revision: string
}

const ignored = new Set(['.git', '.gradle', '.idea', 'build', 'bin', 'out', 'node_modules', 'target', '__macosx'])
const readable = /\.(java|gradle|groovy|json|jsonc|properties|md|txt|xml|yml|yaml|toml|ini|kt|kts|csv|path|auto|traj|chor|wpilib|field|cpp|cc|c|hpp|h|py|js|ts|sh|bat|cmake|proto|urclconfig)$/i
const megabyte = 1024 * 1024
const maxBytes = 40 * megabyte

export function validPath(path: string) {
  const parts = path.split('/')
  return parts.length <= 64 && parts.every(part => part && !ignored.has(part.toLowerCase()) && part !== '.' && part !== '..'
    && !part.includes('\\') && !/[\x00-\x1F]/.test(part))
    && (readable.test(path) || ['gradlew', 'LICENSE', '.gitignore', '.gitattributes'].includes(parts.at(-1)!))
}

export async function readFiles(selection: File[], folder: boolean) {
  const files: SourceFile[] = []
  const name = folder ? selection[0].webkitRelativePath.split('/')[0] : ''
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let total = 0
  for (const file of selection) {
    const path = folder ? file.webkitRelativePath.slice(name.length + 1) : file.name
    if (!validPath(path) || file.size > 4 * megabyte) continue
    if (total + file.size > maxBytes) throw new Error('The source files exceed 40 MB. Choose a smaller folder such as src.')
    const bytes = await file.arrayBuffer()
    try {
      const text = decoder.decode(bytes)
      if (!text.includes('\0')) {
        total += file.size
        files.push({ path, text })
      }
    } catch {
      continue
    }
  }
  if (!files.length) throw new Error('No readable source files found. Extract ZIP folders first and choose UTF-8 files up to 4 MB each.')
  return { files, name, skipped: selection.length - files.length }
}

export function prepareImport(current: Season | undefined, year: string, name: string, sources: SourceFile[]) {
  const files = new Map<string, SourceFile>()
  if (!name) current?.files.forEach(file => files.set(file.path, file))
  let conflicts = 0
  for (const file of sources) {
    if (files.has(file.path)) conflicts++
    files.set(file.path, file)
  }
  const all = [...files.values()].sort((first, second) => first.path.localeCompare(second.path))
  const encoder = new TextEncoder()
  const total = all.reduce((size, file) => size + encoder.encode(file.text).length, 0)
  if (total > maxBytes) throw new Error('This season would exceed 40 MB. Choose a smaller set of source files.')
  const season = { year, name: name || current?.name || 'Robot code', files: all, revision: crypto.randomUUID() }
  const message = name && current
    ? `Replace all ${current.files.length} saved files for ${year} with the ${sources.length} files from ${name}?`
    : conflicts ? `Replace ${conflicts} matching ${conflicts === 1 ? 'file' : 'files'} in ${year}?` : ''
  return { season, message }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('rambots-team-code', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('seasons', { keyPath: 'year' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function loadSeason(year: string) {
  const database = await openDatabase()
  try {
    return await new Promise<{ season?: Season; years: string[] }>((resolve, reject) => {
      const transaction = database.transaction('seasons', 'readonly')
      const store = transaction.objectStore('seasons')
      const years = store.getAllKeys()
      const season = store.get(year)
      transaction.oncomplete = () => resolve({ season: season.result, years: years.result.map(String) })
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export async function saveSeason(year: string, revision: string | undefined, next?: Season) {
  const database = await openDatabase()
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('seasons', 'readwrite')
      const store = transaction.objectStore('seasons')
      const previous = store.get(year)
      previous.onsuccess = () => {
        if (previous.result?.revision !== revision) {
          reject(new Error('This season changed in another tab. Refresh before updating your copy.'))
          transaction.abort()
          return
        }
        if (next) store.put(next)
        else store.delete(year)
      }
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}
