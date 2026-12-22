import type { Lesson } from './lessons'

const libraries: [string, string] = ['Manage vendor libraries', 'vscode-overview/3rd-party-libraries']
const statusSignals: [string, string] = ['Phoenix 6 status signals', 'https://v6.docs.ctr-electronics.com/en/stable/docs/api-reference/api-usage/status-signals.html']

export const vendor: Lesson = {
  id: 'vendordeps',
  title: 'Vendor Libraries',
  description: 'Find out where a class comes from and prove the whole team can build with it.',
  start: [
    'Why is an import red?',
    'Java needs the compiled library behind an import. WPILib provides classes under edu.wpi.first. Device manufacturers also ship libraries. A vendor dependency file in vendordeps tells GradleRIO which versions and platform files to fetch. The import only tells Java which class name you mean.',
  ],
  diagram: [['vendordeps', 'Version file'], ['Gradle', 'Fetch libraries'], ['Java', 'Resolve import']],
  examples: [{
    title: 'Check a dependency without connecting a motor',
    file: 'LibraryCheck.java',
    context: 'In a spare WPILib 2026 Java project, open the WPILib vendor dependency manager in VS Code. Install the matching REVLib release from the vendor list, or use the official version URL provided by REV. Put this class beside Robot.java.',
    code: `package frc.robot;

import com.revrobotics.spark.SparkMax;

public class LibraryCheck {
  static String deviceType() {
    return SparkMax.class.getName();
  }
}`,
    explanation: 'Run WPILib Build Robot Code from the command palette. Compiling this file proves Java can find SparkMax. It creates no device. Calling the method would return the full name com.revrobotics.spark.SparkMax.',
    steps: [
      'Open vendordeps and compare the name, year and version with a teammate’s working build. Commit the dependency description so a clean checkout can fetch the same libraries.',
      'Read the first build error. A failed download, a missing class and a changed method signature need different fixes. Resolve downloads before chasing import errors.',
      'For Phoenix 6, PhotonLib or PathPlannerLib, repeat with the library for your WPILib year. Use the matching version of the Java reference. A successful compile alone cannot confirm firmware or hardware compatibility.',
    ],
  }],
  issues: [['It only builds on one laptop', 'Check for a missing tracked vendor file and a cached dependency on the working machine. Try a clean checkout and a build while online. Refresh the Java project if only the editor is confused.']],
  exercise: 'A teammate shares just LibraryCheck.java with a clean command-based project. What must they install and how would you verify it?',
  answer: 'Install the matching REVLib dependency, confirm the new JSON in vendordeps and run a Gradle build from the directory containing gradlew. The import should resolve even with the robot disconnected.',
  docs: [libraries, ['REVLib configuration', 'https://docs.revrobotics.com/revlib/spark/configuring-a-spark']],
}

export const spark: Lesson = {
  id: 'spark',
  title: 'REV SPARK MAX',
  description: 'Describe encoder units in REVLib and predict the numbers a wheel should report.',
  start: [
    'Why does the encoder say five when the wheel turned once?',
    'A NEO motor’s integrated encoder measures the motor shaft. Here five motor turns move a wheel through one turn. We want distance in meters and speed in meters per second. REVLib lets us configure the position and velocity conversions independently.',
  ],
  diagram: [['Shaft', '5 rotations'], ['Reduction', '5 to 1'], ['Wheel', '0.314 m']],
  examples: [{
    title: 'Build a configuration as data',
    file: 'WheelConfig.java',
    context: 'Use REVLib 2026 in a practice project. This class prepares a SPARK MAX configuration for a 0.10 m diameter wheel. It never applies the configuration or writes output.',
    code: `import com.revrobotics.spark.config.SparkMaxConfig;

public class WheelConfig {
  static SparkMaxConfig create() {
    double metersPerTurn = Math.PI * 0.10 / 5.0;
    SparkMaxConfig config = new SparkMaxConfig();
    config.encoder
        .positionConversionFactor(metersPerTurn)
        .velocityConversionFactor(metersPerTurn / 60.0);
    return config;
  }
}`,
    explanation: 'One motor rotation covers about 0.06283 m. The default velocity is motor RPM, so the velocity factor also converts minutes to seconds. At 300 RPM, predict about 0.314 m/s.',
    steps: [
      'The factory creates a new configuration object. Changing this object leaves any existing controller untouched.',
      'In a reviewed hardware adapter the team chooses the correct motor type, reset and persistence options, calls configure during setup and checks the returned status. Keep persistent configuration writes out of periodic.',
      'Once applied, read position and velocity from the relative encoder in the chosen units. Keep a calibration worksheet with diameter, reduction and direction. A second unit conversion downstream would shrink both values.',
    ],
  }],
  issues: [['Position seems correct but velocity is huge', 'Compare position change over one second with the velocity reading at steady speed. A factor of sixty suggests that the position factor was reused for RPM.']],
  exercise: 'A replacement gearbox takes ten motor rotations per wheel turn. Predict the distance for ten motor turns and the speed at 600 RPM after updating the factor.',
  answer: 'Both numbers are approximately 0.314 in their respective units. Ten motor rotations now cover one circumference and 600 RPM supplies ten motor rotations per second.',
  docs: [['Configure a SPARK', 'https://docs.revrobotics.com/revlib/spark/configuring-a-spark'], libraries],
}

