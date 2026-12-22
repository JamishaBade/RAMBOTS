import type { Lesson } from './lessons'

const source = 'src/main/java/frc/robot/'

export const sourceFiles = [
  { name: 'Main.java', path: source + 'Main.java', explanation: 'Starts the robot program.' },
  { name: 'Robot.java', path: source + 'Robot.java', explanation: 'Runs the main loop and handles mode changes.' },
  { name: 'RobotContainer.java', path: source + 'RobotContainer.java', explanation: 'Connects driver controls to robot actions.' },
  { name: 'Intake.java', path: source + 'subsystems/Intake.java', explanation: 'Controls the rollers that pick up a game piece.' },
]

export const otherFiles = [
  { name: 'PracticeBot', path: 'PracticeBot/', explanation: 'The project root. Open this folder in VS Code so it can find the source code and build settings together.' },
  { name: 'src/main/java/frc/robot', path: source, explanation: 'The main Java package in this example. VS Code sometimes combines several nested folders into one line.' },
  { name: 'Constants.java', path: source + 'Constants.java', explanation: 'Stores shared settings such as controller ports and wheel dimensions. Look here when the code uses a name in place of a number.' },
  { name: 'subsystems', path: source + 'subsystems/', explanation: 'Groups the classes for your mechanisms. A drivetrain, intake and elevator could each have a class here.' },
  { name: 'commands', path: source + 'commands/', explanation: 'Holds actions that need their own classes. Short actions can also be methods on a subsystem.' },
  { name: 'CollectForTime.java', path: source + 'commands/CollectForTime.java', explanation: 'An example your team could add to run the intake for a fixed time. The Command Basics lesson builds it.' },
  { name: 'src/main/deploy', path: 'src/main/deploy/', explanation: 'Contains data files, such as autonomous paths, that GradleRIO copies to the robot when you deploy.' },
  { name: 'src/test/java', path: 'src/test/java/', explanation: 'Holds tests you can run on your computer. A test might check whether wheel turns convert to the right distance.' },
  { name: 'vendordeps', path: 'vendordeps/', explanation: 'Lists external libraries and their versions. Check these files when Java cannot find a vendor’s controller class.' },
  { name: 'build.gradle', path: 'build.gradle', explanation: 'Tells Gradle how to build the project. The GradleRIO plugin adds WPILib, simulation and deployment tasks.' },
  { name: 'gradlew', path: 'gradlew', explanation: 'Starts the project’s version of Gradle. Use ./gradlew build on macOS or Linux, or .\\\\gradlew.bat build in Windows PowerShell.' },
  { name: 'build', path: 'build/', explanation: 'Holds generated files and reports. Make changes in src because the next build can replace these files.' },
]

export const projectFiles = [...sourceFiles, ...otherFiles]

