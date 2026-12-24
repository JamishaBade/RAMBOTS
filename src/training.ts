import type { Lab } from './labs.ts'
import { stages } from './lessons.ts'

export type Challenge = Lab & {
  id: string
  lesson: string
  hint: string
  reason: string
  evidence?: string
}

export const buildSteps: Challenge[] = [
  {
    id: 'enable', name: 'EnableRule', lesson: 'lifecycle', title: 'Start an empty robot',
    task: 'Start with the rule every part of the robot will use. Return true only if the robot is enabled AND there is no fault. A fault is a warning that blocks motion.',
    method: 'boolean update(boolean enabled, boolean fault)',
    starter: 'return enabled;', solution: 'return enabled && !fault;',
    hint: 'Write both conditions. Use && for “and” and ! to reverse a boolean.',
    reason: 'A fault must block output even while enabled. A disabled robot must stay stopped even when everything looks healthy.',
    stretch: 'Find robotPeriodic in Robot.java. Where does the result go when the robot is disabled?',
    checks: [['Disabled', 'false, false', false], ['Ready', 'true, false', true], ['Fault while enabled', 'true, true', false], ['Both blocked', 'false, true', false]],
  },
  {
    id: 'stick', name: 'StickInput', lesson: 'controls', title: 'Read the driver’s stick',
    task: 'Pushing forward gives a negative number. Return the opposite sign so forward is positive. Ignore drift by returning zero when the magnitude is less than 0.08.',
    method: 'double update(double raw)', starter: 'return raw;',
    solution: 'if (Math.abs(raw) < 0.08) return 0;\nreturn -raw;',
    hint: 'Math.abs(raw) tells you how far the stick is from center, in either direction.',
    reason: 'Only small movements disappear. Exactly 0.08 is outside the deadband, so it still counts.',
    stretch: 'Change the deadband to 0.12 in your download. Which boundary tests need to change?',
    checks: [['Forward', '-0.65', 0.65], ['Reverse', '0.5', -0.5], ['Drift', '-0.04', 0], ['Boundary', '0.08', -0.08], ['Centered', '0', 0]],
  },
  {
    id: 'rollers', name: 'Rollers', lesson: 'subsystems', title: 'Control the intake',
    task: 'Return a roller speed. A collects at 0.4 and X reverses at −0.3. If both buttons are down or both are up, stop at zero.',
    method: 'double update(boolean a, boolean x)', starter: 'return a ? 0.4 : 0;',
    solution: 'if (a == x) return 0;\nreturn a ? 0.4 : -0.3;',
    hint: 'Check for matching button states before deciding which direction to turn.',
    reason: 'An early return handles both the idle state and conflicting requests. Only one button can be active after that check.',
    stretch: 'Which file would change if the driver wanted a different reverse speed?',
    checks: [['Idle', 'false, false', 0], ['Collect', 'true, false', 0.4], ['Reverse', 'false, true', -0.3], ['Conflicting requests', 'true, true', 0]],
  },
  {
    id: 'sensor', name: 'PickupGuard', lesson: 'digital', title: 'Stop for a piece or a timeout',
    task: 'This rule gets the requested roller speed from the previous step. Block positive requests when the sensor is full or the button has been held for at least 1,000 ms. Preserve reverse and zero.',
    method: 'double update(double request, boolean full, long heldMs)', starter: 'return request;',
    solution: 'if (request > 0 && (full || heldMs >= 1000)) return 0;\nreturn request;',
    hint: 'Use parentheses around the two reasons to stop collecting. One second is 1,000 milliseconds.',
    reason: 'Reverse clears the intake even when full. A timeout catches a failed sensor. This model uses the current sensor reading each cycle.',
    stretch: 'Hold A and press B in simulation. Predict what happens if you release B before the deadline.',
    checks: [['Collect', '0.4, false, 0', 0.4], ['Piece detected', '0.4, true, 50', 0], ['Just before timeout', '0.4, false, 999', 0.4], ['Deadline', '0.4, false, 1000', 0], ['Eject while full', '-0.3, true, 1500', -0.3], ['Idle', '0, false, 100', 0]],
  },
  {
    id: 'drive', name: 'TankDrive', lesson: 'differential', title: 'Drive two sides independently',
    task: 'The driver has one stick per side. The inputs already use positive for forward. Return the requested side’s speed. In slow mode multiply that speed by 0.4.',
    method: 'double update(double left, double right, boolean leftSide, boolean slow)', starter: 'return left;',
    solution: 'double speed = leftSide ? left : right;\nreturn slow ? speed * 0.4 : speed;',
    hint: 'Choose a side first. Then apply the speed limit once to the chosen value.',
    reason: 'The robot calls this method twice, once per side. Opposite signs turn it in place.',
    stretch: 'Test opposite stick directions, then slow both sides. What stays the same?',
    checks: [['Left forward', '0.7, -0.3, true, false', 0.7], ['Right reverse', '0.7, -0.3, false, false', -0.3], ['Slow left', '-1, 1, true, true', -0.4], ['Slow right', '0, 0.5, false, true', 0.2]],
  },
  {
    id: 'lift', name: 'AxisControl', lesson: 'pid', title: 'Position the elevator and arm',
    task: 'Both simulated joints use a scale from 0 to 1. Calculate target minus position. Stop within 0.02 of the goal, including the boundary. Otherwise multiply the error by 2 and limit the result to −0.5 through 0.5.',
    method: 'double update(double target, double position)', starter: 'return target - position;',
    solution: 'double error = target - position;\nif (Math.abs(error) <= 0.02) return 0;\nreturn Math.max(-0.5, Math.min(0.5, 2 * error));',
    hint: 'The sign of the error determines the direction. Use the absolute value only to test distance.',
    reason: 'One rule can position both joints, but each uses its own measured position. The limit caps the simulated output in both directions.',
    stretch: 'Graph the two positions in simulation. Compare the time each takes to reach its target.',
    checks: [['Close enough', '0.02, 0', 0], ['Small correction', '0.6, 0.5', 0.2], ['Lower', '0.4, 0.5', -0.2], ['Cap up', '1, 0', 0.5], ['Cap down', '0, 1', -0.5]],
  },
  {
    id: 'spin', name: 'WheelReady', lesson: 'flywheel', title: 'Wait for the shooter wheel',
    task: 'The wheel needs three consecutive readings from 48 through 52 turns per second, inclusive. Save the count in good. Reset to zero when a reading falls outside that range. Return whether it’s ready.',
    method: 'boolean update(double speed)', fields: 'int good;', starter: 'return speed >= 48;',
    solution: 'if (speed >= 48 && speed <= 52) good = good + 1;\nelse good = 0;\nreturn good >= 3;',
    hint: 'The same object handles every row in order. Assign good = good + 1 for each valid reading.',
    reason: 'Touching the target once can happen during acceleration. Three readings in a row give a short stability check.',
    stretch: 'If the robot sees a sample every 20 ms, how much time separates sample one and sample three?',
    checks: [['Too slow', '47', false], ['First', '48', false], ['Second', '50', false], ['Too fast', '53', false], ['Restart', '52', false], ['Still waiting', '50', false], ['Ready', '49', true], ['Hold', '50', true], ['Lost speed', '0', false]],
  },
  {
    id: 'routine', name: 'AutoPlan', lesson: 'autonomous', title: 'Run an autonomous pickup',
    task: 'Return "DRIVE" for the first 1,000 ms. Then return "COLLECT" while empty until 2,000 ms. Return "STOP" once full during pickup or at the deadline. Assume the sensor stays true once full.',
    method: 'String update(long ms, boolean full)', starter: 'return "DRIVE";',
    solution: 'if (ms < 1000) return "DRIVE";\nif (full || ms >= 2000) return "STOP";\nreturn "COLLECT";',
    hint: 'Check the first interval first. The clock starts at autonomous entry and continues through pickup.',
    reason: 'A clear ending for each step ensures a missed sensor cannot leave the intake running forever.',
    stretch: 'How would you remember a brief sensor pulse after it goes away?',
    checks: [['Start', '0, false', 'DRIVE'], ['Still driving', '999, true', 'DRIVE'], ['Change jobs', '1000, false', 'COLLECT'], ['Empty', '1999, false', 'COLLECT'], ['Piece present', '1300, true', 'STOP'], ['Timed out', '2000, false', 'STOP']],
  },
  {
    id: 'aim', name: 'CameraAim', lesson: 'vision', title: 'Turn toward a visible tag',
    task: 'The camera reports a signed angle in degrees. If the tag is missing, the angle is not finite, or the frame is older than 120 ms, return zero. Otherwise multiply the angle by 0.02 and clamp to ±0.4. Ages are nonnegative.',
    method: 'double update(boolean visible, double degrees, long ageMs)', starter: 'return 0;',
    solution: 'if (!visible || !Double.isFinite(degrees) || ageMs > 120) return 0;\nreturn Math.max(-0.4, Math.min(0.4, degrees * 0.02));',
    hint: 'Validate the frame first. Double.isFinite rejects values like Double.NaN.',
    reason: 'A missing or old image cannot guide a turn. Large angles should not request an unlimited correction.',
    stretch: 'Set the simulated frame age to 121 ms and see what happens to steering.',
    checks: [['Lost tag', 'false, 15, 0', 0], ['Recent', 'true, 8, 120', 0.16], ['Old', 'true, 8, 121', 0], ['Bad angle', 'true, Double.NaN, 0', 0], ['Limit left', 'true, -50, 0', -0.4], ['Limit right', 'true, 60, 0', 0.4]],
  },
  {
    id: 'match', name: 'ScoringGate', lesson: 'coordination', title: 'Put the match together',
    task: 'Return true only when the driver asks to feed, a piece is present, the wheel is ready, both joints are in position and less than 1,500 ms have passed since the request started. Write the whole rule yourself.',
    method: 'boolean update(boolean feed, boolean piece, boolean ready, boolean inPosition, long ms)', starter: '// Write your decision here.\nreturn false;',
    solution: 'return feed && piece && ready && inPosition && ms < 1500;',
    hint: 'Turn each requirement into one boolean condition. All of them must be true on the same cycle.',
    reason: 'A timeout is a reason to stop waiting. Only the actual measurements can give permission to feed.',
    stretch: 'Download your robot. Simulate a full match, including a failed camera, a late wheel and a disabled interval. Add a regression check for the most surprising outcome.',
    checks: [['No request', 'false, true, true, true, 50', false], ['No piece', 'true, false, true, true, 50', false], ['Spinning up', 'true, true, false, true, 50', false], ['Arm still moving', 'true, true, true, false, 50', false], ['Ready', 'true, true, true, true, 1499', true], ['Too late', 'true, true, true, true, 1500', false]],
  },
]

