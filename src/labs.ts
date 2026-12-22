export type Lab = {
  name: string
  title: string
  task: string
  stretch: string
  fields?: string
  method: string
  starter: string
  solution: string
  checks: [label: string, inputs: string, expected: number | boolean | string][]
}

export function labFile(lab: Lab, solved = false) {
  const name = lab.name + (solved ? 'Solution' : '')
  const body = solved ? lab.solution : lab.starter
  const checks = lab.checks.map(([label, inputs, expected]) =>
    `    check("${label}", lab.update(${inputs}), ${JSON.stringify(expected)});`
  ).join('\n')
  const code = `public class ${name} {
${lab.fields ? '  ' + lab.fields + '\n\n' : ''}  ${lab.method} {
    ${body.replaceAll('\n', '\n    ')}
  }

  public static void main(String[] args) {
    ${name} lab = new ${name}();
${checks}
    System.out.println(passed + " of " + total + " checks passed");
    if (passed != total) System.exit(1);
  }

  static int total;
  static int passed;

  static void check(String label, Object actual, Object expected) {
    total++;
    boolean ok = expected.equals(actual);
    if (expected instanceof Number goal && actual instanceof Number value) {
      ok = Math.abs(goal.doubleValue() - value.doubleValue()) < 0.000001;
    }
    if (ok) {
      passed++;
      System.out.println("PASS  " + label);
    } else {
      System.out.println("FAIL  " + label + "  expected " + expected + "  got " + actual);
    }
  }
}
`
  return { file: name + '.java', code }
}

export const wheelLab: Lab = {
  name: 'WheelLab',
  title: 'Build a wheel speed converter',
  task: 'Return wheel speed in meters per second from motor RPM, wheel diameter in meters and motor turns per wheel turn. Keep the sign for reverse motion. All test diameters and reductions are positive.',
  stretch: 'Add a test for 120 RPM, a 0.2 m wheel and a reduction of 2. Predict the result before running.',
  method: 'double update(double rpm, double diameter, double reduction)',
  starter: 'return 0;',
  solution: `double wheelRps = rpm / 60.0 / reduction;
return wheelRps * Math.PI * diameter;`,
  checks: [
    ['Stopped', '0, 0.10, 5', 0],
    ['One turn per second', '300, 0.10, 5', 0.314159265],
    ['Reverse', '-300, 0.10, 5', -0.314159265],
    ['Different wheel and ratio', '600, 0.15, 2', 2.35619449],
  ],
}

export const angleLab: Lab = {
  name: 'HeadingLab',
  title: 'Find the shortest turn',
  task: 'Given current and target headings in degrees, return the signed turn from current to target in the interval from −180° inclusive to +180° exclusive. Inputs may exceed one revolution. Positive means counterclockwise.',
  stretch: 'Write another case that crosses zero in the negative direction. Explain why the Java remainder operator alone behaves differently for negative inputs.',
  method: 'double update(double current, double target)',
  starter: 'return target - current;',
  solution: `double delta = target - current;
return delta - 360 * Math.floor((delta + 180) / 360);`,
  checks: [
    ['Aligned', '45, 45', 0],
    ['Short left turn', '359, 1', 2],
    ['Short right turn', '5, 350', -15],
    ['Half turn convention', '0, 180', -180],
    ['Accumulated rotations', '1080, -720', 0],
  ],
}

export const pickupLab: Lab = {
  name: 'PickupLab',
  title: 'Make a pickup remember a piece',
  task: 'Return true only while collection is requested and the intake is empty. Once a piece appears, remember it even if the sensor flickers. Clear the memory only on a clear request with the sensor empty. Each check runs on the same object.',
  stretch: 'Add a case with press and clear together while empty. Change the specification to require a release before collecting again, then update the test and the code.',
  fields: 'boolean full;',
  method: 'boolean update(boolean press, boolean piece, boolean clear)',
  starter: 'return press && !piece;',
  solution: `if (piece) full = true;
else if (clear) full = false;
return press && !full;`,
  checks: [
    ['At rest', 'false, false, false', false],
    ['Collect', 'true, false, false', true],
    ['Sensor wins over clear', 'true, true, true', false],
    ['Brief dropout', 'true, false, false', false],
    ['Clear memory', 'false, false, true', false],
    ['Collect again', 'true, false, false', true],
  ],
}

