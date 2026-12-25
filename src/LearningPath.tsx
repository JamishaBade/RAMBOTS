import { ArrowRight, Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Lesson } from './lessons'
import { completion, courses, programming, type Course } from './courses'

type ProgressProps = { completed: string[]; course: Course }

function CourseLinks({ course, close }: { course: Course; close?: () => void }) {
  return (
    <div className="course-links" role="group" aria-label="Learning paths">
      {courses.map(option => <a key={option.id} href={'#' + option.id} onClick={close}
        aria-current={course === option ? 'true' : undefined}>{option.title}</a>)}
    </div>
  )
}

function NumberLabel({ course, lesson, done }: { course: Course; lesson: Lesson; done: boolean }) {
  return (
    <span className="lesson-number" aria-hidden="true">
      {done ? <Check /> : String(course.lessons.indexOf(lesson) + 1).padStart(2, '0')}
    </span>
  )
}

export function LessonMenu({ course, active, completed, close }: ProgressProps & { active: string; close?: () => void }) {
  const { stages } = course
  const current = stages.find(stage => stage.lessons.some(lesson => lesson.id === active))
  const [open, setOpen] = useState<typeof current>(current ?? stages[0])
  const menu = useRef<HTMLElement>(null)
  useEffect(() => {
    if (current) setOpen(current)
  }, [current])
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const group = menu.current?.querySelector('[aria-expanded="true"]')?.parentElement
      const sidebar = group?.closest('.sidebar-body')
      if (!group || !sidebar) return
      const rect = group.getBoundingClientRect()
      const bounds = sidebar.getBoundingClientRect()
      if (open === stages[0] && rect.bottom - bounds.top + sidebar.scrollTop <= bounds.height) sidebar.scrollTop = 0
      else if (rect.bottom > bounds.bottom) sidebar.scrollTop += rect.bottom - bounds.bottom + 12
      else if (rect.top < bounds.top) sidebar.scrollTop += rect.top - bounds.top - 12
    })
    return () => cancelAnimationFrame(frame)
  }, [open, active])
  return (
    <nav ref={menu} className="lesson-menu" aria-label="Lessons">
      <a href={'#' + course.id} onClick={close} aria-current={active === course.id ? 'page' : undefined}>
        Learning path <span>{completion(course, completed).percent}%</span>
      </a>
      <CourseLinks course={course} close={close} />
      {stages.map(stage =>
        <div key={stage.title}>
          <button className="group-label" aria-expanded={open === stage}
            onClick={() => setOpen(open === stage ? undefined : stage)}>
            {stage.title} <ChevronDown />
          </button>
          {open === stage && stage.lessons.map(lesson => (
            <a key={lesson.id} href={'#' + lesson.id} onClick={close} aria-current={active === lesson.id ? 'page' : undefined}>
              <NumberLabel course={course} lesson={lesson} done={completed.includes(lesson.id)} />{lesson.title}
            </a>
          ))}
        </div>
      )}
    </nav>
  )
}

export function LearningPath({ completed, course }: ProgressProps) {
  const { stages, lessons } = course
  const next = lessons.find(lesson => !completed.includes(lesson.id))
  const { count, percent } = completion(course, completed)
  return (
    <section className="collection path-view">
      <h1>Learning path</h1>
      <p>Learn to build, program, and understand FRC robots.</p>
      <CourseLinks course={course} />
      <p>{course.introduction}</p>
      {course === programming && <a className="practice-link" href="#practice">Build a robot in 10 steps →</a>}
      <div className="row">
        <strong>{count} of {lessons.length} lessons complete</strong>
        <span>{percent}%</span>
      </div>
      <progress max="100" value={percent} aria-label="Completed lessons" />
      <p className="storage">Progress is saved only in this browser on this device.</p>
      {next ? <a className="resume" href={'#' + next.id}>{percent ? 'Continue' : 'Start'} with {next.title} <ArrowRight /></a>
        : <p>You’ve completed every {course.title.toLowerCase()} lesson. {course === programming
          ? <a href="#final-project/lab">Revisit the match simulation <ArrowRight /></a>
          : <a href="#wiring-audit">Revisit the wiring review <ArrowRight /></a>}</p>}
      {stages.map((stage, index) =>
        <section key={stage.title}>
          <div className="step-label">Stage {index + 1}</div>
          <h2>{stage.title}</h2>
          <p>{stage.outcome}</p>
          {stage.lessons.map(lesson => {
            const done = completed.includes(lesson.id)
            return (
              <a className="path-item" key={lesson.id} href={'#' + lesson.id}>
                <NumberLabel course={course} lesson={lesson} done={done} />
                <span><strong>{lesson.title}</strong>{lesson.description}</span>
                <ArrowRight />
              </a>
            )
          })}
          {stage.lab && <a className="stage-project" href={'#' + stage.lessons.at(-1)!.id + '/lab'}>
            <span>Project</span>{stage.lab.title}<ArrowRight />
          </a>}
        </section>
      )}
    </section>
  )
}
