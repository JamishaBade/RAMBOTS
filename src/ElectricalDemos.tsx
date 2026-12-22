import { useState } from 'react'
import './electrical.css'

function RobotMap() {
  const [fault, setFault] = useState<'power' | 'can' | null>(null)
  const explanation = fault === 'power'
    ? 'The controller has no supply. It cannot report status, even with an intact data cable. The roboRIO still has its own power branch.'
    : fault === 'can'
      ? 'The controller still has power. The roboRIO gets no fresh status over CAN. Both faults can look like a missing device in software.'
      : 'The controller has power and reports fresh status. The solid lines show power connections. The dashed line carries CAN messages.'
  return (
    <section className="playground electric-demo" aria-label="Robot power and communication simulation">
      <svg className="robot-map" viewBox="0 0 400 248" role="img" aria-label={explanation}>
        <g stroke="currentColor" strokeWidth="1.6" fill="none">
          <path d="M91 30H148 M252 30H309 M91 48H106V65H293V48H309" />
          <path d="M59 97V78H326V56 M77 97V87H340V56 M356 56V97" />
          <path d={fault === 'power' ? 'M374 56V63 M374 88V97' : 'M374 56V97'} />
          <path d={fault === 'can' ? 'M131 124H179 M221 124H263' : 'M131 124H263'} strokeDasharray="5 4" />
          <path d="M318 151V194 M342 151V194" />
        </g>
        <g stroke="var(--strong-line)" fill="var(--paper)">
          <rect x="4" y="8" width="87" height="48" rx="5" />
          <rect x="148" y="8" width="104" height="48" rx="5" />
          <rect x="309" y="8" width="87" height="48" rx="5" />
          <rect x="4" y="97" width="127" height="54" rx="5" />
          <rect x="263" y="97" width="133" height="54" rx="5" />
          <rect x="263" y="194" width="133" height="45" rx="5" />
        </g>
        <g textAnchor="middle" fill="currentColor" fontSize="14" fontWeight="600">
          <text x="43" y="37">Battery</text>
          <text x="84" y="32">+</text><text x="84" y="50">−</text>
          <text x="200" y="37">Main breaker</text>
          <text x="317" y="32">+</text><text x="317" y="50">−</text>
          <text x="352" y="37">PDH</text>
          <text x="67" y="119">roboRIO</text>
          <text x="330" y="119">Controller</text>
          <text x="330" y="222">Motor</text>
          <text x="198" y="114">CAN</text>
        </g>
        <g fill="var(--body)" fontSize="13" textAnchor="middle">
          <text x="67" y="138">Powered</text>
          <text x="330" y="138">{fault === 'power' ? 'No power' : 'Powered'}</text>
          <text x="198" y="144">{fault === 'can' ? 'Link lost' : 'Link intact'}</text>
        </g>
        {fault && <path d={fault === 'power' ? 'M368 68L380 80 M368 80L380 68' : 'M194 118L206 130 M194 130L206 118'} stroke="currentColor" strokeWidth="2.5" />}
        <g fill="var(--body)" fontSize="13">
          <text x="4" y="202">Controller status</text>
          <text x="4" y="224" fill="currentColor" fontSize="16" fontWeight="610">{fault ? 'Unavailable' : 'Receiving updates'}</text>
        </g>
      </svg>
      <div className="fault-controls">
        <button className="reset" aria-pressed={fault === 'power'} onClick={() => setFault(fault === 'power' ? null : 'power')}>Simulate power loss</button>
        <button className="reset" aria-pressed={fault === 'can'} onClick={() => setFault(fault === 'can' ? null : 'can')}>Simulate CAN loss</button>
        <button className="reset" disabled={!fault} onClick={() => setFault(null)}>Reset</button>
      </div>
      <p aria-live="polite">{explanation}</p>
    </section>
  )
}

function Slider({ label, unit, value, min, max, step, change }: {
  label: string; unit: string; value: number; min: number; max: number; step: number; change: (value: number) => void
}) {
  const id = label.replaceAll(' ', '-')
  return (
    <div className="axis">
      <div className="row"><label htmlFor={id}>{label}</label><output htmlFor={id}>{value} {unit}</output></div>
      <input id={id} type="range" value={value} min={min} max={max} step={step}
        style={{ backgroundImage: `linear-gradient(to right, var(--ink) ${(value - min) * 100 / (max - min)}%, var(--track) 0)` }}
        onChange={event => change(Number(event.target.value))} />
    </div>
  )
}

function LoadDemo({ sag }: { sag: boolean }) {
  const [supply, setSupply] = useState(sag ? 100 : 12)
  const [resistance, setResistance] = useState(sag ? 20 : 6)
  const current = sag ? supply : supply / resistance
  const drop = current * resistance / 1000
  const voltage = 12.6 - drop
  return (
    <section className="playground electric-demo" aria-label={sag ? 'Voltage sag model' : 'Ideal resistor model'}>
      <div className="electric-sliders">
        <Slider label={sag ? 'Total current' : 'Supply voltage'} unit={sag ? 'A' : 'V'} min={0} max={sag ? 150 : 12}
          step={sag ? 5 : 1} value={supply} change={setSupply} />
        <Slider label={sag ? 'Shared resistance' : 'Load resistance'} unit={sag ? 'mΩ' : 'Ω'} min={1} max={sag ? 40 : 12}
          step={1} value={resistance} change={setResistance} />
      </div>
      <div className="electric-results" aria-live="polite">
        {sag ? <>
          <span>Voltage drop<strong>{drop.toFixed(2)} V</strong></span>
          <span>At distribution<strong>{voltage.toFixed(2)} V</strong></span>
        </> : <>
          <span>Current<strong>{current.toFixed(2)} A</strong></span>
          <span>Input power<strong>{(supply * current).toFixed(2)} W</strong></span>
        </>}
      </div>
      <p>{sag ? `12.6 V source minus ${drop.toFixed(2)} V lost along the shared path. This model holds current fixed as resistance changes.`
        : `Divide ${supply} V by ${resistance} Ω to find current. Multiply the current by ${supply} V to find power.`}</p>
    </section>
  )
}

function SwitchDemo() {
  const [pressed, setPressed] = useState(false)
  const [broken, setBroken] = useState(false)
  const low = pressed && !broken
  return (
    <section className="playground electric-demo" aria-label="Normally open switch simulation">
      <div className="fault-controls">
        <button className="reset" aria-pressed={pressed} onClick={() => setPressed(!pressed)}>{pressed ? 'Release switch' : 'Press switch'}</button>
        <button className="reset" aria-pressed={broken} onClick={() => setBroken(!broken)}>{broken ? 'Restore wire' : 'Simulate open wire'}</button>
      </div>
      <div className="electric-results" aria-live="polite">
        <span>Signal<strong>{low ? 'Low' : 'High'}</strong></span>
        <span>Raw DIO<strong>{String(!low)}</strong></span>
        <span>At bottom<strong>{String(low)}</strong></span>
      </div>
      <p>{broken ? 'An open wire leaves the input high even if you press the switch. The program cannot tell that the switch moved.'
        : pressed ? 'The closed contact pulls the signal low. Inverting raw false gives true for at bottom.'
        : 'The contact is open. The pull-up keeps the signal high, so the program reads raw true.'}</p>
    </section>
  )
}

export function ElectricalDemos({ id }: { id: string }) {
  if (id === 'robot-power') return <RobotMap />
  if (id === 'switch-signals') return <SwitchDemo />
  if (id === 'electrical-units' || id === 'voltage-drop') return <LoadDemo sag={id === 'voltage-drop'} />
  return null
}