export const faults: Challenge[] = [
  {
    id: 'frozen', name: 'FrozenStick', lesson: 'functional-interfaces', title: 'The joystick is frozen',
    evidence: 'The dashboard shows the stick moving from 0 to 0.65. The drive request stays at zero.',
    task: 'The caller supplies the startup value and a fresh reading on every cycle. Return the current reading.',
    method: 'double update(double saved, double live)', starter: 'return saved;', solution: 'return live;',
    hint: 'Which input changes after startup?', reason: 'The saved number is a snapshot. On the robot a supplier can read the stick again on every cycle.',
    stretch: 'Replace a saved reading with a DoubleSupplier in a practice project.',
    checks: [['Startup', '0, 0', 0], ['Push', '0, 0.65', 0.65], ['Reverse', '0, -0.4', -0.4]],
  },
  {
    id: 'conflict', name: 'Conflict', lesson: 'commands', title: 'Two jobs fight over one intake',
    evidence: 'Collect and reverse are both requested. The log reports +0.4 even though the driver requested reverse.',
    task: 'Give reverse priority at −0.3. Otherwise collect at 0.4 or stop at zero.',
    method: 'double update(boolean collect, boolean reverse)', starter: 'if (collect) return 0.4;\nif (reverse) return -0.3;\nreturn 0;',
    solution: 'if (reverse) return -0.3;\nif (collect) return 0.4;\nreturn 0;',
    hint: 'The first return ends the method.', reason: 'The first true branch wins. On a command-based robot also give both jobs the same intake requirement.',
    stretch: 'Show how the scheduler handles interruption in the practice robot.',
    checks: [['Conflict', 'true, true', -0.3], ['Collect', 'true, false', 0.4], ['Eject', 'false, true', -0.3], ['Idle', 'false, false', 0]],
  },
  {
    id: 'backward', name: 'Backward', lesson: 'motors', title: 'One motor turns backward',
    evidence: 'A simulated motor is mounted facing the other way. Reversing the request twice made the original symptom return.',
    task: 'Invert the requested value exactly once when mirrored is true. Preserve its magnitude.',
    method: 'double update(double request, boolean mirrored)', starter: 'return -request;', solution: 'return mirrored ? -request : request;',
    hint: 'Test a motor that faces forward too.', reason: 'Always negating the value fixes one orientation and breaks the other.',
    stretch: 'Where would you document the positive direction for each side?',
    checks: [['Normal', '0.4, false', 0.4], ['Mirrored', '0.4, true', -0.4], ['Reverse', '-0.3, true', 0.3]],
  },
  {
    id: 'encoder', name: 'EncoderScale', lesson: 'sensors', title: 'The encoder reports five times the distance',
    evidence: 'Five motor rotations and a wheel circumference of 0.30 m report 1.50 m. The wheel turned once.',
    task: 'Convert motor rotations to meters. The reduction is the number of motor turns in one wheel turn.',
    method: 'double update(double turns, double reduction, double circumference)', starter: 'return turns * circumference;', solution: 'return turns / reduction * circumference;',
    hint: 'Start by converting to wheel turns.', reason: 'The sensor rotates with the motor. Divide by the reduction before multiplying by wheel circumference.',
    stretch: 'Check what happens when the encoder is on the wheel instead.',
    checks: [['One wheel turn', '5, 5, 0.3', 0.3], ['Reverse', '-12, 6, 0.4', -0.8], ['Direct', '2, 1, 0.5', 1]],
  },
  {
    id: 'forever', name: 'EndAuto', lesson: 'composition', title: 'Autonomous never ends',
    evidence: 'At 3,200 ms the sensor still reads false and pickup is still running. The limit was 2,000 ms.',
    task: 'Return true to end collection when the piece arrives OR at 2,000 ms, whichever comes first.',
    method: 'boolean update(boolean piece, long ms)', starter: 'return piece && ms >= 2000;', solution: 'return piece || ms >= 2000;',
    hint: 'Should the two events have to happen together?', reason: 'Either event ends the action. Wire that finish rule to cleanup that stops the rollers.',
    stretch: 'Check what happens at exactly 1,999 ms.',
    checks: [['Early sensor', 'true, 150', true], ['Waiting', 'false, 1999', false], ['Deadline', 'false, 2000', true], ['Late', 'true, 3200', true]],
  },
  {
    id: 'spinout', name: 'SpinOut', lesson: 'teleop-drive', title: 'The robot spins instead of driving straight',
    evidence: 'Forward is 0.6 and turn is 0. The left side requests +0.6 while the right side requests −0.6.',
    task: 'Positive means forward on both sides. Compute right speed as forward minus right turn, clamped to ±1.',
    method: 'double update(double forward, double turn)', starter: 'return turn - forward;', solution: 'return Math.max(-1, Math.min(1, forward - turn));',
    hint: 'A right turn slows the right side.', reason: 'The reversal affected forward too. Verify a straight request before testing combined inputs.',
    stretch: 'How would you preserve the wheel ratio when one side exceeds full output?',
    checks: [['Straight', '0.6, 0', 0.6], ['Turn', '0, 0.3', -0.3], ['Fast', '1, -0.5', 1], ['Back', '-1, 0.5', -1]],
  },
  {
    id: 'polarity', name: 'SwitchPolarity', lesson: 'switch-signals', title: 'The switch reads backward',
    evidence: 'In the log, the raw digital signal is high when empty and low when pressed.',
    task: 'Return true when a piece presses this particular active-low switch.',
    method: 'boolean update(boolean rawHigh)', starter: 'return rawHigh;', solution: 'return !rawHigh;',
    hint: 'Make a two-row truth table.', reason: 'For this switch, a low reading means pressed. Convert it once where the input enters the software.',
    stretch: 'How would a normally closed contact change this assumption?',
    checks: [['Empty', 'true', false], ['Pressed', 'false', true], ['Released', 'true', false]],
  },
]

const labHints = [
  'Divide RPM by 60 and then by the reduction. Multiply by the distance around the wheel.',
  'Wrap the error into one turn. Math.floor((delta + 180) / 360) counts the turns to subtract.',
  'Store full between calls. Check the sensor before checking clear.',
  'Check the device, speed and timestamp before deciding if it is moving.',
  'Add the target term and the error term before limiting the total.',
  'Keep both timestamps. Reset the window when a sample is bad or arrives late.',
  'Convert the angle difference with Math.toRadians before taking its cosine.',
  'Check Double.isFinite(yaw). An angle of zero can still be a valid reading.',
  'Check the stop conditions and timeout before deciding whether to feed.',
  'Handle disabled and autonomous before looking at manual controls. Keep full between updates.',
]
export const skills: Challenge[] = stages.map((stage, i) => ({
  ...stage.lab, id: stage.lab.name.toLowerCase(), lesson: stage.lessons.at(-1)!.id,
  hint: labHints[i], reason: stage.outcome,
}))
export const challenges = [...buildSteps, ...faults, ...skills]

export function practiceFor(id: string) {
  return [...buildSteps, ...faults].find(c => c.lesson === id)
    || skills[stages.findIndex(s => s.lessons.some(l => l.id === id))]
}
