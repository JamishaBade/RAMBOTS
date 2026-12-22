import type { Lesson } from './lessons'

export const estimator: Lesson = {
  id: 'estimator',
  title: 'Pose Estimation',
  description: 'Combine a delayed field pose with wheel measurements without pretending the picture was taken now.',
  start: [
    'How can a good photo give a bad correction?',
    'Odometry accumulates wheel and gyro measurements. It can drift after slip. A field camera observation can correct that drift, but a robot moving at 2 m/s travels 0.2 m during a 100 ms delay. A pose estimator can use its stored history to apply the correction at capture time.',
  ],
  diagram: [['History', 'Wheel and gyro updates'], ['Vision', 'Pose at capture'], ['Estimate', 'Corrected current pose']],
  examples: [{
    title: 'Accept a time-aligned observation',
    file: 'VisionUpdate.java',
    context: 'Use this helper in a WPILib drive simulation with a DifferentialDrivePoseEstimator already receiving time-stamped wheel and gyro updates. Use one clock for those updates, now and capture. The age limit here is an exercise setting.',
    code: `import edu.wpi.first.math.estimator.DifferentialDrivePoseEstimator;
import edu.wpi.first.math.geometry.Pose2d;

public class VisionUpdate {
  static boolean submit(DifferentialDrivePoseEstimator filter,
                        Pose2d pose, double capture, double now,
                        boolean qualityOK) {
    double age = now - capture;
    if (!qualityOK || !Double.isFinite(age)
        || age < 0 || age > 0.2) return false;
    filter.addVisionMeasurement(pose, capture);
    return true;
  }
}`,
    explanation: 'At time 10.00 a checked pose captured at 9.90 is submitted. A capture at 9.40 is skipped. The return value tells us about submission only. Read the estimator’s current position to observe the result.',
    steps: [
      'Call updateWithTime with current wheel distances and gyro each cycle. Use an observation of the robot on the same field axes, with the camera transform already applied.',
      'Before setting qualityOK, validate tag identification, geometry, finite coordinates, frame uniqueness and agreement with the historical estimate. A close timestamp cannot repair the wrong coordinate frame.',
      'Use measurement uncertainty to control trust. Larger standard deviations give vision less influence. Log accepted and rejected measurements next to the uncorrected path.',
    ],
  }],
  issues: [['Vision pulls the estimate behind the robot', 'Compare capture and receipt time and verify their units and time origin. Confirm there is history covering capture after a reset.']],
  exercise: 'At now = 10.00, test capture = 10.03 and capture = 9.91 with qualityOK true. How far does a robot at 2 m/s move during the valid delay?',
  answer: 'The first timestamp is in the future. The second passes with about 0.09 s delay, enough to move 0.18 m.',
  docs: [['Pose estimators', 'advanced-controls/state-space/state-space-pose-estimators'], ['Data logs', 'telemetry/datalog']],
}

