import { otherFiles, sourceFiles } from './project'

export function ProjectMap() {
  return (
    <section id="files">
      <div className="source-tree">
        <code>src/main/java/frc/robot/</code>
        <dl>
          {sourceFiles.map(file => (
            <div id={'files/' + file.name} key={file.name}>
              <dt>{file.name === 'Intake.java' ? 'subsystems/Intake.java' : file.name}</dt>
              <dd>{file.explanation}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p>WPILib creates the first three files. <code>Intake.java</code> is an example your team would add, so it’s fine if you don’t see it in a new project.</p>
      <h2>Which file should I edit?</h2>
      <p>Suppose the driver wants to use a different button to pick up a game piece.</p>
      <ul>
        <li><strong>Change the button</strong> in <code>RobotContainer.java</code>. Look for the line in <code>configureBindings()</code> that connects the controller to the intake.</li>
        <li><strong>Change the roller speed</strong> in <code>Intake.java</code>. The button can stay the same while the mechanism behaves differently.</li>
        <li><strong>Change what happens when autonomous begins</strong> by starting in <code>Robot.java</code>. Find <code>autonomousInit()</code> and follow the call that chooses the routine.</li>
      </ul>
      <p>When Java starts the program, <code>Main.java</code> asks WPILib to create a Robot. Robot creates the RobotContainer once, then runs the scheduler about every 20 milliseconds. That’s how the robot keeps checking buttons after setup.</p>
    </section>
  )
}

export function FileReference() {
  return (
    <section className="file-reference">
      <h2>Other files and folders</h2>
      <dl>
        {otherFiles.map(file => (
          <div key={file.name} id={'files/' + file.name}>
            <dt>{file.name}{file.path.endsWith('/') && '/'}</dt>
            <dd>{file.explanation}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
