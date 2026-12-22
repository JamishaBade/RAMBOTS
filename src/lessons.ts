import { wheelLab, angleLab, pickupLab, feedbackLab, loopLab, readyLab, driveLab, cameraLab, scoreLab, matchLab } from './labs.ts'
import { firstProgram, methods, units, digital, heading, defaults, state } from './javaBasics.ts'
import { vendor, spark, talon, cancoder, io } from './hardware.ts'
import { tuning, sysid, plant } from './controlLabs.ts'
import { limits, jam, elevator, arm, flywheel, climber } from './mechanismLabs.ts'
import { teleop, offsets, moduleControl } from './driveLabs.ts'
import { pathplanner, photon, limelight } from './autoLabs.ts'
import { estimator, coordination, chooser } from './teamLabs.ts'
import { git, review, triage, replay, finalProject } from './competition.ts'
import { setup, objects, lifecycle, composition, controls } from './foundations.ts'
import { motors, feedforward, profiles } from './mechanisms.ts'
import { differential, swerve, odometry, paths, vision } from './navigation.ts'
import { dashboard, testing, capstone } from './integration.ts'
import { intakeGuide } from './intake.ts'
import { projectLesson } from './project.ts'

export type Example = {
  title: string
  context: string
  file: string
  code: string
  explanation: string
  steps: string[]
}

export type Lesson = {
  id: string
  title: string
  description: string
  start: [string, string]
  diagram?: [string, string][]
  sections?: [string, string][]
  related?: string
  issues: [string, string][]
  examples: Example[]
  project?: { file: string; code: string }[]
  exercise: string
  answer: string
  docs: [string, string][]
}

export const docsRoot = 'https://docs.wpilib.org/en/stable/docs/software/'

const functions: Lesson = {
  id: 'functional-interfaces',
  diagram: [
    ['Joystick', 'Driver moves stick'],
    ['Supplier', 'Read on demand'],
    ['Current value', 'A fresh double'],
  ],
  title: 'Functional Interfaces',
  description: 'Use lambdas and method references to pass live joystick values into your robot commands.',
  start: [
    'Why does the stick look frozen?',
    'The robot builds its controls once at startup. The driver moves the stick later. If you ask for a number during setup and keep using it, your command sees the starting position forever. Give the command a function it can call whenever it needs the latest reading. In Java, a functional interface gives that function a type.',
  ],
  examples: [
    {
      title: 'A value vs. a supplier',
      context: 'A `double` holds one reading. This `DoubleSupplier` reads the stick each time you call `getAsDouble()`.',
      file: 'RobotContainer.java',
      code: `double snapshot = driver.getLeftY();
DoubleSupplier live = driver::getLeftY;
DoubleSupplier inverted = () -> -driver.getLeftY();`,
      explanation: 'Put these lines inside a method with a `CommandXboxController` named `driver`. Import `java.util.function.DoubleSupplier`. The method reference delays the read. The lambda also flips the sign so pushing forward gives a positive value on a typical Xbox stick.',
      steps: [
        'The parentheses in `driver.getLeftY()` call the getter immediately. If the stick is centered, snapshot holds 0.0 even after the driver moves.',
        'The double colon in `driver::getLeftY` points to a method on this controller. It matches DoubleSupplier because it needs no arguments and returns a double.',
        'In `() -> -driver.getLeftY()`, the empty parentheses mean no inputs. Everything after the arrow runs when the function is called. At a raw reading of −0.65, the inverted supplier returns +0.65.',
      ],
    },
    {
      title: 'Read on each scheduler cycle',
      context: 'A functional interface has one abstract method. Match the inputs and return type. A `DoubleSupplier` takes no arguments and returns a double. A `Runnable` takes no arguments and returns nothing.',
      file: 'RobotContainer.java',
      code: `private Command watchAxis(DoubleSupplier axis) {
double initial = axis.getAsDouble();
return Commands.run(() -> {
  double current = axis.getAsDouble();
  System.out.printf("Initial %.2f | Now %.2f%n", initial, current);
}).withTimeout(2.0);
}`,
      explanation: 'Add this method to RobotContainer and import `Command` and `Commands` from `edu.wpi.first.wpilibj2.command`. Bind `driver.a().onTrue(watchAxis(driver::getLeftY))` in configureBindings. The initial read happens when you build the binding. The Runnable runs repeatedly during the two-second test. Use simulation for this console experiment.',
      steps: [
        'During setup, Java calls watchAxis to create a command. The first `getAsDouble()` runs immediately and saves a number in initial.',
        'Pressing A schedules the command. The scheduler is the WPILib code that runs scheduled actions each robot cycle. It calls the function passed to `Commands.run`.',
        'Move the stick between cycles. The next read changes current while initial stays fixed. A centered start followed by +0.65 prints `Initial 0.00 | Now 0.65`.',
      ],
    },
    {
      title: 'Reuse a supplier with a deadband',
      context: 'A centered stick can report a small nonzero value. A deadband treats small readings as zero. Add this helper to RobotContainer with `edu.wpi.first.math.MathUtil` and the same DoubleSupplier import.',
      file: 'RobotContainer.java',
      code: `private DoubleSupplier forwardInput(DoubleSupplier raw) {
return () -> MathUtil.applyDeadband(-raw.getAsDouble(), 0.08);
}`,
      explanation: 'Try `watchAxis(forwardInput(driver::getLeftY))` in place of the original watchAxis call. The watcher still sees a DoubleSupplier. It does not need to know about the sign or the deadband.',
      steps: [
        'The helper returns a new function. Each call reads raw once, reverses its sign and applies the deadband.',
        'A raw reading of −0.04 becomes zero. At −0.54, the remaining range is rescaled, giving (0.54 − 0.08) ÷ (1 − 0.08) = 0.50.',
        'Test without a controller by passing `() -> -0.54`. The same helper should return a supplier whose reading is about 0.50.',
      ],
    },
  ],
  issues: [
    ['Java expects a DoubleSupplier but got a double', 'Use `driver::getLeftY` when passing the function. Use `driver.getLeftY()` when the caller wants a number right now.'],
    ['The supplier still returns a constant', 'Look inside the lambda. If it returns a saved variable, it will repeat that value. Read the controller inside the function and call the function inside the repeated action.'],
  ],
  exercise: 'Suppose you write `DoubleSupplier axis = () -> snapshot;`. Will the value follow the stick? Try moving the slider and predict what each call would return.',
  answer: 'No. That lambda returns the same captured local value each time. Move the read inside the lambda with `() -> driver.getLeftY()` or use `driver::getLeftY`. Call the supplier each cycle to see changes.',
  docs: [['Treating functions as data', 'basic-programming/functions-as-data'], ['Joysticks', 'basic-programming/joystick']],
}

