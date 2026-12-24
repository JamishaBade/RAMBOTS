import type { Lesson } from './lessons'

export const estimator: Lesson = {
  id: 'estimator',
  title: 'Pose Estimation',
  description: 'Use a camera picture to correct the robot’s position even if it arrives late.',
  start: [
    'How far can the robot move while a picture is being processed?',
    'At 2 m/s, the robot moves 0.2 m in 100 ms. The picture shows where it was then. A pose estimator keeps a short history so it can correct the earlier position and account for the motion since then.',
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
  description: 'Keep one part spinning while another waits for permission to feed a piece.',
  start: [
    'What if the wheel never gets up to speed?',
    'The wait can end because the wheel is ready or because time ran out. Check the speed again before feeding. If it’s still too slow, skip the feed. Make sure both parts stop when the routine ends or gets interrupted.',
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
  description: 'Let the team pick a starting routine on the dashboard.',
  start: [
    'What runs if nobody picks a routine?',
    'The robot program provides the options and picks a default. The dashboard shows the list. Read the choice once when autonomous begins so a later click doesn’t change a routine that’s already running.',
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
