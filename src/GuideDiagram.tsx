import { ArrowRight } from 'lucide-react'

import type { Lesson } from './lessons'

export function GuideDiagram({ lesson }: { lesson: Lesson }) {
  if (!lesson.diagram) return null
  return (
    <ol className="guide-diagram" aria-label="Concept diagram">
      {lesson.diagram.map(([title, caption], index) =>
        <li key={title}>
          {index > 0 && <ArrowRight aria-hidden="true" className="connector" />}
          <strong>{title}</strong>
          <span>{caption}</span>
        </li>
      )}
    </ol>
  )
}
