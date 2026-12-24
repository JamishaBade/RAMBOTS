type Entry = [term: string, lesson: string, meaning: string, aliases?: string[]]

const entries: Entry[] = [
  ['FRC', 'project', 'FIRST Robotics Competition. Students build a robot that plays a new game each season.'],
  ['WPILib', 'setup', 'The library and tools FRC teams use to write, build, simulate and run robot code. For example, its XboxController class reads a gamepad.'],
  ['roboRIO', 'lifecycle', 'The computer on the robot. It runs your Java program and exchanges signals with sensors and controllers.'],
  ['Driver Station', 'setup', 'The Windows app the driver team uses to see connection status, select a mode and enable or disable the robot.'],
  ['Gradle', 'setup', 'The build tool. It downloads the libraries your project lists, compiles Java and runs tests.'],
  ['GradleRIO', 'setup', 'The Gradle plugin that adds FRC build, simulation and deployment tasks.'],
  ['JDK', 'setup', 'Java Development Kit. It includes the compiler that turns a .java file into bytecode and the tools to run it.'],
  ['Package', 'project', 'A name that groups related classes. The package frc.robot corresponds to the frc/robot folders under the Java source root.'],
  ['Dependency', 'vendordeps', 'Code your project needs from somewhere else. A library for a specific motor controller is one example.', ['dependencies']],
  ['Vendor library', 'vendordeps', 'Software supplied by a device maker. A vendordep file tells Gradle which version to include.', ['vendordep', 'vendor libraries']],
  ['Git', 'git', 'A tool that keeps a history of changes so teammates can work on the same project.'],
  ['Commit', 'git', 'A saved set of changes in Git, with a message explaining what changed.'],
  ['Branch', 'git', 'A separate line of work in Git. You can develop a new intake behavior there before merging it into the team project.'],
  ['Pull request', 'review', 'A proposal for teammates to review and merge changes from a branch.'],
  ['Simulation', 'testing', 'Running robot code on a computer with pretend inputs. You can test decisions before connecting real equipment.', ['simulator']],
  ['TimedRobot', 'lifecycle', 'A WPILib class that calls your methods at startup, when modes change and on a repeating timer.'],
  ['robotPeriodic', 'lifecycle', 'A method called every robot loop in every mode, including disabled. Command-based projects usually run the scheduler here.'],
  ['RobotContainer', 'project', 'The class in a standard command-based project that connects controllers, subsystems and commands.'],
  ['Teleop', 'lifecycle', 'The driver-controlled part of a match. The gamepad supplies requests and the robot decides how to respond.', ['teleoperated']],
  ['Autonomous', 'autonomous', 'The match period when the robot follows its programmed routine without driver control.'],
  ['Subsystem', 'subsystems', 'The part of your program that owns a mechanism. An intake subsystem might read its sensor and set roller speed.'],
  ['Command', 'commands', 'A job the robot can start, run and finish, such as collecting until the sensor sees a piece.'],
  ['Command scheduler', 'commands', 'WPILib code that checks triggers, runs scheduled commands and handles conflicts each cycle.', ['scheduler', 'CommandScheduler']],
  ['Requirement', 'commands', 'A subsystem a command reserves while running. Two scheduled commands cannot own the same subsystem at once.'],
  ['Default command', 'defaults', 'A job the scheduler starts when its subsystem is free. A drive command often reads the sticks while no other job needs the wheels.'],
  ['Trigger', 'triggers', 'A condition the scheduler checks repeatedly, such as whether the driver is pressing A. You can bind commands to its changes.'],
  ['Timeout', 'composition', 'A time limit on a job. A pickup can end after one second even if its sensor never sees a piece.'],
  ['State machine', 'state-machine', 'A set of named states and rules for switching between them. A pickup might move from empty to collecting to full.'],
  ['Lambda', 'functional-interfaces', 'An expression that supplies behavior, for example () -> pad.getLeftY(). The caller decides when to run it.'],
  ['Method reference', 'functional-interfaces', 'A way to pass an existing method as behavior. pad::getLeftY lets another object read the stick later.'],
  ['DoubleSupplier', 'functional-interfaces', 'A Java interface for a function with no arguments that returns a double. Calling getAsDouble() asks for a new value.'],
  ['Deadband', 'controls', 'A range around zero that counts as no input. This keeps joystick drift from moving the robot.'],
  ['Intake', 'subsystems', 'The mechanism that brings a game piece into the robot. Its rollers can collect, reverse or stop.'],
  ['Drivetrain', 'differential', 'The wheels, motors and supporting parts that move and steer the robot.'],
  ['Tank drive', 'differential', 'A driving style with independent speed requests for the left and right sides.'],
  ['Arcade drive', 'teleop-drive', 'A driving style that combines a forward request and a turn request into left and right speeds.'],
  ['Swerve', 'swerve', 'A drivetrain where each wheel module can turn and drive independently. The robot can slide sideways while rotating.'],
  ['Kinematics', 'swerve', 'Math that relates chassis motion to wheel motion. It tells you the wheel speeds and angles for a requested turn.'],
  ['Gyro', 'heading', 'A sensor that measures how fast the robot is turning. Its readings can be used to track heading.', ['gyroscope']],
  ['Encoder', 'sensors', 'A sensor that measures movement. Count motor rotations, account for gearing and you can estimate wheel distance.'],
  ['Absolute encoder', 'cancoder', 'A sensor that reports a position relative to its own reference, even after restarting. A single-turn model repeats after one turn.'],
  ['Gear ratio', 'units', 'The relationship between input and output rotations. With a 5 to 1 reduction, five motor turns make one output turn.'],
  ['RPM', 'units', 'Revolutions per minute. Divide by 60 to get turns per second.'],
  ['Setpoint', 'pid', 'The target a controller tries to reach, like an elevator height of 0.5 meters.'],
  ['Feedback', 'pid', 'Using a measurement to adjust the next output. A lift slows as its measured height approaches the target.'],
  ['PID', 'pid', 'A feedback controller that can use current error, accumulated error and the rate of change of error to choose an output.', ['PIDController']],
  ['Feedforward', 'feedforward', 'An estimate of the effort needed for a planned motion. An arm may need voltage to hold still against gravity.'],
  ['Motion profile', 'profiles', 'A plan for how position and speed should change over time while staying within speed and acceleration limits.'],
  ['SysId', 'sysid', 'System identification. It uses measured responses to test inputs to estimate how a mechanism behaves.'],
  ['Flywheel', 'flywheel', 'A rotating wheel that stores energy. A shooter can wait for it to reach a target speed before feeding a piece.'],
  ['Odometry', 'odometry', 'An estimate of where the robot has moved using wheel and heading measurements. Small errors add up as it travels.'],
  ['Pose', 'odometry', 'The robot’s position and which way it faces. On a field this is usually x, y and a heading.', ['Pose2d']],
  ['Trajectory', 'paths', 'A route with a schedule. It describes where the robot should be and how fast it should move at each time.',['trajectories']],
  ['PathPlanner', 'pathplanner', 'A tool for drawing field paths and building autonomous routines that use them.'],
  ['AprilTag', 'vision', 'A square marker with an ID. A calibrated camera can use its corners and known size to estimate relative position.'],
  ['Latency', 'vision', 'The delay from measuring something to receiving the result. The robot may move between exposure and processing.'],
  ['PhotonVision', 'photonvision', 'Vision software that processes camera images and sends detections to your robot program.'],
  ['Limelight', 'limelight', 'A camera system that processes images on the device and shares target measurements with robot code.'],
  ['NetworkTables', 'networktables', 'WPILib’s way to share named values between programs. The robot can publish a wheel speed for a dashboard to graph.'],
  ['Telemetry', 'debugging', 'Measurements a program sends out so you can see what it is doing. Compare the requested and measured speeds.'],
  ['Brownout', 'voltage-drop', 'A drop in supply voltage that can cause the control system to limit outputs or devices to reset.'],
  ['CAN bus', 'can-bus', 'A shared data connection. The roboRIO and devices such as motor controllers send and receive short messages on it.', ['CAN']],
  ['CAN ID', 'can-bus', 'A device number used on a CAN network. Match the configured number to the device your code expects.'],
  ['PWM', 'motor-wiring', 'Pulse width modulation. A repeating signal can carry a command by changing how long each pulse lasts.'],
  ['DIO', 'switch-signals', 'Digital input or output. A digital input reads one of two states, often used to tell whether a switch is pressed.'],
  ['Active-low', 'switch-signals', 'A signal where a low electrical level means the event is happening. A pressed switch might read false.'],
  ['Limit switch', 'digital', 'A switch that detects contact at a specific position, such as an elevator reaching the bottom.', ['limit switches']],
  ['PDH', 'distribution', 'Power Distribution Hub. It distributes battery power to individual protected circuits and reports measurements such as current.'],
  ['Motor controller', 'motors', 'A device that takes a command from the robot computer and controls the electrical power going to a motor.'],
  ['Voltage', 'electrical-units', 'The difference in electric potential between two points. Measured in volts.'],
  ['Resistance', 'electrical-units', 'How much a part opposes electric current. Measured in ohms.'],
  ['Circuit breaker', 'distribution', 'A protective device that opens a circuit when too much current flows for too long.'],
  ['SPARK MAX', 'spark', 'A REV motor controller. The REVLib Java library lets your program configure it and read its measurements.'],
  ['Talon FX', 'talon', 'A CTRE motor controller integrated into certain motors. Phoenix 6 provides its Java API.'],
]

export const terms = entries.map(([name, lesson, meaning, aliases = []]) => ({
  id: name.toLowerCase().replaceAll(' ', '-'), name, lesson, meaning, aliases,
})).sort((a, b) => a.name.localeCompare(b.name, 'en'))

export type Term = typeof terms[number]
const words = new Map<string, Term>()
for (const term of terms) {
  for (const name of [term.name, ...term.aliases]) {
    words.set(name.toLowerCase(), term)
    if (!/[sy]$/i.test(name)) words.set(name.toLowerCase() + 's', term)
  }
}
// Prefer complete phrases, such as "default command", to individual words.
export const termPattern = new RegExp('\\b(' + [...words.keys()].sort((a, b) => b.length - a.length).join('|') + ')\\b', 'gi')
export function findTerm(word: string) {
  // "can" and "commit" also appear as ordinary verbs.
  if (word.toLowerCase() === 'can' && word !== 'CAN') return
  if (/^(commits?|branches?)$/i.test(word)) return
  return words.get(word.toLowerCase())
}
