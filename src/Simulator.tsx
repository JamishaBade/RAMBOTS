import { ArrowRight, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import type { Lesson } from './lessons'
import { JavaCode } from './JavaCode'
import { GuideDiagram } from './GuideDiagram'

const sampleSweep = [0, 0, 0.1, 0.31, 0.4, 0.32, 0.03, -0.22, -0.32, -0.2, 0.14, 0.57, 0.81, 0.84, 0.66, 0.31, 0.18, 0.23, 0.49, 0.65]
const number = (value: number) => value.toFixed(2)

function Trace({ samples, live }: { samples: number[]; live: boolean }) {
  const points = samples.map((value, index) => [index * 5, 22 - value * 18])
  const line = points.reduce((path, [left, top], index) => {
    if (!index) return `M0,${top}`
    if (index === points.length - 1) return path + ` L${left},${top}`
    return path + ` Q${left},${top} ${left + 2.5},${(top + points[index+1][1]) / 2}`
  }, '')
  return (
    <svg viewBox="-2 -2 104 48" className="trace" role="img">
      <title>{live ? 'Recent axis readings, starting with an example sweep from 0 to 0.65' : 'Last captured reading'}</title>
      <defs>
        <linearGradient id={live ? 'live' : 'stored'} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".2" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + 'V44H0Z'} fill={live ? 'url(#live)' : 'url(#stored)'} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeDasharray={live ? undefined : '5 5'} />
      <circle cx="95" cy={points.at(-1)![1]} r="3.5" fill="currentColor" />
    </svg>
  )
}

function Playground() {
  const [readings, setReadings] = useState(sampleSweep)
  const axis = readings.at(-1)!
  const [snapshot, setSnapshot] = useState(sampleSweep[0])
  function reset() {
    setReadings(sampleSweep.map(() => 0))
    setSnapshot(0)
  }
  return (
    <section className="playground" aria-labelledby="playground-title">
      <div className="row">
        <h2 id="playground-title">Joystick Simulator</h2>
        <div className="capture-controls">
          <button className="reset" onClick={() => setSnapshot(axis)} disabled={axis === snapshot}>Capture</button>
          <button className="reset" aria-label="Reset" onClick={reset}><RotateCcw /><span>Reset</span></button>
        </div>
      </div>
      <p>Move the slider, capture a value, then move it again. Which reading changes?</p>
      <div className="instruments">
        <div className="axis">
          <div className="row">
            <label htmlFor="axis">Left Y axis</label>
            <output htmlFor="axis">{number(axis)}</output>
          </div>
          <input id="axis" type="range" min="-1" max="1" step="0.01" value={axis}
            style={{ backgroundImage: `linear-gradient(to right, var(--ink) ${(axis + 1) * 50}%, var(--track) 0)` }}
            onChange={event => setReadings([...readings.slice(1), Number(event.currentTarget.value)])} />
          <div className="row scale"><span>−1.0</span><span>0</span><span>1.0</span></div>
        </div>
        <div className="reading">
          <h3>Snapshot</h3>
          <div className="row"><strong aria-live="polite">{number(snapshot)}</strong><Trace samples={sampleSweep.map(() => snapshot)} live={false} /></div>
        </div>
        <div className="reading live">
          <h3>Live supplier</h3>
          <div className="row"><strong>{number(axis)}</strong><Trace samples={readings} live /></div>
        </div>
      </div>
    </section>
  )
}

function BindingDemo() {
  const [pressed, setPressed] = useState(false)
  return (
    <section className="playground">
      <h2>Button simulator</h2>
      <p>Press A to start the intake. Release it to see how the command ends with <JavaCode>whileTrue</JavaCode>.</p>
      <div className="binding-flow">
        <button className="primary" aria-pressed={pressed} onClick={() => setPressed(!pressed)}>{pressed ? 'Release A' : 'Press A'}</button>
        <ArrowRight />
        <div><JavaCode>intake.collect()</JavaCode><strong>{pressed ? 'Running' : 'Idle'}</strong></div>
        <ArrowRight />
        <div aria-live="polite"><span>Requested speed</span><strong>{pressed ? '0.40' : '0.00'}</strong></div>
      </div>
    </section>
  )
}

function GainDemo() {
  const [gain, setGain] = useState(0.5)
  const samples = [0]
  for (let tick = 1; tick <= 12; tick++) {
    const previous = samples[tick - 1]
    samples.push(previous + gain * (1 - previous))
  }
  const firstSettled = samples.findIndex(value => Math.abs(1 - value) <= 0.05)
  const peak = Math.max(0, Math.max(...samples) - 1)
  const points = samples.map((value, tick) => [38 + tick * 36, 160 - value * 74])
  return (
    <section className="playground gain" aria-label="Gain simulator">
      <div className="axis">
        <div className="row">
          <label htmlFor="gain">Gain per tick</label>
          <output htmlFor="gain">{number(gain)}</output>
        </div>
        <input type="range" min="0" max="2" step="0.05" id="gain" value={gain}
          style={{ backgroundImage: `linear-gradient(to right, var(--ink) ${gain * 50}%, var(--track) 0)` }}
          onChange={event => setGain(Number(event.currentTarget.value))} />
      </div>
      <svg viewBox="0 0 486 190" role="img" aria-label="Position by tick. The dashed target is one meter.">
        <path d="M38,12H470 M38,160H470" stroke="var(--strong-line)" />
        <path d="M38,86H470" stroke="var(--muted)" strokeDasharray="4 4" />
        <g fill="var(--muted)" fontSize="13">
          <text x="1" y="16">2 m</text><text x="1" y="90">1 m</text><text x="1" y="164">0 m</text>
          <text x="38" y="184">Start</text><text x="470" y="184" textAnchor="end">Tick 12</text>
        </g>
        <polyline points={points.map(point => point.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" />
        {points.map(([left, top], tick) => <circle key={tick} cx={left} cy={top} r="3.4" fill="currentColor">
          <title>Tick {tick} · {number(samples[tick])} m</title>
        </circle>)}
      </svg>
      <div className="gain-results" aria-live="polite">
        <span>{firstSettled < 0 ? 'Outside tolerance after 12 ticks' : 'Within tolerance from tick ' + firstSettled}</span>
        <span>Overshoot {number(peak)} m</span>
      </div>
    </section>
  )
}

export function LessonSimulator({ lesson }: { lesson: Lesson }) {
  if (lesson.id === 'functional-interfaces') return <Playground />
  if (lesson.id === 'triggers') return <BindingDemo />
  if (lesson.id === 'tuning') return <GainDemo />
  return <GuideDiagram lesson={lesson} />
}