const commands: Lesson = {
  id: 'commands',
  diagram: [
    ['Initialize', 'Once at start'],
    ['Execute', 'Every cycle'],
    ['Check finish', 'Repeat if false'],
    ['End', 'Finish or cancel'],
  ],
  title: 'Command Basics',
  description: 'Follow a command from its first scheduler tick to its final cleanup, including interruptions.',
  start: [
    'Who runs the command?',
    'A command describes one robot action, such as collecting a piece. The scheduler keeps track of the active actions and gives each a turn every robot loop. Building a command prepares the instructions. Scheduling it puts those instructions to work. This lets an intake run while the driver is steering.',
  ],
  examples: [
    {
      title: 'Trace the command lifecycle',
      context: 'The command-based template calls the scheduler in `robotPeriodic()`, typically every 20 ms. A command initializes once, executes each cycle, and ends when it finishes or is interrupted.',
      file: 'RobotContainer.java',
      code: `private Command traceCommand() {
return Commands.print("Started")
    .andThen(Commands.waitSeconds(1.0))
    .finallyDo(interrupted ->
        System.out.println(interrupted ? "Interrupted" : "Done"));
}`,
      explanation: 'Use WPILib’s `Command` and `Commands` in RobotContainer. Bind `driver.a().whileTrue(traceCommand())` in configureBindings with a CommandXboxController. In simulation, hold A for a full second, then try a quick tap. The wait lets other commands keep running.',
      steps: [
        'On a press, the sequence begins and prints Started. This is the one-time setup stage, called `initialize()`.',
        'The wait checks elapsed time as the scheduler runs. Each cycle, active commands get an `execute()` call and a finish check through `isFinished()`.',
        'Hold A past the wait and the sequence ends normally. Release early and it ends by cancellation. `finallyDo` observes the interrupted flag that distinguishes the two paths.',
      ],
    },
    {
      title: 'Reserve a subsystem',
      context: 'A requirement tells the scheduler which subsystem a command controls. Two running commands cannot require the same subsystem. By default, a new conflicting command interrupts the running one.',
      file: 'RobotContainer.java',
      code: `private Command timedIntake(Intake intake) {
return Commands.startEnd(
    () -> intake.setSpeed(0.4),
    intake::stop,
    intake
).withTimeout(1.5);
}`,
      explanation: 'Use the Intake class from Subsystems. The last argument declares the requirement. The start action sets the requested speed once. The end action runs both when the timeout expires and when a conflicting command takes over.',
      steps: [
        'The first function sets a persistent request on the simulated intake. `startEnd` runs that start function once per schedule.',
        'The second function supplies cleanup. The double colon passes the stop method so it can run later.',
        'The third argument identifies the shared mechanism. Without it, the scheduler would have no way to infer that the code writes to Intake.',
      ],
    },
    {
      title: 'Write the lifecycle explicitly',
      context: 'Use a command class when an action needs its own state. Create this class in your commands package. Import `Command`, `edu.wpi.first.wpilibj.Timer` and the simulated Intake class.',
      file: 'CollectForTime.java',
      code: `public class CollectForTime extends Command {
private final Intake intake;
private final Timer timer = new Timer();

public CollectForTime(Intake intake) {
  this.intake = intake;
  addRequirements(intake);
}

@Override
public void initialize() { timer.restart(); }

@Override
public void execute() { intake.setSpeed(0.4); }

@Override
public boolean isFinished() { return timer.hasElapsed(1.5); }

@Override
public void end(boolean interrupted) {
  timer.stop();
  intake.stop();
}
}`,
      explanation: 'Try `driver.x().onTrue(new CollectForTime(intake))` in configureBindings. Compare it with the shorter timedIntake factory. This version refreshes its request every cycle and explicitly checks the timer.',
      steps: [
        'The constructor runs when the binding is built. It remembers the subsystem and tells WPILib which object to reserve.',
        'The timer restarts in initialize, so a second press after completion gets another full 1.5 seconds.',
        'WPILib calls end with false on normal completion and true on cancellation. Stop the intake in both cases. Waiting inside execute would delay every other action.',
      ],
    },
  ],
  issues: [
    ['The second run ends immediately', 'Reset timers and counters in initialize. A command object created once in configureBindings can be scheduled many times.'],
    ['The driver controls stop responding during a wait', 'Check for a sleep or a loop waiting on a sensor. Return from execute promptly and test the condition in isFinished, or compose a wait command.'],
  ],
  exercise: 'Schedule `timedIntake(intake)` and interrupt it after 0.3 s with another command that requires intake. What speed does the first command leave behind?',
  answer: 'Its end action calls stop before the next command initializes. The stored speed becomes zero, and the next command can then set its own speed.',
  docs: [['Commands', 'commandbased/commands'], ['The command scheduler', 'commandbased/command-scheduler']],
}

