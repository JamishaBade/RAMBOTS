import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { bracketMatching, syntaxHighlighting } from '@codemirror/language'
import { java } from '@codemirror/lang-java'
import { syntax } from './SourceViewer'
import { allLessons } from './courses'
import { JavaCode } from './JavaCode'
import { CodeBlock } from './Lesson'
import { labFile } from './labs'
import { checkJava } from './checkJava'
import { buildSteps, faults, skills, challenges, type Challenge } from './training'
import { makeProject } from './robotProject'
import { downloadPractice, practice } from './practice'
import './practice.css'

const groups = [
  { name: 'Build a robot', list: buildSteps, intro: 'Add one Java method at a time. Each step gives you a larger WPILib project to run in simulation.' },
  { name: 'Debug a fault', list: faults, intro: 'Read the symptoms, run the broken code and change one thing. Check that the other cases still work.' },
  { name: 'Skill checks', list: skills, intro: 'Put the ten programming stages to work, from converting wheel speed to testing a whole match.' },
]

type Draft = { body: string; passed: boolean }
const key = (c: Challenge) => 'robonotes:exercise:' + c.id
function read(c: Challenge): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(key(c)) || 'null')
    if (typeof saved?.body === 'string') {
      const body: string = saved.body
      if (saved.passed === true) {
        try { return { body, passed: checkJava(c, body).every(r => r.passed) } }
        catch { /* Retain the draft if an exercise has changed. */ }
      }
      return { body, passed: false }
    }
  } catch { /* A blocked or damaged entry should never block practice. */ }
  return { body: c.starter, passed: false }
}

function PracticeHome() {
  const drafts = new Map(challenges.map(c => [c, read(c)]))
  const count = challenges.filter(c => drafts.get(c)?.passed).length
  const next = challenges.find(c => !drafts.get(c)?.passed && drafts.get(c)?.body !== c.starter)
    ?? challenges.find(c => !drafts.get(c)?.passed)
  return <div className="training">
    <header className="intro">
      <h1>Practice</h1>
      <p>Write Java here and see how a robot would respond. You can start with just your browser.</p>
    </header>
    <div className="training-progress">
      <div>
        <strong>{count} of {challenges.length} exercises complete</strong>
        <progress aria-label="Exercises complete" value={count} max={challenges.length} />
      </div>
      {next ? <a className="primary" href={'#practice/' + next.id}>{count || drafts.get(next)?.body !== next.starter ? 'Continue' : 'Start building'} <ArrowRight /></a>
        : <a className="primary" href="#practice/match">Review your robot <ArrowRight /></a>}
    </div>
    <p className="training-caption">Code and progress stay in this browser on this device.</p>
    {groups.map(({name, list, intro}) => <section key={name} className="training-group">
      <h2>{name}</h2>
      <p>{intro}</p>
      {list.map((c, i) => {
        const draft = drafts.get(c)!
        return <a href={'#practice/' + c.id} key={c.id} className="challenge-link">
          <span>{String(i + 1).padStart(2, '0')}</span>
          <strong>{c.title}</strong>
          {draft.passed ? <small><Check /> Passed</small> : draft.body !== c.starter && <small>Draft</small>}
          <ChevronRight />
        </a>
      })}
    </section>)}
  </div>
}

function MethodEditor({ body, change, run }: {
  body: string; change: (code: string) => void; run: (code: string) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!, doc: body, extensions: [
        EditorView.contentAttributes.of({ 'aria-label': 'Java method body', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
        java(), syntaxHighlighting(syntax), bracketMatching(), lineNumbers(), history(), EditorView.lineWrapping,
        keymap.of([{ key: 'Mod-Enter', run: v => { run(v.state.doc.toString()); return true } }, ...defaultKeymap, ...historyKeymap]),
        EditorView.updateListener.of(update => {
          if (update.docChanged) change(update.state.doc.toString())
        }),
      ],
    })
    view.current = editor
    return () => { editor.destroy(); view.current = null }
  }, [])
  useEffect(() => {
    const editor = view.current
    if (editor && editor.state.doc.toString() !== body) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: body } })
    }
  }, [body])
  return <div className="method-body java" ref={host} />
}

