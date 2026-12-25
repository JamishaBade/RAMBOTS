import { buildSteps, type Challenge } from './training.ts'
import { matchTest } from './matchTest.ts'
import type { Season, SourceFile } from './teamStore.ts'

const root = 'src/main/java/frc/robot/'
const tests = 'src/test/java/frc/robot/'
const instruction = [
  'Enable Teleop in Sim GUI. The Allowed value should turn true. Set Fault to true in SmartDashboard and it should turn false.',
  'Assign an Xbox gamepad to port 0. Push the left stick forward and look for a positive Forward value.',
  'Hold A for collection at 0.4. Press X alone for reverse. Press both together to stop.',
  'B simulates a piece. Hold A, then press B. The intake stops. Release both and hold A for one second to test the timeout.',
  'Left and right Y sticks steer the two sides. Hold the left bumper for slow mode. Watch Drive/Left and Drive/Right.',
  'Hold Y to raise the elevator and arm. Release to lower both. Their positions use a scale from 0 to 1.',
  'Hold the right bumper to spin the wheel. Watch Speed approach 50 and Ready wait for three good readings.',
  'In simulated Autonomous the robot requests forward for one second, then a pickup lasting at most one second.',
  'Hold Back to aim in Teleop. Change TagVisible, Angle and AgeMs in SmartDashboard. Old or missing frames stop steering.',
  'Hold B, Y and the right bumper in Teleop. When the joints and wheel are ready, press Start. Feed stays true for at most 1.5 seconds.',
]
export const projects = [
  { id: 'example', title: 'Practice robot · 2026', description: 'A command-based intake and arcade drive. Start with the button bindings.' },
  { id: 'build-5', title: 'Tank drive', description: 'Start with two sticks, two drive outputs and a sensor-controlled intake.' },
  { id: 'build-7', title: 'Mechanisms', description: 'Raise an arm and elevator and wait for a wheel to hold speed.' },
  { id: 'swerve-demo', title: 'Swerve drive', description: 'Watch four wheel speeds and angles respond to sideways motion and rotation.' },
  { id: 'build-9', title: 'Vision assist', description: 'Steer toward a simulated tag and reject stale observations.' },
  { id: 'build-10', title: 'Match robot', description: 'Integrate driving, pickup, lift, wheel, autonomous and a scoring deadline.' },
]
export function buildLevel(id: string) {
  return /^build-([1-9]|10)$/.test(id) ? Number(id.slice(6)) : 0
}
function java(lesson: Challenge, body: string) {
  return `package frc.robot.rules;

// ${lesson.title}
public class ${lesson.name} {
${lesson.fields ? '  private ' + lesson.fields + '\n\n' : ''}  public ${lesson.method} {
    ${body.replaceAll('\n', '\n    ')}
  }
}
`
}

const calls = [
  `boolean allowed = enableRule.update(isEnabled(), SmartDashboard.getBoolean("Fault", false));
SmartDashboard.putBoolean("Allowed", allowed);`,
  `boolean manual = allowed && isTeleopEnabled();
double forward = manual ? stickInput.update(pad.getLeftY()) : 0;
SmartDashboard.putNumber("Forward", forward);`,
  `boolean collect = manual && pad.getAButton();
double request = rollers.update(collect, manual && pad.getXButton());`,
  `boolean full = pad.getBButton();
if (collect) held.start();
else { held.stop(); held.reset(); }
request = pickupGuard.update(request, full, (long) (held.get() * 1000));`,
  `double other = manual ? stickInput.update(pad.getRightY()) : 0;
boolean slow = manual && pad.getLeftBumperButton();
double left = tankDrive.update(forward, other, true, slow);
double right = tankDrive.update(forward, other, false, slow);`,
  `boolean raise = manual && pad.getYButton();
double heightGoal = raise ? 0.8 : 0;
double armGoal = raise ? 0.6 : 0;
// Move two virtual joints forward by one 20 ms step.
if (allowed) {
  height += axisControl.update(heightGoal, height) * 0.02;
  arm += axisControl.update(armGoal, arm) * 0.02;
}
SmartDashboard.putNumber("Height", height);
SmartDashboard.putNumber("Arm", arm);`,
  `boolean spin = manual && pad.getRightBumperButton();
speed += ((spin ? 50 : 0) - speed) * 0.1;
boolean ready = wheelReady.update(spin ? speed : 0);
SmartDashboard.putNumber("Speed", speed);
SmartDashboard.putBoolean("Ready", ready);`,
  `if (allowed && isAutonomousEnabled()) {
  long ms = (long) (autoClock.get() * 1000);
  String job = autoPlan.update(ms, full);
  left = right = job.equals("DRIVE") ? 0.25 : 0;
  request = job.equals("COLLECT") ? rollers.update(true, false) : 0;
}`,
  `if (manual && pad.getBackButton()) {
  // The dashboard stands in for a camera. Positive means turn right.
  double turn = cameraAim.update(
      SmartDashboard.getBoolean("TagVisible", false),
      SmartDashboard.getNumber("Angle", 0),
      (long) SmartDashboard.getNumber("AgeMs", 999));
  left = turn;
  right = -turn;
}`,
  `boolean feed = manual && pad.getStartButton();
if (feed) waitClock.start();
else { waitClock.stop(); waitClock.reset(); }
boolean positioned = Math.abs(0.8 - height) <= 0.02 && Math.abs(0.6 - arm) <= 0.02;
boolean score = scoringGate.update(feed, full, ready, positioned,
    (long) (waitClock.get() * 1000));
SmartDashboard.putBoolean("Feed", allowed && score);`,
]