const triggers: Lesson = {
  id: 'triggers',
  diagram: [
    ['Press A', 'False becomes true'],
    ['Hold A', 'Collect runs'],
    ['Release A', 'Cancel and stop'],
  ],
  title: 'Triggers & Bindings',
  description: 'Learn how pressing A starts the intake and why releasing A makes it stop.',
  start: [
    'How does a button become an action?',
    'A trigger answers a true-or-false question. Is A pressed? Is a piece present? A binding tells WPILib which command to schedule when that answer changes. Use `onTrue` for one action per press, `onFalse` for a release, and `whileTrue` when releasing should cancel the action.',
  ],
  examples: [
    {
      title: 'Connect the A button',
      context: 'In RobotContainer, import `edu.wpi.first.wpilibj2.command.button.CommandXboxController` and your Intake class from Subsystems. Use the existing configureBindings method and call it once from the constructor.',
      file: 'RobotContainer.java',
      code: `private final CommandXboxController driver =
  new CommandXboxController(0);
private final Intake intake = new Intake();

private void configureBindings() {
driver.a().whileTrue(intake.collect());
}`,
      explanation: 'The controller uses Driver Station port 0. The scheduler sees the rising edge of A and schedules collect. On release it cancels the running command, which calls stop. If collect finishes early, holding A will not restart it. Release and press again.',
      steps: [
        'Build the binding during setup. Calling `intake.collect()` here creates the command and leaves the speed unchanged.',
        'A rising edge means that last cycle A was up and this cycle it is down. The scheduler starts the command and the request becomes 0.4.',
        'Release creates a falling edge. The running command gets canceled and its end action restores 0.0. Follow those same steps in the simulator.',
      ],
    },
    {
      title: 'Use a sensor as a trigger',
      context: 'Put this inside configureBindings. Assume a `DigitalInput` field named `beam` that reads false when blocked. Import `Trigger` from the button package and `Commands` from the command package.',
      file: 'RobotContainer.java',
      code: `Trigger hasPiece = new Trigger(() -> !beam.get())
  .debounce(0.05);

hasPiece.onTrue(Commands.print("Piece detected"));
hasPiece.onFalse(Commands.print("Piece cleared"));`,
      explanation: 'The default debounce filters rising edges. A blocked beam must stay blocked for 50 ms to register. Clearing the beam falls through immediately on the next poll. Check the sensor polarity in simulation or with telemetry.',
      steps: [
        'Negating `beam.get()` turns the assumed active-low electrical signal into a positive statement. True now means a piece is present.',
        'A short flicker should not count as a piece. The debouncer checks the signal across polls, so the exact detection time depends on the scheduler period.',
        'Each print command runs once per matching transition. A sustained blockage produces a single detected message.',
      ],
    },
    {
      title: 'Combine a button and a sensor',
      context: 'In the same configureBindings method, reuse hasPiece from the previous example and the simulated intake. Bind X to collect only while the beam is clear.',
      file: 'RobotContainer.java',
      code: `Trigger wantsPiece = driver.x().and(hasPiece.negate());
wantsPiece.whileTrue(intake.collect());`,
      explanation: 'The whole expression is a trigger. It is true only when X is pressed and hasPiece is false. Moving either input can create a rising or falling edge.',
      steps: [
        'Hold X with a clear beam. The combined condition becomes true and starts collection.',
        'Block the beam long enough to pass the debounce. The combined condition becomes false, so collection stops.',
        'Clear the beam while still holding X. The combined trigger rises again and collection restarts. If you need a fresh press for every piece, bind X alone to the limited command from Subsystems instead.',
      ],
    },
  ],
  issues: [
    ['The same press schedules several actions', 'Look for repeated calls to configureBindings or duplicate bindings. Register them once during setup.'],
    ['Holding the button does not repeat an instant command', 'A whileTrue binding schedules on a transition. Choose a continuous command for a repeated action and give it cleanup for release.'],
  ],
  exercise: 'Replace `whileTrue` with `onTrue` on the A binding. With the continuous collect command, what happens after a quick tap?',
  answer: 'The press schedules collect, and the release no longer cancels it. Use whileTrue for hold-to-run behavior or give the command an explicit finish condition.',
  docs: [['Binding commands to triggers', 'commandbased/binding-commands-to-triggers'], ['Digital inputs', 'hardware-apis/sensors/digital-inputs-software']],
}

