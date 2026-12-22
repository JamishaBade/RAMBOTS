import type { Lesson } from './lessons'
import { intakeGuide } from './intake.ts'

export const dashboard: Lesson = {
  id: 'networktables',
  title: 'NetworkTables',
  description: 'Publish robot state to a dashboard and recognize the difference between a new reading, a default and stale data.',
  start: [
    'How does a number reach a dashboard?',
    'NetworkTables shares named values across a network. A topic has a path and a data type. A publisher writes values, and a subscriber receives them. Use a dashboard for a quick live check. Save a data log when you need to inspect an entire run afterward.',
  ],
  diagram: [['Robot', 'Reads the request'], ['Topic', '/Intake/Request'], ['Dashboard', 'Displays a number']],
  examples: [
    {
      title: 'Publish a request from a subsystem',
      file: 'Intake.java',
      context: 'In the practice Intake class import DoublePublisher and NetworkTableInstance from edu.wpi.first.networktables. Add this field and method. Call publishRequest once inside the existing periodic method.',
      code: `private final DoublePublisher requestPublisher =
    NetworkTableInstance.getDefault()
        .getTable("Intake")
        .getDoubleTopic("Request")
        .publish();

private void publishRequest() {
  requestPublisher.set(getRequestedSpeed());
}`,
      explanation: 'In simulation, connect a NetworkTables viewer such as Glass to the simulator and inspect /Intake/Request. Hold A and release it. The request should move from 0 to 0.4 and back.',
      steps: [
        'The table and topic names form a path. Use consistent case and include units in names for measurements such as HeightMeters.',
        'The publisher lives in a field so it stays available between calls. Creating a new publisher every cycle would waste work.',
        'Network delivery and dashboard refresh have their own timing. Short transitions may never appear on the screen. Use a local log when timing matters.',
      ],
    },
    {
      title: 'Subscribe without confusing zero and missing',
      file: 'IntakeMonitor.java',
      context: 'Use a separate monitoring class with DoubleSubscriber and NetworkTableInstance from the same package. This reads the same topic in the default instance.',
      code: `private final DoubleSubscriber request =
    NetworkTableInstance.getDefault()
        .getTable("Intake")
        .getDoubleTopic("Request")
        .subscribe(Double.NaN);

public String display() {
  double value = request.get();
  return Double.isFinite(value) ? Double.toString(value) : "No data";
}`,
      explanation: 'Before a value arrives, get returns the supplied default. Here NaN is a marker for missing data, so a real zero remains distinguishable. A previous value can remain visible after updates stop.',
      steps: [
        'Confirm that publisher and subscriber use exactly the same path and type.',
        'Read the latest sample during the monitoring update. Check connection state and timestamps if freshness is important.',
        'Keep telemetry read-only for this exercise. An old dashboard value should never be mistaken for a fresh sensor reading.',
      ],
    },
  ],
  issues: [
    ['The dashboard has no topic', 'Check the connection target, spelling and data type, then confirm publishRequest is called and its publisher remains alive.'],
    ['The screen misses fast changes', 'Compare local log timestamps with the displayed rate. A live view can skip intermediate samples even when the robot loop saw them.'],
  ],
  exercise: 'Why would subscribing with a default of zero make an intake fault harder to diagnose?',
  answer: 'Zero could mean the intake is stopped or the subscriber has never received a value. Use a distinct missing marker and check freshness separately.',
  docs: [['What is NetworkTables?', 'networktables/networktables-intro'], ['Publish and subscribe', 'networktables/publish-and-subscribe']],
}

