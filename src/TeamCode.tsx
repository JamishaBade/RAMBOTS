import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Dialog } from './Workspace'
import { SourceTree } from './SourceTree'
import { SourceViewer, type Jump } from './SourceViewer'
import { downloadPractice, explainFile, practice, tour as originalTour } from './practice'
import { buildLevel, makeProject, projectHelp, projects, readingOrder } from './robotProject'
import { buildSteps } from './training'
import { loadSeason, prepareImport, readFiles, saveSeason, validPath, type Season, type SourceFile } from './teamStore'
import './teamCode.css'

type Change = { next?: Season; message: string; path?: string; skipped?: number }

function preference(key: string) {
  try {
    return localStorage.getItem('robonotes:team:' + key)
  } catch {
    return null
  }
}

function remember(key: string, value: string) {
  try {
    localStorage.setItem('robonotes:team:' + key, value)
  } catch {
    return
  }
}

function PasteFile({ close, add }: { close: () => void; add: (file: SourceFile) => void }) {
  const [path, setPath] = useState('Robot.java')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  return (
    <Dialog label="Paste code" close={close}>
      <div className="row">
        <h2>Paste code</h2>
        <button className="icon-button" aria-label="Close" onClick={close}><X /></button>
      </div>
      <form onSubmit={event => {
        event.preventDefault()
        if (!validPath(path.trim())) return setError('Use a relative source path such as src/main/java/frc/robot/Robot.java.')
        if (new Blob([text]).size > 4 * 1024 * 1024) return setError('Choose a source file under 4 MB.')
        add({ path: path.trim(), text })
      }}>
        <label>File name or relative path
          <input required value={path} onChange={event => setPath(event.target.value)} />
        </label>
        <label>Source code
          <textarea spellCheck={false} className="paste-code" value={text} onChange={event => setText(event.target.value)} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={close}>Cancel</button>
          <button className="primary" disabled={!text.trim() || !path.trim()}>Add file</button>
        </div>
      </form>
    </Dialog>
  )
}

