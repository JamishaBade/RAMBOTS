import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkJava } from '../src/checkJava.ts'
import { buildSteps, faults, challenges, practiceFor } from '../src/training.ts'
import { labFile } from '../src/labs.ts'
import { programming, allLessons } from '../src/courses.ts'
import { buildLevel, makeProject, readingOrder, projects } from '../src/robotProject.ts'
import { findTerm, terms } from '../src/terms.ts'

import { quickChecks, accepts } from '../src/quickChecks.ts'

const routes = new Set(allLessons.map(lesson => lesson.id))
assert.deepEqual(new Set(Object.keys(quickChecks)), routes)
for (const id of routes) {
  const [question, , answer, explanation] = quickChecks[id]
  assert.ok(question && explanation && accepts(id, answer), id)
  assert.ok(!accepts(id, '') && !accepts(id, 'wrong'), id)
}
assert.ok(accepts('units', '60') && accepts('swerve-offsets', '−10'))
assert.ok(!accepts('subsystems', 'subsystembase'))
assert.equal(new Set(terms.map(t => t.id)).size, terms.length)
for (const t of terms) assert.ok(routes.has(t.lesson), t.name)
assert.equal(findTerm('can'), undefined)
assert.equal(findTerm('CAN')?.lesson, 'can-bus')
assert.equal(findTerm('subsystems')?.name, 'Subsystem')
assert.equal(new Set(challenges.map(c => c.id)).size, challenges.length)
for (const lesson of programming.lessons) assert.ok(practiceFor(lesson.id), lesson.id)
const passes = (c, body) => checkJava(c, body).every(r => r.passed)
for (const c of challenges) {
  assert.ok(routes.has(c.lesson) && c.hint && c.reason, c.title)
  assert.ok(!passes(c, c.starter), c.id)
  assert.ok(passes(c, c.solution), c.id)
}
const first = buildSteps[0]
const alternate = 'if (fault) { return false; }\nreturn enabled;'
assert.ok(passes(first, alternate))
assert.ok(passes(first, 'boolean ok = !fault; return ok && enabled;'))
assert.ok(passes(first, 'return enabled && (!fault || (false && 1/0 == 0));'))
assert.ok(!passes(first, 'return enabled && fault;'))
const wheel = buildSteps.find(c => c.id === 'spin')
for (const increment of ['good++', '++good', 'good += 1']) {
  assert.ok(passes(wheel, wheel.solution.replace('good = good + 1', increment)))
}
assert.throws(() => checkJava(first, 'return true; return false;'), /never run/)
for (const bad of ['return 1;', 'return enabled', 'return missing;', 'return;', 'if (enabled) return true;',
  'System.out.println(1); return true;', 'while(true) {}', 'return true; } void extra(){', ' '.repeat(4100)]) {
  assert.throws(() => checkJava(first, bad), undefined, bad)
}
const total = challenges.reduce((sum, c) => sum + c.checks.length, 0)
console.log('Browser evaluator passed', total, 'checks across', challenges.length, 'exercises')

const template = {
  year: 'example', name: 'Test', revision: 'original',
  files: ['src/main/java/frc/robot/Main.java', 'src/main/java/frc/robot/Original.java', 'gradlew', 'build.gradle', 'README.md']
    .map(path => ({ path, text: '' })),
}
assert.equal(makeProject(template, 'example'), template)
assert.equal(buildLevel('build-11'), 0)
assert.equal(buildLevel('build-01'), 0)
for (const id of [...buildSteps.map((_, i) => 'build-' + (i + 1)), 'swerve-demo']) {
  const project = makeProject(template, id, { enable: alternate })
  const order = readingOrder(project)
  assert.ok(order.every(Boolean))
  assert.equal(order.length, buildLevel(id) + (id === 'build-10' ? 5 : 4))
  assert.ok(order[0].path.endsWith('/Main.java'))
  assert.equal(order.at(-1).path, 'README.md')
  assert.ok(!project.files.some(f => f.path.endsWith('Original.java')))
  assert.ok(project.files.some(f => f.path === 'build.gradle'))
  assert.equal(new Set(project.files.map(f => f.path)).size, project.files.length)
  if (buildLevel(id)) {
    assert.ok(order[2].text.includes('if (fault)'))
    assert.ok(order.at(-1).text.includes('EnableRule'))
    for (const c of buildSteps.slice(0, buildLevel(id))) {
      assert.ok(order.some(f => f.path.endsWith('/' + c.name + '.java')))
      assert.ok(order[1].text.includes('new ' + c.name + '()'))
    }
  }
}
for (const { id } of projects) assert.equal(makeProject(template, id).year, id)
console.log('All project variants and glossary links verified')

const directory = mkdtempSync(join(tmpdir(), 'rambots-practice-'))
try {
  const files = []
  const added = [...buildSteps, ...faults]
  for (const c of added) {
    for (const solved of [false, true]) {
      const {file, code} = labFile(c, solved)
      files.push(file)
      writeFileSync(join(directory, file), code)
    }
  }
  execFileSync('javac', ['--release', '17', ...files], {cwd: directory})
  for (const c of added) {
    const output = execFileSync('java', ['-cp', directory, c.name + 'Solution'], {encoding: 'utf8'})
    assert.ok(output.includes(c.checks.length + ' of ' + c.checks.length + ' checks passed'))
  }
  console.log('Java 17 compiled all new starters and passed all build and debugging solutions')
} finally {
  rmSync(directory, { recursive: true, force: true })
}
