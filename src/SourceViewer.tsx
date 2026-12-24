import { useEffect, useRef, useState } from 'react'
import { Compartment, EditorState } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting, foldGutter, bracketMatching, foldKeymap } from '@codemirror/language'
import { gotoLine, openSearchPanel, search, searchKeymap } from '@codemirror/search'
import { java } from '@codemirror/lang-java'
import { json } from '@codemirror/lang-json'
import { tags } from '@lezer/highlight'
import type { SourceFile } from './teamStore'

export const syntax = HighlightStyle.define([
  { tag: [tags.keyword, tags.operator, tags.bool, tags.null], color: 'var(--keyword)' },
  { tag: [tags.className, tags.typeName, tags.namespace], color: 'var(--type)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.propertyName], color: 'var(--method)' },
  { tag: [tags.string, tags.character], color: 'var(--string)' },
  { tag: [tags.number, tags.constant(tags.name)], color: 'var(--number)' },
  { tag: tags.comment, color: 'var(--muted)', fontStyle: 'italic' },
  { tag: [tags.annotation, tags.meta], color: 'var(--annotation)' },
])

function language(path: string) {
  if (/\.java$/i.test(path)) return java()
  if (/\.(json|auto|path|traj|chor|wpilib)$/i.test(path)) return json()
  return []
}

export type Jump = { line: number; term: string }

export function SourceViewer({ file, jump, explanation, next, select }: {
  file: SourceFile; jump?: Jump; explanation?: string; next?: SourceFile; select: (file: SourceFile) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const [copy, setCopy] = useState('Copy')
  const [wrapping] = useState(() => new Compartment())
  const [wrap, setWrap] = useState(() => window.matchMedia('(max-width: 760px)').matches)
  useEffect(() => {
    const view = new EditorView({
      doc: file.text,
      parent: host.current!,
      extensions: [
        EditorState.readOnly.of(true), EditorView.editable.of(false),
        EditorView.contentAttributes.of({ tabindex: '0', 'aria-label': file.path, 'aria-readonly': 'true' }),
        lineNumbers(), foldGutter(), highlightActiveLineGutter(), highlightActiveLine(), wrapping.of([]),
        bracketMatching(), language(file.path), syntaxHighlighting(syntax),
        search({ top: true }), keymap.of([...searchKeymap, ...foldKeymap]),
      ],
    })
    editor.current = view
    return () => {
      editor.current = null
      view.destroy()
    }
  }, [file, wrapping])
  useEffect(() => {
    editor.current?.dispatch({ effects: wrapping.reconfigure(wrap ? EditorView.lineWrapping : []) })
  }, [file, wrapping, wrap])
  useEffect(() => {
    const view = editor.current
    if (!view || !jump || jump.line > view.state.doc.lines) return
    const line = view.state.doc.line(jump.line)
    const offset = line.text.toLowerCase().indexOf(jump.term.toLowerCase())
    const anchor = line.from + Math.max(offset, 0)
    view.dispatch({
      selection: { anchor, head: Math.min(line.to, anchor + (offset < 0 ? 0 : jump.term.length)) },
      effects: EditorView.scrollIntoView(anchor, { y: 'center' }),
    })
  }, [file, jump])
  useEffect(() => {
    if (copy === 'Copy') return
    const timer = window.setTimeout(() => setCopy('Copy'), 2400)
    return () => clearTimeout(timer)
  }, [copy])

  async function copyFile() {
    try {
      await navigator.clipboard.writeText(file.text)
      setCopy('Copied!')
    } catch {
      const view = editor.current
      if (!view) return
      view.focus()
      view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } })
      setCopy('Selected · Copy manually')
    }
  }

  return (
    <div className="source-view">
      <div className="source-actions">
        <strong title={file.path}>{file.path.split('/').at(-1)}</strong>
        <button onClick={() => editor.current && openSearchPanel(editor.current)}>Find</button>
        <button onClick={() => editor.current && gotoLine(editor.current)}>Go to line</button>
        <button aria-pressed={wrap} onClick={() => setWrap(!wrap)}>Wrap lines</button>
        <button onClick={copyFile} aria-live="polite">{copy}</button>
      </div>
      <div className="source-location">{file.path}</div>
      {explanation && <div className="source-help">
        <p>{explanation}</p>
        {next && <button onClick={() => select(next)}>Next · {next.path.split('/').at(-1)} →</button>}
      </div>}
      <div ref={host} className="source-editor java" />
    </div>
  )
}
