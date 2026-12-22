import type { Lesson } from './lessons'

export const setup: Lesson = {
  id: 'setup',
  title: 'Build & Simulation',
  description: 'Create a practice project, prove your code runs, and recognize the difference between building, simulating and deploying.',
  start: [
    'What should I install and open?',
    'Use the WPILib installation for the season of the project. It includes a configured VS Code, Java tools and a simulator. In WPILib VS Code, open the command palette, choose WPILib: Create a new project, then choose a Java command-based template. Give it a fresh folder and your team number. If a teammate already gave you a project, open its root folder instead.',
  ],
  diagram: [['Source', 'Edit a Java file'], ['Build', 'Check and package'], ['Simulate', 'Run on the laptop']],
  examples: [
    {
      title: 'Make one visible change',
      file: 'Robot.java',
      context: 'Find the existing Robot constructor. Add this single line after it creates the RobotContainer. Leave the rest of the generated code in place.',
      code: `System.out.println("Practice robot started");`,
      explanation: 'Save, then choose WPILib: Build Robot Code. The build checks the Java files and dependencies. A successful build alone will not print the message because it has not started the robot program.',
      steps: [
        'Check that build.gradle and gradlew sit beside src. On macOS or Linux you can also run `./gradlew build` in that folder. On Windows PowerShell use `.\\gradlew.bat build`.',
        'If compilation fails, follow the first file and line number in the terminal. One missing closing brace can create many later errors.',
        'Choose WPILib: Simulate Robot Code and select the simulation GUI. Look for the message once at startup. Stop the simulation before starting a second copy.',
      ],
    },
    {
      title: 'Check a simulated mode change',
      file: 'Robot.java',
      context: 'Inside the existing teleopInit method, add the following line. Keep the template’s autonomous cancellation code. Start simulation again.',
      code: `System.out.println("Entered teleop");`,
      explanation: 'In the simulation GUI choose Teleop and enable the simulated robot. The line prints on entry. Disable and re-enable to see a second message. This proves the robot is changing modes.',
      steps: [
        'A build creates local output. A simulation launches a desktop version with simulated inputs. Deploy transfers the program to the team robot and can replace its running code.',
        'Before sharing work, review the changed files with `git status` and `git diff` in your team repository. Keep generated build output separate from source changes.',
        'For a team handoff, record the project version, the input you tested, and the expected messages. A teammate should be able to repeat the same test in simulation.',
      ],
    },
  ],
  issues: [
    ['There are no WPILib commands in the palette', 'Check that you launched the season’s WPILib VS Code, opened the project root and enabled the WPILib extension.'],
    ['Build succeeded but the console is silent', 'Start simulation after building. A constructor runs at startup, while a teleop message waits until that mode begins.'],
  ],
  exercise: 'Predict the console log for one application launch followed by two separate entries into teleop. Which line should appear more often?',
  answer: 'Expect one startup line and two teleop lines. Re-enabling changes modes without creating another Robot object.',
  docs: [['Create a robot program', 'vscode-overview/creating-robot-program'], ['Build and deploy', 'vscode-overview/deploying-robot-code'], ['Start simulation', 'wpilib-tools/robot-simulation/introduction']],
}

