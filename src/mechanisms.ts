import type { Lesson } from './lessons'

export const motors: Lesson = {
  id: 'motors',
  title: 'Motor Controllers',
  description: 'Follow a request from a subsystem to a controller, and distinguish commanded output from measured motion.',
  start: [
    'What does a motor controller do?',
    'Robot code sends a request to a controller, which drives a motor. PWM identifies an output by a signal channel. CAN devices share a bus and use device identifiers. The Java class and available measurements depend on the controller and library. Start with this software model so you can test behavior without connecting hardware.',
  ],
  diagram: [['Subsystem', 'Requests +0.4'], ['Controller', 'Applies a limit'], ['Encoder', 'Measures actual motion']],
  examples: [
    {
      title: 'Separate the request from the device',
      file: 'RollerModel.java',
      context: 'Create this standalone model. Import edu.wpi.first.math.MathUtil. Values here are normalized requests. The model never creates a hardware controller.',
      code: `public class RollerModel {
  private double request;

  public void set(double demand) {
    request = MathUtil.clamp(demand, -1.0, 1.0);
  }

  public void stop() {
    set(0.0);
  }

  public double getRequest() {
    return request;
  }
}`,
      explanation: 'Calling set with 1.3 leaves a request of 1.0. A request of 0.5 is half of the normalized range. The shaft speed also depends on supply voltage, gearing and load.',
      steps: [
        'A normalized request has no velocity units. A velocity target might be in rotations per second. Label those values separately in code and logs.',
        'In an actual hardware subsystem, the team’s controller class handles device-specific calls. Keep that boundary in one place so commands can ask for the same behavior in simulation.',
        'Treat channel numbers, CAN IDs and controller models as hardware-specific configuration. A matching integer does not mean two devices use the same addressing scheme.',
      ],
    },
    {
      title: 'Compare demand with feedback',
      file: 'RollerModel.java',
      context: 'Add this method inside the same simulation class. Give it a made-up encoder reading in rotations per second. These example thresholds are for a classroom trace.',
      code: `public String observation(double measuredRps) {
  if (Math.abs(request) < 0.2) return "Low request";
  if (Math.abs(measuredRps) < 0.1) return "No motion observed";
  return Math.signum(request) == Math.signum(measuredRps)
      ? "Signs agree" : "Check direction";
}`,
      explanation: 'With request 0.4 and reading −3.0, the signs disagree. A single sample cannot identify the cause. Compare the sensor convention with the mechanism’s definition of forward.',
      steps: [
        'Call set first. Feed the observer simulated readings of 0.0, 2.0 and −2.0. The three messages should differ.',
        'Delay, inertia, a disconnected sensor or a stopped mechanism can all produce zero feedback briefly. Look at a time series before drawing conclusions.',
        'A controller reporting a nonzero request does not prove a shaft turned. Use independent sensor feedback when checking a mechanism.',
      ],
    },
  ],
  issues: [
    ['A vendor class cannot be imported', 'Find the exact device family and season in your team’s vendor dependency files. A CAN controller can require a separate library. A PWM example may use a different API.'],
    ['A simulated stop still shows a nonzero request', 'Check that end and interruption both call stop. Trace any default command that might be writing a new request.'],
  ],
  exercise: 'An intake is told to run at 0.6. Its measured speed reads zero for one sample. Can you conclude the motor is stuck?',
  answer: 'No. Confirm the signal is fresh, compare more than one sample and check the encoder source. Separate what the command asked for from what the sensor actually measured.',
  docs: [['Motor controllers in code', 'hardware-apis/motors/using-motor-controllers'], ['PWM controllers', 'hardware-apis/motors/pwm-controllers']],
}

