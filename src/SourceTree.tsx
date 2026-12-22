import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, FileCode2, Search } from 'lucide-react'
import type { Season, SourceFile } from './teamStore'
import type { Jump } from './SourceViewer'

type Folder = { path: string; name: string; children: Map<string, Folder>; files: SourceFile[] }
type Select = (file: SourceFile, jump?: Jump) => void

function tree(season: Season) {
  const root: Folder = { path: '', name: season.name, children: new Map(), files: [] }
  for (const file of season.files) {
    let folder = root
    for (const part of file.path.split('/').slice(0, -1)) {
      if (!folder.children.has(part)) {
        const path = folder.path ? folder.path + '/' + part : part
        folder.children.set(part, { path, name: part, children: new Map(), files: [] })
      }
      folder = folder.children.get(part)!
    }
    folder.files.push(file)
  }
  return root
}

function Branch({ folder, current, select }: { folder: Folder; current: string; select: Select }) {
  const name = [folder.name]
  while (folder.path && folder.children.size === 1 && !folder.files.length) {
    folder = folder.children.values().next().value!
    name.push(folder.name)
  }
  const [expanded, setExpanded] = useState(current.startsWith(folder.path + '/'))
  useEffect(() => {
    if (current.startsWith(folder.path + '/')) setExpanded(true)
  }, [folder.path, current])
  return (
    <>
      {folder.path && <button className="folder-name" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <ChevronRight /><span>{name.join('/')}</span>
      </button>}
      {(expanded || !folder.path) && <div className={folder.path ? 'branch' : undefined}>
        {[...folder.children.values()].map(child =>
          <Branch key={child.path} folder={child} current={current} select={select} />)}
        {folder.files.map(file =>
          <button key={file.path} title={file.path} aria-current={file.path === current ? 'true' : undefined}
            onClick={() => select(file)}>
            <FileCode2 /><span>{file.path.split('/').at(-1)}</span>
          </button>)}
      </div>}
    </>
  )
}

function findFiles(files: SourceFile[], term: string) {
  const results: { file: SourceFile; line?: number; text?: string }[] = []
  if (!term) return results
  const search = term.toLowerCase()
  for (const file of files) {
    if (file.path.toLowerCase().includes(search)) results.push({ file })
    if (results.length >= 100) return results
  }
  for (const file of files) {
    if (results.length >= 100) break
    if (!file.text.toLowerCase().includes(search)) continue
    const lines = file.text.split(/\r\n?|\n/)
    for (const [index, line] of lines.entries()) {
      const start = line.toLowerCase().indexOf(search)
      if (start < 0) continue
      results.push({ file, line: index + 1, text: line.slice(Math.max(0, start - 28), start + 65).trim() })
      if (results.length >= 100) break
    }
  }
  return results
}

export function SourceTree({ season, active, select }: { season: Season; active: SourceFile; select: Select }) {
  const root = useMemo(() => tree(season), [season])
  const [query, setQuery] = useState('')
  const term = query.trim()
  const matches = useMemo(() => findFiles(season.files, term), [season.files, term])
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const container = list.current
      if (!container) return
      if (term) {
        container.scrollTop = 0
        return
      }
      const rect = container.querySelector('[aria-current]')?.getBoundingClientRect()
      if (!rect) return
      const bounds = container.getBoundingClientRect()
      if (rect.bottom > bounds.bottom || rect.top < bounds.top) container.scrollTop += rect.top - bounds.top - 55
    })
    return () => cancelAnimationFrame(frame)
  }, [active, term])
  return (
    <div className="source-tree-view">
      <label className="filter"><Search />
        <input type="search" aria-label="Search team files and code" placeholder="Search files and code" value={query}
          onChange={event => setQuery(event.target.value)} />
      </label>
      <div ref={list} className="source-list">
        {term ? <>
          <div className="tree-meta" role="status">{matches.length >= 100 ? 'First 100 matches' : matches.length === 1 ? '1 match' : matches.length + ' matches'}</div>
          {matches.slice(0, 100).map(({ file, line, text }) =>
            <button className="source-match" key={JSON.stringify([file.path, line])} title={file.path}
              onClick={() => select(file, line ? { line, term } : undefined)}>
              <span>{file.path}{line && ' · ' + line}</span>
              {text && <code>{text}</code>}
            </button>)}
        </> : <>
          <div className="tree-meta">{root.name}</div>
          <Branch folder={root} current={active.path} select={select} />
        </>}
      </div>
    </div>
  )
}