export const objects: Lesson = {
  id: 'objects',
  title: 'Classes & Objects',
  description: 'Read a robot class, understand who owns its state, and pass the same object between two pieces of code.',
  start: [
    'Why are there two names in Intake intake?',
    'The capitalized name is the type. The lowercase name is a variable that refers to one instance of that type. Think of two wheels that use identical encoder models. They can share a class definition, but each needs its own measurement. Two commands reading the same wheel should share its instance.',
  ],
  diagram: [['Class', 'Defines Wheel'], ['Object', 'One wheel’s state'], ['Reference', 'How a caller finds it']],
  examples: [
    {
      title: 'Give each wheel its own scale',
      file: 'WheelScale.java',
      context: 'Create this plain Java class in frc.robot. A constructor receives the wheel diameter once. A method uses it whenever you supply a number of revolutions.',
      code: `public class WheelScale {
  private final double diameterMeters;

  public WheelScale(double diameterMeters) {
    this.diameterMeters = diameterMeters;
  }

  public double meters(double turns) {
    return turns * Math.PI * diameterMeters;
  }
}`,
      explanation: 'The constructor parameter exists during setup. The field remains with the object. The method returns a calculation and leaves that field unchanged.',
      steps: [
        '`this.diameterMeters` means the field on this instance. The name on the right refers to the constructor parameter.',
        '`private` keeps other classes from directly changing the value. `final` means this field is assigned once.',
        '`Math.PI` is static because π is shared. The diameter is an instance field because different wheels can have different sizes.',
      ],
    },
    {
      title: 'Read a constructor call',
      file: 'RobotContainer.java',
      context: 'Run these lines once in the constructor. Both variables refer to the same scale until you explicitly create another one.',
      code: `WheelScale wheel = new WheelScale(0.10);
WheelScale sameWheel = wheel;
System.out.println(sameWheel.meters(2.0));
System.out.println(wheel == sameWheel);`,
      explanation: 'Two turns give roughly 0.628 meters. The identity comparison prints true. Java copies the reference on assignment, so assigning wheel to sameWheel creates no second object.',
      steps: [
        'Find the word new to locate construction. Follow the argument 0.10 into the constructor, then into the field.',
        'Replace the assignment with `new WheelScale(0.10)`. The distances stay equal, but the identity comparison becomes false.',
        'Apply this to your robot. Pass the existing subsystem to a command constructor. A second instance would have independent state and a different identity for the scheduler.',
      ],
    },
  ],
  issues: [
    ['The value stays zero after construction', 'Check whether the constructor assigned a parameter to itself. Prefix the field with this when the names are identical.'],
    ['The class has a method I cannot find', 'Check its extends clause. For example, Intake inherits methods from SubsystemBase and the Subsystem interface. Open the declaration or Java API for that parent type.'],
  ],
  exercise: 'Create a second scale for a 0.15 m wheel. Which measurement changes, and why?',
  answer: 'Create `WheelScale large = new WheelScale(0.15);`. Two turns now give about 0.942 m on large. The original wheel still gives 0.628 m because the diameter belongs to each instance.',
  docs: [['How a robot project uses classes', 'commandbased/structuring-command-based-project'], ['Subsystem classes', 'commandbased/subsystems']],
}