export const testing: Lesson = {
  id: 'testing',
  title: 'Testing Robot Code',
  description: 'Write repeatable checks for a mechanism rule, then verify the full command in simulation.',
  start: [
    'What can I prove without a robot?',
    'A unit test checks one behavior with known inputs. A simulation test checks how multiple classes work together over time. A passing build checks syntax and types, but it cannot tell whether the code matches the driver’s goal. Write down the expected outcome first.',
  ],
  diagram: [['Arrange', 'Choose inputs'], ['Act', 'Call the rule'], ['Assert', 'Compare the result']],
  examples: [
    {
      title: 'Extract a rule you can test',
      file: 'IntakePolicy.java',
      context: 'Save this class in src/main/java/frc/robot in a practice project. This simplified rule answers whether a new collection attempt may start.',
      code: `package frc.robot;

public final class IntakePolicy {
  public static boolean mayStart(boolean button, boolean hasPiece) {
    return button && !hasPiece;
  }
}`,
      explanation: 'Both inputs are values. The method creates no motor or controller, so ordinary Java tests can call it. Whether a held button can restart an action is a separate trigger behavior.',
      steps: [
        'Write out all four combinations of pressed or released and occupied or clear.',
        'Only a pressed button and an empty intake should return true. Express this with AND and a negation.',
        'Keep the rule narrow. A scheduler test is still needed to check timing, cancellation and cleanup.',
      ],
    },
    {
      title: 'Check the full truth table',
      file: 'IntakePolicyTest.java',
      context: 'In a WPILib project with JUnit 5, place this file in src/test/java/frc/robot. Run the test from the editor or use the project’s Gradle test task.',
      code: `package frc.robot;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class IntakePolicyTest {
  @Test
  void requiresPressAndEmptyIntake() {
    assertFalse(IntakePolicy.mayStart(false, false));
    assertFalse(IntakePolicy.mayStart(false, true));
    assertTrue(IntakePolicy.mayStart(true, false));
    assertFalse(IntakePolicy.mayStart(true, true));
  }
}`,
      explanation: 'All four assertions should pass. Temporarily remove the negation in the practice class and rerun. The test should now catch an incorrect result. Restore the rule afterward.',
      steps: [
        'From the project root, `./gradlew test` runs tests on macOS or Linux. On Windows PowerShell use `.\\gradlew.bat test`.',
        'If no tests are discovered, check the test folder, the Test import and the configured JUnit platform. A test can compile without being discovered.',
        'Repeat the important cases in the simulator. Include a press, release, a blocked sensor, and a command that interrupts collection.',
      ],
    },
  ],
  issues: [
    ['The tests pass but holding A repeats the action', 'The rule only checks a single instant. Inspect how the trigger is constructed and test a sequence of inputs over time.'],
    ['A simple test tries to load hardware libraries', 'Look for device constructors in fields or static initializers. Extract calculations into a separate class that accepts ordinary values.'],
  ],
  exercise: 'Add a third input called enabled. What cases must always return false, and how many combinations now exist?',
  answer: 'There are eight combinations. All four cases with enabled false must return false. With enabled true, the original four cases still apply.',
  docs: [['Unit testing', 'wpilib-tools/robot-simulation/unit-testing'], ['Robot simulation', 'wpilib-tools/robot-simulation/introduction']],
}

const reject = `private Command reject() {
  return intake.runEnd(
      () -> intake.setSpeed(-0.3), intake::stop
  ).withTimeout(0.5);
}`

const autonomous = `public Command getAutonomousCommand() {
  return Commands.sequence(
      intake.collectUntilFull(driver.b()),
      Commands.either(
          Commands.print("Auto: piece present"),
          Commands.print("Auto: pickup timed out"),
          driver.b()
      )
  );
}`

const container = `package frc.robot;

import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.Commands;
import edu.wpi.first.wpilibj2.command.button.CommandXboxController;
import frc.robot.subsystems.Intake;

public class RobotContainer {
  private final Intake intake = new Intake();
  private final CommandXboxController driver =
      new CommandXboxController(0);

  public RobotContainer() {
    configureBindings();
  }

  private void configureBindings() {
    intake.setDefaultCommand(intake.run(intake::stop));
    driver.a().and(edu.wpi.first.wpilibj.DriverStation::isTeleopEnabled)
        .whileTrue(intake.collectUntilFull(driver.b()));
    driver.x().and(edu.wpi.first.wpilibj.DriverStation::isTeleopEnabled)
        .onTrue(reject());
  }

  ${reject.replaceAll('\n', '\n  ')}

  ${autonomous.replaceAll('\n', '\n  ')}
}`