export const feedbackLab: Lab = {
  name: 'FeedbackLab',
  title: 'Validate a sensor reading',
  task: 'A display needs one status string. Return "INVALID" for a failed device status, a non-finite speed or a negative age. Return "STALE" for an age above 60 ms. Otherwise return "STOPPED" below 0.1 turns/s in magnitude and "MOVING" for the rest. Apply those rules in order.',
  stretch: 'Add tests for a failed device with an old sample and for exactly −0.1 turns/s. Explain why the status check has priority.',
  method: 'String update(boolean ok, double speed, long ageMs)',
  starter: 'return "STOPPED";',
  solution: `if (!ok || !Double.isFinite(speed) || ageMs < 0) return "INVALID";
if (ageMs > 60) return "STALE";
return Math.abs(speed) < 0.1 ? "STOPPED" : "MOVING";`,
  checks: [
    ['Small noise', 'true, 0.03, 5', 'STOPPED'],
    ['Reverse at age boundary', 'true, -4, 60', 'MOVING'],
    ['Old zero', 'true, 0, 61', 'STALE'],
    ['Device error', 'false, 0, 0', 'INVALID'],
    ['Bad clock', 'true, 1, -1', 'INVALID'],
    ['Invalid number', 'true, Double.NaN, 10', 'INVALID'],
  ],
}

export const loopLab: Lab = {
  name: 'LoopLab',
  title: 'Close a velocity loop',
  task: 'Compute a voltage for the roller model. Use 2 volts per m/s of target as feedforward, add 1.5 volts per m/s of error, then limit the combined request to the interval from −6 to +6 volts. These constants belong to the simulation.',
  stretch: 'Use the result as input to RollerSim for 50 ticks. Log the current target, speed and request. Reset the model and repeat without feedforward.',
  method: 'double update(double target, double speed)',
  starter: 'return target - speed;',
  solution: `double request = 2 * target + 1.5 * (target - speed);
return Math.max(-6, Math.min(6, request));`,
  checks: [
    ['At target', '2, 2', 4],
    ['Small error', '1, 0.5', 2.75],
    ['Above target', '1, 2', 0.5],
    ['Positive saturation', '4, 0', 6],
    ['Negative saturation', '-4, 0', -6],
  ],
}

export const readyLab: Lab = {
  name: 'ReadinessLab',
  title: 'Require stable speed',
  task: 'Decide when a flywheel has remained between 48 and 52 turns/s inclusive for at least 100 ms. Reset the timer on a bad reading, a gap above 60 ms or a disabled sample. An in-range sample after a gap starts a new window. Each check advances one timeline.',
  stretch: 'Let the target speed change during a test. Show how you prevent a previous target’s dwell time from counting toward the new one.',
  fields: 'long since = -1;\n  long last = -1;',
  method: 'boolean update(long ms, double speed, boolean enabled)',
  starter: 'return enabled && Math.abs(speed - 50) <= 2;',
  solution: `if (last >= 0 && ms - last > 60) since = -1;
last = ms;
if (!enabled || !Double.isFinite(speed) || Math.abs(50 - speed) > 2) {
  since = -1;
  return false;
}
if (since < 0) since = ms;
return ms - since >= 100;`,
  checks: [
    ['Enter tolerance', '0, 48, true', false],
    ['Still waiting', '50, 51, true', false],
    ['Ready at boundary', '100, 52, true', true],
    ['Data gap', '180, 50, true', false],
    ['Good sample', '230, 49, true', false],
    ['Speed dip', '280, 47, true', false],
    ['Reenter band', '330, 50, true', false],
    ['Disabled', '380, 50, false', false],
    ['New start', '430, 50, true', false],
    ['Waiting again', '480, 50, true', false],
    ['Ready again', '530, 50, true', true],
  ],
}

export const driveLab: Lab = {
  name: 'DriveLab',
  title: 'Predict a swerve module’s speed',
  task: 'Return the signed speed of a wheel projected onto its measured steering direction. Angles are in degrees. A wheel 180° from the target should reverse at full magnitude. A perpendicular wheel should return approximately zero. Use a cosine projection.',
  stretch: 'Print a table for every 15° of error from 0 to 180. Compare it with the WPILib example after optimization and cosine scaling.',
  method: 'double update(double speed, double desiredDeg, double measuredDeg)',
  starter: 'return speed;',
  solution: `double error = Math.toRadians(desiredDeg - measuredDeg);
return speed * Math.cos(error);`,
  checks: [
    ['Aligned', '2, 40, 40', 2],
    ['Perpendicular', '2, 120, 30', 0],
    ['Opposite', '2, 180, 0', -2],
    ['Partial alignment', '2, 60, 0', 1],
    ['Across zero', '2, 10, 350', 1.87938524],
    ['Negative request', '-2, 60, 0', -1],
  ],
}

export const cameraLab: Lab = {
  name: 'CameraLab',
  title: 'Reject stale or incorrect targets',
  task: 'Accept a camera observation only when it is valid, its tag ID matches the requested tag, yaw is finite and its age is between 0 and 120 ms inclusive. Yaw zero is a centered observation.',
  stretch: 'Extend the test to reject repeated frame IDs. Keep the last accepted ID and verify that a different valid frame is accepted.',
  method: 'boolean update(boolean valid, int id, int wanted, double yaw, long ageMs)',
  starter: 'return valid;',
  solution: `return valid && id == wanted && Double.isFinite(yaw)
    && ageMs >= 0 && ageMs <= 120;`,
  checks: [
    ['Centered', 'true, 7, 7, 0, 120', true],
    ['Another requested tag', 'true, 3, 3, -10, 60', true],
    ['Wrong ID', 'true, 3, 7, 3, 10', false],
    ['No detection', 'false, 7, 7, 0, 20', false],
    ['Delayed frame', 'true, 7, 7, 1, 121', false],
    ['Future frame', 'true, 7, 7, 1, -5', false],
    ['Invalid angle', 'true, 7, 7, Double.NaN, 20', false],
  ],
}

