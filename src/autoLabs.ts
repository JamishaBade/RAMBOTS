import type { Lesson } from './lessons'

export const pathplanner: Lesson = {
  id: 'pathplanner',
  title: 'PathPlanner Events',
  description: 'Make a path marker start a named command and verify the event in simulation.',
  start: [
    'How does a dot on a path become a robot action?',
    'PathPlanner stores paths and autonomous sequences as files. Its Java library turns the selected auto into a WPILib command. A named command connects a text label in those files to behavior built by your program. Start with a console message so the first test checks only the connection.',
  ],
  diagram: [['Path file', 'A marker named Pickup'], ['Registry', 'Find Pickup'], ['Scheduler', 'Print a message']],
  examples: [{
    title: 'Register before loading the auto',
    file: 'AutoEvents.java',
    context: 'This integration needs PathPlannerLib and an existing simulated drive with AutoBuilder configured. In the PathPlanner GUI create a path with a named command event called Pickup, place that path once in an auto named Demo and save in the practice project.',
    code: `import com.pathplanner.lib.auto.NamedCommands;
import com.pathplanner.lib.commands.PathPlannerAuto;
import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.Commands;

public class AutoEvents {
  static Command buildDemo() {
    NamedCommands.registerCommand("Pickup",
        Commands.print("Reached pickup"));
    return new PathPlannerAuto("Demo");
  }
}`,
    explanation: 'Call buildDemo once from RobotContainer after the drive is ready, before constructing other autos. Store the command and return it from getAutonomousCommand. In simulation the message should appear when the marker is reached.',
    steps: [
      'AutoBuilder needs the field pose, pose reset, measured robot-relative speeds, drive output, path controller, robot configuration, alliance flip choice and drive requirement. Check each in the drive simulation before adding events.',
      'Verify that the saved Demo.auto and its path appear in the practice deploy folder. The auto name passed to Java excludes its extension. Named command spelling and case must match.',
      'After the print test, replace the print with a fresh, bounded simulated intake command. It should require the intake. Avoid a marker that tries to take ownership of the drive from the path.',
    ],
  }],
  issues: [['The drive moves but the message never appears', 'Check the selected auto, marker action type and registration order. Restart the simulator after saving the auto so it reloads the files.']],
  exercise: 'Move the marker from halfway to the first quarter. Which observation should change and which comparison needs the same initial pose?',
  answer: 'The message should occur earlier along the same path. Reset the simulated starting pose and use the same motion constraints to compare timing. A quarter of the distance need not take a quarter of the time.',
  docs: [['Named commands', 'https://pathplanner.dev/pplib-named-commands.html'], ['Building an auto', 'https://pathplanner.dev/pplib-build-an-auto.html'], ['PathPlannerAuto Java API', 'https://pathplanner.dev/api/java/com/pathplanner/lib/commands/PathPlannerAuto.html']],
}

