import type { Lesson } from './lessons'

const model = `public class Intake extends SubsystemBase {
  private double requestedSpeed;

  public void setSpeed(double speed) {
    requestedSpeed = Math.max(-1.0, Math.min(speed, 1.0));
  }

  public void stop() {
    setSpeed(0.0);
  }

  public double getRequestedSpeed() {
    return requestedSpeed;
  }
}`

const collect = `public Command collect() {
  return runEnd(
      () -> setSpeed(0.4),
      this::stop
  );
}`

const observe = `private double lastReported;

@Override
public void periodic() {
  double current = getRequestedSpeed();
  if (current != lastReported) {
    System.out.println("Intake request = " + current);
    lastReported = current;
  }
}`

const limit = `public Command collectUntilFull(BooleanSupplier hasPiece) {
  return collect()
      .until(hasPiece)
      .withTimeout(2.0)
      .unless(hasPiece);
}`

const bindings = `private final CommandXboxController driver =
    new CommandXboxController(0);
private final Intake intake = new Intake();

private void configureBindings() {
  driver.a().whileTrue(intake.collect());
}`

const configure = `private void configureBindings() {
  intake.setDefaultCommand(intake.run(intake::stop));
  driver.a().whileTrue(intake.collectUntilFull(driver.b()));
}`

function indent(text: string) {
  return text.split('\n').map(line => line ? '  ' + line : '').join('\n')
}

const subsystemFile = `package frc.robot.subsystems;

import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.SubsystemBase;
import java.util.function.BooleanSupplier;

${model.slice(0, -1)}
${indent([collect, observe, limit].join('\n\n'))}
}`

const containerFile = `package frc.robot;

import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.Commands;
import edu.wpi.first.wpilibj2.command.button.CommandXboxController;
import frc.robot.subsystems.Intake;

public class RobotContainer {
${indent(bindings.split('\n\n')[0])}

  public RobotContainer() {
    configureBindings();
  }

${indent(configure)}

  public Command getAutonomousCommand() {
    return Commands.none();
  }
}`

