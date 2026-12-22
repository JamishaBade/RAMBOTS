import type { Lesson } from './lessons'

export const limits: Lesson = {
  id: 'limits',
  title: 'Limits & Homing',
  description: 'Establish a reference point and reject simulated movement farther past an endpoint.',
  start: [
    'What does zero mean after a restart?',
    'A relative encoder gives a count, but it may have no idea where the mechanism is. Homing establishes a known reference. A limit switch reports contact at a location. A software limit compares a trusted position with the allowed range. Model them as separate pieces of evidence.',
  ],
  diagram: [['Start', 'Position unknown'], ['Reference', 'Confirm lower mark'], ['Ready', 'Check travel limits']],
  examples: [{
    title: 'Decide which requests pass',
    file: 'Travel.java',
    context: 'Run `java Travel.java`. Positive requests go up. This simulation assumes homing has been confirmed elsewhere and its sensor flags are valid. It never drives toward a stop.',
    code: `public class Travel {
  static double allow(boolean homed, boolean lower,
                      boolean upper, double request) {
    if (!homed || (lower && upper)) return 0;
    if (lower && request < 0) return 0;
    if (upper && request > 0) return 0;
    return request;
  }

  public static void main(String[] args) {
    System.out.println(allow(true, true, false, -0.2));
    System.out.println(allow(true, true, false, 0.2));
  }
}`,
    explanation: 'The first line prints 0.0. The second prints 0.2 because it points away from the lower endpoint. A request of zero in these lessons is a software result. It cannot guarantee that a physical load is supported.',
    steps: [
      'In a homing simulation, start unreferenced. Feed a confirmed lower mark, store its encoder reading as the offset and set homed true. Subtract the offset from subsequent readings.',
      'Model a deadline and a failed-reference state. If the reference never appears, keep the position untrusted and report the fault.',
      'Test both directions at both ends, both switches at once and a restart. A physical design also needs independent protections reviewed by the team.',
    ],
  }],
  issues: [['Every request is blocked after reset', 'Print the reference state and both logical switch values. In this example an unknown reference blocks even an otherwise allowed direction.']],
  exercise: 'If both switches read true, should a negative request be accepted? What could you record to diagnose it?',
  answer: 'The simulated range cannot touch both ends at once. Return zero and log both raw inputs, their interpretation, reference status and time.',
  docs: [['Limit switches', 'hardware-apis/sensors/limit-switch'], ['Encoder units', 'hardware-apis/sensors/encoders-software']],
}

export const jam: Lesson = {
  id: 'jam',
  title: 'Intake Jams',
  description: 'Recognize sustained high load and low motion while ignoring a brief startup spike.',
  start: [
    'Why does starting look like a jam?',
    'A roller can draw current while accelerating from rest. A jam detector combines evidence over time. Here we require a collection request, high measured current and very little measured motion for three consecutive valid samples. All thresholds are fictional test data.',
  ],
  diagram: [['Collect', 'Request present'], ['Evidence', 'High load + slow'], ['Decision', 'Three in a row']],
  examples: [{
    title: 'Count consecutive samples',
    file: 'JamWatch.java',
    context: 'Run `java JamWatch.java`. Each call stands for one equally spaced sample. Speeds are in turns per second. The detector reports a condition and leaves recovery to the caller.',
    code: `public class JamWatch {
  private int streak;

  boolean update(boolean collecting, double amps, double speed) {
    boolean stuck = collecting && amps > 20
        && Math.abs(speed) < 0.5;
    streak = stuck ? Math.min(3, streak + 1) : 0;
    return streak == 3;
  }

  public static void main(String[] args) {
    JamWatch watch = new JamWatch();
    for (double speed : new double[]{0, 4, 0, 0, 0}) {
      System.out.println(watch.update(true, 25, speed));
    }
  }
}`,
    explanation: 'The single moving sample resets the count. Only the final sample returns true. This is a detector, so the next good reading can clear it. A separate latched fault can stop repeated restarts.',
    steps: [
      'Start by printing the three input conditions separately so you can see which one prevented detection.',
      'Use magnitude for speed. A rapidly reversing roller is moving even though its sign is negative.',
      'Repeated stale sensor frames do not add evidence. Validate freshness first. With irregular sampling use elapsed time from the first qualifying reading and reset after data gaps.',
    ],
  }],
  issues: [['The detector fires earlier on one laptop', 'Check how often the test calls update and whether the readings are genuinely new. Counting calls guarantees a sample count only.']],
  exercise: 'Replace the middle zero of the final three slow samples with −2. What changes? How much time separates the first and third samples at 20 ms intervals?',
  answer: 'The reverse sample resets the streak so no jam is reported. Three evenly spaced samples span two intervals, or 40 ms from first to third.',
  docs: [['Unit testing', 'wpilib-tools/robot-simulation/unit-testing'], ['Data logs', 'telemetry/datalog']],
}