const sensors: Lesson = {
  id: 'sensors',
  diagram: [
    ['Wheel turns', 'Half a revolution'],
    ['Encoder', '128 pulse cycles'],
    ['Distance', 'About 0.157 m'],
  ],
  title: 'Sensors & Encoders',
  description: 'Convert raw sensor data into meaningful units and check the direction before using feedback.',
  start: [
    'How far did the wheel actually move?',
    'A speed request tells you what the code asked for. An encoder reports how far a shaft turned. A quadrature encoder sends two pulse signals. Their order tells WPILib the direction, and the count tells you how much rotation occurred. To estimate travel on the floor, you also need the wheel size, gearing and a wheel that is gripping the floor.',
  ],
  examples: [
    {
      title: 'Scale encoder pulses',
      context: 'For a quadrature encoder mounted directly on a 0.10 m diameter wheel, assume 256 full signal cycles per revolution. Import `edu.wpi.first.wpilibj.Encoder`. Put these members in a Wheel subsystem with DIO channels 0 and 1 available.',
      file: 'Wheel.java',
      code: `private final Encoder encoder = new Encoder(0, 1);

public Wheel() {
double circumferenceMeters = Math.PI * 0.10;
encoder.setDistancePerPulse(circumferenceMeters / 256.0);
}

public double distanceMeters() {
return encoder.getDistance();
}`,
      explanation: 'WPILib uses a full pulse cycle for distance per pulse, independent of decoding mode. If the datasheet reports edges, convert to cycles first. With this scale, getRate returns meters per second. One forward wheel turn should yield about +0.314 m.',
      steps: [
        'A wheel moves one circumference per revolution without slipping. Diameter times π gives about 0.314 meters for this wheel.',
        'Divide by 256 full cycles. Each cycle represents about 0.00123 meters. A half turn produces 128 cycles, or about 0.157 meters.',
        'Keep the conversion in the subsystem. Callers can ask for meters without needing to know which encoder is installed.',
      ],
    },
    {
      title: 'Measure from a starting point',
      context: 'In the same class, record a baseline at the start of a move. Other commands can keep using the absolute accumulated distance.',
      file: 'Wheel.java',
      code: `private double startMeters;

public void markStart() {
startMeters = distanceMeters();
}

public boolean traveled(double meters) {
return Math.abs(distanceMeters() - startMeters) >= meters;
}`,
      explanation: 'Call markStart once before polling traveled with a positive target. This checks displacement magnitude in either direction. Remove Math.abs for a forward-only check and verify your sign convention first.',
      steps: [
        'If the encoder already reads 2.1 m, markStart remembers 2.1. The encoder can continue accumulating distance.',
        'At 2.4 m the displacement is about 0.3 m. A 0.5 m target is still ahead. At 2.7 m the condition is true.',
        'Driving forward 0.4 m and back 0.4 m gives zero displacement. Measuring total path length would require summing absolute changes each cycle.',
      ],
    },
    {
      title: 'Watch for a distance in a command',
      context: 'Add this inside Wheel, which extends SubsystemBase. Import WPILib’s Command and Commands. In simulation, change the encoder input externally. This observer never requests motion.',
      file: 'Wheel.java',
      code: `public Command watchHalfMeter() {
return runOnce(this::markStart)
    .andThen(Commands.waitUntil(() -> traveled(0.5)))
    .withTimeout(3.0)
    .finallyDo(interrupted -> System.out.println(
        "Reached target = " + traveled(0.5)));
}`,
      explanation: 'The first step saves the baseline. The next step checks for displacement on later cycles. A timeout keeps the command from waiting forever if the reading stays flat.',
      steps: [
        'Begin with a simulated distance of 1.0 m. Schedule the command and wait for the start value to be recorded.',
        'Change the distance to 1.6 m before three seconds pass. The console should report true. Repeat without changing the distance and expect false.',
        'The initial runOnce requires Wheel, so the sequence reserves it throughout the wait. If a different command also requires Wheel, scheduling this observer can interrupt that command.',
      ],
    },
  ],
  issues: [
    ['The distance is four times too large or small', 'Check whether the encoder specification uses full cycles or individual edges. Then check the number of encoder revolutions per wheel revolution.'],
    ['The target keeps moving away', 'Check the sign of the reading and make sure markStart is called once. Updating the baseline every cycle leaves almost no displacement.'],
  ],
  exercise: 'If the encoder shaft makes three rotations for each wheel rotation, what should the divisor in setDistancePerPulse be?',
  answer: 'Use 768. Each wheel revolution now produces 3 × 256 full cycles. A factor-of-three distance error is a good reason to check gearing.',
  docs: [['Encoders in software', 'hardware-apis/sensors/encoders-software'], ['Digital inputs', 'hardware-apis/sensors/digital-inputs-software']],
}