export const lifecycle: Lesson = {
  id: 'lifecycle',
  title: 'Robot Lifecycle',
  description: 'Choose the correct place for code that runs once at startup, once per mode, or repeatedly while enabled.',
  start: [
    'When does WPILib call my method?',
    'TimedRobot is a WPILib class that runs a timed loop. Your Robot class overrides selected methods. For each mode, Init runs when entering, Periodic runs on repeated cycles, and Exit runs when leaving. The general robotPeriodic method runs across modes. The command-based template uses it to call the scheduler.',
  ],
  diagram: [['Construct', 'Once per launch'], ['teleopInit', 'On entry'], ['teleopPeriodic', 'Repeatedly'], ['teleopExit', 'On leaving']],
  examples: [
    {
      title: 'Count cycles instead of guessing',
      file: 'Robot.java',
      context: 'Add the field and merge these two method bodies into the matching methods on Robot. Keep existing code in each method.',
      code: `private int teleopCycles;

@Override
public void teleopInit() {
  teleopCycles = 0;
}

@Override
public void teleopPeriodic() {
  teleopCycles++;
}`,
      explanation: 'In a five-second simulated teleop period, expect roughly 250 iterations at the default 20 ms period. Counted iterations are a useful diagnostic. For precise timing use elapsed time.',
      steps: [
        'A field outlives one method call. A local counter initialized inside teleopPeriodic would start over every cycle.',
        'The Init method clears the field when teleop starts, even if an earlier teleop session already used it.',
        'The scheduler also runs in robotPeriodic. Keep one scheduler call there. Calling it again from teleopPeriodic would process commands twice per teleop cycle.',
      ],
    },
    {
      title: 'Report once on leaving teleop',
      file: 'Robot.java',
      context: 'Add this override to the same Robot class, merging with teleopExit if it already exists. In the simulator, enable Teleop and then switch to Disabled.',
      code: `@Override
public void teleopExit() {
  System.out.println("Teleop cycles = " + teleopCycles);
}`,
      explanation: 'The console gets one summary per session. Switching modes does not reconstruct the whole robot. Fields keep their old values until something changes them.',
      steps: [
        'Run two sessions of different lengths. Each summary should count only its own session.',
        'An autonomous command can still be scheduled when teleop begins. The template stores its reference so it can cancel it at the transition.',
        'A subsystem periodic method can still observe sensors while disabled. Most ordinary commands cannot run when disabled. Keep command cleanup in end actions.',
      ],
    },
  ],
  issues: [
    ['The summary includes a previous run', 'Reset state at the start of the relevant mode. The constructor usually runs only at program startup.'],
    ['A method never runs', 'Check the spelling and capitalization. Use @Override so Java checks that WPILib actually declares the method you meant to implement.'],
  ],
  exercise: 'Where should the robot create a controller, reset a per-match counter, and refresh a sensor used in every mode?',
  answer: 'Create the controller once in RobotContainer. Reset the counter in the relevant mode’s Init method. Read the sensor in the subsystem’s periodic method, which the scheduler calls each cycle.',
  docs: [['Project structure and the main loop', 'commandbased/structuring-command-based-project'], ['Scheduler order', 'commandbased/command-scheduler']],
}

export const composition: Lesson = {
  id: 'composition',
  title: 'Command Groups',
  description: 'Run actions in order or at the same time and decide exactly which event should stop the group.',
  start: [
    'Which command decides when we finish?',
    'A sequence waits for each step. A parallel group starts its children together and waits for all of them. A race ends when any child finishes. A deadline ends when one designated child finishes. Start by writing the finish rule in words. That rule usually tells you which composition to use.',
  ],
  diagram: [['Start together', 'Timer and intake'], ['Deadline', 'Timer reaches 1 s'], ['Cleanup', 'Intake stops']],
  examples: [
    {
      title: 'Give collection a deadline',
      file: 'RobotContainer.java',
      context: 'Use the shared simulated intake and import Command and Commands from edu.wpi.first.wpilibj2.command. Put this method inside RobotContainer.',
      code: `private Command timedPickup() {
  return Commands.deadline(
      Commands.waitSeconds(1.0),
      intake.collect()
  ).andThen(Commands.print("Pickup window closed"));
}`,
      explanation: 'The timer is the first argument, so it decides when the group finishes. The intake runs alongside it and is interrupted at the deadline. Its end action stops the simulated rollers.',
      steps: [
        'The timer has no subsystem requirements. The intake command reserves Intake, so these two children can run together.',
        'When the deadline finishes, other active children receive interruption cleanup. Then the final print runs.',
        'Replace deadline with parallel in a simulation and predict the outcome. The continuous collection command has no end condition, so the group would keep waiting.',
      ],
    },
    {
      title: 'Race the sensor against time',
      file: 'RobotContainer.java',
      context: 'Use a CommandXboxController named driver with B as a simulated sensor. This example just reports a result, so you can test it without an intake.',
      code: `private Command waitForPiece() {
  return Commands.race(
      Commands.waitUntil(driver.b()),
      Commands.waitSeconds(2.0)
  ).andThen(Commands.print("Wait finished"));
}`,
      explanation: 'Bind X to start waitForPiece with onTrue. Press B after half a second and compare with a run where you never press B. Both finish, with different durations.',
      steps: [
        'The first child checks B on repeated cycles. The second measures elapsed time. Whichever finishes first ends the race.',
        'The printed line only says the wait ended. Check the sensor again before assuming the piece is present.',
        'Two simultaneous child commands cannot both require Intake. Sequence them or combine their behavior into one command with one owner.',
      ],
    },
  ],
  issues: [
    ['A group never ends', 'Write down every child’s finish condition. A parallel group waits for every child, including continuous ones.'],
    ['The group throws a requirement conflict', 'Identify each child’s requirements. Two concurrent children may not control the same subsystem. This includes race and deadline groups.'],
  ],
  exercise: 'A camera should log for the entire pickup, even if logging starts before a piece arrives. Which command should be the deadline?',
  answer: 'Use the sensor-limited pickup as the deadline and the continuous logger as the other child. The logger must have no conflicting requirements and should clean up on interruption.',
  docs: [['Command compositions', 'commandbased/command-compositions'], ['Commands', 'commandbased/commands']],
}

