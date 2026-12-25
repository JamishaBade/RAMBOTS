import { useCallback, useEffect, useRef, useState } from 'react'

// The Pages build has no Node server. Never send notes or credentials to that origin.
export const deviceOnly = import.meta.env.VITE_STATIC_SITE === 'true'
export const notebookTitle = deviceOnly ? 'My Notes' : 'Team Notes'

export type Draft = { title: string; body: string; topic: string }
export type DeviceNote = Draft & { id: string; updated: number }
export type UpdateDeviceNote = (original?: DeviceNote, replacement?: DeviceNote) => void
export type Revision = DeviceNote & { version: number; editor: string }
export type TeamNote = Revision & { author: string }
export type Note = DeviceNote | TeamNote
export type NoteAction = { action: 'open'; note: Note } | { action: 'new'; topic: string } | { action: 'login' }
type Snapshot = { username: string | null; notes: TeamNote[] }

export class RequestError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function errorText(error: unknown) {
  return error instanceof RequestError ? error.message : 'Could not reach the RamCodes server. Try again.'
}

async function request<T>(path: string, method = 'GET', payload?: object, tag?: string) {
  if (deviceOnly) throw new Error('Shared notes require the RamCodes server.')
  const headers = new Headers()
  if (payload) headers.set('Content-Type', 'application/json')
  if (tag) headers.set('If-None-Match', tag)
  const response = await fetch('/api/' + path, {
    headers, method, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000),
  })
  if (response.status === 304) return
  const data = await response.json()
  if (!response.ok) throw new RequestError(data.error || 'Please try again.', response.status)
  return { data: data as T, tag: response.headers.get('ETag') || '' }
}

export async function loadHistory(id: string) {
  return (await request<Revision[]>('notes/' + id + '/history'))!.data
}

export function useNotebook(active: boolean) {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [offline, setOffline] = useState(false)
  const tag = useRef('')
  const sequence = useRef(0)
  const checking = useRef(false)

  const accept = useCallback((result: { data: Snapshot; tag: string } | undefined) => {
    setOffline(false)
    if (!result) return
    tag.current = result.tag
    setSnapshot(result.data)
  }, [])

  const refresh = useCallback(async () => {
    if (checking.current) return
    checking.current = true
    const current = sequence.current
    try {
      const result = await request<Snapshot>('notes', 'GET', undefined, tag.current)
      // A save or sign-in may have completed while this read was in flight.
      if (current === sequence.current) accept(result)
    } catch {
      if (current === sequence.current) setOffline(true)
    } finally {
      checking.current = false
    }
  }, [accept])

  useEffect(() => {
    if (deviceOnly || !active) return
    const sync = () => { if (!document.hidden) void refresh() }
    sync()
    const timer = window.setInterval(sync, 5000)
    window.addEventListener('online', sync)
    window.addEventListener('focus', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('online', sync)
      window.removeEventListener('focus', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [active, refresh])

  async function change(path: string, payload: object, method = 'POST') {
    try {
      const result = await request<Snapshot>(path, method, payload)
      sequence.current++
      accept(result)
    } catch (error) {
      void refresh()
      throw error
    }
  }

  return {
    notes: snapshot?.notes || [], username: snapshot?.username || null,
    loading: !snapshot && !offline, offline, refresh, change,
  }
}

export type Notebook = ReturnType<typeof useNotebook>