export const elevator: Lesson = {
  id: 'elevator',
  title: 'Elevator Position',
  description: 'Translate a drum encoder into height and constrain a requested pose in a simulated lift.',
  start: [
    'How many centimeters does one motor revolution lift?',
    'Sketch the transmission from motor to drum to carriage. This model has ten motor turns per drum turn and a cable that moves the carriage directly. Each drum turn winds one circumference. Different rigging or stacked layers of cable change that relationship.',
  ],
  diagram: [['Encoder', '25 turns above zero'], ['Drum', '2.5 turns'], ['Height', '0.314 m']],
  examples: [{
    title: 'Separate the reference from the goal',
    file: 'ElevatorMath.java',
    context: 'Run `java ElevatorMath.java`. Assume a confirmed home at motor reading 12, drum radius 0.02 m and a modeled usable interval from 0 to 0.8 m.',
    code: `public class ElevatorMath {
  static double height(double turns, double home) {
    double drumTurns = (turns - home) / 10.0;
    return drumTurns * 2 * Math.PI * 0.02;
  }

  static double goal(double requestedMeters) {
    return Math.max(0, Math.min(0.8, requestedMeters));
  }

  public static void main(String[] args) {
    double measured = height(37, 12);
    System.out.println(measured);
    System.out.println(goal(1.1) - measured);
  }
}`,
    explanation: 'The carriage is about 0.314 m above the reference. The bounded goal is 0.8 m, leaving about +0.486 m of error. That distance still needs a motion profile and control model.',
    steps: [
      'Subtract the initial encoder reading before converting. At the exact home reading the result should be zero even if the raw starting count changes.',
      'Limit the requested goal. Preserve the actual measurement for diagnostics, including out-of-range values. Treat invalid or unreferenced measurements as faults.',
      'Use the last profile setpoint to advance a smooth reference. Compare that setpoint with measured height. On completion distinguish maintaining a position from simply ending a command.',
    ],
  }],
  issues: [['Height doubles across the range', 'Trace one drum rotation on paper. Verify diameter versus radius, cable routing and whether the encoder has already been scaled.']],
  exercise: 'Compute height at 22 turns and compare goals of −0.1 m and 0.4 m.',
  answer: 'One drum turn is about 0.126 m. The goals become 0 and 0.4 m, producing errors of about −0.126 and +0.274 m.',
  docs: [['Motion profiles', 'advanced-controls/controllers/trapezoidal-profiles'], ['Feedforward', 'advanced-controls/controllers/feedforward']],
}

export const arm: Lesson = {
  id: 'arm',
  title: 'Arm Feedforward',
  description: 'Use the arm angle to predict how much gravity compensation a model needs.',
  start: [
    'Why does an arm need more support near horizontal?',
    'Think about the horizontal distance from the pivot to the center of mass. That distance is largest when the arm is level. It becomes zero directly above the pivot. For an angle measured up from horizontal, the gravity term follows cosine.',
  ],
  diagram: [['Angle', '60° above level'], ['Cosine', '0.5'], ['Model', 'Half the level term']],
  examples: [{
    title: 'Check the reference before tuning',
    file: 'ArmGravity.java',
    context: 'Run `java ArmGravity.java`. This is only the static gravity term. The coefficient 1.2 V is a made-up value for the model.',
    code: `public class ArmGravity {
  static double gravity(double degrees) {
    double radians = Math.toRadians(degrees);
    return 1.2 * Math.cos(radians);
  }

  public static void main(String[] args) {
    for (double angle : new double[]{0, 60, 90, 180}) {
      System.out.println(gravity(angle));
    }
  }
}`,
    explanation: 'Expect 1.2, 0.6, approximately zero and −1.2. The tiny residual at 90° comes from floating-point arithmetic. Past vertical the modeled gravity torque changes direction.',
    steps: [
      'Define positive motion, then locate zero on a sketch. Convert an encoder that reads zero at vertical to the model’s horizontal reference.',
      'Math.cos takes radians. WPILib ArmFeedforward also expects an angle in radians with zero at horizontal.',
      'In a moving model add velocity, acceleration and friction terms as appropriate. Check pose-dependent errors separately from speed-dependent errors. A joint may have a limited range, so avoid wrapping through a forbidden angle.',
    ],
  }],
  issues: [['The correction is strongest at vertical', 'Confirm the zero reference using three known poses. If the sensor measures from vertical, convert its reference and direction before adjusting gains.']],
  exercise: 'A sensor reads 0° straight up and +90° pointing left. With right horizontal at 0° and counterclockwise positive, what is the model angle at sensor −30°?',
  answer: 'Add 90° to the sensor reading. The model angle is 60° and the gravity term is about 0.6 V.',
  docs: [['Feedforward', 'advanced-controls/controllers/feedforward'], ['Motion profiles', 'advanced-controls/controllers/trapezoidal-profiles']],
}