type Report = ReturnType<typeof checkJava>
function display(value: number | boolean | string) {
  return typeof value === 'number' ? String(Number(value.toPrecision(9))) : String(value)
}

function Results({ c, report }: { c: Challenge; report?: Report }) {
  return <table className="case-table">
    <thead><tr><th>Test and inputs</th><th>Expected</th><th>Your result</th></tr></thead>
    <tbody>{c.checks.map(([label, args, expected], i) => {
      const result = report?.[i]
      return <tr key={i} className={result && !result.passed ? 'miss' : ''}>
        <td>{label}<code>{args}</code></td>
        <td><code>{display(expected)}</code></td>
        <td>{result ? <><code>{display(result.actual)}</code><small>{result.passed ? 'Pass' : 'Fail'}</small></> : '—'}</td>
      </tr>
    })}</tbody>
  </table>
}

function BuildDownload({ step, body }: { step: number; body: string }) {
  const [status, setStatus] = useState('')
  const steps = buildSteps.slice(0, step)
  const work: Record<string, string> = {}
  for (const c of steps.slice(0, -1)) {
    const draft = read(c)
    if (draft.passed) work[c.id] = draft.body
  }
  work[steps.at(-1)!.id] = body
  const fallback = steps.filter(c => !(c.id in work))
  async function download() {
    setStatus('Preparing…')
    try {
      await downloadPractice(makeProject(practice, 'build-' + step, work))
      setStatus('Download started. Extract the ZIP and open the folder in WPILib VS Code 2026. Build it to run the Java checks.')
    } catch { setStatus('The ZIP could not load. Check your connection and try again.') }
  }
  return <div className="build-download">
    <h3>Your robot after step {step}</h3>
    <p>{fallback.length ? 'The ZIP includes your passing methods and uses sample code for ' + fallback.map(c => c.name).join(', ') + '.'
      : step === 1 ? 'Your first rule is in EnableRule.java.' : 'Your code is in all ' + step + ' rule files.'} Open README.md for the simulation instructions.</p>
    {step === 10 && <p>Build the ZIP to run MatchTest.java. It checks mode changes, a missed pickup, an old camera frame and scoring with the arm and wheel.</p>}
    <div className="practice-actions">
      <button className="primary" disabled={status === 'Preparing…'} onClick={download}>Download my robot ZIP</button>
      <a className="practice-link" href="#setup-prep">Setup Prep →</a>
    </div>
    {status && <p className="training-caption" role="status">{status}</p>}
  </div>
}

