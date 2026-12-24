import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight, Bookmark, Check, ChevronRight, Menu, Moon, PanelLeft, Plus, Search, Sun, X,
} from 'lucide-react'
import { allLessons as lessons, courseFor, programming, type Course } from './courses'
import { LearningPath, LessonMenu } from './LearningPath'
import { LessonView } from './Lesson'
import { SetupPrep } from './SetupPrep'
import { Bookmarks, Dialog, Library, SearchDialog, workspace } from './Workspace'
import { TeamNotes, NoteDialog } from './TeamNotes'
import { useNotebook, type Note, type DeviceNote, type NoteAction } from './notebook'

const keyPrefix = 'robonotes:'
const TeamCode = lazy(() => import('./TeamCode'))
const Practice = lazy(() => import('./PracticePage'))
const Glossary = lazy(() => import('./Glossary'))
const shortcut = navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'

function readLocal<Value,>(key: string, fallback: Value): Value {
  try {
    return JSON.parse(localStorage.getItem(keyPrefix + key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}

function currentPage() {
  if (location.hash === '#mac-setup') return 'setup-prep/mac'
  return location.hash.slice(1) || lessons[0].id
}

function BrandLink({ compact = false, close }: { compact?: boolean; close?: () => void }) {
  return (
    <a className={compact ? 'compact-brand' : undefined} href={'#' + lessons[0].id} onClick={close} aria-label="Rambots">
      <img className="ram-mark" src={import.meta.env.BASE_URL + 'rambots.png'} alt="" width="38" height="25" />
      <span>RambotsCode</span>
    </a>
  )
}

function Sidebar({ active, close, search, completed, course }: {
  course: Course
  active: string
  close?: () => void
  search: () => void
  completed: string[]
}) {
  return (
    <aside>
      <div className="brand">
        <BrandLink close={close} />
        {close && <button className="icon-button" onClick={close} aria-label="Close menu"><X /></button>}
      </div>
      <div className="sidebar-body">
        <button className="search-button" onClick={search}><Search />Search<kbd>{shortcut}</kbd></button>
        <nav aria-label="Workspace">
          {workspace.map(({ id, title, icon: Icon }) =>
            <a href={'#' + id} key={id} onClick={close} aria-current={active === id ? 'page' : undefined}>
              <Icon />{title}
            </a>
          )}
        </nav>
        <LessonMenu key={course.id} course={course} active={active} close={close} completed={completed} />
        <nav aria-label="Resources">
          <a href="https://docs.wpilib.org/en/stable/" target="_blank" rel="noreferrer">WPILib Docs<ArrowUpRight /></a>
          <a href="https://github.wpilib.org/allwpilib/docs/release/java/" target="_blank" rel="noreferrer">Java API<ArrowUpRight /></a>
        </nav>
      </div>
    </aside>
  )
}

export function App() {
  const [route, setRoute] = useState(currentPage)
  const [notes, setNotes] = useState(() => readLocal<DeviceNote[]>('notes', []))
  const [completed, setCompleted] = useState(() => readLocal<string[]>('completed', []))
  const [saved, setSaved] = useState(() => readLocal<string[]>('saved', []))
  const [dark, setDark] = useState(() => readLocal('dark', false))
  const [collapsed, setCollapsed] = useState(false)
  const [menu, setMenu] = useState(false)
  const [searching, setSearching] = useState(false)
  const [editing, setEditing] = useState<NoteAction>()
  const book = useNotebook(route === 'notes' || searching || !!editing)
  const [toast, setToast] = useState('')
  const timer = useRef<number>(undefined)
  const track = courseFor(route.split('/')[0])
  const [recent, setRecent] = useState(track ?? programming)
  const course = track ?? recent
  useEffect(() => {
    if (track) setRecent(track)
  }, [track])
  const page = route === course.id ? { id: course.id, title: 'Learning path' } : workspace.find(item => item.id === route.split('/')[0])
  const lesson = lessons.find(item => item.id === route.split('/')[0]) || lessons[0]
  const title = page?.title || lesson.title
  const bookmarked = saved.includes(lesson.id)
  const bookmarkAction = bookmarked ? 'Remove bookmark' : 'Bookmark lesson'
  const themeAction = dark ? 'Use light theme' : 'Use dark theme'

  useEffect(() => {
    function sync() {
      setNotes(readLocal<DeviceNote[]>('notes', []))
      setCompleted(readLocal<string[]>('completed', []))
      setSaved(readLocal<string[]>('saved', []))
    }
    function changePage() {
      setRoute(currentPage())
      setMenu(false)
      setSearching(false)
    }
    function keyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !editing) {
        event.preventDefault()
        setMenu(false)
        setSearching(value => !value)
      }
    }
    window.addEventListener('hashchange', changePage)
    window.addEventListener('storage', sync)
    window.addEventListener('keydown', keyDown)
    return () => {
      window.removeEventListener('hashchange', changePage)
      window.removeEventListener('storage', sync)
      window.removeEventListener('keydown', keyDown)
    }
  }, [editing])

  useEffect(() => {
    document.title = title + ' · Rambots'
    const target = route.split('/').slice(1).join('/')
    if (!page && target) document.getElementById(target)?.scrollIntoView()
    else if (!target || page?.id !== 'library') window.scrollTo(0, 0)
  }, [route, title, page?.id])

  function notify(message: string) {
    clearTimeout(timer.current)
    setToast(message)
    timer.current = window.setTimeout(() => setToast(''), 3500)
  }

  function toggleComplete() {
    const done = completed.includes(lesson.id)
    const updated = done ? completed.filter(id => id !== lesson.id) : [...completed, lesson.id]
    try {
      localStorage.setItem(keyPrefix + 'completed', JSON.stringify(updated))
      setCompleted(updated)
      notify(done ? 'Completion removed' : 'Lesson marked complete')
    } catch {
      notify('Browser storage unavailable')
    }
  }

  function toggleBookmark() {
    const updated = bookmarked ? saved.filter(id => id !== lesson.id) : [...saved, lesson.id]
    try {
      localStorage.setItem(keyPrefix + 'saved', JSON.stringify(updated))
      setSaved(updated)
      notify(bookmarked ? 'Bookmark removed' : 'Lesson bookmarked')
    } catch {
      notify('Browser storage unavailable')
    }
  }

  function openNote(note?: Note) {
    setSearching(false)
    setEditing(note ? { action: 'open', note } : { action: 'new', topic: page ? '' : lesson.id })
  }

  function updateLocal(original?: DeviceNote, replacement?: DeviceNote) {
    const current: DeviceNote[] = JSON.parse(localStorage.getItem(keyPrefix + 'notes') ?? '[]')
    if (original && !current.some(note => note.id === original.id && note.updated === original.updated)) {
      throw new Error('The device copy changed.')
    }
    const updated = current.filter(note => note.id !== original?.id)
    if (replacement) updated.unshift(replacement)
    localStorage.setItem(keyPrefix + 'notes', JSON.stringify(updated))
    setNotes(updated)
  }

  function search() {
    setMenu(false)
    setSearching(true)
  }

  return (
    <div className={'app' + (collapsed ? ' collapsed' : '')} data-theme={dark ? 'dark' : 'light'}>
      <Sidebar course={course} completed={completed} active={page?.id || lesson.id} search={search} />
      <main>
        <header className="topbar">
          <button className="icon-button desktop-toggle" title="Toggle sidebar" aria-label="Toggle sidebar" onClick={() => setCollapsed(!collapsed)}><PanelLeft /></button>
          <button className="icon-button mobile-toggle" aria-label="Open menu" onClick={() => setMenu(true)}><Menu /></button>
          <span className="divider" />
          <div className="breadcrumbs">
            {page ? 'Workspace' : course.stages.find(stage => stage.lessons.includes(lesson))?.title}<ChevronRight /><strong>{title}</strong>
          </div>
          <BrandLink compact />
          <div className="tools">
            <button className="icon-button phone-search" aria-label="Search" onClick={search}><Search /></button>
            {!page && <button className="icon-button" title={bookmarkAction} aria-label={bookmarkAction} aria-pressed={bookmarked} onClick={toggleBookmark}>
              <Bookmark fill={bookmarked ? 'currentColor' : 'none'} />
            </button>}
            <button className="icon-button theme" title={themeAction} aria-label={themeAction} onClick={() => {
              setDark(!dark)
              try { localStorage.setItem(keyPrefix + 'dark', JSON.stringify(!dark)) }
              catch { notify('Theme changed for this visit') }
            }}>{dark ? <Sun /> : <Moon />}</button>
            <button className="primary" aria-label="New note" onClick={() => openNote()}><Plus /><span>New note</span></button>
          </div>
        </header>
        <div className={page?.id === 'team-code' ? 'content wide' : 'content'} key={page ? route : lesson.id}>
          {page?.id === course.id ? <LearningPath course={course} completed={completed} />
            : page?.id === 'setup-prep' ? <SetupPrep route={route} />
            : page?.id === 'practice' ? <Suspense fallback={<p role="status">Opening Practice…</p>}><Practice route={route} /></Suspense>
            : page?.id === 'glossary' ? <Suspense fallback={<p role="status">Opening Glossary…</p>}><Glossary route={route} /></Suspense>
            : page?.id === 'team-code' ? <Suspense fallback={<p role="status">Opening Team Code…</p>}><TeamCode route={route} /></Suspense>
            : page?.id === 'library' ? <Library route={route} />
            : page?.id === 'notes' ? <TeamNotes book={book} local={notes} open={openNote} signIn={() => setEditing({ action: 'login' })} />
            : page?.id === 'bookmarks' ? <Bookmarks saved={saved} />
            : <LessonView course={course} lesson={lesson} complete={completed.includes(lesson.id)} toggle={toggleComplete} />}
        </div>
      </main>
      {menu && <Dialog close={() => setMenu(false)} label="Navigation" className="drawer">
        <Sidebar course={course} completed={completed} active={page?.id || lesson.id} close={() => setMenu(false)} search={search} />
      </Dialog>}
      {searching && <SearchDialog notes={[...book.notes, ...notes]} close={() => setSearching(false)} edit={openNote}
        navigate={destination => {
          setSearching(false)
          if (destination === route) {
            if (route.includes('/')) document.getElementById(page ? route : route.split('/').slice(1).join('/'))?.scrollIntoView()
            else window.scrollTo(0, 0)
          } else location.hash = destination
        }} />}
      {editing && <NoteDialog selection={editing} book={book} updateLocal={updateLocal}
        close={message => {
          setEditing(undefined)
          if (message) notify(message)
        }} />}
      {toast && <div className="toast" role="status"><Check />{toast}
        {toast === 'Team note saved' && page?.id !== 'notes' && <a href="#notes" onClick={() => setToast('')}>Team Notes</a>}
        {toast === 'Saved on this device' && page?.id !== 'notes' && <a href="#notes" onClick={() => setToast('')}>View notes</a>}
      </div>}
    </div>
  )
}
