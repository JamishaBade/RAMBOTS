import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, X } from 'lucide-react'
import { findTerm, termPattern, type Term } from './terms'
import { Dialog } from './Dialog'
import { JavaCode } from './JavaCode'
import { docsRoot, lessons as codeLessons, type Example, type Lesson } from './lessons'
import type { Course } from './courses'
import { labFile, type Lab } from './labs'
import { QuickCheck } from './QuickCheck'
import { practiceFor } from './training'
import { LessonSimulator } from './Simulator'
import { ElectricalDemos } from './ElectricalDemos'
import { connectionFor } from './connections'
import { ConnectionFigure } from './ConnectionFigure'
import { FileReference, ProjectMap } from './ProjectMap'

const measurement = /\b((?:CAN ID|DIO|PDH|PWM) \d+|\d+(?:\.\d+)? (?:V|A|W|Ω|mΩ|m\/s|rad\/s|RPM|ms|mm|cm|m|s|turns\/s|milliohms|ticks|cycles|degrees|seconds|volts|amps|watts)(?![\w/]))/g

export function Prose({ text }: { text: string }) {
  const [definition, setDefinition] = useState<Term>()
  const linked = new Set<string>()
  return <>
    <p>{text.split('`').map((part, index) => index % 2
      ? <JavaCode key={index}>{part}</JavaCode>
      : part.split(measurement).map((value, position) => position % 2
        ? <strong key={position}>{value}</strong> : value.split(termPattern).map((word, i) => {
          const term = i % 2 ? findTerm(word) : undefined
          if (!term || linked.has(term.id) || linked.size >= 2) return word
          linked.add(term.id)
          return <button key={i} className="define-term" aria-haspopup="dialog"
            title={'Define ' + term.name} onClick={() => setDefinition(term)}>{word}</button>
        })))}</p>
    {definition && <Dialog label={definition.name} className="term-dialog" close={() => setDefinition(undefined)}>
      <div className="row"><h2>{definition.name}</h2>
        <button className="icon-button" aria-label="Close definition" onClick={() => setDefinition(undefined)}><X /></button>
      </div>
      <p>{definition.meaning}</p>
      <a className="practice-link" href={'#glossary/' + definition.id} onClick={() => setDefinition(undefined)}>Open in Glossary →</a>
    </Dialog>}
  </>
}

export function CodeBlock({ example }: { example: Pick<Example, 'file' | 'code'> }) {
  const [status, setStatus] = useState('Copy')
  const code = useRef<HTMLElement>(null)
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(example.code)
      setStatus('Copied!')
    } catch {
      window.getSelection()?.selectAllChildren(code.current!)
      setStatus('Selected · Copy manually')
    }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setStatus('Copy'), 2200)
  }
  return (
    <div className="code-block">
      <div className="row">
        <span>{example.file}</span>
        <button onClick={copy} aria-live="polite">{status === 'Copied!' ? <Check /> : <Copy />}{status}</button>
      </div>
      <pre tabIndex={0}><span className="numbers" aria-hidden="true">{example.code.split('\n').map((_, index) => index + 1).join('\n')}</span>
        {example.file === 'Terminal' ? <code ref={code}>{example.code}</code> : <JavaCode ref={code}>{example.code}</JavaCode>}
      </pre>
    </div>
  )
}

export function ExampleBlock({ example, step }: { example: Example; step?: number }) {
  return (
    <section className="example" id={step ? 'step-' + step : undefined}>
      <h2>{example.title}</h2>
      <Prose text={example.context} />
      <CodeBlock example={example} />
      <Prose text={example.explanation} />
      {step && <ul className="walkthrough">
        {example.steps.map(text => <li key={text}><Prose text={text} /></li>)}
      </ul>}
    </section>
  )
}

function SimulationFiles({ files }: { files: NonNullable<Lesson['project']> }) {
  return (
    <section className="simulation-files" id="simulation">
      <h2>Run it in simulation</h2>
      <Prose text="Use a fresh WPILib Java command-based practice project. Inside `src/main/java/frc/robot`, add `subsystems/Intake.java` and replace the practice RobotContainer with the second file. Leave the template’s Main and Robot classes in place." />
      {files.map(file => <CodeBlock key={file.file} example={file} />)}
      <ol>
        <li>In the VS Code command palette, choose <strong>WPILib: Simulate Robot Code</strong> and use the simulation GUI. Assign a simulated Xbox controller to joystick port 0 and enable Teleop in simulation.</li>
        <li>Hold A with B released. Look for a 0.4 request in the console. Release A before two seconds and check for 0.0.</li>
        <li>Press A again and tap B while holding A. The request should drop to zero. Release both buttons and try holding A for longer than two seconds with B released.</li>
      </ol>
      <a href={docsRoot + 'wpilib-tools/robot-simulation/introduction.html'} target="_blank" rel="noreferrer">WPILib simulation setup <ArrowUpRight /></a>
    </section>
  )
}

