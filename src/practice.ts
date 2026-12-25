import { strToU8, zipSync, type Zippable } from 'fflate'
import wrapper from '../examples/RambotsPractice/gradle/wrapper/gradle-wrapper.jar?url'
import type { Season } from './teamStore'

// The reader and the download use the same files. Never include a local build or cache.
const sources = import.meta.glob<string>([
  '../examples/RambotsPractice/src/{main,test}/java/**/*.java',
  '../examples/RambotsPractice/{*.gradle,*.md,gradlew,gradlew.bat}',
  '../examples/RambotsPractice/.wpilib/wpilib_preferences.json',
  '../examples/RambotsPractice/vendordeps/*.json',
  '../examples/RambotsPractice/gradle/{wrapper/*.properties,LICENSE,NOTICE}',
], { eager: true, query: '?raw', import: 'default' })

export const practice: Season = {
  name: 'RamCodesPractice',
  year: 'example',
  revision: 'practice-2026',
  files: Object.entries(sources).map(([name, text]) => ({
    path: name.slice('../examples/RambotsPractice/'.length), text,
  })).sort((a, b) => {
    const group = (path: string) => path.startsWith('src/main/') ? 0 : path.startsWith('src/test/') ? 1 : 2
    return group(a.path) - group(b.path) || a.path.localeCompare(b.path)
  }),
}

const guide: Record<string, string> = {
  'Main.java': 'Java starts here. Robot::new tells WPILib to create the Robot object. Open Robot.java next.',
  'Robot.java': 'The robot checks for work about 50 times a second. Open RobotContainer.java to see what the buttons do.',
  'RobotContainer.java': 'Look for driver.a(). Holding A starts CollectPiece, and B acts like a sensor that sees a piece.',
  'CollectPiece.java': 'Read initialize, isFinished and end in order. They start the rollers, decide when to finish and stop them.',
  'Intake.java': 'Watch the speed variable. A positive value collects, a negative value reverses and zero stops.',
  'Drive.java': 'This file stores the left and right requests and sends both numbers to the simulator display.',
  'DriveMath.java': 'Try forward = 0.5 and turnRight = 0.2. The left wheel gets 0.7 and the right gets 0.3.',
  'Constants.java': 'This is where you change the controller port, roller speeds and time limits in your downloaded copy.',
  'PracticeChecks.java': 'Each check gives the drive code two inputs and compares the result with two expected wheel speeds.',
  'SimulationTest.java': 'This test presses pretend buttons and runs the real command scheduler. A failed check stops the build.',
  'README.md': 'Use these instructions to run the downloaded project and compare the results with the expected numbers.',
  'build.gradle': 'Gradle uses these instructions to fetch the Java libraries, compile the robot and run its tests.',
  'settings.gradle': 'This tells Gradle where to find WPILib on a Windows, Mac or Linux computer.',
  'WPILibNewCommands.json': 'This file adds the WPILib command classes used in the project.',
  'wpilib_preferences.json': 'The editor reads the project year and language here. Team zero is for this simulation.',
}

export const tour = Object.keys(guide).slice(0, 11).map(name =>
  practice.files.find(file => file.path.endsWith('/' + name) || file.path === name)!)
export function explainFile(path: string) {
  const file = path.split('/').at(-1)!
  if (guide[file]) return guide[file]
  if (/LICENSE|NOTICE|License/.test(file)) return 'This file explains how the included project tools may be shared.'
  return 'The Gradle wrapper lets everyone build with the same version of Gradle.'
}

export async function downloadPractice(project: Season = practice) {
  const response = await fetch(wrapper)
  if (!response.ok) throw new Error('Could not load the Gradle wrapper.')
  const archive: Zippable = {}
  for (const file of project.files) {
    const data = strToU8(file.text)
    archive[file.path] = file.path === 'gradlew' ? [data, { os: 3, attrs: 0o100755 << 16 }] : data
  }
  archive['gradle/wrapper/gradle-wrapper.jar'] = new Uint8Array(await response.arrayBuffer())
  const zip = zipSync({ [project.name]: archive })
  const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }))
  const link = document.createElement('a')
  link.href = url
  link.download = project.name + '-2026.zip'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