export const scoreLab: Lab = {
  name: 'ScoreLab',
  title: 'Coordinate a scoring decision',
  task: 'Return "STOP" whenever disabled or empty. With a piece, return "FEED" only when ready and elapsed time is below 1500 ms. Otherwise return "WAIT" until that deadline, then "TIMEOUT". Use the elapsed time of the attempt. Assume a fresh nonnegative clock.',
  stretch: 'Try this rule as the decision inside a command. End it on timeout and test what happens if it loses its requirement while waiting.',
  method: 'String update(boolean enabled, boolean piece, boolean ready, long ms)',
  starter: 'return ready ? "FEED" : "WAIT";',
  solution: `if (!enabled || !piece) return "STOP";
if (ms >= 1500) return "TIMEOUT";
return ready ? "FEED" : "WAIT";`,
  checks: [
    ['Disabled', 'false, true, true, 20', 'STOP'],
    ['Waiting', 'true, true, false, 500', 'WAIT'],
    ['Ready before deadline', 'true, true, true, 1499', 'FEED'],
    ['Ready too late', 'true, true, true, 1500', 'TIMEOUT'],
    ['Timeout without readiness', 'true, true, false, 1800', 'TIMEOUT'],
    ['Piece left', 'true, false, true, 1800', 'STOP'],
  ],
}

export const matchLab: Lab = {
  name: 'MatchLab',
  title: 'Run a simulated match',
  task: 'Return 0.4 for collect, −0.3 for eject and 0 for stop. DISABLED stops and resets memory. Otherwise latch a piece on detection even at the deadline. In AUTO ignore buttons and collect only while empty and below 2000 ms since mode entry. In TELEOP simultaneous buttons stop. Eject alone reverses and clears memory only once the sensor reads empty. Collect alone works only with no latched piece.',
  stretch: 'Add the deadline capture test from the exercise. Then implement the same policy in the WPILib Practice Robot and compare its logged outputs to this timeline. Keep this file as an independent check.',
  fields: 'enum Mode { DISABLED, AUTO, TELEOP }\n  boolean full;',
  method: 'double update(Mode mode, long ms, boolean collect, boolean eject, boolean piece)',
  starter: 'return collect ? 0.4 : 0;',
  solution: `if (mode == Mode.DISABLED) {
  full = false;
  return 0;
}
if (piece) full = true;
if (mode == Mode.AUTO) return !full && ms < 2000 ? 0.4 : 0;
if (collect && eject) return 0;
if (eject) {
  if (!piece) full = false;
  return -0.3;
}
return collect && !full ? 0.4 : 0;`,
  checks: [
    ['Disabled', 'Mode.DISABLED, 0, true, false, false', 0],
    ['Auto ignores eject', 'Mode.AUTO, 0, false, true, false', 0.4],
    ['Last moment before timeout', 'Mode.AUTO, 1999, false, false, false', 0.4],
    ['Timeout wins', 'Mode.AUTO, 2000, true, false, false', 0],
    ['Manual collect', 'Mode.TELEOP, 0, true, false, false', 0.4],
    ['Capture', 'Mode.TELEOP, 20, true, false, true', 0],
    ['Sensor glitch', 'Mode.TELEOP, 40, true, false, false', 0],
    ['Button conflict', 'Mode.TELEOP, 60, true, true, false', 0],
    ['Conflict kept memory', 'Mode.TELEOP, 80, true, false, false', 0],
    ['Eject begins', 'Mode.TELEOP, 100, false, true, true', -0.3],
    ['Still full', 'Mode.TELEOP, 120, true, false, false', 0],
    ['Confirmed clear', 'Mode.TELEOP, 140, false, true, false', -0.3],
    ['New request', 'Mode.TELEOP, 160, true, false, false', 0.4],
    ['Button released', 'Mode.TELEOP, 180, false, false, false', 0],
    ['Second capture', 'Mode.TELEOP, 200, true, false, true', 0],
    ['Reset', 'Mode.DISABLED, 0, false, false, false', 0],
    ['Another auto', 'Mode.AUTO, 0, false, false, false', 0.4],
    ['Auto capture', 'Mode.AUTO, 100, false, false, true', 0],
    ['Auto memory', 'Mode.AUTO, 120, false, false, false', 0],
    ['Manual handoff', 'Mode.TELEOP, 0, true, false, false', 0],
  ],
}
