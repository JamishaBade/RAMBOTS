import type { Lesson } from './lessons'

export const teleop: Lesson = {
  id: 'teleop-drive',
  title: 'Arcade Steering',
  description: 'Mix forward and turn inputs into proportional wheel requests and test extreme joystick positions.',
  start: [
    'Why does full forward leave no room to turn?',
    'A driver usually thinks in forward and turn. Each wheel sees the combination. In this arcade model positive turn means counterclockwise. The left side slows down and the right speeds up. A mixed request can exceed the normalized range of −1 to +1.',
  ],
  diagram: [['Inputs', '0.8 forward, 0.6 left'], ['Mix', '0.2 and 1.4'], ['Normalize', '0.143 and 1']],
  examples: [{
    title: 'Keep the intended curve',
    file: 'Arcade.java',
    context: 'Run `java Arcade.java` with signed normalized inputs after deadband and direction correction. This is a simple mixer with its own behavior, independent of WPILib’s built-in drive helpers.',
    code: `public class Arcade {
  record Sides(double left, double right) {}

  static Sides mix(double forward, double turn) {
    double left = forward - turn;
    double right = forward + turn;
    double peak = Math.max(Math.abs(left), Math.abs(right));
    double scale = Math.max(1, peak);
    return new Sides(left / scale, right / scale);
  }

  public static void main(String[] args) {
    System.out.println(mix(0.8, 0.6));
  }
}`,
    explanation: 'A Java record groups named values together. Access the results with left() and right(). Both sides divide by 1.4 so the right becomes 1 and the left is about 0.143.',
    steps: [
      'Test pure forward, pure turn and zero first. Decide which joystick axes need a sign change at the input boundary.',
      'The lower bound of one on scale preserves small inputs. Without it, even tiny movements could become full requests.',
      'Log both mixed targets before motor inversion. Distinguish a reversed joystick convention from a reversed controller or encoder convention.',
    ],
  }],
  issues: [['The robot model turns more sharply at low speed', 'Compare ratios before and after limiting. Clamping sides separately loses the requested ratio once only one side saturates.']],
  exercise: 'Predict mix(0, −0.4) and mix(−1, 1). Which pair turns in place?',
  answer: 'The first returns +0.4 and −0.4, a clockwise turn in place. The second returns −1 and 0 after scaling, a pivot around the right wheel.',
  docs: [['Differential drive', 'kinematics-and-odometry/differential-drive-kinematics'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}

export const offsets: Lesson = {
  id: 'swerve-offsets',
  title: 'Module Calibration',
  description: 'Check all four recorded steering angles and identify swapped offsets before testing motion.',
  start: [
    'How can all four wheels look forward and still disagree?',
    'Each swerve corner has its own absolute reference. A list of offsets is only meaningful if its order matches the physical modules, sensor identifiers and kinematics. Use a table with one row per corner and record a known forward pose and a second known pose.',
  ],
  diagram: [['Corner', 'Front left'], ['Raw angle', '355°'], ['Forward offset', '5°'], ['Reported', '−10°']],
  examples: [{
    title: 'Run an alignment check',
    file: 'ModuleAudit.java',
    context: 'Run `java ModuleAudit.java` on this fictional forward snapshot. Both arrays use the order front left, front right, rear left, rear right. All entries use degrees.',
    code: `public class ModuleAudit {
  public static void main(String[] args) {
    String[] corner = {"FL", "FR", "RL", "RR"};
    double[] raw = {355, 70, 110, 270};
    double[] zero = {5, 70, 110, 270};
    for (int index = 0; index < corner.length; index++) {
      double error = raw[index] - zero[index];
      error -= 360 * Math.floor((error + 180) / 360);
      System.out.println(corner[index] + " " + error);
    }
  }
}`,
    explanation: 'Front left reports −10° and all other corners report zero. The first discrepancy might come from an incorrect offset, a mismatched corner or a wheel that was never aligned. One snapshot cannot distinguish them.',
    steps: [
      'Label the steering encoder separately from the drive encoder. One measures angle and the other measures wheel travel.',
      'Compare the printed corner to the known test fixture. A changed reading on another row points to mapping. A reading that changes backward points to sign.',
      'Validate a second snapshot with all corners rotated +90° from the reference. Reusing the same offset should give +90° on every correctly mapped module.',
    ],
  }],
  issues: [['All four angles differ by a quarter turn', 'Check which edge was defined as the robot front, whether a sensor reports rotations or degrees and whether calibration happens twice.']],
  exercise: 'Swap the second and third zero values. Which corners disagree now and by how much?',
  answer: 'Front right becomes −40° and rear left becomes +40°. Front left retains the original −10° discrepancy.',
  docs: [['Swerve kinematics', 'kinematics-and-odometry/swerve-drive-kinematics'], ['Gyros', 'hardware-apis/sensors/gyros-software']],
}

export const moduleControl: Lesson = {
  id: 'module-control',
  title: 'Swerve Optimization',
  description: 'Choose a shorter steering motion and reduce drive demand while a wheel is still turning.',
  start: [
    'Can a wheel point backward and still move forward?',
    'The same velocity vector can be produced by adding 180° to the steering target and reversing the wheel speed. WPILib can choose the representation that requires less steering. Cosine scaling then projects the desired motion onto the wheel’s current direction.',
  ],
  diagram: [['Wanted', '2 m/s at 170°'], ['Optimize', '−2 m/s at −10°'], ['Scale', 'About −1.97 m/s']],
  examples: [{
    title: 'Inspect a single module',
    file: 'ModuleTarget.java',
    context: 'Use this file in a WPILib 2026 Java project. Call `ModuleTarget.calculate()` in a desktop test. A fresh state keeps the original request available for comparison.',
    code: `import edu.wpi.first.math.geometry.Rotation2d;
import edu.wpi.first.math.kinematics.SwerveModuleState;

public class ModuleTarget {
  static SwerveModuleState calculate() {
    Rotation2d current = Rotation2d.fromDegrees(0);
    var next = new SwerveModuleState(
        2.0, Rotation2d.fromDegrees(170));
    next.optimize(current);
    next.cosineScale(current);
    return next;
  }
}`,
    explanation: 'The wheel needs to turn about −10° and drive in reverse. The pending error is 10° in magnitude. Multiplying −2 by cos(10°) leaves about −1.970 m/s.',
    steps: [
      'Read a measured steering angle in the same reference as the requested state. A stale target from last cycle is a poor substitute.',
      'Both methods modify the state. Build it again from the original request on each cycle. Repeated scaling of a stored result would compound the reduction.',
      'The returned angle is a steering target. The speed is a drive target. Keep those control loops distinct and use measured positions for odometry.',
    ],
  }],
  issues: [['The optimized angle changes but speed never reverses', 'Inspect the signed speed before and after optimize. Taking an absolute value downstream undoes the equivalence.']],
  exercise: 'If the requested angle is 60° with a current angle of zero and speed 2 m/s, how does the output change?',
  answer: 'The angle stays at 60°. Cosine scaling halves the speed to 1 m/s because the wheel is still facing zero.',
  docs: [['Swerve kinematics', 'kinematics-and-odometry/swerve-drive-kinematics'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}