export const feedforward: Lesson = {
  id: 'feedforward',
  title: 'Feedforward',
  description: 'Predict the effort needed for a desired speed, then use feedback to correct what the prediction missed.',
  start: [
    'Why add a prediction if we have PID?',
    'A wheel can need steady voltage to keep spinning even at the correct speed. A proportional controller produces zero correction at zero error. Feedforward estimates the steady effort from the desired motion. Feedback responds to the measured error. The two terms can be added if both use the same output units.',
  ],
  diagram: [['Target', '2 m/s'], ['Model', '3.2 V'], ['Correction', '+0.1 V'], ['Total', '3.3 V']],
  examples: [
    {
      title: 'Estimate steady voltage',
      file: 'SpeedModel.java',
      context: 'Use edu.wpi.first.math.controller.SimpleMotorFeedforward. These made-up simulation gains use meters, seconds and volts. A real mechanism needs its own characterization.',
      code: `private final SimpleMotorFeedforward model =
    new SimpleMotorFeedforward(0.2, 1.5);

public double predictedVolts(double targetMps) {
  return model.calculate(targetMps);
}`,
      explanation: 'The first gain estimates the effort to overcome friction in the requested direction. The second scales with velocity. At +2 m/s, the model predicts 0.2 + 1.5 × 2 = 3.2 V.',
      steps: [
        'The friction term kS changes sign for negative velocity. The velocity term kV scales with signed speed.',
        'At −2 m/s the prediction becomes −3.2 V. At exactly zero this velocity-only calculation returns zero.',
        'This two-gain model omits acceleration. An elevator also needs a gravity term, and an arm’s gravity term depends on angle. Choose the model that describes the mechanism.',
      ],
    },
    {
      title: 'Add a feedback correction',
      file: 'SpeedModel.java',
      context: 'In the same class import edu.wpi.first.math.controller.PIDController. The proportional gain here gives 0.5 volts of correction per meter per second of error.',
      code: `private final PIDController feedback = new PIDController(0.5, 0, 0);

public double requestedVolts(double targetMps, double measuredMps) {
  double prediction = predictedVolts(targetMps);
  double correction = feedback.calculate(measuredMps, targetMps);
  return prediction + correction;
}`,
      explanation: 'At a target of 2.0 and a measurement of 1.8, the error is 0.2 m/s. The correction is 0.1 V, so the total is 3.3 V. These methods compute numbers only.',
      steps: [
        'Use the target for feedforward. Feeding it the measured velocity would reduce the prediction when the wheel is already too slow.',
        'Calculate feedback at a regular interval and keep the controller instance between cycles.',
        'Plot the two components separately. A large correction in the same direction over many trials suggests a mismatch in units, the model or load.',
      ],
    },
  ],
  issues: [
    ['Output seems enormous', 'Check whether the model expects meters per second while the caller supplies RPM. Confirm that all terms being added are volts.'],
    ['The wheel model never settles using P alone', 'Look at the voltage required to maintain speed. With no prediction, a P-only controller may need a persistent error to create that output.'],
  ],
  exercise: 'At a target of 2 m/s, the measurement rises to 2.4. What voltage does this model request?',
  answer: 'The prediction stays 3.2 V. The correction is 0.5 × (2.0 − 2.4) = −0.2 V. The total is 3.0 V.',
  docs: [['Feedforward control', 'advanced-controls/controllers/feedforward'], ['PID control', 'advanced-controls/controllers/pidcontroller']],
}

export const profiles: Lesson = {
  id: 'profiles',
  title: 'Motion Profiles',
  description: 'Turn one distant goal into a stream of reachable position and velocity targets.',
  start: [
    'Why not ask for the final position immediately?',
    'A sudden position jump can demand a large correction. A motion profile plans how quickly the reference should move. A trapezoidal profile accelerates, cruises if there is room, then slows down. On a short move it can start slowing before it reaches maximum speed.',
  ],
  diagram: [['Start', '0 m at rest'], ['Accelerate', 'Up to 2 m/s²'], ['Cruise', 'At most 1 m/s'], ['Goal', '1 m at rest']],
  examples: [
    {
      title: 'Set the motion limits',
      file: 'ProfileModel.java',
      context: 'Import edu.wpi.first.math.trajectory.TrapezoidProfile. Put these fields in a simulation class. A state holds position and velocity, in that order.',
      code: `private final TrapezoidProfile profile = new TrapezoidProfile(
    new TrapezoidProfile.Constraints(1.0, 2.0));
private TrapezoidProfile.State reference =
    new TrapezoidProfile.State(0.0, 0.0);
private final TrapezoidProfile.State goal =
    new TrapezoidProfile.State(1.0, 0.0);`,
      explanation: 'The velocity limit is 1 m/s and the acceleration limit is 2 m/s². From rest the profile needs half a second to reach maximum speed. The endpoint requests zero velocity.',
      steps: [
        'Use the same distance unit throughout. A joint could instead use radians, radians per second and radians per second squared.',
        'In this example the mechanism starts at rest at zero. For a new move from a different state, initialize the reference from the appropriate starting estimate.',
        'The goal is the final state. The reference is the next planned state. The measurement is where the mechanism actually is.',
      ],
    },
    {
      title: 'Advance one control interval',
      file: 'ProfileModel.java',
      context: 'Add this method and call it once per simulated 20 ms cycle. The time argument is a step from the previous reference.',
      code: `public double nextPosition() {
  reference = profile.calculate(0.020, reference, goal);
  return reference.position;
}`,
      explanation: 'At the first step the velocity reaches 0.04 m/s and the planned distance is about 0.0004 m. Pass the new position to a position controller and use the planned velocity for a matching feedforward model.',
      steps: [
        'Save the returned state. Reusing the same initial state with a constant time step would repeat the first 20 ms forever.',
        'For this one-meter move, acceleration and braking each cover 0.25 m. The remaining 0.50 m is covered at 1 m/s. Total planned time is 1.5 seconds.',
        'The reference reaching the goal says the plan finished. Check measured position and velocity separately before declaring the mechanism settled.',
      ],
    },
  ],
  issues: [
    ['The planned position barely moves', 'Check that the updated reference is stored between cycles and that the step is in seconds.'],
    ['The plan finishes before the mechanism catches up', 'Plot reference and measured state together. The profile describes a request. The mechanism may be unable to track those constraints.'],
  ],
  exercise: 'For a 0.20 m move starting and ending at rest, will this profile reach its 1 m/s speed limit?',
  answer: 'No. Accelerating to the limit and braking would need 0.50 m. The shorter move has a triangular velocity profile with no cruise section.',
  docs: [['Trapezoidal profiles', 'advanced-controls/controllers/trapezoidal-profiles'], ['Feedforward', 'advanced-controls/controllers/feedforward']],
}
