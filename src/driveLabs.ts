import type { Lesson } from './lessons'

export const teleop: Lesson = {
  id: 'teleop-drive',
  title: 'Arcade Steering',
  description: 'Use one joystick to control both forward speed and turning.',
  start: [
    'What if the driver pushes all the way forward and turns left?',
    'To turn left, the right wheels need to go faster than the left wheels. But full forward already asks both sides for the maximum. Scale both requests down together so the robot can still turn.',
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
  description: 'Match each steering reading to the correct corner of the robot.',
  start: [
    'Why do four straight wheels report different angles?',
    'Each sensor has its own zero. Record what it reads when its wheel faces forward. This correction belongs to that specific corner. Swap two corrections and the software can think straight wheels are pointing sideways.',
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
  description: 'Make a swerve wheel reach the requested direction with less steering.',
  start: [
    'Can a wheel point backward and still move the robot forward?',
    'Imagine a wheel already facing backward. It can turn 180° and drive forward, or stay where it is and roll in reverse. Both move the robot the same way. The second option saves a half turn of steering.',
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