export default function TeamCode({ route }: { route: string }) {
  const target = route.split('/')[1] || preference('project') || 'example'
  const level = buildLevel(target)
  const year = projects.some(p => p.id === target) || level || /^\d{4}$/.test(target) ? target : 'example'
  const example = !/^\d{4}$/.test(year)
  const project = projects.find(p => p.id === year)
  const reference = useMemo(() => makeProject(practice, year), [year])
  const tour = useMemo(() => reference === practice ? originalTour : readingOrder(reference), [reference])
  const [downloading, setDownloading] = useState(false)
  const [filesOpen, setFilesOpen] = useState(false)
  const explorer = useRef<HTMLDivElement>(null)
  const [years, setYears] = useState<string[]>([])
  const [savedSeason, setSeason] = useState<Season>()
  const season = example ? reference : savedSeason
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [current, setCurrent] = useState('')
  const [jump, setJump] = useState<Jump>()
  const [pending, setPending] = useState<Change>()
  const [pasting, setPasting] = useState(false)
  const folderInput = useRef<HTMLInputElement>(null)
  const filesInput = useRef<HTMLInputElement>(null)
  const active = season?.files.find(file => file.path === current)
    ?? (example ? tour[0] : undefined)
    ?? season?.files.find(file => /(^|\/)Robot\.java$/.test(file.path))
    ?? season?.files.find(file => file.path.endsWith('.java'))
    ?? season?.files[0]

  useEffect(() => {
    let cancelled = false
    setBusy(!example)
    setError('')
    setStatus('')
    setSeason(undefined)
    setJump(undefined)
    remember('project', year)
    if (!example) remember('year', year)
    setCurrent(preference(year) || '')
    loadSeason(example ? preference('year') || '2026' : year).then(result => {
      if (cancelled) return
      if (!example) setSeason(result.season)
      setYears(result.years)
    }).catch(() => {
      if (!cancelled && !example) setError('Browser storage is unavailable. Allow local site data to open saved projects.')
    }).finally(() => {
      if (!cancelled) setBusy(false)
    })
    return () => { cancelled = true }
  }, [year, example])

  function choose(value: string) {
    location.hash = 'team-code/' + value
  }

  async function download() {
    setError('')
    setDownloading(true)
    try { await downloadPractice(reference) }
    catch { setError('The download failed. Check the connection and try again.') }
    finally { setDownloading(false) }
  }

  function select(file: SourceFile, destination?: Jump) {
    setCurrent(file.path)
    remember(year, file.path)
    setJump(destination)
    if (example && window.matchMedia('(max-width: 760px)').matches) {
      setFilesOpen(false)
      requestAnimationFrame(() => explorer.current?.scrollIntoView({ block: 'start' }))
    }
  }

  async function commit({ next, path, skipped }: Change) {
    if (example) return
    setBusy(true)
    setPending(undefined)
    setError('')
    try {
      await saveSeason(year, season?.revision, next)
      setSeason(next)
      const updated = years.filter(saved => saved !== year)
      setYears(next ? [...updated, year] : updated)
      setJump(undefined)
      setCurrent(path || '')
      remember(year, path || '')
      setStatus(next
        ? 'Saved in this browser.' + (skipped ? ` Skipped ${skipped} generated, unsupported or oversized files.` : '')
        : 'Removed the local copy for ' + year + '.')
    } catch (reason) {
      setError(reason instanceof DOMException ? 'Could not save the project. Check browser storage and available space.'
        : reason instanceof Error ? reason.message : 'Could not update the saved project.')
    } finally {
      setBusy(false)
    }
  }

  function propose(files: SourceFile[], name = '', skipped = 0) {
    setStatus('')
    setError('')
    try {
      const result = prepareImport(season, year, name, files)
      const change = { next: result.season, message: result.message, path: name ? '' : files[0].path, skipped }
      if (result.message) {
        setBusy(false)
        setPending(change)
      } else void commit(change)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not import these files.')
      setBusy(false)
    }
  }

  async function importFiles(input: HTMLInputElement, folder: boolean) {
    const selection = Array.from(input.files || [])
    input.value = ''
    if (!selection.length) return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const result = await readFiles(selection, folder)
      propose(result.files, result.name, result.skipped)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not read the selected files.')
      setBusy(false)
    }
  }

  const lastYear = Math.max(new Date().getFullYear() + 2, 2027)
  const options = new Set(['2026', '2025', ...years, ...Array.from({ length: lastYear - 1991 }, (_, index) => String(lastYear - index))])
  return (
    <section className="collection team-code">
      <div className="team-header">
        <h1>Team Code</h1>
        <label>Project
          <select value={year} disabled={busy || downloading} onChange={event => choose(event.currentTarget.value)}>
            <optgroup label="Simulation examples · 2026">
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              {!!level && !project && <option value={year}>Build step {level}</option>}
            </optgroup>
            <optgroup label="My seasons">
            {[...options].map(value =>
              <option key={value} value={value}>{value}{years.includes(value) ? ' · Saved' : ''}</option>)}
            </optgroup>
          </select>
        </label>
        {example && <button className="primary example-download" disabled={downloading} onClick={download}>
          {downloading ? 'Preparing…' : 'Download project ZIP'}
        </button>}
      </div>
      {example ? <>
        {year === 'example' ? <p className="practice-intro">This command-based Java robot runs in simulation. Hold <strong>A</strong> to collect, press <strong>B</strong> to detect a piece or tap <strong>X</strong> to reverse.</p>
          : <p className="practice-intro">{project?.description ?? buildSteps[level - 1].title + '.'} <a className="practice-link" href={level ? '#practice/' + buildSteps[level - 1].id : '#swerve'}>{level ? 'Try build step ' + level : 'Learn swerve'} →</a></p>}
        <div className="practice-links">
          <button className="secondary" onClick={() => select(tour[0], { line: 1, term: '' })}>Start at Main.java</button>
          <button className="secondary" onClick={() => select(tour.at(-1)!, { line: 1, term: '' })}>How to run it</button>
          <button className="text-button" onClick={() => choose(preference('year') || '2026')}>Open my seasons</button>
        </div>
      </> : <>
      <p className="storage">Read-only copies stay in this browser on this device. Changes on disk won’t sync automatically.</p>
      <input type="file" hidden multiple webkitdirectory="" aria-label="Choose project folder" ref={folderInput}
        onChange={event => void importFiles(event.currentTarget, true)} />
      <input type="file" hidden multiple aria-label="Choose source files" ref={filesInput}
        onChange={event => void importFiles(event.currentTarget, false)} />
      <div className="import-controls">
        <button className="primary" disabled={busy} onClick={() => folderInput.current?.click()}>Import folder</button>
        <button className="secondary" disabled={busy} onClick={() => filesInput.current?.click()}>Add files</button>
        <button className="secondary" disabled={busy} onClick={() => setPasting(true)}>Paste code</button>
        <button className="text-button" disabled={busy} onClick={() => choose('example')}>Open practice robot</button>
        {season && <span>{season.files.length} {season.files.length === 1 ? 'file' : 'files'}</span>}
      </div>
      </>}
      {error && <p role="alert">{error}</p>}
      {(busy || status) && <p className="team-status" role="status">{busy ? 'Opening files…' : status}</p>}
      {season && active ? <>
        <div className="source-workspace" ref={explorer}>
          {example && <button className="example-files" aria-expanded={filesOpen}
            onClick={() => setFilesOpen(!filesOpen)}>{filesOpen ? 'Hide files' : 'Browse files and search'} <span aria-hidden="true">{filesOpen ? '−' : '+'}</span></button>}
          <SourceTree season={season} active={active} select={select} key={season.revision} />
          <SourceViewer key={season.revision + active.path} file={active} jump={jump}
            explanation={example ? projectHelp(reference, active.path) || explainFile(active.path) : undefined}
            next={example ? tour[tour.indexOf(active) + 1] : undefined} select={select} />
        </div>
        {example ? <div className="local-actions">
          <span>Open the extracted folder in WPILib VS Code 2026. The program runs on your computer.</span>
          <a href="#setup-prep">Setup Prep</a>
        </div> : <div className="local-actions">
          <span>Import the folder again to refresh this season.</span>
          <button disabled={busy} onClick={() => setPending({
            message: `Remove the ${year} copy and all ${season.files.length} saved files from this browser?`,
          })}>Remove season copy</button>
        </div>}
      </> : !busy && <div className="team-start">
        <h2>Open your {year} robot project</h2>
        <p>Choose the folder containing <code>build.gradle</code> and <code>src</code>. The explorer will keep your folders together and open <code>Robot.java</code> first. For a ZIP, extract it before importing.</p>
        <p>You can also add individual files or paste a class. Switch seasons to keep another year’s code separate.</p>
        <p className="storage">Source and configuration text only, up to 4 MB per file and 40 MB per season. Build output, Git history and binaries are skipped. Leave out private configuration and credentials.</p>
      </div>}
      {pasting && <PasteFile close={() => setPasting(false)} add={file => { setPasting(false); propose([file]) }} />}
      {pending && <Dialog label="Confirm project update" close={() => setPending(undefined)}>
        <h2>{pending.next ? 'Replace saved code?' : 'Remove local copy?'}</h2>
        <p className="confirm-copy">{pending.message} Your original files on disk will stay unchanged.</p>
        <div className="actions">
          <button className="secondary" onClick={() => setPending(undefined)}>Cancel</button>
          <button className="primary" onClick={() => void commit(pending)}>{pending.next ? 'Replace copy' : 'Remove copy'}</button>
        </div>
      </Dialog>}
    </section>
  )
}