export const coordination: Lesson = {
  id: 'coordination',
  title: 'Coordinating Actions',
  description: 'Compose two subsystems into one bounded action and handle a readiness timeout explicitly.',
  start: [
    'What if the wheel never reaches speed?',
    'A scoring sequence has two different jobs. A wheel must keep spinning while a feeder waits. An ordinary wait with a timeout will end whether the wheel is ready or time runs out. Recheck the condition before feeding and include a cleanup action for every interruption.',
  ],
  diagram: [['Start', 'Spin and wait'], ['Branch', 'Ready or timeout'], ['Finish', 'Stop both requests']],
  examples: [{
    title: 'Give the sequence a deadline',
    file: 'ScoreCycle.java',
    context: 'Use WPILib Commands and a BooleanSupplier backed by the simulated readiness check. Pass fresh continuous spin and feed commands from separate subsystems. Each command must stop its request when it ends.',
    code: `import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.Commands;
import java.util.function.BooleanSupplier;

public class ScoreCycle {
  static Command create(Command spin, Command feed,
                        BooleanSupplier ready) {
    Command decision = Commands.sequence(
        Commands.waitUntil(ready).withTimeout(1.5),
        Commands.either(
            feed.until(() -> !ready.getAsBoolean())
                .withTimeout(0.3),
            Commands.print("Skipped feed"),
            ready));
    return Commands.deadline(decision, spin);
  }
}`,
    explanation: 'The decision runs alongside spin. If readiness remains false for 1.5 seconds, the sequence prints Skipped feed and interrupts spin. With a stable ready signal it feeds for up to 0.3 seconds while the wheel command continues.',
    steps: [
      'A deadline group finishes when its first command ends. An ordinary parallel group would keep waiting for a continuous spin command forever.',
      'The conditional reads ready when that branch starts. The until decorator checks for a later loss of readiness. Also guard each simulated feed request so one cycle cannot issue an invalid request.',
      'Requirements are reserved by the composition. If spin and feed both require the same subsystem they cannot run in parallel. Keep their ownership distinct and their cleanup independent.',
    ],
  }],
  issues: [['Collection is interrupted during the wait', 'The whole composition reserves the feeder because a later branch may use it. Inspect requirements on the top-level command.']],
  exercise: 'In simulation ready goes true at 0.6 s and false at 0.7 s. Should the simulated feeder still be running at 0.95 s?',
  answer: 'No. Loss of readiness ends the feed early and the deadline interrupts spin. Exact transition times depend on scheduler ticks.',
  docs: [['Command compositions', 'commandbased/command-compositions'], ['Command scheduler', 'commandbased/command-scheduler']],
}

export const chooser: Lesson = {
  id: 'auto-chooser',
  title: 'Selecting an Auto',
  description: 'Offer several simulated autonomous routines and keep an explicit fallback for an unset choice.',
  start: [
    'Who decides which auto starts?',
    'The dashboard lets a human choose a routine before the simulated match. Robot code owns the list of options and a default. Read the selection once on autonomous entry so changing the dashboard during the run cannot silently switch routines.',
  ],
  diagram: [['Dashboard', 'Pick an option'], ['Auto entry', 'Read once'], ['Scheduler', 'Run the selected command']],
  examples: [{
    title: 'Publish a chooser with a quiet default',
    file: 'AutoMenu.java',
    context: 'This WPILib 2026 example uses SmartDashboard to publish a SendableChooser. Create one AutoMenu in RobotContainer and call its selected method from getAutonomousCommand. Both choices are simulation exercises.',
    code: `import edu.wpi.first.wpilibj.smartdashboard.SendableChooser;
import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;
import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.Commands;

public class AutoMenu {
  private final SendableChooser<Command> menu =
      new SendableChooser<>();

  public AutoMenu() {
    menu.setDefaultOption("Do nothing", Commands.none());
    menu.addOption("Report", Commands.print("Auto selected"));
    SmartDashboard.putData("Practice Auto", menu);
  }

  public Command selected() {
    Command chosen = menu.getSelected();
    return chosen == null ? Commands.none() : chosen;
  }
}`,
    explanation: 'Connect a compatible dashboard to simulation and display Practice Auto as a chooser. With no selection there should be no print. Select Report before the next autonomous start and look for one line.',
    steps: [
      'Publish the same chooser instance the container later reads. A second instance has its own state.',
      'Keep commands short and identifiable during testing. Only add a path after its start pose, reset policy and cancellation behavior have been checked.',
      'Keep the scheduled reference in Robot so teleopInit can cancel that specific routine. A do-nothing auto does not disable default commands. Gate manual controls to teleop.',
    ],
  }],
  issues: [['The label changes but the old auto runs', 'Check when the selection is read. A value stored in the constructor was captured before the driver made a choice.']],
  exercise: 'Start Report, then change the dashboard to Do nothing. What should appear during this run and during the next autonomous entry?',
  answer: 'Report prints once for the current entry. The new choice is read on the next entry so that run stays quiet.',
  docs: [['Choosing an autonomous program', 'dashboards/smartdashboard/choosing-an-autonomous-program-from-smartdashboard'], ['NetworkTables', 'networktables/publish-and-subscribe']],
}
