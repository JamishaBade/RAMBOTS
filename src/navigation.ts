import type { Lesson } from './lessons'

export const differential: Lesson = {
  id: 'differential',
  title: 'Differential Drive',
  description: 'Translate forward speed and turning rate into left and right wheel speeds, then check the result in reverse.',
  start: [
    'How do two sides make the robot turn?',
    'A differential drivetrain steers by driving the two sides at different speeds. WPILib uses positive X forward, positive Y left and positive rotation counterclockwise when viewed from above. A standard differential drive cannot move directly sideways. Kinematics is the math that connects the motion of the chassis to the wheels.',
  ],
  diagram: [['Chassis', '1 m/s forward'], ['Turn left', '1 rad/s'], ['Left side', '0.7 m/s'], ['Right side', '1.3 m/s']],
  examples: [
    {
      title: 'Compute the wheel targets',
      file: 'DriveMath.java',
      context: 'Use edu.wpi.first.math.kinematics.DifferentialDriveKinematics and ChassisSpeeds. Here 0.60 m is the distance between the left and right wheel lines.',
      code: `var drive = new DifferentialDriveKinematics(0.60);
var request = new ChassisSpeeds(1.0, 0.0, 1.0);
var wheels = drive.toWheelSpeeds(request);
System.out.println(wheels.leftMetersPerSecond);
System.out.println(wheels.rightMetersPerSecond);`,
      explanation: 'Each side is 0.30 m from the center. A turn at 1 rad/s contributes 0.30 m/s on each side with opposite signs. The inside wheel gets 0.70 and the outside wheel gets 1.30.',
      steps: [
        'ChassisSpeeds takes forward m/s, leftward m/s and angular rad/s. Leave the sideways component at zero for this drive.',
        'Set rotation to zero and both targets should be 1.0. Set forward to zero with positive rotation and the targets should have opposite signs.',
        'These outputs have physical units. A velocity control loop or model must turn each target into a request appropriate for its controller.',
      ],
    },
    {
      title: 'Keep the turn when a side reaches its limit',
      file: 'DriveMath.java',
      context: 'Continue in the same method. Suppose the modeled maximum speed is 1 m/s. Scale the pair together and convert it back to chassis motion.',
      code: `wheels.desaturate(1.0);
var limited = drive.toChassisSpeeds(wheels);
System.out.println(limited.vxMetersPerSecond);
System.out.println(limited.omegaRadiansPerSecond);`,
      explanation: 'The faster side was 1.30. Both speeds are divided by 1.30, so forward speed and turn rate both become about 0.769 in their respective units. The path curvature stays the same.',
      steps: [
        'Clamping each wheel separately would change their ratio. Desaturation scales both when one exceeds the limit.',
        'For chassis speed, average the two wheel speeds. For rotation, divide right minus left by track width.',
        'Converting planned wheel speeds back gives the planned motion. Use measured wheel speeds to estimate what happened on a real drive.',
      ],
    },
  ],
  issues: [
    ['A request to drive straight produces a turn', 'First compare the left and right targets. If equal, compare the signs and scaling of the measured wheel rates.'],
    ['The rotation estimate is off by a large factor', 'Check radians versus degrees and meters versus inches. Use track width, the side-to-side distance, in this calculation.'],
  ],
  exercise: 'For the same track width, what wheel targets turn in place at 2 rad/s counterclockwise?',
  answer: 'The center speed is zero. The sides differ from the center by 2 × 0.30 = 0.60 m/s. Left is −0.60 and right is +0.60.',
  docs: [['Differential drive kinematics', 'kinematics-and-odometry/differential-drive-kinematics']],
}