export const photon: Lesson = {
  id: 'photonvision',
  title: 'PhotonVision',
  description: 'Read new camera results once, find a specific AprilTag and avoid reusing a lost target.',
  start: [
    'Which tag did the camera actually see?',
    'One frame can contain several targets. The highest-ranked target can be a different tag from the one you want. Give the camera one reader, drain its unread frames once per loop and select by the numeric ID assigned to the desired tag.',
  ],
  diagram: [['Frames', 'Get unread results'], ['Latest frame', 'Match ID 7'], ['Observation', 'Yaw or empty']],
  examples: [{
    title: 'Choose a target from the newest frame',
    file: 'TagReader.java',
    context: 'Compile with PhotonLib 2026. Pass one PhotonCamera whose name matches the configured camera and select an AprilTag pipeline. The method returns a horizontal angle in degrees for display.',
    code: `import java.util.OptionalDouble;
import org.photonvision.PhotonCamera;

public class TagReader {
  static OptionalDouble yaw(PhotonCamera camera, int wanted) {
    var frames = camera.getAllUnreadResults();
    if (frames.isEmpty()) return OptionalDouble.empty();

    var newest = frames.get(frames.size() - 1);
    for (var target : newest.getTargets()) {
      if (target.getFiducialId() == wanted) {
        return OptionalDouble.of(target.getYaw());
      }
    }
    return OptionalDouble.empty();
  }
}`,
    explanation: 'If the latest frame contains tags 3 and 7, requesting 7 gives its yaw regardless of order. A later frame containing only tag 3 returns empty for 7. A yaw of zero remains a valid centered observation.',
    steps: [
      'The queue is consumed by the read. Have one subsystem share the resulting observation with other code so one command cannot accidentally empty another’s input.',
      'This display treats no new frame and no matching target alike. For tracking, distinguish them and retain the capture timestamp. Discard a cached target when it expires.',
      'For pose fusion, process accepted frames with their own timestamps. Discarding older frames is a choice made only for this latest-angle display. Check sign and camera mounting separately.',
    ],
  }],
  issues: [['The angle flashes blank on alternating loops', 'Compare camera frame rate with the robot loop. If the loop runs more often, some reads will have no new frame. Log frame age and whether the tag was present.']],
  exercise: 'The oldest frame sees tag 7 at 12°. The newest frame sees tag 5 at 4°. What should yaw(camera, 7) return?',
  answer: 'Empty. Returning 12° would hide a lost target. Returning 4° would use the wrong tag.',
  docs: [['PhotonLib target data', 'https://docs.photonvision.org/en/v2026.3.3/docs/programming/photonlib/getting-target-data.html'], ['Pose estimators', 'advanced-controls/state-space/state-space-pose-estimators']],
}

export const limelight: Lesson = {
  id: 'limelight',
  title: 'Limelight Targeting',
  description: 'Distinguish a centered target from a missing one and define what a camera angle actually describes.',
  start: [
    'Can an angle of zero mean two things?',
    'The camera can report a centered target or lack a valid target entirely. Check the validity flag before interpreting the horizontal offset. An offset is relative to a camera crosshair. A camera mounted at an angle can see zero even when the robot is facing elsewhere.',
  ],
  diagram: [['Camera', 'Select pipeline'], ['Validity', 'Target visible?'], ['Offset', 'Degrees from crosshair']],
  examples: [{
    title: 'Preserve zero as a real reading',
    file: 'CameraDisplay.java',
    context: 'In a practice WPILib project, add the matching official LimelightHelpers.java to frc.robot and save this class beside it. Pass the device name, for example "limelight". This is a dashboard display.',
    code: `package frc.robot;

import java.util.OptionalDouble;

public class CameraDisplay {
  public static OptionalDouble horizontal(String name) {
    if (!LimelightHelpers.getTV(name)) {
      return OptionalDouble.empty();
    }
    double degrees = LimelightHelpers.getTX(name);
    return OptionalDouble.of(degrees);
  }
}`,
    explanation: 'With a valid centered target the result contains 0. With no valid target the result is empty. A caller can display “No target” instead of leaving a previous number on screen.',
    steps: [
      'Use the device name as configured. Verify that the pipeline is appropriate for the object and check the camera preview before diagnosing robot math.',
      'getTV and getTX are separate reads and may span frames. They do not prove an observation is recent. For control, use a coherent timestamped observation and reject stale or unexpected targets.',
      'Log camera angle alongside a known target location. Check crosshair, lens orientation and mounting yaw before interpreting the measurement as a robot-relative turn.',
    ],
  }],
  issues: [['A disconnect still shows the last target', 'A NetworkTables value can outlive its publisher. Track new camera frames or a changing heartbeat and show a stale-data state when updates stop.']],
  exercise: 'Two reports both have tx = 0. One has tv false and one true. Write down the display text for each.',
  answer: 'Show No target for the first and 0° for the second, provided the frame is current. If freshness is unknown, make that explicit.',
  docs: [['Limelight Java library', 'https://docs.limelightvision.io/docs/docs-limelight/apis/limelight-lib'], ['NetworkTables', 'networktables/publish-and-subscribe']],
}