function Exercise({ c }: { c: Challenge }) {
  const group = groups.find(g => g.list.includes(c))!
  const index = group.list.indexOf(c)
  const build = group.list === buildSteps ? index + 1 : 0
  const next = group.list[index + 1]
  const lesson = allLessons.find(l => l.id === c.lesson)!
  const [initial] = useState(() => read(c))
  const [body, setBody] = useState(initial.body)
  const [report, setReport] = useState<Report | undefined>(() => {
    if (initial.passed) {
      try { return checkJava(c, initial.body) } catch { return undefined }
    }
  })
  const [error, setError] = useState('')
  const [unsaved, setUnsaved] = useState(false)
  const [hint, setHint] = useState(false)
  const [attempt, setAttempt] = useState(!!report)
  const [solution, setSolution] = useState(false)
  const [reset, setReset] = useState(false)
  const file = labFile({ ...c, starter: body })
  const count = report?.filter(r => r.passed).length
  const passed = count === c.checks.length
  const miss = report?.find(r => !r.passed)
  function save(text: string, success: boolean) {
    try {
      localStorage.setItem(key(c), JSON.stringify({ body: text, passed: success }))
      setUnsaved(false)
    } catch { setUnsaved(true) }
  }
  function change(text: string) {
    setBody(text)
    setError('')
    setReset(false)
    setReport(undefined)
    save(text, false)
  }
  function run(text: string) {
    setAttempt(true)
    setReset(false)
    try {
      const result = checkJava(c, text)
      setReport(result)
      setError('')
      save(text, result.every(r => r.passed))
    } catch (e) {
      setReport(undefined)
      setError(e instanceof Error ? e.message : 'Check your syntax and run again.')
      save(text, false)
    }
  }
  return <div className="training exercise-view">
    <nav><a href="#practice"><ArrowLeft /> Practice</a><span>{group.name} · {index + 1} of {group.list.length}</span></nav>
    <h1>{c.title}</h1>
    {c.evidence && <p className="evidence"><strong>What you see</strong> {c.evidence}</p>}
    <p>{c.task}</p>
    <a className="read-lesson" href={'#' + lesson.id}>Review {lesson.title} →</a>
    <div className="method-editor">
      <div className="row"><strong>{file.file}</strong><button disabled={body === c.starter} onClick={() => setReset(true)}>Reset code</button></div>
      {reset && <div className="confirm-reset">Replace your draft with the starter?
        <button onClick={() => setReset(false)}>Cancel</button>
        <button onClick={() => { change(c.starter); setSolution(false); setAttempt(false) }}>Replace draft</button>
      </div>}
      <div className="signature"><JavaCode>{(c.fields ? c.fields + '\n' : '') + c.method + ' {'}</JavaCode></div>
      <MethodEditor body={body} change={change} run={run} />
      <div className="signature">{'}'}</div>
    </div>
    <div className="practice-actions">
      <button className="primary" title="Ctrl or Command + Enter" onClick={() => run(body)}>Run checks</button>
      <button className="secondary" aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</button>
      {attempt && <button className="explain" aria-expanded={solution} onClick={() => setSolution(!solution)}>{solution ? 'Hide solution' : 'Show solution'}</button>}
    </div>
    <div role="status">
      {unsaved && <p>Browser storage is unavailable. Download the Java file before leaving.</p>}
      {error && <p className="check-message">{error}</p>}
      {report && <p className="check-message"><strong>{count} of {report.length} checks passed.</strong>{' '}
        {miss ? <>Start with “{miss.label}”. Expected <code>{display(miss.expected)}</code> and got <code>{display(miss.actual)}</code>.</> : c.reason}</p>}
    </div>
    {hint && <p className="check-message"><strong>Hint</strong> · {c.hint}</p>}
    {solution && <div className="solution"><CodeBlock example={{ file: 'One solution', code: c.solution }} />{!passed && <p>{c.reason}</p>}</div>}
    {!report && !error && <p className="training-caption">Run the starter first. Edit the lines between the braces and run again.</p>}
    {passed && <div className="after-pass">
      <a className="practice-link" href={next ? '#practice/' + next.id : '#practice'}>{next ? 'Next · ' + next.title : 'Back to Practice'} →</a>
      {!!build && <BuildDownload step={build} body={body} />}
    </div>}
    <h2>Test cases</h2>
    {c.fields && <p className="training-caption">These run in order. Fields keep their values between rows.</p>}
    <Results c={c} report={report} />
    <h2>Take it further</h2>
    <p>{c.stretch}</p>
    <div className="practice-actions">
      <a className="secondary" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(file.code)} download={file.file}>Download my .java file</a>
      {!!build && <a className="practice-link" href={'#team-code/build-' + build}>See the example project →</a>}
    </div>
    <p className="training-caption">Drafts stay in this browser. The checker supports simple variables, arithmetic, conditions, assignments, return and selected Math functions. It checks these cases with limited Java syntax. For a full Java check, run <code>java {file.file}</code> in the download folder with JDK 17 or newer.</p>
  </div>
}

export default function Practice({ route }: { route: string }) {
  const c = challenges.find(item => item.id === route.split('/')[1])
  return c ? <Exercise c={c} key={c.id} /> : <PracticeHome />
}
