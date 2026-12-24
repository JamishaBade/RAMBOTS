import type { Lesson } from './lessons'

export const firstProgram: Lesson = {
  id: 'first-program',
  title: 'Your First Java Run',
  description: 'Make Java decide whether the robot should pick up a game piece.',
  start: [
    'What should happen when I press the button?',
    'The intake is the part that pulls a game piece into the robot. It should run when you press the button, unless it already has a piece. Start in `main` and follow the lines from top to bottom.',
  ],
  diagram: [['Button', 'Pressed'], ['Sensor', 'Empty'], ['Decision', 'Collect']],
  examples: [{
    title: 'Make one decision',
    file: 'FirstRun.java',
    context: 'With JDK 17 installed, save this complete file in an empty practice folder. In a terminal in that folder, run `java FirstRun.java`. This exercise uses plain Java.',
    code: `public class FirstRun {
  public static void main(String[] args) {
    boolean pressed = true;
    boolean hasPiece = false;
    double request = 0.0;
    if (pressed && !hasPiece) {
      request = 0.4;
    }
    System.out.println(request);
  }
}`,
    explanation: 'Expect 0.4. Change hasPiece to true, save, and run again. The output changes to 0.0. The program ends after printing once.',
    steps: [
      'The outer braces contain the class. The inner main method is the entry point. Its String array holds optional command-line arguments.',
      '`&&` requires both sides to be true. `!hasPiece` flips the boolean, so an empty intake passes the second check.',
      'The assignment inside the braces only runs if the condition passes. Every other case keeps the original zero. In WPILib a scheduler can repeat a decision like this every cycle.',
    ],
  }],
  issues: [
    ['Java cannot find the file', 'Check that the terminal is in the folder containing FirstRun.java and that the filename has the same capitalization as the class.'],
    ['My change never appears', 'Save the editor buffer before rerunning. Printing once cannot observe a change made after the program exited.'],
  ],
  exercise: 'Change only pressed to false in the original program. Predict the output, then test all four pairs of boolean values.',
  answer: 'Only pressed=true and hasPiece=false gives 0.4. The other three combinations leave request at 0.0.',
  docs: [['Run a Java program', 'https://dev.java/learn/getting-started/'], ['Java language basics', 'https://dev.java/learn/language-basics/']],
}

export const methods: Lesson = {
  id: 'methods',
  title: 'Methods & Loops',
  description: 'Check the same driving rule against several recorded joystick positions.',
  start: [
    'Do I have to write the rule five times?',
    'Write the rule once in a method. A method is a named piece of code you can call with different inputs. Store five readings in an array, then use a loop to send them through the method one at a time.',
  ],
  diagram: [['Samples', 'Three readings'], ['Method', 'Check each one'], ['Result', 'Two active']],
  examples: [{
    title: 'Count active joystick samples',
    file: 'Samples.java',
    context: 'Save this complete file beside FirstRun.java and run `java Samples.java` in that folder.',
    code: `public class Samples {
  static boolean active(double axis) {
    return Math.abs(axis) > 0.08;
  }

  public static void main(String[] args) {
    double[] samples = {0.03, -0.4, 0.7};
    int count = 0;
    for (double value : samples) {
      if (active(value)) count++;
    }
    System.out.println(count);
  }
}`,
    explanation: 'The output is 2. The first reading is close to zero. Both remaining readings count, because absolute value measures distance from center in either direction.',
    steps: [
      'The return type boolean tells you what comes back. The parameter axis is local to that call. Static lets main call active without constructing an object.',
      'The loop takes each value once. The integer count lives outside the loop so it survives from one iteration to the next. The ++ operation adds one.',
      'A short loop over recorded samples ends predictably. A loop waiting for a real sensor could block the robot scheduler. For a live input, return each cycle and check again on the next cycle.',
    ],
  }],
  issues: [['Negative inputs never count', 'Compare the magnitude with the threshold. A signed comparison alone will reject every negative reading.']],
  exercise: 'Append 0.08 and −0.081. Predict the count. How would you include the exact boundary?',
  answer: 'The count becomes 3. The comparison uses greater than. Changing it to `>=` includes 0.08 and brings the count to 4.',
  docs: [['Java language basics', 'https://dev.java/learn/language-basics/'], ['Classes and methods', 'https://dev.java/learn/classes-objects/']],
}