export const talon: Lesson = {
  id: 'talon',
  title: 'CTRE Talon FX',
  description: 'Read Phoenix 6 feedback, recognize an invalid sample and keep its units explicit.',
  start: [
    'Does a missing measurement mean stopped?',
    'Zero is a valid speed. Missing data is a different situation. Phoenix 6 wraps a sensor reading in a status signal with a value, status and timing information. Decide what to do with invalid data before feeding that measurement to a controller.',
  ],
  diagram: [['Signal', 'Read velocity'], ['Status', 'Check result'], ['Consumer', 'Value or empty']],
  examples: [{
    title: 'Make unavailable data visible',
    file: 'TalonReader.java',
    context: 'Compile with Phoenix 6 for Java. The caller owns the TalonFX. Assume the default rotor feedback and ratios for the arithmetic below. This method only reads.',
    code: `import static edu.wpi.first.units.Units.RotationsPerSecond;
import com.ctre.phoenix6.hardware.TalonFX;
import java.util.OptionalDouble;

public class TalonReader {
  static OptionalDouble speed(TalonFX motor) {
    var signal = motor.getVelocity();
    if (!signal.getStatus().isOK()) {
      return OptionalDouble.empty();
    }
    double rps = signal.getValue().in(RotationsPerSecond);
    return OptionalDouble.of(rps);
  }
}`,
    explanation: 'An OptionalDouble contains a number or is empty. A present value of 40 rotor rotations per second means 8 mechanism rotations per second through a 5 to 1 reduction. Configured mechanism feedback may already include the ratio.',
    steps: [
      'The static import brings the unit name into scope. The in method makes the number’s unit explicit at the boundary.',
      'A successful status alone does not guarantee the sample is recent enough for your loop. Track update times and set a maximum acceptable age for the application.',
      'Keep absent data visible to the caller. In a simulated readiness check, an empty reading clears ready and records a reason. Avoid substituting zero and accidentally increasing the request.',
    ],
  }],
  issues: [['The reading repeats between cycles', 'Compare signal update times with loop times. The loop can read the same frame twice. Check traffic and update rates before increasing frequency.']],
  exercise: 'Log three samples with values 40, 0 and missing. Which values describe measured speed? Which should prevent a ready decision?',
  answer: 'Both 40 and 0 are measurements. Missing data must suppress readiness. Whether a valid reading is ready also depends on its age, target and tolerance.',
  docs: [statusSignals, libraries],
}

