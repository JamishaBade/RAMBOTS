import { useRef, useState } from 'react'
import { ArrowRight, Expand, X } from 'lucide-react'
import { connectionFor } from './connections'
import { JavaCode } from './JavaCode'
import './connections.css'

function Caption({ text }: { text: string }) {
  return <p>{text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`')) return <JavaCode key={index}>{part.slice(1, -1)}</JavaCode>
    return part
  })}</p>
}

export function ConnectionFigure({ lessonId }: { lessonId: string }) {
  const connection = connectionFor(lessonId)
  const modal = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState(false)
  if (!connection) return null
  const programming = lessonId === connection.programming
  const other = programming ? connection.electrical : connection.programming
  const src = import.meta.env.BASE_URL + 'wiring/' + connection.file
  const caption = <Caption text={programming ? connection.codeHint : connection.wiringHint} />
  return (
    <figure id="connection" className="connection">
      <button className="picture" aria-label={'Enlarge ' + connection.title} onClick={() => modal.current?.showModal()}>
        <img src={src} alt={connection.alt} />
        <Expand aria-hidden="true" />
      </button>
      <figcaption>
        <h3>{connection.title}</h3>
        {caption}
        <a className="pair-link" href={'#' + other + '/connection'}>
          {programming ? 'See the wiring' : 'See the Java example'} <ArrowRight />
        </a>
        <div className="image-credit">
          <a href={connection.source} target="_blank" rel="noreferrer">WPILib contributors</a>
          {' · '}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
        </div>
      </figcaption>
      <dialog ref={modal} className="wiring-detail" aria-label={connection.title} onClose={() => setZoom(false)}
        onClick={event => { if (event.target === modal.current) modal.current.close() }}>
        <div className="row">
          <strong>{connection.title}</strong>
          <button className="reset" onClick={() => setZoom(!zoom)}>{zoom ? 'Fit' : 'Zoom in'}</button>
          <button className="icon-button" aria-label="Close picture" onClick={() => modal.current?.close()}><X /></button>
        </div>
        <div className="image-viewport" tabIndex={0} key={String(zoom)}>
          <img src={src} alt={connection.alt} className={zoom ? 'zoomed' : undefined} />
        </div>
        {caption}
      </dialog>
    </figure>
  )
}