function StageProject({ lab }: { lab: Lab }) {
  const starter = labFile(lab)
  const solution = labFile(lab, true)
  return (
    <section className="lab" id="lab">
      <div className="step-label">Stage project · {lab.checks.length} checks</div>
      <h2>{lab.title}</h2>
      <p>{lab.task}</p>
      <p><a className="practice-link" href={'#practice/' + lab.name.toLowerCase()}>Try this in your browser →</a></p>
      <h3>Run it on your computer</h3>
      <ol>
        <li>Save the starter in an empty practice folder. Open a terminal in that folder with JDK 17 or newer.</li>
        <li>Run <code>java {starter.file}</code>. Expect some checks to fail on the first run.</li>
        <li>Edit <code>update</code> in the starter, save and run again. Each failure shows the expected result and what your code returned. Leave the checks in place.</li>
      </ol>
      <div className="lab-files">
        <a className="primary" download={starter.file} href={'data:text/plain;charset=utf-8,' + encodeURIComponent(starter.code)}>Download {starter.file}</a>
        <a className="secondary" download={solution.file} href={'data:text/plain;charset=utf-8,' + encodeURIComponent(solution.code)}>Download solution</a>
      </div>
      <h3>Take it further</h3>
      <p>{lab.stretch}</p>
    </section>
  )
}

export function LessonView({ course, lesson, complete, toggle }: { course: Course; lesson: Lesson; complete: boolean; toggle: () => void }) {
  const { lessons, stages } = course
  const related = codeLessons.find(item => item.id === lesson.related)
  const visual = connectionFor(lesson.id)
  const afterDemo = lesson.id === 'robot-power' || lesson.id === 'switch-signals'
  const index = lessons.indexOf(lesson)
  const lab = stages.find(stage => stage.lessons.at(-1) === lesson)?.lab
  const activity = practiceFor(lesson.id)
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  return (
    <article>
      <header className="intro">
        <h1>{lesson.title}</h1>
        <p>{lesson.description}</p>
      </header>
      <section className="basics" id="basics">
        <h2>{lesson.start[0]}</h2>
        <Prose text={lesson.start[1]} />
        {lesson.id === 'setup' && <p><a className="practice-link" href="#setup-prep">Need the tools? Follow Setup Prep →</a></p>}
        {lesson.id === 'capstone' && <p><a className="practice-link" href="#team-code/example">Explore a complete example with driving and pickup →</a></p>}
        {(!visual || lesson.id === 'lifecycle' || lesson.id === 'encoder-signals') && <LessonSimulator lesson={lesson} />}
        {lesson.sections && <ElectricalDemos id={lesson.id} />}
        {visual && !afterDemo && <ConnectionFigure lessonId={lesson.id} />}
      </section>
      {lesson.id === 'project' && <ProjectMap />}
      {lesson.sections?.map(([heading, body], sectionIndex) => (
        <section key={heading}>
          <h2>{heading}</h2>
          <Prose text={body} />
          {afterDemo && sectionIndex === 0 && <ConnectionFigure lessonId={lesson.id} />}
        </section>
      ))}
      {lesson.examples.map((example, index) => <ExampleBlock key={example.title} example={example} step={index + 1} />)}
      {lesson.project && <SimulationFiles files={lesson.project} />}
      {lesson.id === 'project' && <FileReference />}
      <section className="troubleshooting" id="troubleshooting">
        <h2>Troubleshooting</h2>
        {lesson.issues.map(([issue, fix]) => <div key={issue}>
          <h3>{issue}</h3>
          <Prose text={fix} />
        </div>)}
      </section>
      <section className="exercise" id="practice">
        <h2>Try it yourself</h2>
        <QuickCheck lesson={lesson} />
        <Prose text={lesson.exercise} />
        <div className="answer">
          <h3>Answer</h3>
          <Prose text={lesson.answer} />
        </div>
      </section>
      {activity && activity.name !== lab?.name && <p><a className="practice-link" href={'#practice/' + activity.id}>{activity.lesson === lesson.id ? 'Practice Java' : 'Stage project'} · {activity.title} →</a></p>}
      {lab && <StageProject lab={lab} />}
      <section className="references" id="references">
        <h2>Further reading</h2>
        {related && <a href={'#' + related.id}>Programming · {related.title}<ArrowRight /></a>}
        {lesson.docs.map(([label, path]) =>
          <a target="_blank" rel="noreferrer" href={path.startsWith('https://') ? path : docsRoot + path + '.html'} key={path}>{label}<ArrowUpRight /></a>
        )}
      </section>
      <div className="lesson-finish">
        <button className={complete ? 'secondary' : 'primary'} onClick={toggle} aria-pressed={complete}>
          {complete ? <><Check /> Completed · Undo</> : 'Mark lesson complete'}
        </button>
        <a href={'#' + course.id}>Learning path <ArrowRight /></a>
      </div>
      <nav className="lesson-nav" aria-label="More lessons">
        {previous && <a href={'#' + previous.id}><ArrowLeft />{previous.title}</a>}
        {next && <a href={'#' + next.id}>{next.title}<ArrowRight /></a>}
      </nav>
    </article>
  )
}
