import { electricalStages } from './electrical.ts'
import { lessons, stages, type Lesson } from './lessons.ts'
import type { Lab } from './labs.ts'

type Stage = { title: string; outcome: string; lessons: Lesson[]; lab?: Lab }

export type Course = {
  id: string
  title: string
  introduction: string
  stages: Stage[]
  lessons: Lesson[]
}

export const programming: Course = {
  id: 'path',
  title: 'Programming',
  introduction: 'Start with the project folders and finish by programming a simulated match. Each of the 10 stages ends with a Java project you can run on your laptop. Try it before checking the solution.',
  stages,
  lessons,
}

export const electrical: Course = {
  id: 'electrical',
  title: 'Electrical',
  introduction: 'Start at the battery and follow power and signals through an FRC robot. Practice with diagrams, simulated circuits and sample logs. You can do every exercise without a robot or Java experience.',
  stages: electricalStages,
  lessons: electricalStages.flatMap(stage => stage.lessons),
}

export const courses = [programming, electrical]
export const allLessons = courses.flatMap(course => course.lessons)

export function courseFor(id: string) {
  return courses.find(course => id === course.id || course.lessons.some(lesson => lesson.id === id))
}

export function completion(course: Course, completed: string[]) {
  const count = course.lessons.filter(lesson => completed.includes(lesson.id)).length
  return { count, percent: Math.round(count * 100 / course.lessons.length) }
}
