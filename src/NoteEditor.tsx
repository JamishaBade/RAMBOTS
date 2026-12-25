import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { courses } from './courses'
import { Dialog } from './Workspace'
import { deviceOnly, errorText, RequestError, type Draft, type Note, type Notebook, type Revision, type UpdateDeviceNote } from './notebook'

export function SignIn({ book, done, close }: { book: Notebook; done: () => void; close: () => void }) {
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const label = register ? 'Create account' : 'Sign in'
  return (
    <Dialog key={label} label={label} className="note-dialog login" close={() => { if (!busy) close() }}>
      <div className="row">
        <h2>{label}</h2>
        <button className="icon-button" aria-label="Close" disabled={busy} onClick={close}><X /></button>
      </div>
      <p>{register ? 'Pick a nickname for this server. It will appear on your notes and edits.'
        : 'Use your RamCodes account to add or edit team notes.'}</p>
      <form onSubmit={async event => {
        event.preventDefault()
        if (busy) return
        const data = new FormData(event.currentTarget)
        setBusy(true)
        setError('')
        try {
          await book.change(register ? 'signup' : 'signin', { username: data.get('username'), password: data.get('password') })
          done()
        } catch (error) {
          setError(errorText(error))
        } finally {
          setBusy(false)
        }
      }}>
        <label>Username
          <input name="username" required minLength={3} maxLength={24} autoCapitalize="none" spellCheck={false}
            autoComplete="username" pattern="[a-zA-Z0-9_\-]{3,24}" title="3–24 letters, digits, dashes or underscores" />
          {register && <small>3–24 letters, digits, dashes or underscores</small>}
        </label>
        <label>Password
          <input name="password" type="password" required minLength={12} maxLength={256}
            autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <small>Use at least 12 characters. Keep this password somewhere safe. There’s no email reset.</small>}
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : label}</button>
        <button type="button" className="text-button" disabled={busy} onClick={() => { setError(''); setRegister(!register) }}>
          {register ? 'Already registered? Sign in' : 'Create account'}
        </button>
      </form>
    </Dialog>
  )
}

export function NoteEditor({ original, share, revision, topic, book, close, updateLocal }: {
  original?: Note; share?: boolean; revision?: Revision; topic: string; book: Notebook
  close: (message?: string) => void; updateLocal: UpdateDeviceNote
}) {
  const [draft, setDraft] = useState<Draft>(revision || original || { title: '', topic, body: '' })
  const [confirm, setConfirm] = useState<'delete' | 'discard'>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [reconnect, setReconnect] = useState(false)
  const local = original ? !('author' in original) && !share : deviceOnly
  const existing = original && 'author' in original ? original : undefined
  const canDelete = !!original && (local || existing?.author === book.username)
  const label = local ? (original ? 'Edit on device' : 'New note') : share ? 'Share a copy' : revision ? 'Restore version ' + revision.version : existing ? 'Edit note' : 'New team note'
  const dirty = draft.title !== (original?.title || '') || draft.topic !== (original?.topic ?? topic) || draft.body !== (original?.body || '')
  const saveLabel = local ? 'Save on device' : share ? 'Share with team' : revision ? 'Save as latest version' : 'Save note'

  function dismiss() {
    if (busy) return
    if (confirm) setConfirm(undefined)
    else if (dirty) setConfirm('discard')
    else close()
  }

  async function persist(action: 'delete' | 'save' | 'copy') {
    const title = draft.title.trim() || draft.body.trim().split('\n')[0].slice(0, 70)
    if (busy || (action !== 'delete' && !title)) return
    setBusy(true)
    setError('')
    setConfirm(undefined)
    const fields = { title, topic: draft.topic, body: draft.body }
    try {
      if (local) {
        updateLocal(original, action === 'delete' ? undefined : { ...fields, id: original?.id ?? crypto.randomUUID(), updated: Date.now() })
        close(action === 'delete' ? 'Device note deleted' : 'Saved on this device')
      } else {
        const account = { username: book.username }
        if (existing && action !== 'copy') {
          const target = { ...account, version: existing.version }
          if (action === 'delete') await book.change('notes/' + existing.id, target, 'DELETE')
          else await book.change('notes/' + existing.id, { ...target, ...fields }, 'PUT')
        } else await book.change('notes', { ...account, ...fields })
        close(action === 'delete' ? 'Note deleted' : 'Team note saved')
      }
    } catch (error) {
      if (error instanceof RequestError) {
        if (existing && [404, 409].includes(error.status)) setConflict(true)
        if (error.status === 401) setReconnect(true)
      }
      setError(local ? 'Could not update this browser’s copy. Check storage and reopen the latest note.' : errorText(error))
    } finally {
      setBusy(false)
    }
  }

  if (!local && !confirm && !busy && (!book.username || reconnect)) {
    if (book.loading) return <Dialog label="Team Notes" close={dismiss}><p>Opening team notes…</p></Dialog>
    return <SignIn book={book} done={() => { setReconnect(false); setError('') }} close={dismiss} />
  }

  return (
    <Dialog label={label} close={dismiss} className="note-dialog">
      <div className="row">
        <h2>{label}</h2>
        <button className="icon-button" disabled={busy} aria-label="Close editor" onClick={dismiss}><X /></button>
      </div>
      <p className="note-meta">{local ? 'Saved only in this browser. Anyone using this browser profile can read it.' :
        <>Saving as <strong>{book.username}</strong>. Anyone on this server can read it. {share && 'Your original stays on this device.'}</>}</p>
      <form onSubmit={event => {
        event.preventDefault()
        if (!confirm && !conflict) void persist('save')
      }}>
        <label>Title
          <input value={draft.title} placeholder="Note title" maxLength={150} disabled={busy}
            onChange={event => setDraft({ ...draft, title: event.target.value })} />
        </label>
        <label>Lesson
          <select value={draft.topic} disabled={busy} onChange={event => setDraft({ ...draft, topic: event.target.value })}>
            <option value="">General notes</option>
            {courses.map(course => <optgroup key={course.id} label={course.title}>
              {course.lessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}
            </optgroup>)}
          </select>
        </label>
        <label>Notes
          <textarea placeholder="Write your thoughts, questions, or code…" value={draft.body} disabled={busy}
            maxLength={local ? undefined : 50000} onChange={event => setDraft({ ...draft, body: event.target.value })} />
        </label>
        {error && <p role="alert">{error}</p>}
        {confirm ? (
          <div className="actions" role="alert">
            <strong>{confirm === 'delete' ? local ? 'Delete the device copy?' : 'Delete this note and its history for everyone?' : 'Discard your changes?'}</strong>
            <button type="button" className="secondary" onClick={() => setConfirm(undefined)}>Keep editing</button>
            <button type="button" className="primary" onClick={() => confirm === 'delete' ? persist('delete') : close()}>
              {confirm === 'delete' ? 'Delete note' : 'Discard'}
            </button>
          </div>
        ) : (
          <div className="actions">
            {canDelete && !conflict && <button type="button" className="delete" disabled={busy}
              onClick={() => setConfirm('delete')}><Trash2 /> Delete</button>}
            <button type="button" className="secondary" disabled={busy} onClick={dismiss}>Cancel</button>
            {conflict ? <button type="button" className="primary" onClick={() => persist('copy')} disabled={busy}>Save as new note</button> :
              <button type="submit" className="primary" disabled={busy || (!draft.title.trim() && !draft.body.trim())}>
                {busy ? 'Saving…' : saveLabel}
              </button>}
          </div>
        )}
      </form>
    </Dialog>
  )
}
