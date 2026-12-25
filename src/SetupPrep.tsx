import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { CodeBlock } from './Lesson'
import './setupPrep.css'

const docs = 'https://docs.wpilib.org/en/stable/docs/'
const install = docs + 'zero-to-robot/step-2/wpilib-setup.html'
const release = 'https://github.com/wpilibsuite/allwpilib/releases'
const systems = { windows: 'Windows', mac: 'Mac', linux: 'Linux' }
type System = keyof typeof systems
const steps = ['Check your computer', 'Install the robot tools', 'Build a practice project', 'Run a virtual robot', 'See your code on a graph']
const preference = 'robonotes:setup-computer'

function isSystem(value: unknown): value is System {
  return value === 'windows' || value === 'mac' || value === 'linux'
}

function currentSystem(route: string): System {
  const requested = route.split('/')[1]
  if (isSystem(requested)) return requested
  try {
    const previous = localStorage.getItem(preference)
    if (isSystem(previous)) return previous
  } catch { /* A browser can block storage. The links still work. */ }
  if (/Mac/i.test(navigator.platform)) return 'mac'
  if (/Linux/i.test(navigator.platform) && !/Android|CrOS/i.test(navigator.userAgent)) return 'linux'
  return 'windows'
}

function Link({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight aria-hidden="true" /></a>
}

function Step({ number, children, checks, toggle, result }: {
  number: number; children: ReactNode; checks: number[]; toggle: (number: number) => void; result: string
}) {
  return <section className="prep-step">
    <h2><span>{String(number).padStart(2, '0')}</span>{steps[number - 1]}</h2>
    {children}
    <label><input type="checkbox" checked={checks.includes(number)} onChange={() => toggle(number)} />{result}</label>
  </section>
}

function Flow({ items }: { items: [string, string][] }) {
  return <ol className="prep-flow">{items.map(([name, action], index) =>
    <li key={name}>{index > 0 && <ArrowRight aria-hidden="true" />}<strong>{name}</strong><span>{action}</span></li>
  )}</ol>
}

function Compatibility({ system }: { system: System }) {
  if (system === 'windows') return <>
    <p>Open <strong>Start → Settings → System → About</strong>. Look for <strong>System type</strong> under Device specifications.</p>
    <dl className="prep-chips">
      <div><dt>Windows 10 or 11 · 64-bit</dt><dd>If it says <strong>x64-based processor</strong>, choose <strong>Windows</strong>. The file ends in <code>.iso</code>.</dd></div>
      <div><dt>ARM or 32-bit Windows</dt><dd>WPILib 2026 doesn’t support this setup. Use a team laptop for the next steps.</dd></div>
    </dl>
  </>
  if (system === 'mac') return <>
    <p>Open <strong>Apple menu → About This Mac</strong>. Check for macOS <strong>13.3 or newer</strong>, then find the Chip or Processor line.</p>
    <dl className="prep-chips">
      <div><dt>Chip · Apple M series</dt><dd>Choose <strong>Mac (Arm)</strong>.</dd></div>
      <div><dt>Processor · Intel</dt><dd>Choose <strong>Mac (Intel)</strong>.</dd></div>
    </dl>
    <p>Press <kbd>⌘ Space</kbd>, open <strong>Terminal</strong> and run this once. Accept the prompt to install Apple’s command line tools. If they’re already installed, continue.</p>
    <CodeBlock example={{ file: 'Terminal', code: 'xcode-select --install' }} />
  </>
  return <>
    <p>These instructions cover <strong>Ubuntu 22.04 or 24.04</strong>. In Terminal run these two commands to see your Ubuntu version and processor.</p>
    <CodeBlock example={{ file: 'Terminal', code: 'lsb_release -d\nuname -m' }} />
    <dl className="prep-chips">
      <div><dt>x86_64</dt><dd>Choose <strong>Linux (x64)</strong>.</dd></div>
      <div><dt>aarch64</dt><dd>Choose <strong>Linux (arm64)</strong>. Check that your team’s hardware libraries also support ARM.</dd></div>
    </dl>
  </>
}

function Installation({ system, palette }: { system: System; palette: string }) {
  return <>
    <p>One download gives you <strong>VS Code</strong> to write Java, a <strong>simulator</strong> to run a pretend robot and <strong>AdvantageScope</strong> to graph its readings.</p>
    <p>Open <Link href={release + '/tag/v2026.2.1#downloads'}>WPILib 2026 downloads</Link>. Choose the file from step 1. It’s about 2–3 GB. Stay online until you finish step 3.</p>
    {system === 'windows' && <p>Open <strong>File Explorer → Downloads</strong>. Right-click the <code>.iso</code> and choose <strong>Mount</strong>. Open the new drive and run <code>WPILibInstaller.exe</code>.</p>}
    {system === 'mac' && <p>In Finder, open <strong>Downloads</strong>. Double-click the <code>.dmg</code> and open <strong>WPILibInstaller</strong>.</p>}
    {system === 'linux' && <>
      <p>In Files, right-click the downloaded <code>.tar.gz</code> and extract it. Open the extracted folder containing <code>WPILibInstaller</code>. Right-click an empty area, choose <strong>Open in Terminal</strong> and run this command.</p>
      <CodeBlock example={{ file: 'Terminal', code: './WPILibInstaller' }} />
    </>}
    <ol>
      <li>Choose <strong>Everything</strong> and <strong>Install for this User</strong>. The full package includes Java, the simulator and the dashboard tools.</li>
      <li>Choose <strong>Download for this computer only</strong> when asked about VS Code. Finish the installation.</li>
      <li>{system === 'mac' ? 'Drag the new app to the Dock and eject the installer.' : system === 'windows' ? 'Use the new desktop shortcut.' : 'Use the new desktop shortcut. Choose Allow Launching if Ubuntu asks.'} Open <strong>WPILib VS Code 2026</strong>.</li>
      <li>Press <kbd>{palette}</kbd>. This opens the <strong>command palette</strong>, a search box for actions. Type <strong>WPILib</strong> to see the robot commands.</li>
    </ol>
    <p className="prep-hint"><strong>No commands?</strong> Open the copy of VS Code with the year in its name. {system === 'linux' && 'On Ubuntu 24.04, ask your administrator to apply WPILib’s AppArmor profiles if the app reports a sandbox error. '}<Link href={install}>Check the installer screenshots</Link></p>
  </>
}

function PracticeSteps({ system }: { system: System }) {
  // Reuse the original Mac checklist so earlier checkmarks stay on this device.
  const key = 'robonotes:' + system + '-setup-2026'
  const [checks, setChecks] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || '[]')
      return steps.map((_, index) => index + 1).filter(value => Array.isArray(saved) && saved.includes(value))
    } catch { return [] }
  })
  const [temporary, setTemporary] = useState(false)
  function toggle(number: number) {
    const next = checks.includes(number) ? checks.filter(item => item !== number) : [...checks, number]
    setChecks(next)
    try { localStorage.setItem(key, JSON.stringify(next)); setTemporary(false) }
    catch { setTemporary(true) }
  }
  const progress = { checks, toggle }
  const palette = system === 'mac' ? '⌘ ⇧ P' : 'Ctrl + Shift + P'
  return <>
    <div className="prep-progress">
      <progress value={checks.length} max={steps.length} aria-label={systems[system] + ' setup progress'} />
      <span role="status">{checks.length} of {steps.length} checked · {temporary ? 'This visit only' : 'This browser'}</span>
    </div>
    <Step number={1} {...progress} result="I know which download matches my computer.">
      <Compatibility system={system} />
      <p className="prep-hint"><strong>School computer or Chromebook?</strong> You can read lessons and try the examples in RamCodes. For the desktop tools, use a supported computer where your school allows installation.</p>
    </Step>
    <Step number={2} {...progress} result="I can see the WPILib commands.">
      <Installation system={system} palette={palette} />
    </Step>
    <Step number={3} {...progress} result="I see BUILD SUCCESSFUL in the terminal.">
      <p>A project is a folder with your code and instructions for building it. Make a practice folder so you can experiment freely.</p>
      <ol>
        <li>Press <kbd>{palette}</kbd> and run <strong>WPILib: Create a new project</strong>.</li>
        <li>Choose <strong>Template → Java</strong> and the command-based robot template. This gives you a working starting point.</li>
        <li>Name the project <code>RobotPractice</code>. Pick where to save it, like Documents. Check <strong>Create a New Folder</strong> and enter your FRC team number.</li>
        <li>Check <strong>Enable Desktop Support</strong> so it can run on your computer. Create and open the project.</li>
        <li>In the palette, run <strong>WPILib: Build Robot Code</strong>. A build checks the Java files and packages the program. It can take a few minutes the first time.</li>
      </ol>
      <p className="prep-hint"><strong>Build failed?</strong> Open the folder containing both <code>build.gradle</code> and <code>src</code>. Check your internet connection, then look for the first error in the terminal. <Link href={docs + 'software/vscode-overview/creating-robot-program.html'}>See the project wizard</Link></p>
    </Step>
    <Step number={4} {...progress} result="I see the seconds changing in Sim GUI.">
      <p>Let’s give your virtual robot a clock. The robot runs a method called <code>robotPeriodic()</code> repeatedly, even while disabled. You’ll add a line there so the time keeps updating.</p>
      <p>In the file list open <strong>src → main → java → frc → robot → Robot.java</strong>.</p>
      <p>Find <code>robotPeriodic()</code>. Paste the following code on a new line below <code>CommandScheduler.getInstance().run();</code> and above the closing brace.</p>
      <CodeBlock example={{ file: 'Robot.java', code: `edu.wpi.first.wpilibj.smartdashboard.SmartDashboard.putNumber(
    "Practice/Seconds",
    edu.wpi.first.wpilibj.Timer.getFPGATimestamp());` }} />
      <ol>
        <li>Save with <kbd>{system === 'mac' ? '⌘ S' : 'Ctrl + S'}</kbd>. Run <strong>WPILib: Simulate Robot Code</strong> from the palette.</li>
        <li>Keep <strong>Sim GUI</strong> selected and confirm. This opens a window for the simulated robot. Leave it disabled.</li>
        <li>Open <strong>NetworkTables → SmartDashboard → Practice → Seconds</strong> in that window. Watch the number for a few seconds.</li>
      </ol>
      <p className="prep-hint"><strong>No window?</strong> Use the simulation command in the palette. Check Desktop Support and run it again. <Link href={docs + 'software/wpilib-tools/robot-simulation/introduction.html'}>Simulation guide</Link></p>
    </Step>
    <Step number={5} {...progress} result="The graph rises by about one second each second.">
      <p>NetworkTables shares named values between apps. AdvantageScope reads the clock you just shared and plots it over time.</p>
      <Flow items={[[ 'Robot.java', 'Reads the clock' ], [ 'NetworkTables', 'Shares Seconds' ], [ 'AdvantageScope', 'Draws the line' ]]} />
      <ol>
        <li>Keep the simulator running. In VS Code press <kbd>{palette}</kbd> and select <strong>WPILib: Start Tool → AdvantageScope</strong>.</li>
        <li>In AdvantageScope choose <strong>File → Connect to Simulator</strong>. Use NetworkTables if prompted. Both programs are on this computer, also called <code>localhost</code>.</li>
        <li>Open a <strong>Line Graph</strong> tab. Search the left sidebar for <strong>Seconds</strong> under SmartDashboard. Drag the value to a numeric axis.</li>
      </ol>
      <p className="prep-hint"><strong>Flat or empty graph?</strong> Check Seconds in Sim GUI. If it changes there, reconnect AdvantageScope. If it’s missing there, save Robot.java, stop simulation and run it again. <Link href={docs + 'software/dashboards/advantagescope.html'}>AdvantageScope help</Link></p>
    </Step>
    <div className="prep-finish">
      <h2>{checks.length === steps.length ? 'Practice setup complete' : 'When you see the line rise'}</h2>
      <p>That’s the whole test. You can write Java, run it and see the result. Stop the simulation before starting another one.</p>
      <a className="prep-next" href="#project">Start Project Structure <ArrowRight /></a>
    </div>
  </>
}