export const projectLesson: Lesson = {
  id: 'project',
  title: 'Project Structure',
  description: 'A WPILib project is a folder containing your robot’s code and the files needed to build it. Start by finding the Java code.',
  start: [
    'Where is the robot code?',
    'Open the project folder in VS Code. Follow the folders from `src` down to `robot`. Each slash in the path means you’re going one folder deeper.',
  ],
  examples: [
    {
      title: 'Read a path and a package',
      context: 'Start at the PracticeBot folder and follow `src/main/java/frc/robot/subsystems/Intake.java`. The package name begins after the Java source root, `src/main/java`. Replace the remaining folder separators with dots.',
      file: 'Intake.java',
      code: `package frc.robot.subsystems;

import edu.wpi.first.wpilibj2.command.SubsystemBase;

public class Intake extends SubsystemBase {
}`,
      explanation: 'This is an empty subsystem skeleton. The public class name and file name match exactly. In the Subsystems lesson you will add methods to this same class.',
      steps: [
        'The package says where this class belongs in Java. The full name is `frc.robot.subsystems.Intake`. The package line has no file extension.',
        'An import lets you use a short name for a class that the build can already find. WPILib supplies SubsystemBase. You write Intake.',
        'Extending SubsystemBase gives your class inherited methods such as runEnd and periodic. A new Intake registers with the scheduler automatically.',
      ],
    },
    {
      title: 'Connect two Java files',
      context: 'In `src/main/java/frc/robot/RobotContainer.java`, import your new class. This small illustration shows only the connection between files. Keep the other methods in your project template.',
      file: 'RobotContainer.java',
      code: `package frc.robot;

import frc.robot.subsystems.Intake;

public class RobotContainer {
  private final Intake intake = new Intake();
}`,
      explanation: 'Intake with a capital I names the class. The lowercase intake is a variable holding a reference to one object of that class. Use that same object in all of the bindings that control these rollers.',
      steps: [
        'The import names the class. No object exists just because the file was imported.',
        '`new Intake()` calls the constructor when a RobotContainer instance is created. This example uses the default constructor Java supplies.',
        '`private` keeps the field inside this class. `final` prevents replacing the reference. The object can still update its speed.',
      ],
    },
    {
      title: 'Find the repeating robot loop',
      context: 'Look in the template’s `Robot.java`, which extends TimedRobot. Find this existing method and its import of `edu.wpi.first.wpilibj2.command.CommandScheduler`.',
      file: 'Robot.java',
      code: `@Override
public void robotPeriodic() {
  CommandScheduler.getInstance().run();
}`,
      explanation: 'The scheduler is WPILib’s coordinator for robot actions. It checks what should start, run and stop. The template calls it about 50 times each second. You normally keep this single call in place.',
      steps: [
        'A constructor sets up an object. A mode method such as teleopInit runs once upon entering that mode. A periodic method runs on each cycle.',
        'The scheduler calls each registered subsystem’s periodic method. It then checks triggers, executes scheduled commands and handles their finish conditions.',
        'A scheduler cycle can run actions from several files. To trace one action, look up the binding in RobotContainer and follow the method it calls.',
      ],
    },
    {
      title: 'Locate a data file at runtime',
      context: 'Java source is compiled. A data file such as `src/main/deploy/paths/practice.json` stays a file. In a method, use `edu.wpi.first.wpilibj.Filesystem` and `java.nio.file.Files` to check whether the example file exists.',
      file: 'RobotContainer.java',
      code: `var deploy = Filesystem.getDeployDirectory().toPath();
var path = deploy.resolve("paths").resolve("practice.json");
System.out.println(path);
System.out.println(Files.isRegularFile(path));`,
      explanation: 'Run this once during setup in simulation. The first line of output shows the location Java checked. The second is false if you have not added the example file. This check leaves files untouched.',
      steps: [
        'WPILib chooses the base deploy directory for the current environment. The laptop and the robot can use different locations.',
        'Each resolve appends one path component. Building a path neither creates nor reads the file.',
        'If the result is false, compare capitalization, file extension and the printed directory with the project tree. A file under src/main/java will not appear in deploy just because it is in the project.',
      ],
    },
  ],
  issues: [
    ['I cannot find Intake.java in my template', 'Intake is an example team class. The template may include ExampleSubsystem instead. Create your own Intake in the subsystems package or follow the Subsystems simulation guide.'],
    ['Java cannot find a class I just added', 'Compare the package declaration, capitalization and import. Verify that the file lives under src/main/java. Open the folder containing build.gradle in VS Code so the editor can load the project.'],
    ['I do not know which class to edit', 'Change a button in RobotContainer. Change a mechanism’s actions in its subsystem. Check an autonomous or teleop transition in Robot. Look for shared settings in Constants.'],
  ],
  exercise: 'You want an Elevator subsystem in the same package as Intake. Where should the file go? What do you import in RobotContainer, and where do you create the object?',
  answer: 'Create `src/main/java/frc/robot/subsystems/Elevator.java` with `package frc.robot.subsystems;` and a public Elevator class. In RobotContainer, write `import frc.robot.subsystems.Elevator;` and create one shared field, `private final Elevator elevator = new Elevator();`, assuming a no-argument constructor.',
  docs: [['Command-based project structure', 'commandbased/structuring-command-based-project'], ['Creating a robot program', 'vscode-overview/creating-robot-program'], ['Robot project deploy directory', 'basic-programming/deploy-directory']],
}