const pid: Lesson = {
  id: 'pid',
  diagram: [
    ['Target', '0.60 m'],
    ['Subtract height', '0.60 − 0.50 m'],
    ['Multiply by P', '0.10 × 2.0'],
    ['Correction', '+0.20 output'],
  ],
  title: 'PID Control',
  description: 'Calculate a correction from a target and a measurement, then decide when the mechanism has settled.',
  start: [
    'How does the robot know how much to correct?',
    'Imagine a lift at 0.50 m with a target, or setpoint, of 0.60 m. It needs another 0.10 m. A feedback controller measures that gap every cycle. P responds to the current error, I accumulates error over time, and D responds to how fast the error changes. Start with P alone in a simulation so you can explain each output.',
  ],
  examples: [
    {
      title: 'Calculate a bounded output',
      context: 'Use these members in a simulation class. Import `edu.wpi.first.math.controller.PIDController` and `edu.wpi.first.math.MathUtil`. The example uses meters, a 20 ms loop, and illustrative proportional gain only.',
      file: 'LiftModel.java',
      code: `private final PIDController pid = new PIDController(2.0, 0, 0);

public double update(double heightMeters) {
double output = pid.calculate(heightMeters, 0.6);
return MathUtil.clamp(output, -0.5, 0.5);
}`,
      explanation: 'Call update once per loop. Error is target minus measurement. At 0.5 m, the 0.1 m error gives +0.2 output. At 0.1 m the raw output is +1.0 and the clamp limits it to +0.5. These numbers only model a controller, with no motor connection.',
      steps: [
        'Create the controller once. The three constructor numbers are the P, I and D gains. With I and D at zero, the raw output is twice the current error.',
        'Pass the measurement first and the setpoint second. Below the goal the correction is positive. Above it the correction turns negative.',
        'Clamping limits the size of the request. It does not enforce physical travel limits or predict the actual speed of a lift.',
      ],
    },
    {
      title: 'Check position and motion',
      context: 'Add these methods to LiftModel. Reset controller history once at the start of a move. Call settled after updating the measurement.',
      file: 'LiftModel.java',
      code: `public void beginMove() {
pid.reset();
pid.setTolerance(0.01, 0.03);
}

public boolean settled() {
return pid.atSetpoint();
}`,
      explanation: 'For this fixed target, the error must be below 1 cm in magnitude and changing more slowly than 3 cm/s. A position tolerance alone can declare success while crossing the target at speed.',
      steps: [
        'Reset before a new move so the controller starts with clean history. Repeating reset on every cycle would discard the history needed by I and D.',
        'Suppose the error drops from 0.009 m to 0.005 m over 0.02 s. The position is close enough but the error changed at 0.20 m/s, too fast for the chosen tolerance.',
        'At the same 0.005 m error on the next sample, the error rate becomes zero. Now both checks can pass. The rate check works even with the derivative gain set to zero.',
      ],
    },
    {
      title: 'Close the loop in a model',
      context: 'Put this static method inside LiftModel with update, beginMove and settled. Call it from a desktop test with `LiftModel.simulate()`. Each iteration represents 20 ms. This simplified model treats one output unit as one meter per second.',
      file: 'LiftModel.java',
      code: `public static void simulate() {
LiftModel lift = new LiftModel();
double height = 0.1;
lift.beginMove();
for (int tick = 0; tick < 200; tick++) {
  double output = lift.update(height);
  if (lift.settled()) {
    System.out.printf("Settled at %.3f m%n", height);
    return;
  }
  height += output * 0.020;
}
System.out.println("Still moving after four simulated seconds");
}`,
      explanation: 'The output changes the height used by the next calculation. That feedback is what closes the loop. Run this finite experiment in a desktop test. In robot code the scheduler already supplies the loop.',
      steps: [
        'At 0.10 m the output is capped at 0.50. One step adds 0.50 × 0.020 = 0.010 m, giving 0.11 m.',
        'As the gap shrinks, so does the proportional output. Expect the program to report around 0.590 m, within a centimeter of the target.',
        'Try a P gain of zero and predict the timeout. The model leaves out gravity, friction and inertia, so its gains are specific to this exercise.',
      ],
    },
  ],
  issues: [
    ['The correction pushes away from the goal', 'Check target minus measurement with two hand-picked values. Confirm a positive simulated output increases the measured height.'],
    ['The controller never reports settled', 'Check units, the interval between updates, and the change in error. A noisy signal can violate the second tolerance even when the average height looks correct.'],
  ],
  exercise: 'Predict the clamped output for 0.8 m. What would a positive output at that height suggest about the sign or arguments?',
  answer: 'The error is −0.2 m, so the output is −0.4. If you see +0.4, check whether the measurement and setpoint were swapped.',
  docs: [['PID control in WPILib', 'advanced-controls/controllers/pidcontroller']],
}