export const swerve: Lesson = {
  id: 'swerve',
  title: 'Swerve Drive',
  description: 'Understand why each wheel needs a speed and an angle, and how field-relative driving changes the request.',
  start: [
    'Why does swerve need module locations?',
    'A swerve module drives a wheel and steers it independently. For straight translation every module can point the same way. When the robot turns, each wheel follows a different tangent around the center. WPILib needs each wheel’s position relative to the center to combine translation and rotation.',
  ],
  diagram: [['Driver', 'Field velocity'], ['Heading', 'Convert to robot axes'], ['Kinematics', 'Four speed-angle pairs']],
  examples: [
    {
      title: 'Define the module order',
      file: 'SwerveMath.java',
      context: 'In a desktop calculation, import Translation2d and Rotation2d from edu.wpi.first.math.geometry and SwerveDriveKinematics and ChassisSpeeds from edu.wpi.first.math.kinematics.',
      code: `var drive = new SwerveDriveKinematics(
    new Translation2d( 0.3,  0.3),
    new Translation2d( 0.3, -0.3),
    new Translation2d(-0.3,  0.3),
    new Translation2d(-0.3, -0.3));
var states = drive.toSwerveModuleStates(
    new ChassisSpeeds(1.0, 0.0, 0.0));`,
      explanation: 'The order here is front left, front right, rear left, rear right. The returned array follows that same order. A forward request gives every module a target of 1 m/s at zero degrees.',
      steps: [
        'The first coordinate is forward distance from the center. The second is distance to the left. Negative values mean behind or right.',
        'A state pairs wheel speed with steering angle. A module position instead pairs distance traveled with steering angle. Odometry needs positions.',
        'Try pure rotation with zero translation. All corners of this square have the same radius and speed magnitude, but their steering directions differ.',
      ],
    },
    {
      title: 'Translate a field direction',
      file: 'SwerveMath.java',
      context: 'Continue in the same method. The robot faces 90 degrees left of field X. The driver requests motion along positive field X.',
      code: `var heading = Rotation2d.fromDegrees(90);
var relative = ChassisSpeeds.fromFieldRelativeSpeeds(
    1.0, 0.0, 0.0, heading);
var targets = drive.toSwerveModuleStates(relative);
System.out.println(targets[0].angle.getDegrees());`,
      explanation: 'The robot must move to its own right to follow positive field X. The robot-relative velocity is approximately (0, −1) m/s, so the first module target is about −90 degrees.',
      steps: [
        'Define field axes once and use a heading with the same direction convention. Convert the request to robot coordinates once.',
        'The kinematics calculation returns possible targets. Real module code also needs calibrated absolute offsets, steering control and drive speed control.',
        'A wheel can point 180 degrees away and reverse its drive speed to produce equivalent motion. Keep the angle and signed speed together when interpreting optimized states.',
      ],
    },
  ],
  issues: [
    ['A different corner moves than expected', 'Check module order across kinematics, hardware mapping and odometry. Use the same order for every array.'],
    ['Field-relative motion rotates with the robot', 'Compare the heading at 0 and 90 degrees. Look for a reversed gyro sign, stale value or duplicate field conversion.'],
  ],
  exercise: 'The robot faces 180 degrees from field X. Which robot-relative direction produces forward field X motion?',
  answer: 'The robot must move backward in its own frame. The requested robot-relative X speed is −1 m/s and Y is approximately zero.',
  docs: [['Swerve drive kinematics', 'kinematics-and-odometry/swerve-drive-kinematics']],
}

export const odometry: Lesson = {
  id: 'odometry',
  title: 'Pose & Odometry',
  description: 'Estimate position from a gyro and wheel distances and learn why resets must use current readings.',
  start: [
    'How can a robot remember where it is?',
    'A pose contains a location and an orientation. Odometry starts with a known pose, then accumulates small changes measured by wheel encoders and a gyro. Because wheel slip and sensor errors accumulate too, the resulting field position is an estimate.',
  ],
  diagram: [['Start', '(2, 1) m'], ['Travel', '0.5 m forward'], ['Heading', '0 degrees'], ['Pose', '(2.5, 1) m']],
  examples: [
    {
      title: 'Start with consistent measurements',
      file: 'PoseDemo.java',
      context: 'Import Pose2d and Rotation2d from edu.wpi.first.math.geometry and DifferentialDriveOdometry from edu.wpi.first.math.kinematics. Use a method with these simulated readings.',
      code: `var yaw = Rotation2d.fromDegrees(0);
var start = new Pose2d(2.0, 1.0, yaw);
var odometry = new DifferentialDriveOdometry(
    yaw, 3.0, 3.0, start);
var pose = odometry.update(yaw, 3.5, 3.5);
System.out.println(pose.getX());`,
      explanation: 'Both encoders started at 3.0 m. They increased by 0.5 m. With zero heading, the motion is along positive field X, so the result is 2.5 m.',
      steps: [
        'Supply the current gyro angle and current accumulated distances at initialization. They form the baseline.',
        'For each new sample, pass total distances in meters, not velocities or distances since the previous call. WPILib computes the difference.',
        'Keep the odometry instance and call update regularly. Creating a new instance on every cycle loses the previous estimate.',
      ],
    },
    {
      title: 'Reset the field pose',
      file: 'PoseDemo.java',
      context: 'Continue with the same object and unchanged readings. Reassign the current location to the origin facing positive field Y.',
      code: `odometry.resetPosition(yaw, 3.5, 3.5,
    new Pose2d(0, 0, Rotation2d.fromDegrees(90)));
var moved = odometry.update(yaw, 4.0, 4.0);
System.out.println(moved.getY());`,
      explanation: 'The reset establishes a heading offset between the gyro and field. The next half-meter of forward motion now increases Y by 0.5 m even though the raw gyro still reads zero.',
      steps: [
        'Reset when you have a trusted starting pose. Pair it with sensor readings from that same instant.',
        'If you also zero the encoders, supply their new values to resetPosition. Mixing previous totals and fresh zeroes creates a false jump.',
        'A pose estimator can add external observations, such as camera poses, to correct accumulated drift. The next navigation lessons use the same coordinates.',
      ],
    },
  ],
  issues: [
    ['The position jumps immediately after reset', 'Compare the encoder values passed to resetPosition with the first update. They should agree if the robot has not moved.'],
    ['The estimate is reasonable at first but drifts', 'Check distance scaling, slip and gyro drift. Compare with a known field location after moving, before adding more control logic.'],
  ],
  exercise: 'With a field heading of 90 degrees and no rotation, how should a meter of backward travel change the pose?',
  answer: 'Y should decrease by one meter. X should remain roughly constant. A change in X suggests a heading or frame mismatch.',
  docs: [['Differential drive odometry', 'kinematics-and-odometry/differential-drive-odometry'], ['Pose estimators', 'advanced-controls/state-space/state-space-pose-estimators']],
}