export const controls: Lesson = {
  id: 'controls',
  title: 'Driver Inputs',
  description: 'Turn a noisy stick reading into a predictable request using a deadband, a response curve and a rate limit.',
  start: [
    'Why does a small push feel too fast?',
    'Raw axes usually range from −1 to +1. A controller may sit slightly off zero, and the driver may want more precision around center. Treat those as different problems. A deadband ignores small offsets, a curve changes sensitivity and a rate limit controls how fast a request changes over time.',
  ],
  diagram: [['Raw stick', '−0.54'], ['Flip and filter', '+0.50'], ['Signed square', '+0.25']],
  examples: [
    {
      title: 'Keep the sign when squaring',
      file: 'RobotContainer.java',
      context: 'Import edu.wpi.first.math.MathUtil. This pure method converts a typical Xbox Y axis into a forward-positive request.',
      code: `private double shape(double rawY) {
  double input = MathUtil.applyDeadband(-rawY, 0.08);
  return Math.copySign(input * input, input);
}`,
      explanation: 'The stick at −0.54 produces +0.50 after the deadband and +0.25 after shaping. At +0.54 the result is −0.25. Squaring by itself would lose the direction.',
      steps: [
        'Log the raw axis first to verify which way is positive. Reverse it once at the input boundary if required.',
        'WPILib rescales the range outside the deadband to reach full scale. The center region now returns zero.',
        'The square makes small requests smaller while preserving full scale. Check whether another drive helper already squares inputs before adding a second curve.',
      ],
    },
    {
      title: 'Limit the rate of change',
      file: 'RobotContainer.java',
      context: 'Import edu.wpi.first.math.filter.SlewRateLimiter. Keep one limiter per independent axis. This method assumes a CommandXboxController named driver and the shape method from step one.',
      code: `private final SlewRateLimiter forward = new SlewRateLimiter(2.0);

private double forwardRequest() {
  return forward.calculate(shape(driver.getLeftY()));
}`,
      explanation: 'The limiter permits two normalized units per second. With a 20 ms interval the output can move about 0.04 per call. It takes about half a second to ramp from zero to one with regular updates.',
      steps: [
        'Keep the limiter in a field so it remembers the previous output and time.',
        'Call forwardRequest once per control cycle. Reuse that result for logging instead of evaluating the filter again.',
        'When starting a new simulated run, use `forward.reset(0.0)` if the correct starting request is zero. A long gap since the previous call can otherwise allow a large jump.',
      ],
    },
  ],
  issues: [
    ['The robot model drives forward in both directions', 'Check the sign before and after squaring. A plain square always gives a nonnegative result.'],
    ['Turning affects the forward request', 'Check that the two axes do not share a stateful limiter. Each independent signal needs its own history.'],
  ],
  exercise: 'At two units per second, how long should a continuously updated limiter take to move from −1 to +1?',
  answer: 'The total change is two units, so it takes about one second, or roughly 50 cycles at 20 ms.',
  docs: [['Joysticks', 'basic-programming/joystick'], ['Slew rate limiting', 'advanced-controls/filters/slew-rate-limiter']],
}