const autonomous: Lesson = {
  id: 'autonomous',
  diagram: [
    ['Collect', '1.00 second'],
    ['Wait', '0.25 seconds'],
    ['Collect again', '0.50 seconds'],
    ['End', 'Request zero'],
  ],
  title: 'Autonomous',
  description: 'Compose short commands into a timed routine and handle the transition into teleop.',
  start: [
    'How does a routine know what comes next?',
    'Autonomous runs a plan without the driver pressing buttons. Each step needs a clear finish condition. A sequence starts its next command only after the current one finishes. Sketch each action, what makes it end, and what should happen if a sensor never changes.',
  ],
  examples: [
    {
      title: 'Sequence a simulated intake',
      context: 'In RobotContainer, use the simulated Intake from Subsystems and WPILib’s `Command` and `Commands`. Return a new composition each time the template asks for an autonomous command.',
      file: 'RobotContainer.java',
      code: `public Command getAutonomousCommand() {
return Commands.sequence(
    intake.collect().withTimeout(1.0),
    Commands.waitSeconds(0.25),
    intake.collect().withTimeout(0.5)
);
}`,
      explanation: 'Each collect call creates a separate command instance. The sequence owns the union of its requirements, so it holds intake even during the wait. Each timeout triggers the stop action before the next step.',
      steps: [
        'For about the first second the request is 0.4. When the timeout expires, collect ends and sets the speed to zero.',
        'The wait keeps the intake idle for roughly a quarter second while the scheduler continues servicing the rest of the robot.',
        'The second collection starts around 1.25 s and ends around 1.75 s. Transitions happen on scheduler cycles, so the observed times can be slightly later.',
      ],
    },
    {
      title: 'Cancel at the mode change',
      context: 'Compare this with your Robot class in the command-based template. Import Command and CommandScheduler from `edu.wpi.first.wpilibj2.command`. Use your RobotContainer field in place of `container` and keep the scheduler call in robotPeriodic.',
      file: 'Robot.java',
      code: `private Command auto;

@Override
public void autonomousInit() {
auto = container.getAutonomousCommand();
if (auto != null) CommandScheduler.getInstance().schedule(auto);
}

@Override
public void teleopInit() {
if (auto != null) auto.cancel();
}`,
      explanation: 'Keep the scheduled instance so you can cancel that exact routine if it is still active. Calling getAutonomousCommand again would build a different command.',
      steps: [
        'WPILib calls autonomousInit once on entering autonomous. The null check lets a project return no routine.',
        'The command scheduler runs the active routine each cycle through the call already in robotPeriodic. Rebuilding and scheduling a routine there would continually restart it.',
        'When teleop begins, cancel the saved instance. The active child command receives cleanup. If the routine already finished, cancellation has no effect.',
      ],
    },
    {
      title: 'Choose the next step from a sensor',
      context: 'In RobotContainer, use the complete Intake from Subsystems and import `java.util.function.BooleanSupplier`. For a simulation, return `collectAndCheck(driver.b())` from getAutonomousCommand and use B as the sensor.',
      file: 'RobotContainer.java',
      code: `private Command collectAndCheck(BooleanSupplier hasPiece) {
return Commands.sequence(
    intake.collectUntilFull(hasPiece),
    Commands.either(
        Commands.print("Piece present"),
        Commands.print("No piece, skip scoring"),
        hasPiece
    )
);
}`,
      explanation: 'The collection step can finish because of the sensor or the two-second timeout. Check the sensor again before deciding whether the next action makes sense.',
      steps: [
        'The first child is the limited command from the intake guide. It skips collection if the sensor already reports a piece.',
        'Commands.either evaluates the condition when that step starts. A true value selects the first print command. A false value selects the second.',
        'Hold the simulated B signal through the check, then repeat with B released throughout. Compare the messages. Canceling the entire sequence early skips the check.',
      ],
    },
  ],
  issues: [
    ['The routine never reaches its second step', 'Look at the first child. A continuous command like collect needs a sensor condition, a timeout or another way to finish.'],
    ['WPILib says the command is already composed', 'Call a factory again for a fresh command at each position. Avoid placing one command instance in several compositions or scheduling it separately after composing it.'],
  ],
  exercise: 'Predict the requested intake speed about 1.1 seconds into the routine and again at 1.5 seconds. Check it in simulation.',
  answer: 'It should be zero during the wait, then 0.4 during the second collect. Allow a few scheduler ticks around each transition.',
  docs: [['Command compositions', 'commandbased/command-compositions'], ['Structuring a robot project', 'commandbased/structuring-command-based-project']],
}