function robot(level: number) {
  const parts = buildSteps.slice(0, level)
  const fields = parts.map(({ name }) => 'private final ' + name + ' ' + name[0].toLowerCase() + name.slice(1) + ' = new ' + name + '();')
  if (level >= 2) fields.push('private final XboxController pad = new XboxController(0);')
  if (level >= 4) fields.push('private final Timer held = new Timer();')
  if (level >= 6) fields.push('private double height, arm;')
  if (level >= 7) fields.push('private double speed;')
  if (level >= 8) fields.push('private final Timer autoClock = new Timer();')
  if (level >= 10) fields.push('private final Timer waitClock = new Timer();')
  const logic = calls.slice(0, level).map((part, i) => '// ' + (i + 1) + '. ' + parts[i].title + '\n' + part)
  if (level >= 3) logic.push('SmartDashboard.putNumber("Intake", allowed ? request : 0);')
  if (level >= 5) logic.push('SmartDashboard.putNumber("Drive/Left", allowed ? left : 0);\nSmartDashboard.putNumber("Drive/Right", allowed ? right : 0);')
  return `package frc.robot;

import edu.wpi.first.wpilibj.TimedRobot;
import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;
${level >= 2 ? 'import edu.wpi.first.wpilibj.XboxController;\n' : ''}${level >= 4 ? 'import edu.wpi.first.wpilibj.Timer;\n' : ''}import frc.robot.rules.*;

// Desktop simulation only. No motors or robot hardware.
public class Robot extends TimedRobot {
  ${fields.join('\n  ')}

  @Override
  public void robotInit() {
    SmartDashboard.putBoolean("Fault", false);
${level >= 9 ? '    SmartDashboard.putBoolean("TagVisible", true);\n    SmartDashboard.putNumber("Angle", 10);\n    SmartDashboard.putNumber("AgeMs", 20);\n' : ''}  }
${level >= 8 ? '\n  @Override\n  public void autonomousInit() {\n    autoClock.restart();\n  }\n' : ''}
  @Override
  public void robotPeriodic() {
    ${logic.join('\n\n').replaceAll('\n', '\n    ')}
  }
}
`
}

function checks(steps: Challenge[]) {
  const cases = steps.map((c, i) => {
    const tests = c.checks.map(([label, args, expected]) =>
      `    check("${c.name} / ${label}", rule${i}.update(${args}), ${JSON.stringify(expected)});`)
    return `    var rule${i} = new ${c.name}();\n` + tests.join('\n')
  })
  return `package frc.robot;

import frc.robot.rules.*;

public class PracticeChecks {
  public static void main(String[] args) {
${cases.join('\n\n')}
    System.out.println("All practice checks passed.");
  }

  private static void check(String name, Object actual, Object expected) {
    boolean pass = expected.equals(actual);
    if (expected instanceof Number target && actual instanceof Number measured) {
      pass = Math.abs(target.doubleValue() - measured.doubleValue()) < 0.000001;
    }
    if (!pass) throw new AssertionError(name + " expected " + expected + " got " + actual);
  }
}
`
}

const swerve = `package frc.robot;

import edu.wpi.first.math.kinematics.ChassisSpeeds;
import edu.wpi.first.math.kinematics.SwerveDriveKinematics;
import edu.wpi.first.math.geometry.Translation2d;
import edu.wpi.first.wpilibj.TimedRobot;
import edu.wpi.first.wpilibj.XboxController;
import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;

public class Robot extends TimedRobot {
  private final XboxController pad = new XboxController(0);
  private final String[] names = {"FrontLeft", "FrontRight", "BackLeft", "BackRight"};

  // Wheel locations in meters from the robot center. X forward, Y left.
  private final SwerveDriveKinematics drive = new SwerveDriveKinematics(
      new Translation2d(0.3, 0.3), new Translation2d(0.3, -0.3),
      new Translation2d(-0.3, 0.3), new Translation2d(-0.3, -0.3));

  @Override
  public void robotPeriodic() {
    // The left stick translates and the right stick rotates the chassis.
    double forward = isTeleopEnabled() ? -pad.getLeftY() : 0;
    double left = isTeleopEnabled() ? -pad.getLeftX() : 0;
    double turn = isTeleopEnabled() ? -pad.getRightX() : 0;
    var wheels = drive.toSwerveModuleStates(new ChassisSpeeds(forward, left, turn));
    SwerveDriveKinematics.desaturateWheelSpeeds(wheels, 1.0);

    for (int i = 0; i < wheels.length; i++) {
      SmartDashboard.putNumber(names[i] + "/Speed", wheels[i].speedMetersPerSecond);
      SmartDashboard.putNumber(names[i] + "/Angle", wheels[i].angle.getDegrees());
    }
  }
}
`
const swerveChecks = `package frc.robot;

import edu.wpi.first.math.geometry.Translation2d;
import edu.wpi.first.math.kinematics.ChassisSpeeds;
import edu.wpi.first.math.kinematics.SwerveDriveKinematics;

public class PracticeChecks {
  public static void main(String[] args) {
    var drive = new SwerveDriveKinematics(
        new Translation2d(0.3, 0.3), new Translation2d(0.3, -0.3),
        new Translation2d(-0.3, 0.3), new Translation2d(-0.3, -0.3));
    for (var wheel : drive.toSwerveModuleStates(new ChassisSpeeds(0, 1, 0))) {
      if (Math.abs(wheel.angle.getDegrees() - 90) > 0.001) throw new AssertionError("Sideways angle");
    }
    var spin = drive.toSwerveModuleStates(new ChassisSpeeds(0, 0, 1));
    if (Math.abs(spin[0].angle.getDegrees() - 135) > 0.001) throw new AssertionError("Front left");
    for (var wheel : spin) {
      if (Math.abs(wheel.speedMetersPerSecond - Math.hypot(0.3, 0.3)) > 0.001)
        throw new AssertionError("Spin speed");
    }
  }
}
`