export const units: Lesson = {
  id: 'units',
  title: 'Units & Ratios',
  description: 'Work out how fast a wheel moves from the speed of its motor.',
  start: [
    'Does a motor turning at 3,000 RPM mean the wheel turns that fast?',
    'RPM means turns per minute. With a 5 to 1 gear reduction, the motor turns five times for every wheel turn. Divide 3,000 by 5 to get 600 wheel turns per minute. That’s 10 turns each second.',
  ],
  diagram: [['Motor', '3,000 RPM'], ['Per second', '50 turns'], ['Wheel', '10 turns/s'], ['Ground', '3.14 m/s']],
  examples: [{
    title: 'Write units into the calculation',
    file: 'WheelSpeed.java',
    context: 'Run this with `java WheelSpeed.java`. The wheel diameter is 10 centimeters and the motor is connected through the example reduction.',
    code: `public class WheelSpeed {
  static double metersPerSecond(double motorRpm) {
    double motorRps = motorRpm / 60.0;
    double wheelRps = motorRps / 5.0;
    return wheelRps * Math.PI * 0.10;
  }

  public static void main(String[] args) {
    System.out.println(metersPerSecond(3000));
  }
}`,
    explanation: 'The result is π meters per second. This predicts surface speed at the tire. Slip or an inaccurate effective wheel diameter changes actual travel.',
    steps: [
      'Cancel units on paper. Motor turns per second divided by motor turns per wheel turn leaves wheel turns per second.',
      'A floating-point divisor such as 60.0 avoids truncation when both operands would otherwise be integers.',
      'A wheel-mounted encoder may already report wheel turns. Never apply a gearbox reduction twice. Convert at the boundary and label the result.',
    ],
  }],
  issues: [['The result is off by a factor of 60', 'Check whether the device returns rotations per second or per minute before applying the time conversion.']],
  exercise: 'Replace the ratio with 10 motor turns per wheel turn. Predict the speed at −3,000 RPM.',
  answer: 'The wheel makes −5 turns per second, so the prediction is about −1.571 m/s. The sign records direction.',
  docs: [['Encoder units', 'hardware-apis/sensors/encoders-software']],
}

export const digital: Lesson = {
  id: 'digital',
  title: 'Digital Sensors',
  description: 'Make one true-or-false sensor value answer “Do we have a piece?”',
  start: [
    'Does true always mean a piece is present?',
    'A digital sensor gives two possible readings. Depending on the wiring, a blocked sensor might report `false`. Compare the readings with and without a piece. Put the rule in `hasPiece()` so the rest of the code can ask a simple question.',
  ],
  diagram: [['Input high', 'Beam clear'], ['Input low', 'Beam blocked'], ['Logical state', 'hasPiece is true']],
  examples: [{
    title: 'Invert an active-low sensor once',
    file: 'PieceSensor.java',
    context: 'Add this class under frc.robot in a separate WPILib simulation. It assumes a digital input on DIO 2 which goes low when blocked.',
    code: `package frc.robot;

import edu.wpi.first.wpilibj.DigitalInput;

public class PieceSensor {
  private final DigitalInput beam = new DigitalInput(2);

  public boolean hasPiece() {
    return !beam.get();
  }
}`,
    explanation: 'Create one instance. In the simulation GUI change DIO 2 between high and low while watching hasPiece in the debugger. A high level should read false in this example.',
    steps: [
      'The channel belongs to the digital input group. A CAN identifier with the same number refers to a different device.',
      'A command can use `sensor::hasPiece` to check repeatedly. Passing a value captured at construction would miss the transition.',
      'Check rapid flicker separately from inversion. A debounce window can filter brief changes, but it also adds delay.',
    ],
  }],
  issues: [['The sensor appears permanently occupied', 'Compare raw and interpreted values and verify the correct DIO channel. A constant signal alone cannot tell you whether a piece or a wiring issue caused it.']],
  exercise: 'The sensor you test instead reports true when blocked. Which line changes? Which callers change?',
  answer: 'Return `beam.get()` directly. Keep callers using hasPiece. Their question has not changed.',
  docs: [['Digital inputs', 'hardware-apis/sensors/digital-inputs-software'], ['Limit switches', 'hardware-apis/sensors/limit-switch']],
}

export const heading: Lesson = {
  id: 'heading',
  title: 'Gyros & Angles',
  description: 'Find the shorter way to turn, even when the angle crosses zero.',
  start: [
    'How far is it from 359° to 1°?',
    'Picture a compass with 0° at the top. One degree takes you from 359° to 0°. One more gets you to 1°. A gyro measures turning. Your code needs to account for the point where the angle wraps around.',
  ],
  diagram: [['Current', '359°'], ['Target', '1°'], ['Short turn', '+2°']],
  examples: [{
    title: 'Wrap the error in radians',
    file: 'Heading.java',
    context: 'Use this helper in a WPILib practice project. Its public interface accepts and returns degrees. The math function expects radians.',
    code: `import edu.wpi.first.math.MathUtil;

public class Heading {
  static double error(double goalDeg, double currentDeg) {
    double raw = Math.toRadians(goalDeg - currentDeg);
    return Math.toDegrees(MathUtil.angleModulus(raw));
  }
}`,
    explanation: 'Calling `Heading.error(1, 359)` gives about +2. Swapping the arguments gives −2. The direction at exactly half a turn needs a deliberate tie-breaking convention.',
    steps: [
      'Compare a known quarter turn to the gyro output. Check the sign convention in the device API before negating anything.',
      'Use a wrapped heading for a shortest-turn request. Keep accumulated turns when counting rotations matters.',
      'An offset changes where zero is. A reversed sign changes the direction of every turn. Test these independently.',
    ],
  }],
  issues: [['The correction jumps near zero', 'Wrap the difference between target and measurement. Wrapping each angle separately can still leave a discontinuity in the subtraction.']],
  exercise: 'Find the shortest change from −170° to +170°. Why does a raw subtraction mislead?',
  answer: 'Raw subtraction gives +340°. Subtract one full rotation for the equivalent short change of −20°.',
  docs: [['Gyro readings', 'hardware-apis/sensors/gyros-software'], ['Continuous input', 'advanced-controls/controllers/pidcontroller']],
}

