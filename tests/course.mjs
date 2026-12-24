import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lessons, stages } from '../src/lessons.ts'
import { allLessons, courseFor, completion, electrical, programming } from '../src/courses.ts'
import { labFile } from '../src/labs.ts'
import { prepareImport, readFiles, validPath } from '../src/teamStore.ts'
import { connections, connectionFor } from '../src/connections.ts'

assert.equal(new Set(connections.map(item => item.file)).size, 5)
for (const item of connections) {
  assert.equal(courseFor(item.programming), programming)
  assert.equal(courseFor(item.electrical), electrical)
  assert.equal(connectionFor(item.programming), item)
  assert.equal(connectionFor(item.electrical), item)
  assert.ok(statSync(new URL('../public/wiring/' + item.file, import.meta.url)).size)
}
assert.equal(new Set(allLessons.map(lesson => lesson.id)).size, allLessons.length)
assert.equal(electrical.lessons.length, 12)
for (const lesson of electrical.lessons) {
  assert.equal(courseFor(lesson.id), electrical)
  assert.ok(lesson.sections.length && lesson.docs.length && lesson.exercise && lesson.answer, lesson.id)
  assert.ok(lessons.some(other => lesson.related === other.id), lesson.id)
}
const progress = ['project', 'robot-power', 'can-bus', 'switch-signals']
assert.deepEqual(completion(programming, progress), { count: 1, percent: 2 })
assert.deepEqual(completion(electrical, progress), { count: 3, percent: 25 })
for (const lesson of lessons) {
  assert.ok(lesson.examples.length && lesson.docs.length && lesson.exercise && lesson.answer, lesson.id)
  assert.ok(lesson.examples.every(example => example.steps.length && example.code), lesson.id)
}

const original = { path: 'Robot.java', text: 'class Robot {}' }
const edited = { ...original, text: 'class Robot { int mode; }' }
const sample = prepareImport(undefined, '2025', 'Practice', [original])
const replacement = prepareImport(sample.season, '2025', '', [edited])
assert.ok(replacement.message)
assert.deepEqual(sample.season.files, [original])
assert.deepEqual(replacement.season.files, [edited])
assert.ok(prepareImport(sample.season, '2025', 'Fresh', [original]).message)
assert.ok(validPath('src/main/java/frc/robot/subsystems/Intake.java'))
assert.ok(validPath('src/main/deploy/pathplanner/autos/Practice.auto'))
for (const path of ['../Test.java', '.git/refs.json', 'build/Example.java', 'Test.class', '.env']) {
  assert.ok(!validPath(path), path)
}
const result = await readFiles([
  new File([original.text], original.path),
  new File(['ignored'], 'Robot.class'),
  new File([new Uint8Array([0, 0])], 'Invalid.java'),
], false)
assert.deepEqual(result.files, [original])
assert.equal(result.skipped, 2)
console.log('Passed course structure and import checks')

const directory = mkdtempSync(join(tmpdir(), 'rambots-labs-'))
try {
  const project = 'examples/RambotsPractice/src/'
  const compile = spawnSync('javac', ['--release', '17', '-d', directory,
    project + 'main/java/frc/robot/Constants.java',
    project + 'main/java/frc/robot/DriveMath.java',
    project + 'test/java/frc/robot/PracticeChecks.java',
  ], { encoding: 'utf8' })
  assert.equal(compile.status, 0, compile.stderr)
  const practice = spawnSync('java', ['-cp', directory, 'frc.robot.PracticeChecks'], { encoding: 'utf8' })
  assert.equal(practice.status, 0, practice.stderr)
  console.log(practice.stdout.trim())
  for (const { lab } of stages) {
    for (const solved of [false, true]) {
      const { file, code } = labFile(lab, solved)
      writeFileSync(join(directory, file), code)
      const run = spawnSync('java', ['--source', '17', file], { cwd: directory, encoding: 'utf8' })
      if (run.error) throw run.error
      assert.equal(run.status, solved ? 0 : 1, file + '\n' + run.stdout + run.stderr)
      assert.equal(run.stdout.match(/^(PASS|FAIL)/gm)?.length, lab.checks.length, file)
      assert.equal(run.stdout.includes('FAIL'), !solved, file)
    }
    console.log(lab.name + ' verified with ' + lab.checks.length + ' checks')
  }
} finally {
  rmSync(directory, { recursive: true, force: true })
}
