import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowRight, Bookmark, BookOpen, ChevronRight, CodeXml, SquareTerminal, FolderOpen, Laptop, NotebookPen, Search, X,
} from 'lucide-react'
import { lessons as codeLessons, stages, type Lesson } from './lessons'
import { allLessons as lessons } from './courses'
import { connections } from './connections'
import { ExampleBlock } from './Lesson'
import { projectFiles } from './project'

import { Dialog } from './Dialog'
import { projects } from './robotProject'
import { challenges } from './training'
import { terms } from './terms'
import { notebookTitle, type Note } from './notebook'

export const workspace = [
  { id: 'setup-prep', title: 'Setup Prep', icon: Laptop },
  { id: 'practice', title: 'Practice', icon: SquareTerminal },
  { id: 'notes', title: notebookTitle, icon: NotebookPen },
  { id: 'library', title: 'Code Library', icon: CodeXml },
  { id: 'team-code', title: 'Team Code', icon: FolderOpen },
  { id: 'glossary', title: 'Glossary', icon: BookOpen },
  { id: 'bookmarks', title: 'Bookmarks', icon: Bookmark },
]

export { Dialog } from './Dialog'

function StorageHint() {
  return <p className="storage">Saved only in this browser on this device.</p>
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function matches(query: string, ...parts: string[]) {
  const text = parts.join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every(word => text.includes(word))
}

export function Bookmarks({ saved }: { saved: string[] }) {
  return (
    <section className="collection">
      <h1>Bookmarks</h1>
      <StorageHint />
      {!saved.length && <Empty><h2>Save a lesson for later</h2><p>Use the bookmark icon at the top of a lesson to keep it here.</p>
        <a href={'#' + lessons[0].id}>Open first lesson <ArrowRight /></a></Empty>}
      {lessons.filter(lesson => saved.includes(lesson.id)).map(lesson =>
        <a className="saved-lesson" key={lesson.id} href={'#' + lesson.id}>
          <Bookmark fill="currentColor" /><div><h2>{lesson.title}</h2><p>{lesson.description}</p></div><ArrowRight />
        </a>
      )}
    </section>
  )
}

function snippetId(lesson: Lesson, index: number) {
  return 'library/' + lesson.id + '/' + index
}

export function Library({ route }: { route: string }) {
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const results = codeLessons.filter(lesson => !filter || lesson.id === filter).flatMap(lesson =>
    lesson.examples.map((example, index) => ({ lesson, example, id: snippetId(lesson, index) }))
  ).filter(({ lesson, example }) => matches(query, lesson.title, example.title, example.file, example.code, example.context, example.explanation, ...example.steps))
  useEffect(() => {
    document.getElementById(route)?.scrollIntoView()
  }, [route])
  return (
    <section className="collection">
      <h1>Code Library</h1>
      <p>Find Java examples, WPILib integrations and Git commands. Each snippet explains where to use it.</p>
      <div className="filters">
        <label className="filter"><Search /><input type="search" placeholder="Search snippets…" aria-label="Search snippets" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <select value={filter} aria-label="Filter by lesson" onChange={event => setFilter(event.target.value)}>
          <option value="">All lessons</option>
          {codeLessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
        </select>
      </div>
      {!results.length && <p>No snippets match these filters.</p>}
      {results.map(({ example, lesson, id }) =>
        <div id={id} key={id} className="snippet">
          <a href={'#' + lesson.id + '/step-' + (lesson.examples.indexOf(example) + 1)}>{lesson.title}<ChevronRight /></a>
          <ExampleBlock example={example} />
        </div>
      )}
    </section>
  )
}

export function SearchDialog({ notes, edit, close, navigate }: {
  notes: Note[]
  edit: (note: Note) => void
  close: () => void
  navigate: (route: string) => void
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const term = query.trim().toLowerCase()
  function rank(title: string) {
    const name = title.toLowerCase()
    if (name === term) return 0
    if (name.startsWith(term)) return 1
    if (name.includes(term)) return 2
    return 3
  }
  const results = [
    { title: 'Setup Prep', type: 'Guide', icon: Laptop,
      keywords: ['download install computer laptop WPILib VS Code applications software GitHub AdvantageScope simulator NetworkTables simulation hardware REV CTRE gamepad Elastic'],
      open: () => navigate('setup-prep') },
    { title: 'Windows setup', type: 'Guide', icon: Laptop, keywords: ['Windows PC download install WPILib ISO Driver Station NI FRC Game Tools'], open: () => navigate('setup-prep/windows') },
    { title: 'Mac setup', type: 'Guide', icon: Laptop, keywords: ['macOS MacBook Apple silicon Xcode Intel ARM WPILib download install'], open: () => navigate('setup-prep/mac') },
    { title: 'Linux setup', type: 'Guide', icon: Laptop, keywords: ['Ubuntu x64 ARM WPILib download install'], open: () => navigate('setup-prep/linux') },
    { title: 'Programming learning path', type: 'Workspace', icon: BookOpen, keywords: ['progress', 'course', 'coding'], open: () => navigate('path') },
    { title: 'Electrical learning path', type: 'Workspace', icon: BookOpen, keywords: ['progress', 'course', 'wiring', 'electronics'], open: () => navigate('electrical') },
    { title: notebookTitle, type: 'Workspace', icon: NotebookPen, keywords: ['notebook', 'team notes', 'my notes'], open: () => navigate('notes') },
    { title: 'Team Code', type: 'Workspace', icon: FolderOpen, keywords: ['season', '2025', '2026', 'project', 'import', 'folder'], open: () => navigate('team-code') },
    { title: 'Practice robot · Complete Java project', type: 'Team Code', icon: CodeXml, keywords: ['2026 full example robot code files download zip autonomous intake simulation command'], open: () => navigate('team-code/example') },
    { title: 'Practice', type: 'Workspace', icon: SquareTerminal, keywords: ['exercise debugging build a robot Java challenges'], open: () => navigate('practice') },
    { title: 'Glossary', type: 'Workspace', icon: BookOpen, keywords: ['definitions terms dictionary acronyms'], open: () => navigate('glossary') },
    ...projects.slice(1).map(p => ({ title: p.title, type: 'Team Code', icon: FolderOpen, keywords: [p.description, 'simulation example zip'], open: () => navigate('team-code/' + p.id) })),
    ...challenges.map(c => ({ title: c.title, type: 'Practice', icon: SquareTerminal, keywords: [c.name, c.task, c.evidence || '', 'java exercise'], open: () => navigate('practice/' + c.id) })),
    ...terms.map(t => ({ title: t.name, type: 'Glossary', icon: BookOpen, keywords: [t.meaning, ...t.aliases], open: () => navigate('glossary/' + t.id) })),
    ...connections.map(item => ({ title: item.title, type: 'Wiring', icon: BookOpen,
      keywords: ['wiring photos diagrams connections', item.alt, item.wiringHint, item.codeHint], open: () => navigate(item.electrical + '/connection') })),
    ...stages.map(stage => ({ title: stage.lab.title, type: 'Project', icon: CodeXml,
      keywords: ['project', 'lab', 'download', stage.title, stage.lab.name, stage.lab.task], open: () => navigate(stage.lessons.at(-1)!.id + '/lab') })),
    ...lessons.map(lesson => ({ title: lesson.title, type: 'Lesson', icon: BookOpen,
      keywords: [lesson.description, lesson.exercise, ...lesson.start, ...(lesson.sections?.flat() ?? [])], open: () => navigate(lesson.id) })),
    ...lessons.flatMap(lesson => lesson.issues.map(([issue, fix]) => ({
      title: issue, type: 'Troubleshooting', icon: BookOpen, keywords: [lesson.title, fix], open: () => navigate(lesson.id + '/troubleshooting'),
    }))),
    ...notes.map(note => ({ title: note.title, type: 'author' in note ? 'Team Notes' : 'On this device', icon: NotebookPen, keywords: [note.body, 'author' in note ? note.author + ' ' + note.editor : ''], open: () => edit(note) })),
    ...projectFiles.map(file => ({
      title: file.name, type: 'Project file', icon: CodeXml, keywords: [file.path, file.explanation],
      open: () => navigate('project/files/' + file.name),
    })),
    ...lessons.flatMap(lesson => lesson.examples.map((example, index) => ({
      title: example.title, type: 'Code', icon: CodeXml, keywords: [lesson.title, example.file, example.context, example.code, example.explanation, ...example.steps], open: () => navigate(snippetId(lesson, index)),
    }))),
  ].filter(item => matches(query, item.title, ...item.keywords))
    .sort((first, second) => rank(first.title) - rank(second.title))
  useEffect(() => {
    document.getElementById('result-' + selected)?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  return (
    <Dialog label="Search" close={close} className="search-dialog">
      <div className="row">
        <Search />
        <input type="search" aria-label="Search all" value={query} placeholder="Search lessons, code, and notes…"
          onChange={event => { setQuery(event.target.value); setSelected(0) }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              results[selected]?.open()
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              setSelected(Math.max(0, Math.min(results.length - 1, selected + (event.key === 'ArrowDown' ? 1 : -1))))
            }
          }} />
        <button aria-label="Close search" className="icon-button" onClick={close}><X /></button>
      </div>
      <div className="results">
        {results.length === 0 && <p>No results. Try a different keyword.</p>}
        {results.map(({ title, type, icon: Icon, open }, index) =>
          <button key={type + index} id={'result-' + index} className={selected === index ? 'selected' : ''} onClick={open}>
            <Icon />{title}<span>{type}</span>
          </button>
        )}
      </div>
    </Dialog>
  )
}