export const defaults: Lesson = {
  id: 'defaults',
  title: 'Default Commands',
  description: 'Let the driver take back control after an automatic action ends.',
  start: [
    'What brings the joystick back after the robot finishes turning?',
    'A default command is the usual job for a subsystem. For example, the drive normally follows the joystick. An automatic turn needs those same wheels, so it can interrupt driving. When the wheels are free, WPILib schedules the usual job again.',
  ],
  diagram: [['Default', 'Request zero'], ['A held', 'Collect'], ['Release', 'Stop and resume default']],
  examples: [{
    title: 'Watch an interruption and a restart',
    file: 'RobotContainer.java',
    context: 'In the Subsystems simulation, replace the body of configureBindings with this experiment. Use the same driver and intake fields. Import WPILib’s Command type.',
    code: `Command idle = intake.run(intake::stop)
    .beforeStarting(() -> System.out.println("Idle starts"))
    .finallyDo(canceled -> System.out.println("Idle ends"));

intake.setDefaultCommand(idle);
driver.a().whileTrue(intake.collect());`,
    explanation: 'Enable teleop in simulation. Expect Idle starts. Hold A and look for Idle ends, then release and look for a new Idle starts. This verifies a handoff between two commands.',
    steps: [
      'The subsystem helper run automatically adds intake as a requirement. WPILib checks that the default requires its subsystem.',
      'The active command still needs its own end action. The scheduler can schedule a default before the default gets another opportunity to execute.',
      'A single-action default can finish and be rescheduled repeatedly. Keep the recurring behavior inside run and log only transitions.',
    ],
  }],
  issues: [['Idle keeps restarting without a button press', 'Look for a default that ends immediately, or another repeated binding taking the same requirement. Check the order of start and end messages.']],
  exercise: 'Replace collect with a timed collect for 0.5 seconds. Hold A for two seconds. Which command runs after the timeout?',
  answer: 'Idle resumes. The held trigger has no new rising edge, so collection waits for another press.',
  docs: [['Subsystems', 'commandbased/subsystems'], ['Scheduler order', 'commandbased/command-scheduler']],
}

export const state: Lesson = {
  id: 'state-machine',
  title: 'State Machines',
  description: 'Make the intake remember whether it’s empty, collecting or full.',
  start: [
    'Why can the same button do different things?',
    'Press A while empty and the rollers start. Press A while full and they stay still. The situation the robot remembers is its state. The rule that moves it from one state to another is a transition.',
  ],
  diagram: [['EMPTY', 'Press collect'], ['SEEKING', 'Piece arrives'], ['HELD', 'Request zero']],
  examples: [{
    title: 'Model the transition as a function',
    file: 'Pickup.java',
    context: 'Use this plain Java class with simulated inputs. HELD is latched until an explicit clear after the sensor is clear. In a real project the team defines a confirmed release event.',
    code: `public class Pickup {
  enum State { EMPTY, SEEKING, HELD }

  static State next(State last, boolean press,
                    boolean piece, boolean clear) {
    if (piece) return State.HELD;
    if (last == State.HELD && !clear) return State.HELD;
    return press ? State.SEEKING : State.EMPTY;
  }
}`,
    explanation: 'Begin with EMPTY. Call next once per sample and feed the result into the next call. Request collection only when the returned state is SEEKING.',
    steps: [
      'The first matching return wins. An occupied sensor takes priority over a simultaneous request to clear.',
      'A one-cycle false sensor reading cannot clear HELD. That is a deliberate memory rule. Without a clear event this state could persist indefinitely.',
      'This rule treats press as a level. If clear and press coincide with an empty sensor it can immediately seek again. Add a wait-for-release state if that is unwanted.',
    ],
  }],
  issues: [['My machine forgets a piece every loop', 'Keep the current state in a field. Do not initialize it to EMPTY inside the periodic method.']],
  exercise: 'Starting from HELD, evaluate press=true, piece=false, clear=false. Then repeat with clear=true.',
  answer: 'The first call stays HELD. The second enters SEEKING because the latch can clear and the button is still down.',
  docs: [['Command organization', 'commandbased/organizing-command-based'], ['Java control flow', 'https://dev.java/learn/language-basics/']],
}