export const paths: Lesson = {
  id: 'paths',
  title: 'Trajectory Planning',
  description: 'Build a small timed path, sample its states and understand what a path follower needs.',
  start: [
    'How is a trajectory different from a drawing?',
    'A path describes the shape of the route. A trajectory adds time, speed and acceleration. A follower compares the desired state for the current time with the estimated robot pose and computes a correction. Generating or sampling a trajectory alone cannot move a robot.',
  ],
  diagram: [['Waypoints', 'Where to go'], ['Constraints', 'How fast to travel'], ['Sample', 'Desired state now'], ['Follower', 'Compare with pose']],
  examples: [
    {
      title: 'Generate a straight route',
      file: 'PathDemo.java',
      context: 'Import java.util.List, Pose2d and Rotation2d from edu.wpi.first.math.geometry, and TrajectoryConfig and TrajectoryGenerator from edu.wpi.first.math.trajectory.',
      code: `var limits = new TrajectoryConfig(1.0, 1.0);
var path = TrajectoryGenerator.generateTrajectory(
    new Pose2d(0, 0, new Rotation2d()),
    List.of(),
    new Pose2d(2, 0, new Rotation2d()),
    limits);
System.out.println(path.getTotalTimeSeconds());`,
      explanation: 'This two-meter route starts and ends at rest. The limits are 1 m/s and 1 m/s². It should take about three seconds, including acceleration and braking.',
      steps: [
        'Both endpoint headings point along positive X. The empty list means there are no extra interior waypoints.',
        'One second of acceleration covers 0.5 m. One second at full speed covers 1 m. A final second of braking covers the remaining 0.5 m.',
        'Generate the trajectory once during setup. Recomputing it on every iteration would waste time and complicate timing.',
      ],
    },
    {
      title: 'Measure tracking error at halfway',
      file: 'PathDemo.java',
      context: 'Continue in the same method. Suppose odometry reports 0.85 m along the route at the midpoint in time.',
      code: `var desired = path.sample(path.getTotalTimeSeconds() / 2.0);
double actualX = 0.85;
double errorX = desired.poseMeters.getX() - actualX;
System.out.println(errorX);`,
      explanation: 'This symmetric example aims for X near 1.0 m, so the model is about 0.15 m behind. A real follower also accounts for heading, lateral error, drive limits and the coordinate frame.',
      steps: [
        'When a command starts, record its start time. Sample the trajectory using elapsed seconds since that start.',
        'Check that the first trajectory pose matches the estimator’s starting frame. A large mismatch at time zero is an initialization problem.',
        'Record desired and measured poses together. The clock reaching the end of the trajectory does not prove the robot reached the target.',
      ],
    },
  ],
  issues: [
    ['The robot appears far behind at time zero', 'Check that elapsed time starts at zero for this run. Verify common units, start poses and field origin.'],
    ['The route looks right but speed is unrealistic', 'Review the configured velocity and acceleration limits. A drivetrain can need additional constraints for wheel speed, voltage and curvature.'],
  ],
  exercise: 'Sample at time zero and at the total duration. Which positions and speeds should you get?',
  answer: 'X starts at zero and finishes near two meters. Both endpoint speeds are zero with the default configuration. Y and heading remain near zero.',
  docs: [['Generate trajectories', 'advanced-controls/trajectories/trajectory-generation'], ['Transform a trajectory', 'advanced-controls/trajectories/transforming-trajectories']],
}

