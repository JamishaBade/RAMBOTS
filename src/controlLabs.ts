import type { Lesson } from './lessons'

export const tuning: Lesson = {
  id: 'tuning',
  title: 'Tuning a Loop',
  description: 'Predict what a gain will change, then compare two runs with the same starting conditions.',
  start: [
    'What counts as a better response?',
    'Pick a measurable goal. Here we want a simulated position to enter a band within 0.05 m of 1 m and stay there. Overshoot is the distance beyond the goal. Settling time is how long it takes to enter the band for good. A quick first arrival can hide a long oscillation.',
  ],
  diagram: [['Target', '1 meter'], ['Error', 'Goal minus position'], ['Correction', 'Gain × error'], ['Next sample', 'Measure again']],
  examples: [{
    title: 'Repeat a step response',
    file: 'StepResponse.java',
    context: 'Run `java StepResponse.java`. This deliberately simple model moves a fraction of the remaining distance per sample. The gain here has no units and belongs only to this model.',
    code: `public class StepResponse {
  public static void main(String[] args) {
    double gain = 0.5;
    double position = 0;
    for (int tick = 1; tick <= 12; tick++) {
      double error = 1 - position;
      position += gain * error;
      System.out.println(tick + "  " + position);
    }
  }
}`,
    explanation: 'The first three positions are 0.5, 0.75 and 0.875. With gain 1.5 they are 1.5, 0.75 and 1.125. Both halve the size of the error each tick, but the second alternates sides.',
    steps: [
      'Record starting conditions, goal and the gain. Change one parameter at a time and compare the entire trace.',
      'Each update leaves (1 − gain) times the old error. The sign tells you which side of the goal comes next. The magnitude tells you whether the error shrinks.',
      'A physical mechanism also has delay, friction and voltage limits. Log measured position and applied output together. A clipped output cannot deliver a larger request.',
    ],
  }],
  issues: [['The trace lands on target once and drifts away', 'Check several samples after the first crossing. Report the last sample outside tolerance instead of stopping the test at first contact.']],
  exercise: 'Predict gain 2.0 over four ticks. Then find the first sample within the 0.05 m band at gain 0.5.',
  answer: 'Gain 2 gives 2, 0, 2, 0. Its error never shrinks. Gain 0.5 leaves 0.0625 m after four ticks and 0.03125 m after five, so tick five is the first in the band.',
  docs: [['PID control', 'advanced-controls/controllers/pidcontroller'], ['Data logs', 'telemetry/datalog']],
}

export const sysid: Lesson = {
  id: 'sysid',
  title: 'System Identification',
  description: 'Estimate two feedforward constants from recorded motion and check the estimate against a separate sample.',
  start: [
    'Where do the numbers in feedforward come from?',
    'System identification uses measured input and motion to fit a model. WPILib SysId uses slow ramps called quasistatic tests and quicker steps called dynamic tests in both directions. We will analyze invented data for a horizontal roller, using steady positive speeds so acceleration and gravity drop out.',
  ],
  diagram: [['Recorded pairs', 'Speed and voltage'], ['Fit', 'Slope and intercept'], ['Check', 'A new sample']],
  examples: [{
    title: 'Fit two steady points',
    file: 'RollerFit.java',
    context: 'Run `java RollerFit.java`. At 1 m/s the applied voltage was 2.5 V. At 3 m/s it was 6.5 V. Reserve a third reading of 4.7 V at 2 m/s for validation.',
    code: `public class RollerFit {
  public static void main(String[] args) {
    double kV = (6.5 - 2.5) / (3.0 - 1.0);
    double kS = 2.5 - kV * 1.0;
    double predicted = kS + kV * 2.0;
    System.out.println(kV);
    System.out.println(kS);
    System.out.println(4.7 - predicted);
  }
}`,
    explanation: 'The slope kV is 2 V per m/s. The positive-direction intercept kS is 0.5 V. The model predicts 4.5 V at 2 m/s, leaving a residual of about +0.2 V.',
    steps: [
      'Subtracting the two readings cancels the shared intercept. Dividing by the speed difference gives voltage per unit speed.',
      'For a moving roller the friction term changes sign with direction. An elevator or arm may also need a gravity term. Two steady readings cannot identify an acceleration gain.',
      'Inspect timestamp, applied volts, position and velocity units in a saved SysId log. Compare residuals across direction and speed. A real fit uses many samples and separate validation.',
    ],
  }],
  issues: [['Every error grows with speed', 'Recheck velocity conversion and the fitted slope. A roughly constant error in just one direction suggests a different source than a scale error.']],
  exercise: 'Predict the voltage for a steady −2 m/s with symmetric friction. Explain what extra data would identify kA.',
  answer: 'Use −0.5 V of friction and −4 V from velocity, giving −4.5 V. To estimate kA the log also needs changing velocity over measured time.',
  docs: [['System identification', 'advanced-controls/system-identification/introduction'], ['Inside a SysId routine', 'advanced-controls/system-identification/creating-routine'], ['Feedforward', 'advanced-controls/controllers/feedforward']],
}

export const plant: Lesson = {
  id: 'plant',
  title: 'Mechanism Simulation',
  description: 'Give a fake motor inertia and close the loop using the measured speed from the previous tick.',
  start: [
    'Why does an instant fake hide bugs?',
    'A fake that instantly reports the requested speed always looks ready. A plant is the part of the system being controlled. This tiny plant moves some of the way toward its steady speed each cycle, revealing what happens during acceleration and coast down.',
  ],
  diagram: [['Voltage', '6 V input'], ['Model', '10% of the gap'], ['Velocity', '0.3 m/s on tick 1']],
  examples: [{
    title: 'Simulate a step and release',
    file: 'RollerSim.java',
    context: 'Run `java RollerSim.java`. Assume one tick is 20 ms, steady speed is 0.5 m/s per volt and each tick closes a tenth of the remaining gap.',
    code: `public class RollerSim {
  private double speed;

  double step(double volts) {
    double steady = 0.5 * volts;
    speed += 0.1 * (steady - speed);
    return speed;
  }

  public static void main(String[] args) {
    RollerSim roller = new RollerSim();
    for (int tick = 0; tick < 50; tick++) {
      double volts = tick < 25 ? 6 : 0;
      System.out.println(roller.step(volts));
    }
  }
}`,
    explanation: 'The first two readings are about 0.30 and 0.57 m/s. At tick 25 the voltage becomes zero. The speed decays instead of disappearing instantly.',
    steps: [
      'Create the plant once so its speed survives across ticks. The request changes immediately while the measured output lags.',
      'To close the loop, start with measured speed zero. Compute volts from target minus measured speed, limit the request, then store the returned speed for the next calculation.',
      'This discrete model assumes a fixed period. Running it twice as often without changing the fraction makes it respond faster in simulated time. It omits load, battery sag and static friction.',
    ],
  }],
  issues: [['The first value prints every tick', 'Look for a new RollerSim inside the loop. Reset state explicitly between runs, and keep it between samples.']],
  exercise: 'Start from rest and apply 6 V for just two ticks, then zero. What are the first three measured speeds?',
  answer: 'The samples are 0.3, 0.57 and 0.513 m/s. The third change removes one tenth of 0.57.',
  docs: [['Simulation', 'wpilib-tools/robot-simulation/introduction'], ['Feedforward', 'advanced-controls/controllers/feedforward']],
}