function TeamTools({ system }: { system: System }) {
  return <>
    <section className="prep-extra">
      <h2>When you join the team project</h2>
      <p>No team folder yet? <a href="#team-code/example">Open the complete example in Team Code</a>. Choose <strong>Download project ZIP</strong>, extract it and open the folder in WPILib VS Code. You can skip Git for this example.</p>
      <p>For your school’s project, ask which season and branch the team uses. A branch is a version of the project you can work on separately.</p>
      <ol>
        <li><strong>Get Git.</strong> Git tracks changes. GitHub stores the team’s shared copy online. {system === 'windows'
          ? <>Install <Link href="https://git-scm.com/install/windows">Git for Windows x64</Link>, then reopen VS Code.</>
          : system === 'mac' ? <>The <Link href="https://git-scm.com/install/mac">Apple tools from step 1</Link> include Git.</>
            : <>Use the <Link href="https://git-scm.com/install/linux">Ubuntu Git instructions</Link> if Git is missing.</>} Open <strong>Terminal → New Terminal</strong> in VS Code and run <code>git --version</code>. You should see a version number.</li>
        <li><strong>Download the team project.</strong> Copy the repository’s HTTPS link from GitHub’s <strong>Code</strong> button. In the command palette run <strong>Git: Clone</strong>. Paste the link, choose a folder outside RobotPractice and open the downloaded copy. Sign in if the project is private. <Link href="https://code.visualstudio.com/docs/sourcecontrol/repos-remotes">Cloning help</Link></li>
        <li><strong>Match the year.</strong> Check the GradleRIO version in <code>build.gradle</code>. For a 2025 project, use the <Link href={release}>2025 WPILib tools</Link> unless the team is upgrading. Different years can stay installed together.</li>
        <li><strong>Build before editing.</strong> Keep the project’s <code>vendordeps</code> files. They tell the build which libraries it needs for hardware. Build online first. If a library is missing, open the WPILib icon in the side bar and compare the installed versions with a teammate’s. <Link href={docs + 'software/vscode-overview/3rd-party-libraries.html'}>Dependency Manager</Link></li>
      </ol>
      <p>To read code in RamCodes, open <a href="#team-code">Team Code</a>, choose a season and import the folder. That saves a snapshot here. Edit the Git copy in VS Code and reimport when it changes. <a href="#git">Learn the team Git workflow</a>.</p>
    </section>
    <section className="prep-extra">
      <h2>Which other apps do I need?</h2>
      <p>Start with the part you’re working on. Skip tools for hardware your team doesn’t use.</p>
      <dl>
        <div><dt>USB controller</dt><dd>Connect a compatible gamepad. In <Link href={docs + 'software/wpilib-tools/robot-simulation/simulation-gui.html'}>Sim GUI</Link>, drag it from System Joysticks to Joysticks slot <strong>0</strong>. Move a stick and check its value. That slot is the 0 in <code>new XboxController(0)</code>.</dd></div>
        <div><dt>Driver dashboard</dt><dd>To show values like battery voltage, open <strong>WPILib: Start Tool → Elastic</strong>. The <Link href={docs + 'software/dashboards/elastic.html'}>Elastic dashboard</Link> is included with WPILib. It reads <a href="#networktables">NetworkTables</a>.</dd></div>
        <div><dt>REV motor controller</dt><dd>For a SPARK MAX or Flex, use <Link href="https://docs.revrobotics.com/rev-hardware-client-2">REV Hardware Client 2</Link> on a supported computer. {system === 'mac' ? 'This app needs macOS 15 or newer.' : system === 'linux' ? 'Use Ubuntu 24.04 for this tool.' : 'Choose the Windows version.'} The Java project uses <a href="#spark">REVLib</a>.</dd></div>
        <div><dt>CTRE motor controller</dt><dd>For a Talon FX, use <Link href="https://v6.docs.ctr-electronics.com/en/stable/docs/tuner/index.html">Phoenix Tuner X</Link> on the team’s Windows laptop. Your Java project uses <a href="#talon">Phoenix 6</a>. Compare the device ID shown in the app with the code and <a href="#can-bus">CAN wiring map</a> before changing settings.</dd></div>
        <div><dt>Autonomous routes</dt><dd>If your team uses <a href="#pathplanner">PathPlanner</a>, the desktop app draws routes and the project library reads them. Open the team project so both use the same files.</dd></div>
        <div><dt>Robot cameras</dt><dd>Ask which camera system is on the robot. Use the team’s <a href="#photonvision">PhotonVision</a> or <a href="#limelight">Limelight</a> guide to follow camera measurements into Java.</dd></div>
        <div><dt>Diagnosing a run</dt><dd>Open a recorded <code>.wpilog</code> in AdvantageScope to compare inputs and outputs after a test. <a href="#replay">Practice reading a log</a>.</dd></div>
      </dl>
    </section>
  </>
}