const debugging: Lesson = {
  id: 'debugging',
  diagram: [
    ['Input', 'Was A pressed?'],
    ['Command', 'Did it start?'],
    ['Request', 'Did speed change?'],
    ['Sensor', 'Did it move?'],
  ],
  title: 'Debugging & Logs',
  description: 'Use timestamps to tell whether an input, a binding, or a command caused unexpected behavior.',
  start: [
    'Where did the signal disappear?',
    'Suppose the driver presses A and the intake stays still. Work through the chain in order. Did the controller report A? Did the command start? Did the intake receive a request? Did a sensor measure movement? Compare readings from the same moment so the first missing change tells you where to look.',
  ],
  examples: [
    {
      title: 'Record a joystick signal',
      context: 'Import `edu.wpi.first.wpilibj.DataLogManager` and `edu.wpi.first.util.datalog.DoubleLogEntry`. Put these members in RobotContainer with a CommandXboxController named driver. Start DataLogManager once at robot startup.',
      file: 'RobotContainer.java',
      code: `private final DoubleLogEntry axisLog =
  new DoubleLogEntry(DataLogManager.getLog(), "/Driver/LeftY");

public void logInputs() {
axisLog.append(driver.getLeftY());
}`,
      explanation: 'Use `DataLogManager.start()` to start logging. Call `container.logInputs()` from robotPeriodic each cycle. Create the log entry once. Open the resulting .wpilog in a log viewer and look for /Driver/LeftY.',
      steps: [
        'The field defines a stream of timestamped numbers. Give each signal a distinct name so the viewer can plot it separately.',
        'A call to append records one sample. Move the simulated stick away from center and back to create a recognizable test pattern.',
        'A flat line means the recorded value stayed fixed. A missing stream suggests a different problem, such as logInputs never being called or opening the wrong run.',
      ],
    },
    {
      title: 'Mark command transitions',
      context: 'Add this in configureBindings with the simulated Intake from Subsystems. Use the same DataLogManager import. Record edges once so the log stays readable.',
      file: 'RobotContainer.java',
      code: `driver.a().whileTrue(
  intake.collect()
      .beforeStarting(() -> DataLogManager.log("Intake start"))
      .finallyDo(interrupted ->
          DataLogManager.log("Intake end, interrupted=" + interrupted))
);`,
      explanation: 'In simulation, press A twice and look for two start and end pairs. A normal release cancels a held command, so interrupted=true is expected. A missing start message points toward the binding, disabled state, or a requirement conflict.',
      steps: [
        'Replace the original A binding for this test so only one command competes for the intake.',
        'The start message marks the beginning of the composition. Allow a scheduler cycle for the inner collection action to run.',
        'The end message records how the outer command finished. Match its timestamp with the release or any other action that requires Intake.',
      ],
    },
    {
      title: 'Compare button and request together',
      context: 'Add these fields and method in RobotContainer. Import `edu.wpi.first.util.datalog.BooleanLogEntry` alongside DoubleLogEntry. Use the same driver and intake objects as the binding.',
      file: 'RobotContainer.java',
      code: `private final BooleanLogEntry buttonLog =
  new BooleanLogEntry(DataLogManager.getLog(), "/Driver/A");
private final DoubleLogEntry requestLog =
  new DoubleLogEntry(DataLogManager.getLog(), "/Intake/Request");

public void logIntake() {
buttonLog.append(driver.getHID().getAButton());
requestLog.append(intake.getRequestedSpeed());
}`,
      explanation: 'Call `container.logIntake()` just after the scheduler in robotPeriodic. Under the simple whileTrue binding, a sustained A press should line up with a 0.4 request. On release it should return to zero.',
      steps: [
        'If the A trace stays false through a long press, verify which controller port the simulation is using.',
        'If A changes but the request stays zero, check for a command start message. Then look for an immediate interruption or a finish condition.',
        'A changing request confirms only that the software requested movement. A real mechanism would need an independent measurement such as an encoder rate to confirm motion.',
      ],
    },
  ],
  issues: [
    ['The console floods with repeated messages', 'Use numeric log entries for continuous signals. Print text only for transitions such as a start, a stop or a change in mode.'],
    ['The button and request disagree for one sample', 'Check when each stream is recorded relative to the scheduler. Subsystem periodic runs before command execution. Compare a sustained press before treating a one-cycle shift as a fault.'],
  ],
  exercise: 'The stick trace changes, but a command reports a constant value. What two readings would you compare next?',
  answer: 'Log the raw controller getter and the value used in execute on the same cycle. A changing getter and flat command value suggest a captured snapshot. Trace where the command was built and when the supplier is called.',
  docs: [['Recording data logs', 'telemetry/datalog'], ['The command scheduler', 'commandbased/command-scheduler']],
}

