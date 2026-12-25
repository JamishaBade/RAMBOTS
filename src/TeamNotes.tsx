import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { allLessons as lessons } from './courses'
import { Dialog, matches } from './Workspace'
import { deviceOnly, errorText, loadHistory, notebookTitle, type DeviceNote, type Note, type NoteAction, type Notebook, type Revision, type UpdateDeviceNote } from './notebook'
import { NoteEditor, SignIn } from './NoteEditor'

function topicName(id: string) {
  return lessons.find(lesson => lesson.id === id)?.title || 'General notes'
}

function NoteList({ notes, open, query }: { notes: Note[]; open: (note: Note) => void; query: string }) {
  const results = notes.filter(note => matches(query, note.title, note.body, topicName(note.topic),
    'author' in note ? note.author + ' ' + note.editor : ''))
  if (!results.length) return <p>No matching notes.</p>
  return (
    <div className="notes-grid">
      {results.map(note => (
        <div key={note.id} className="note">
          <button onClick={() => open(note)} aria-label={note.title}>
            <h2>{note.title}</h2>
            <p>{note.body}</p>
          </button>
          <div className="note-info">
            <div>{note.topic ? <a href={'#' + note.topic}>{topicName(note.topic)}</a> : 'General notes'}</div>
            {'author' in note && <span>{note.version === 1 ? 'By ' : 'Edited by '}{note.editor} · </span>}
            <time dateTime={new Date(note.updated).toISOString()}>{new Date(note.updated).toLocaleDateString()}</time>
          </div>
        </div>
      ))}
    </div>
  )
}

export function TeamNotes({ book, local, open, signIn }: {
  book: Notebook; local: DeviceNote[]; open: (note?: Note) => void; signIn: () => void
}) {
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { notes, username, loading, offline } = book
  async function signOut() {
    setBusy(true)
    setError('')
    try {
      await book.change('signout', {})
    } catch {
      setError('Could not sign out. Reconnect and try again before leaving a shared device.')
    } finally {
      setBusy(false)
    }
  }
  if (deviceOnly) return (
    <section className="collection notebook">
      <h1>{notebookTitle}</h1>
      <p>Notes on GitHub Pages are saved only in this browser. To share notes, open your team’s RamCodes server.</p>
      {local.length ? <>
        <label className="filter"><Search />
          <input type="search" placeholder="Search notes…" aria-label="Search notes" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <NoteList notes={local} open={open} query={query} />
      </> : <div className="empty">
        <h2>No notes yet</h2>
        <button className="primary" onClick={() => open()}>Write your first note</button>
      </div>}
    </section>
  )
  return (
    <section className="collection notebook">
      <div className="row">
        <h1>Team Notes</h1>
        {username ? <div className="account"><span>{username}</span>
          <button className="secondary" onClick={signOut} disabled={busy}>Sign out</button></div>
          : <button className="secondary" onClick={signIn}>Sign in</button>}
      </div>
      <p>Anyone on this RamCodes server can read these notes. {username
        ? 'You can edit any note and delete your own.' : 'Sign in to add a note or edit anyone’s work.'}</p>
      {username && error && <p role="alert">{error}</p>}
      {offline && <div role="alert" className="sync-warning">
        <span>Sync paused. {notes.length ? 'Showing the last loaded notes.' : 'Couldn’t load team notes.'}</span>
        <button className="secondary" onClick={book.refresh}>Retry</button>
      </div>}
      {!!(notes.length || local.length) && <label className="filter"><Search />
        <input type="search" placeholder="Search notes…" aria-label="Search notes" value={query} onChange={event => setQuery(event.target.value)} />
      </label>}
      {loading && <p role="status">Loading team notes…</p>}
      {notes.length ? <NoteList notes={notes} open={open} query={query} /> :
        !loading && !offline && <div className="empty">
          <h2>No team notes yet</h2>
          <p>Share a fix, a wiring change or a question from practice.</p>
          <button className="primary" onClick={() => open()}>{username ? 'Write the first note' : 'Sign in to write'}</button>
        </div>}
      {!!local.length && <section className="device-notes">
        <h2>On this device</h2>
        <p>These earlier notes stay in this browser. Open one to edit it here or share a copy with the team.</p>
        <NoteList notes={local} open={open} query={query} />
      </section>}
    </section>
  )
}

function NoteReader({ book, original, close, edit }: {
  book: Notebook; original: Note; close: () => void; edit: (item: Note, share?: boolean, restore?: Revision) => void
}) {
  const [versions, setVersions] = useState<Revision[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const team = 'author' in original ? book.notes.find(item => item.id === original.id) : undefined
  const note = 'author' in original ? team : original
  if (!note) return <Dialog label="Note removed" close={close}>
    <p>This note was deleted.</p><button className="secondary" onClick={close}>Close</button>
  </Dialog>
  async function history() {
    setBusy(true)
    setError('')
    try { setVersions(await loadHistory(original.id)) }
    catch (error) { setError(errorText(error)) }
    finally { setBusy(false) }
  }
  return (
    <Dialog label={note.title} close={close} className="note-dialog">
      <div className="row">
        <h2>{note.title}</h2>
        <button className="icon-button" aria-label="Close note" onClick={close}><X /></button>
      </div>
      <p className="note-meta">
        {team ? <>By {team.author}{team.version > 1 && <> · Edited by {team.editor}</>}</> : 'On this device'}
        {' · '}{new Date(note.updated).toLocaleString()}
      </p>
      {note.topic && <a href={'#' + note.topic} onClick={close}>{topicName(note.topic)}</a>}
      <p className="note-text">{note.body}</p>
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        {team && book.username && team.version > 1 &&
          <button className="text-button" disabled={busy} onClick={() => versions ? setVersions(undefined) : history()}>
            {versions ? 'Hide history' : 'Version history'}
          </button>}
        {!team && <button className="secondary" onClick={() => edit(note)}>Edit on device</button>}
        {!deviceOnly && <button className="primary" onClick={() => edit(note, !team)}>
          {team ? (book.username ? 'Edit note' : 'Sign in to edit') : 'Share a copy'}
        </button>}
      </div>
      {versions && book.username && <section className="history">
        <h3>Earlier versions</h3>
        <p>Review a version in the editor before saving it.</p>
        {versions.map(item => <div key={item.version}>
          <strong>{item.title}</strong>
          <p className="note-meta">Version {item.version} · {item.editor} · {new Date(item.updated).toLocaleString()}</p>
          <p className="note-text">{item.body}</p>
          <button className="secondary" onClick={() => edit(note, false, item)}>Restore version {item.version}</button>
        </div>)}
      </section>}
    </Dialog>
  )
}

export function NoteDialog({ selection, book, close, updateLocal }: {
  selection: NoteAction; book: Notebook; close: (message?: string) => void
  updateLocal: UpdateDeviceNote
}) {
  const [editing, setEditing] = useState<{ item?: Note; share?: boolean; restore?: Revision }>()
  if (selection.action === 'login') return <SignIn book={book} close={() => close()} done={() => close('Signed in')} />
  if (selection.action === 'open' && !editing) {
    return <NoteReader book={book} original={selection.note} close={() => close()}
      edit={(item, share, restore) => setEditing({ item, share, restore })} />
  }
  return <NoteEditor book={book} close={close} topic={selection.action === 'new' ? selection.topic : ''}
    original={editing?.item} share={editing?.share} revision={editing?.restore} updateLocal={updateLocal} />
}