function RobotConnection({ system }: { system: System }) {
  return <section className="prep-extra">
    <h2>At practice with a real robot</h2>
    <p>Use the team’s <strong>Windows driver laptop</strong> for this part. {system !== 'windows' && 'You can still write and build Java on your own computer. '}The Driver Station sends controls to the roboRIO, the computer mounted on the robot.</p>
    <Flow items={[[ 'Gamepad', 'USB to laptop' ], [ 'Driver Station', 'Sends inputs' ], [ 'roboRIO', 'Runs your Java' ]]} />
    <ol>
      <li><strong>Check with your mentor first.</strong> If Driver Station is already set up for the season, skip the download. Otherwise get <Link href="https://www.ni.com/en/support/downloads/drivers/download.frc-game-tools.html">NI FRC Game Tools</Link> for the team’s season. NI may ask you to sign in. Run the installer and restart if prompted. <Link href={docs + 'zero-to-robot/step-2/frc-game-tools.html'}>Windows setup pictures</Link></li>
      <li>Open <strong>Start → FRC Driver Station</strong>. Keep the robot disabled. With a mentor, check the team number on the Setup tab, connect the gamepad and join the team’s robot network.</li>
      <li>Check the <Link href={docs + 'software/driverstation/driver-station.html'}>three status indicators</Link> below. Each checks a different part of the connection.</li>
    </ol>
    <dl>
      <div><dt>Communications</dt><dd>Can the laptop reach the robot? If the indicator is red, check the robot network and team number with your mentor.</dd></div>
      <div><dt>Robot Code</dt><dd>Is the program running? If communications are good but code is missing, check the console for startup errors.</dd></div>
      <div><dt>Joysticks</dt><dd>Does the laptop see the controller? Check the USB connection and verify the assigned slot against the Java code.</dd></div>
    </dl>
    <p>For live graphs, check the robot address in <Link href="https://docs.advantagescope.org/overview/live-sources/">AdvantageScope settings</Link> with a mentor. Choose <strong>File → Connect to Robot</strong> and select NetworkTables if prompted.</p>
    <p className="prep-hint"><strong>Stop here for setup.</strong> <Link href={docs + 'software/vscode-overview/deploying-robot-code.html'}>Deploy</Link> replaces the robot’s program. The imaging tool can erase its setup. Leave both to an approved team session with a mentor.</p>
  </section>
}

export function SetupPrep({ route }: { route: string }) {
  const system = currentSystem(route)
  useEffect(() => {
    try { localStorage.setItem(preference, system) } catch { /* The route still selects the guide. */ }
  }, [system])
  return <div className="prep-guide">
    <div className="intro">
      <h1>Setup Prep</h1>
      <p>Choose your computer. In five steps you’ll install WPILib, the FRC programming toolkit, and run a Java robot without any hardware.</p>
    </div>
    <nav className="prep-systems" aria-label="Computer">
      {Object.entries(systems).map(([id, label]) =>
        <a key={id} href={'#setup-prep/' + id} aria-current={id === system ? 'page' : undefined}>{label}</a>)}
    </nav>
    <PracticeSteps key={system} system={system} />
    <TeamTools system={system} />
    <RobotConnection system={system} />
  </div>
}