export const stages = [
  {
    title: 'Foundations',
    outcome: 'Read a project tree, run a Java file and turn a motor reading into wheel speed.',
    lessons: [projectLesson, setup, firstProgram, methods, objects, units],
    lab: wheelLab,
  },
  {
    title: 'WPILib basics',
    outcome: 'Follow one robot cycle and interpret a live stick, switch, encoder and gyro.',
    lessons: [lifecycle, functions, controls, digital, sensors, heading],
    lab: angleLab,
  },
  {
    title: 'Commands & input',
    outcome: 'Give a subsystem one owner and predict the effect of an interruption or a lost reading.',
    lessons: [commands, intakeGuide, triggers, defaults, composition, state],
    lab: pickupLab,
  },
  {
    title: 'Hardware & APIs',
    outcome: 'Use vendor libraries and design a sensor interface you can replace in tests.',
    lessons: [motors, vendor, spark, talon, cancoder, io],
    lab: feedbackLab,
  },
  {
    title: 'Feedback & motion',
    outcome: 'Measure error, predict motion and test a controller against a model.',
    lessons: [pid, feedforward, profiles, tuning, sysid, plant],
    lab: loopLab,
  },
  {
    title: 'Mechanisms',
    outcome: 'Model a lift, intake, arm, shooter and climber with explicit failure cases.',
    lessons: [limits, jam, elevator, arm, flywheel, climber],
    lab: readyLab,
  },
  {
    title: 'Drive & navigation',
    outcome: 'Compute wheel requests, check module alignment and track position on the field.',
    lessons: [differential, teleop, swerve, offsets, moduleControl, odometry],
    lab: driveLab,
  },
  {
    title: 'Auto & vision',
    outcome: 'Plan an autonomous run and decide when a camera observation is usable.',
    lessons: [autonomous, paths, pathplanner, vision, photon, limelight],
    lab: cameraLab,
  },
  {
    title: 'Integration & testing',
    outcome: 'Combine a chooser, commands, logging and repeatable tests in a practice robot.',
    lessons: [dashboard, estimator, coordination, chooser, testing, capstone],
    lab: scoreLab,
  },
  {
    title: 'Competition skills',
    outcome: 'Review a change, isolate a failure and hand off a tested match simulation.',
    lessons: [debugging, git, review, triage, replay, finalProject],
    lab: matchLab,
  },
]

export const lessons = stages.flatMap(stage => stage.lessons)
