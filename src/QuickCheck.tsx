import { useState } from 'react'
import { JavaCode } from './JavaCode'
import { accepts, quickChecks } from './quickChecks'
import type { Lesson } from './lessons'

export function QuickCheck({ lesson }: { lesson: Lesson }) {
  const [question, line, answer, explanation] = quickChecks[lesson.id]
  const [entry, setEntry] = useState('')
  const [state, setState] = useState<'editing' | 'miss' | 'help' | 'pass'>('editing')
  const done = state === 'pass'
  const reveal = state === 'help' || done
  const code = reveal ? line.replace('___', answer) : line
  return <section className="quick-check">
    <h3>Quick check</h3>
    <p><label htmlFor="quick-answer">{question}</label></p>
    {code && <div className="quick-code">{['git', 'setup', 'vendordeps', 'encoder-signals'].includes(lesson.id)
      ? <code>{code}</code> : <JavaCode>{code}</JavaCode>}</div>}
    <form onSubmit={e => {
      e.preventDefault()
      setState(accepts(lesson.id, entry) ? 'pass' : 'miss')
    }}>
      <input id="quick-answer" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false"
        value={entry} onChange={event => { setEntry(event.target.value); setState('editing') }} />
      <button className="secondary" disabled={!entry.trim() || done}>{done ? 'Correct' : 'Check'}</button>
    </form>
    <div role="status">
      {state === 'miss' && <p>Try again. {line.includes('___') ? 'Enter just the missing part.' : 'Check the values in the question.'}
        {' '}<button onClick={() => setState('help')}>Show answer</button></p>}
      {reveal && <p><strong>{done ? 'Correct' : 'Answer'} · {answer}</strong> {explanation}</p>}
    </div>
  </section>
}