export const capstone: Lesson = {
  id: 'capstone',
  title: 'Practice Robot',
  description: 'Bring your code together in a simulated robot that collects, detects, rejects and runs a short autonomous routine.',
  start: [
    'What should a teammate be able to verify?',
    'Use the same simulated intake throughout. In teleop A requests collection, B represents a detected piece, and X briefly reverses the rollers. Releasing A or reaching the timeout should stop collection. In autonomous the robot attempts one pickup and reports the result. All outputs are stored numbers, so this project needs no physical mechanism.',
  ],
  diagram: [['Driver', 'A, B or X'], ['Container', 'Select action'], ['Intake', 'Own request'], ['Console', 'Check transitions']],
  examples: [
    {
      title: 'Add a competing action',
      file: 'RobotContainer.java',
      context: 'Use the completed Intake class from Subsystems. This method belongs in RobotContainer. It is included in the assembled files below.',
      code: reject,
      explanation: 'The reverse command and collection both require the same Intake object. Pressing X during collection interrupts the old request and starts a half-second reverse. Its end action restores zero.',
      steps: [
        'The full binding uses onTrue so a quick tap starts a complete reverse pulse. Holding X does not repeatedly schedule it.',
        'The container restricts the A and X triggers to enabled teleop. In autonomous, B is still available as a simulated sensor.',
        'While holding A, tap X and keep holding A. After reverse finishes, collection should stay stopped until A is released and pressed again.',
      ],
    },
    {
      title: 'Handle two autonomous outcomes',
      file: 'RobotContainer.java',
      context: 'Replace the template’s getAutonomousCommand method in the practice copy. The existing Robot class schedules it on autonomous entry and cancels it on the switch to teleop.',
      code: autonomous,
      explanation: 'In simulation, hold B through the decision to represent a captured piece. For the timeout case leave B released. This simplified branch assumes the simulated sensor stays true while the piece is present.',
      steps: [
        'Run autonomous with B already held. The initial guard skips collection. Expect the piece-present message with no 0.4 request.',
        'Run again with B released throughout. Expect a 0.4 request, then zero and the timeout message after about two seconds.',
        'Switch modes before the routine finishes. Confirm that cleanup clears the request. Cancellation can skip the final report.',
      ],
    },
  ],
  project: [intakeGuide.project![0], { file: 'RobotContainer.java', code: container }],
  issues: [
    ['Autonomous behaves like the template', 'Check the practice project you launched. Confirm the template Robot creates your RobotContainer and schedules its returned command.'],
    ['The reverse pulse never starts', 'Use enabled Teleop with the controller on port 0. Confirm X is mapped correctly and release it before the next test.'],
    ['My teammate gets different results', 'Compare the program version, initial B state, mode and button order. Save an input timeline and the observed request messages in your personal notes.'],
  ],
  exercise: 'Run all three teleop cases and both autonomous outcomes. Then change the timeout from two seconds to one in Intake. Which tests should change? Write the expected and actual results in My Notes.',
  answer: 'Only attempts that reach the timeout should finish earlier. A release or sensor detection before one second should behave the same. The reverse pulse has its own half-second timeout. For a handoff, record the version, initial mode, sequence of inputs, observations and any unresolved discrepancy.',
  docs: [['Run a simulation', 'wpilib-tools/robot-simulation/introduction'], ['Binding commands', 'commandbased/binding-commands-to-triggers'], ['Compositions', 'commandbased/command-compositions']],
}