export function makeProject(template: Season, id: string, work: Record<string, string> = {}): Season {
  const level = buildLevel(id)
  const moduleDemo = id === 'swerve-demo'
  if (!level && !moduleDemo) return template
  const steps = buildSteps.slice(0, level)
  const name = moduleDemo ? 'RamCodesSwerve' : 'RamCodesBuild' + level
  const files: SourceFile[] = template.files.filter(file =>
    file.path === root + 'Main.java' || (!file.path.startsWith('src/') && file.path !== 'README.md'))
  const add = (path: string, text: string) => files.push({ path, text })
  add(root + 'Robot.java', moduleDemo ? swerve : robot(level))
  for (const step of steps) add(root + 'rules/' + step.name + '.java', java(step, work[step.id] ?? step.solution))
  add(tests + 'PracticeChecks.java', moduleDemo ? swerveChecks : checks(steps))
  if (level === 10) add(tests + 'MatchTest.java', matchTest)
  const stepsText = moduleDemo
    ? 'Push left on the left stick. Expect four angles of +90 degrees. Turn with the right stick alone. Compare the four angles and speeds. These are wheel requests, without a steering motor or a physics engine.'
    : instruction.slice(0, level).map((text, i) => (i + 1) + '. ' + text).join('\n\n')
  const included = steps.filter(s => work[s.id] !== undefined).map(s => s.name)
  add('README.md', [
    '# ' + name,
    'A learning project for the WPILib 2026 desktop simulator. There is no deployment target. Values represent simulated requests and readings.',
    'Open the extracted folder in WPILib VS Code. Run WPILib: Build Robot Code online the first time. The build runs PracticeChecks. Read Main.java, then Robot.java.',
    'Run WPILib: Simulate Robot Code. Select Sim GUI. Assign an Xbox controller to joystick 0. Select Teleop and enable only the simulator. Open NetworkTables → SmartDashboard to follow the values.',
    stepsText,
    ...(level === 10 ? ['MatchTest.java plays a short match with simulated buttons and sensor data during the build. Find the first failing assertion to see which output changed. Try adding a check that releasing B during scoring stops Feed.'] : []),
    included.length ? 'Your checked methods: ' + included.join(', ') + '. Other files use the reference implementation.' : 'This is the reference implementation.',
  ].join('\n\n') + '\n')
  return { name, revision: id, year: id, files: files.sort((a, b) => Number(b.path.startsWith('src/')) - Number(a.path.startsWith('src/')) || a.path.localeCompare(b.path)) }
}

export function readingOrder(project: Season): SourceFile[] {
  const level = buildLevel(project.year)
  const order = ['Main', 'Robot', ...buildSteps.slice(0, level).map(step => step.name), 'PracticeChecks']
  if (level === 10) order.push('MatchTest')
  return [...order.map(file => file + '.java'), 'README.md'].map(name =>
    project.files.find(file => file.path === name || file.path.endsWith('/' + name))!)
}

export function projectHelp(project: Season, path: string) {
  if (project.year === 'example') return
  if (path.endsWith('/Robot.java')) return project.year === 'swerve-demo'
    ? 'Three inputs become four speed and angle pairs. The wheel order matches the four corner names.'
    : 'Follow robotPeriodic from top to bottom. Each rule is in its own Java file. The dashboard shows the result.'
  if (path.endsWith('/MatchTest.java')) return 'Follow a simulated match. Each run advances the robot in 20 ms cycles. Each expect compares a dashboard reading with the predicted value.'
  if (path.endsWith('/PracticeChecks.java')) return 'The build runs these checks. A mismatch reports what the example expected.'
  return buildSteps.find(s => path.endsWith('/' + s.name + '.java'))?.task
}
