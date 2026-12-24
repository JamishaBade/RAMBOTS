# Rambots Practice

This is a fictional 2026 WPILib project for learning Java. It uses simulated numbers for the two sides of a drivetrain and the rollers of an intake. It has no motor hardware, robot address or deployment target.

## Find your way around

1. Start in src/main/java/frc/robot/Main.java. Java starts the robot program here.
2. In Robot.java look for robotPeriodic. It runs the command scheduler about 50 times a second.
3. RobotContainer.java creates the drive, intake and gamepad. Search for driver.a() to find the collect button.
4. commands/CollectPiece.java starts the rollers, checks for a piece or a timeout, and stops on exit.
5. subsystems/Intake.java and subsystems/Drive.java publish requested outputs. These numbers show what the code requested. They do not measure real movement.
6. DriveMath.java turns stick values into left and right requests. Constants.java holds the settings.
7. Open src/test/java/frc/robot to see how to check the results without a driver.

## Run it

Extract the ZIP. In WPILib VS Code 2026, open the RambotsPractice folder containing build.gradle. The project uses Java 17 and GradleRIO 2026.1.1. Stay online for the first build.

Run **WPILib: Build Robot Code** from the command palette. The build runs seven wheel checks and a simulated match. You can also run `./gradlew build` in a macOS or Linux terminal, or `.\gradlew.bat build` in Windows PowerShell. If the Mac or Linux file has lost its execute permission, use `sh gradlew build`.

Choose **WPILib: Simulate Robot Code** and select Sim GUI. In the simulator, open NetworkTables and expand SmartDashboard. Watch Drive/Left, Drive/Right and Intake/Speed. Stop the simulation before launching it again.

## Try autonomous without a gamepad

Select Autonomous in the simulator and enable the simulated robot. The two drive values should read 0.25 for one second, then zero. The intake requests 0.40 for up to two seconds. With no piece detected, the console reports a timeout. Disable the simulation. A missing joystick warning is expected if no controller is attached.

## Try driver control

Assign an Xbox-compatible controller to joystick slot 0 in Sim GUI. Select Teleop and enable only the simulated robot.

- Push the left stick forward. Both drive values increase. Use the right stick to turn.
- Hold A. Intake/Speed becomes 0.40. Release A to stop.
- Hold A and press B to simulate a full intake. The rollers stop. Release and press A to collect again.
- Tap X during collection. The rollers reverse at -0.30 for half a second, then stop.
- Disable the simulator. Check that the numbers return to zero.

For a first change, adjust COLLECT_SECONDS in Constants.java to 1.0. Rebuild and time the shorter pickup in simulation.