export const vision: Lesson = {
  id: 'vision',
  title: 'Vision & AprilTags',
  description: 'Follow a camera observation from a known tag to a robot pose, then decide whether that observation is usable.',
  start: [
    'How can a camera tell where the robot is?',
    'An AprilTag is a printed marker with an ID. A field layout tells you the tag’s known pose. A calibrated camera can estimate a transformation from the camera to that tag. Combine it with the camera’s mounting offset to estimate the robot pose. Actual detection runs in a vision pipeline. This lesson starts with its output.',
  ],
  diagram: [['Field map', 'Known tag pose'], ['Detection', 'Camera to tag'], ['Mount', 'Robot to camera'], ['Result', 'Field to robot']],
  examples: [
    {
      title: 'Account for the camera mount',
      file: 'VisionMath.java',
      context: 'Use Pose2d, Rotation2d, Translation2d and Transform2d from edu.wpi.first.math.geometry. This deliberately flat example uses aligned axes and no rotation so the arithmetic is visible.',
      code: `var zero = new Rotation2d();
var tag = new Pose2d(5.0, 1.0, zero);
var cameraToTag = new Transform2d(new Translation2d(2, 0), zero);
var robotToCamera = new Transform2d(new Translation2d(0.3, 0), zero);
var robot = tag.transformBy(cameraToTag.inverse())
    .transformBy(robotToCamera.inverse());
System.out.println(robot.getX());`,
      explanation: 'The tag is at X = 5.0. The camera is two meters behind it at 3.0. The camera sits 0.3 m ahead of the robot center, so the center is at X = 2.7.',
      steps: [
        'Name each transform by its direction. Starting from the tag, you need tag-to-camera, so invert the camera-to-tag observation.',
        'Invert the mount transform next to get from the camera to the robot center. Offsets rotate with the robot.',
        'Real cameras have height, pitch and other rotations. Use a calibrated 3D pipeline and the correct season’s tag layout. A pipeline that already reports the robot pose has already applied the mount.',
      ],
    },
    {
      title: 'Check freshness before combining estimates',
      file: 'VisionMath.java',
      context: 'Use this model with timestamps in seconds from the same clock. The thresholds illustrate a test policy for a slow simulation. They are not universal limits.',
      code: `public static boolean accept(double now, double captured,
    boolean knownTag, double disagreementMeters) {
  double age = now - captured;
  return knownTag && age >= 0 && age < 0.25
      && disagreementMeters >= 0 && disagreementMeters < 0.5;
}`,
      explanation: 'Compare the observation with the estimate at capture time. If accepted, a compatible WPILib pose estimator can use the vision pose and capture timestamp. The camera image may be older than the loop receiving it.',
      steps: [
        'Check that the ID exists and that the pose is expressed in the same field frame as odometry. Detection quality and distance also affect confidence.',
        'At 2 m/s, a 100 ms delay represents 0.20 m of travel. Comparing an old camera pose with the current robot pose can make good data look inconsistent.',
        'Process a frame once. Record the timestamp, quality and reason for rejecting an observation so the team can review its thresholds.',
      ],
    },
  ],
  issues: [
    ['The estimated center circles when the robot turns in place', 'Check the direction and units of the camera mounting transform. Verify that the mount offset is applied exactly once.'],
    ['Every frame looks too old', 'Compare timestamp units and clock origins. Milliseconds and seconds differ by a factor of one thousand.'],
  ],
  exercise: 'A frame was captured at 9.90 s. Now it is 10.00 s. Its tag is known and disagreement is 0.30 m. Does the example filter accept it?',
  answer: 'Yes. The age is about 0.10 s and the disagreement is below 0.5 m. At 10.20 s the same frame is too old under this policy.',
  docs: [['What are AprilTags?', 'vision-processing/apriltag/apriltag-intro'], ['Pose estimators', 'advanced-controls/state-space/state-space-pose-estimators']],
}