export const cancoder: Lesson = {
  id: 'cancoder',
  title: 'CANcoder Zero',
  description: 'Line up a single-turn absolute reading with a known mechanical reference.',
  start: [
    'How does a module remember its direction?',
    'An absolute encoder reports the magnet’s orientation within one turn after a restart. Its zero may disagree with the direction you call forward. In a one-to-one sensor arrangement, record the reading at a known forward position, then subtract that offset and wrap the result.',
  ],
  diagram: [['Raw', '0.02 turn'], ['Forward mark', '0.98 turn'], ['Corrected', '+0.04 turn']],
  examples: [{
    title: 'Subtract an offset across the seam',
    file: 'AbsoluteAngle.java',
    context: 'Use this plain Java helper with recorded CANcoder readings in rotations. Assume the direction is already correct and no device-side offset is applied.',
    code: `public class AbsoluteAngle {
  static double turns(double raw, double forward) {
    double delta = raw - forward;
    return delta - Math.floor(delta + 0.5);
  }

  public static void main(String[] args) {
    System.out.println(360 * turns(0.02, 0.98));
  }
}`,
    explanation: 'Run `java AbsoluteAngle.java` to see about 14.4 degrees. The signed interval here includes −0.5 turns and excludes +0.5. A half turn therefore comes out negative.',
    steps: [
      'In Phoenix 6, getAbsolutePosition returns a status signal. Check its status and freshness, then ask the angle for rotations. Keep the recorded offset in the same unit.',
      'Subtracting gives −0.96. Adding 0.5 and taking the floor gives −1. Subtracting that integer gives +0.04.',
      'Check forward, then a known positive quarter turn. If forward is correct and the quarter turn is negative, investigate direction. If the device already applies the offset, remove the extra software subtraction.',
    ],
  }],
  issues: [['The reading jumps by one turn', 'A single-turn sensor wraps. Use wrapped differences for direction and a separate, validated method to count multiple turns on mechanisms that need them.']],
  exercise: 'Swap the two arguments to turns. What does the sign tell you?',
  answer: 'The correction is −0.04 turns, about −14.4°. The same seam is crossed in the reverse direction.',
  docs: [statusSignals, ['Encoder measurements', 'hardware-apis/sensors/encoders-software']],
}

export const io: Lesson = {
  id: 'hardware-io',
  title: 'Hardware Interfaces',
  description: 'Swap a real sensor for a test double while keeping the subsystem’s decision unchanged.',
  start: [
    'How can two people work before the robot is built?',
    'Agree on an interface, a list of methods the rest of the code can call. One programmer can supply simulated readings. Another can translate device data into the agreed units. Passing the implementation into the constructor is called dependency injection.',
  ],
  diagram: [['Sensor or fake', 'Provide a reading'], ['Interface', 'Meters'], ['Decision', 'At target?']],
  examples: [{
    title: 'Change the source without rebuilding the rule',
    file: 'LiftCheck.java',
    context: 'Run `java LiftCheck.java` with JDK 17. This exercise uses a fake that can change between calls.',
    code: `public class LiftCheck {
  interface Height {
    double meters();
  }

  static class Fake implements Height {
    double position;
    public double meters() { return position; }
  }

  private final Height sensor;

  LiftCheck(Height sensor) {
    this.sensor = sensor;
  }

  boolean near(double target) {
    return Math.abs(target - sensor.meters()) <= 0.02;
  }

  public static void main(String[] args) {
    Fake fake = new Fake();
    LiftCheck lift = new LiftCheck(fake);
    System.out.println(lift.near(0.5));
    fake.position = 0.49;
    System.out.println(lift.near(0.5));
  }
}`,
    explanation: 'The program prints false then true. The same LiftCheck object sees both values because it stores a reference to the sensor and reads it when asked.',
    steps: [
      'The interface names meters explicitly. A vendor-specific class would perform the conversion and provide the same method.',
      'Fake exposes position to the test. LiftCheck can only call methods declared on Height. It has no dependency on the vendor package.',
      'Decide how to represent invalid or stale data before using the interface for control. For multiple signals read one timestamped snapshot per cycle so decisions agree.',
    ],
  }],
  issues: [['The second reading is still zero', 'Confirm that the test changes the same fake passed to the constructor. Check for a copied starting measurement inside LiftCheck.']],
  exercise: 'Add a second fake at 0.7 m, give it to a second LiftCheck and test both against 0.5 m. Which object sees a change when you update the first fake?',
  answer: 'Only the first lift sees changes to the first fake. At 0.7 the second is well outside its 0.02 m tolerance. Independent sensor instances let a test reproduce a disagreement.',
  docs: [['Java interfaces', 'https://dev.java/learn/interfaces/'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}