export const intakeGuide: Lesson = {
  id: 'subsystems',
  diagram: [
    ['Controller', 'Hold A'],
    ['RobotContainer', 'Bind the button'],
    ['Command', 'Run collect()'],
    ['Intake', 'Request 0.4'],
  ],
  title: 'Subsystems',
  description: 'Build a simulated intake from an empty class to a button-controlled mechanism that stops when it detects a game piece.',
  start: [
    'What belongs in a subsystem?',
    'Imagine your intake has two rollers that always turn together. The driver wants one action, “collect.” A subsystem is the Java object that owns the rollers and knows how to start and stop them. A command decides when and for how long to collect. RobotContainer connects the driver’s button to that command. We’ll use a number in place of the rollers so you can test the whole path without a robot.',
  ],
  examples: [
    {
      title: 'Model a mechanism',
      context: 'Make `Intake.java` in `frc.robot.subsystems` and import `edu.wpi.first.wpilibj2.command.SubsystemBase`. Give it three operations. Set a speed, stop, and read back the request.',
      file: 'Intake.java',
      code: model,
      explanation: 'Think of 0 as stopped, +1 as full forward and −1 as full reverse. Calling `setSpeed(0.4)` stores a 40% request. It tells you what the code asked for. To know whether a real roller turned, you would need a measurement.',
      steps: [
        'Extending `SubsystemBase` registers this instance with the command scheduler. The scheduler is the part of WPILib that runs robot actions and checks which mechanisms they need.',
        'The private field starts at 0.0. Only Intake can write it directly, so every caller goes through the same speed limits.',
        'For an input of 1.3, `Math.min` chooses 1.0. For −1.3, `Math.max` brings the result up to −1.0. Values in between pass through unchanged.',
        '`stop()` reuses `setSpeed`. If you later change how speed is applied, stopping follows the same path. The getter only observes the request.',
      ],
    },
    {
      title: 'Build a command in the subsystem',
      context: 'A method that returns a new command is called a command factory. Add this one inside Intake. Import `edu.wpi.first.wpilibj2.command.Command`.',
      file: 'Intake.java',
      code: collect,
      explanation: 'Calling `collect()` builds the action. The scheduler runs it later. While active, the first function requests 0.4 each cycle. When the command ends, the second function requests zero.',
      steps: [
        '`runEnd` comes from the subsystem. It automatically lists this Intake object as a requirement, so the scheduler knows this command needs exclusive use of it.',
        '`() -> setSpeed(0.4)` is a function with no inputs. The scheduler calls it repeatedly, typically about 50 times a second.',
        '`this::stop` is shorthand for `() -> this.stop()`. Passing the method lets WPILib call it during cleanup, including an interruption.',
        'There is no built-in finish condition here. A button release, a timeout, or another command taking over can end the action.',
      ],
    },
    {
      title: 'Connect one shared intake to A',
      context: 'Move to RobotContainer. Import `frc.robot.subsystems.Intake` and `edu.wpi.first.wpilibj2.command.button.CommandXboxController`. Call `configureBindings()` once in the constructor.',
      file: 'RobotContainer.java',
      code: bindings,
      explanation: 'The number 0 selects controller port 0 in Driver Station. Pressing A starts the command. Holding A lets it continue. Releasing A cancels it and runs the stop action.',
      steps: [
        'Create one Intake instance. Two separate instances would look like two independent mechanisms to the scheduler, even if they represented the same rollers.',
        'At startup, `driver.a()` creates a trigger, a condition the scheduler checks each cycle. `whileTrue` registers the link between the trigger and the command.',
        'On the first false-to-true change, WPILib tries to schedule collect. A conflicting command normally gets interrupted first. Commands configured to reject incoming actions can prevent that handoff.',
        'After the true-to-false change, check `intake.getRequestedSpeed()`. It should read 0.0. The next step makes this visible in the console.',
      ],
    },
    {
      title: 'Observe changes with periodic',
      context: 'Add this field and method inside Intake. WPILib calls `periodic()` every scheduler cycle, even when no command is using the subsystem. Use it here to report changes.',
      file: 'Intake.java',
      code: observe,
      explanation: 'Hold A for a few cycles and release it. Expect one message with 0.4 and another with 0.0. The scheduler calls subsystem periodic methods before polling buttons and executing commands, so you see each new request on the following cycle.',
      steps: [
        '`@Override` tells Java to check that the method matches the one WPILib expects. You do not have to call it from RobotContainer.',
        'Both fields start at zero, so the console stays quiet until the first change. Comparing exact numbers works here because the simulated requests are discrete constants. A noisy encoder would need a threshold.',
        'Keep observation separate from writing the request. Calling `stop()` unconditionally here would overwrite the previous cycle’s command output every time.',
      ],
    },
    {
      title: 'Stop on a piece or a timeout',
      context: 'A roller should stop once a piece arrives. Add this method to Intake and import `java.util.function.BooleanSupplier`. A BooleanSupplier is a yes-or-no question the command can ask again later.',
      file: 'Intake.java',
      code: limit,
      explanation: 'There are three ways out once collection begins. The sensor can report a piece, two seconds can pass, or the driver can release A. Each path ends the running collect command and calls stop.',
      steps: [
        'Read the outside condition first. `unless(hasPiece)` checks when scheduled. If the intake already contains a piece, the inner command never starts.',
        '`until(hasPiece)` keeps testing during collection. Its argument must be a live function. Capturing one true or false value at startup would miss changes.',
        '`withTimeout(2.0)` caps the wait if the sensor stays clear. The timeout belongs to this run. A new button press starts a fresh attempt.',
        'Keep the original `collect()` available. A driver binding and an autonomous routine can now call the same factory with different conditions.',
      ],
    },
    {
      title: 'Give the intake an idle action',
      context: 'Replace the earlier configureBindings method with this version. In simulation, B stands in for a piece sensor. Its trigger can answer the BooleanSupplier question directly.',
      file: 'RobotContainer.java',
      code: configure,
      explanation: 'A default command runs when the subsystem is free and the robot is enabled. This one asks for zero until another command needs the intake. The explicit end action still clears the request immediately when collection ends.',
      steps: [
        '`intake.run(intake::stop)` creates a continuous command that requires this same intake. The default should keep running until interrupted.',
        'Press A with B released. The default yields to collect. Press B while holding A. Collection ends and the default becomes eligible to run again.',
        'Release B but keep holding A. Nothing restarts because `whileTrue` needs a new press. Release A and press it again to rearm the binding.',
        'A real piece detector could provide `intake::hasPiece` once you implement that getter using your sensor’s polarity. The command can stay the same.',
      ],
    },
  ],
  project: [
    { file: 'Intake.java', code: subsystemFile },
    { file: 'RobotContainer.java', code: containerFile },
  ],
  issues: [
    ['The command is built but nothing happens', 'Calling `intake.collect()` on its own just returns a Command. Check the trigger binding, port 0, the constructor call to configureBindings, and the scheduler call in `robotPeriodic()`.'],
    ['The intake stops right after starting', 'In the simulation, check whether B is already held. Then look for a competing command requiring Intake. Log the requested speed to distinguish a skipped start from an interruption.'],
    ['Two commands seem to control one mechanism', 'Check for a second `new Intake()` or an action that writes directly without declaring the subsystem requirement. Use the shared instance and its command factories.'],
  ],
  exercise: 'Add a reject command that requests −0.3 for half a second. Bind it to X so one tap runs the whole action. What should happen if you press X during collection?',
  answer: 'Inside Intake, add `public Command reject() { return runEnd(() -> setSpeed(-0.3), this::stop).withTimeout(0.5); }`. In configureBindings, add `driver.x().onTrue(intake.reject());`. Both commands require Intake. Reject interrupts collect, which stops first. You should then see −0.3 followed by 0.0. Holding A through the handoff will not restart collection.',
  docs: [['Subsystems', 'commandbased/subsystems'], ['The command scheduler', 'commandbased/command-scheduler'], ['Organizing robot projects', 'commandbased/organizing-command-based'], ['Robot simulation', 'wpilib-tools/robot-simulation/introduction']],
}