export const flywheel: Lesson = {
  id: 'flywheel',
  title: 'Flywheel Readiness',
  description: 'Require a stable speed for a measured time before declaring a simulated shooter ready.',
  start: [
    'Why did one good speed sample trigger a bad shot?',
    'A wheel can cross the target briefly as it accelerates. A dwell time requires the measured speed to stay close to the target. A fresh sample outside the tolerance starts the wait over. For this exercise the target stays fixed and timestamps increase in milliseconds.',
  ],
  diagram: [['Speed', 'Within ±2 turns/s'], ['Dwell', '100 ms continuously'], ['Result', 'Ready']],
  examples: [{
    title: 'Measure uninterrupted time',
    file: 'ReadyCheck.java',
    context: 'Run `java ReadyCheck.java`. The test target is 50 turns/s. The input stream is assumed fresh and regularly sampled.',
    code: `public class ReadyCheck {
  private long since = -1;

  boolean update(long nowMs, double speed) {
    if (!Double.isFinite(speed) || Math.abs(50 - speed) > 2) {
      since = -1;
      return false;
    }
    if (since < 0) since = nowMs;
    return nowMs - since >= 100;
  }

  public static void main(String[] args) {
    ReadyCheck check = new ReadyCheck();
    double[] speeds = {49, 47, 48, 50, 51};
    for (int index = 0; index < speeds.length; index++) {
      System.out.println(check.update(index * 50, speeds[index]));
    }
  }
}`,
    explanation: 'At 50 ms, 47 is out of band. At 100 ms, 48 is right on the allowed boundary. At 200 ms the new run has lasted 100 ms and the last result is true.',
    steps: [
      'The −1 sentinel means there is no active window. A start time of zero is valid.',
      'Use one monotonic clock. For asynchronous data, reject stale readings and reset across gaps. Otherwise two widely separated samples may look like continuous evidence.',
      'Reset on a new goal or disable. Keep the ready signal separate from permission to feed. A driver request, piece presence and mechanism state may all be required.',
    ],
  }],
  issues: [['Ready never becomes true', 'Check for a new ReadyCheck every tick, milliseconds mixed with seconds or a goal that keeps moving. Print now, since and speed together.']],
  exercise: 'Change the final speed to 52.1. If the following readings every 50 ms are all 50, when is the next ready time?',
  answer: 'The sample at 200 ms resets the timer. A new window starts at 250 ms and reaches the threshold at 350 ms.',
  docs: [['PID control', 'advanced-controls/controllers/pidcontroller'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}

export const climber: Lesson = {
  id: 'climber',
  title: 'Climber Faults',
  description: 'Compare two simulated position sensors and remember a disagreement until a separate review.',
  start: [
    'Why remember a fault after the measurements agree again?',
    'Two sides of a mechanism can drift apart. A later matching measurement could mean recovery, a reset or a second fault. A latched fault preserves evidence until someone investigates. This is a diagnostic exercise using fictional data, with no load or motor control.',
  ],
  diagram: [['Compare', 'Two heights'], ['Detect', 'Invalid or too far apart'], ['Latch', 'Keep the warning']],
  examples: [{
    title: 'Keep the first bad observation',
    file: 'SkewMonitor.java',
    context: 'Run `java SkewMonitor.java`. Assume a common reference and meters on both sides. The threshold in this example is for the recorded test only.',
    code: `public class SkewMonitor {
  private String fault = "";

  String observe(double left, double right) {
    if (!fault.isEmpty()) return fault;
    if (!Double.isFinite(left) || !Double.isFinite(right)) {
      fault = "Missing height";
    } else if (Math.abs(left - right) > 0.03) {
      fault = "Sides disagree";
    }
    return fault;
  }

  public static void main(String[] args) {
    SkewMonitor monitor = new SkewMonitor();
    System.out.println(monitor.observe(0.20, 0.25));
    System.out.println(monitor.observe(0.25, 0.25));
  }
}`,
    explanation: 'Both lines say Sides disagree. The second sample is level, but the first fault remains visible. Restarting this program clears memory. A permanent record requires logging.',
    steps: [
      'Normalize direction and units before subtracting. Equal positive readings must mean equal height. Check that both samples refer to the same time.',
      'Reject invalid data explicitly. An ordinary greater-than comparison with NaN is false and would silently hide the problem.',
      'Write the first fault, both readings and their timestamps to a log. A physical climber needs separate engineering review, mechanical protection and team procedures. This monitor only classifies sample data.',
    ],
  }],
  issues: [['Both sensors agree while the model is wrong', 'A shared conversion or reference error can affect both equally. Compare each against an independent known height and check freshness.']],
  exercise: 'What prints if the first pair is NaN and 0.25, followed by two valid equal heights?',
  answer: 'Use `Double.NaN` to represent a missing sample. Both results say Missing height because the first observed fault wins.',
  docs: [['Data logs', 'telemetry/datalog'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}
