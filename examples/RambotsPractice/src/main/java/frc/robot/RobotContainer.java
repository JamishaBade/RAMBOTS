package frc.robot;

import edu.wpi.first.wpilibj.DriverStation;
import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.Commands;
import edu.wpi.first.wpilibj2.command.button.CommandXboxController;
import edu.wpi.first.wpilibj2.command.button.Trigger;
import frc.robot.commands.CollectPiece;
import frc.robot.subsystems.Drive;
import frc.robot.subsystems.Intake;

public class RobotContainer {
  private final Drive drive = new Drive();
  private final Intake intake = new Intake();
  private final CommandXboxController driver =
      new CommandXboxController(Constants.DRIVER_PORT);

  // Hold B to stand in for a sensor that sees a game piece.
  private final Trigger full = driver.b();

  public RobotContainer() {
    // Read the sticks each cycle. Ignore them outside driver control.
    drive.setDefaultCommand(drive.runEnd(() -> {
      if (DriverStation.isTeleopEnabled()) {
        drive.arcade(-driver.getLeftY(), driver.getRightX());
      } else {
        drive.stop();
      }
    }, drive::stop));

    Trigger teleop = new Trigger(DriverStation::isTeleopEnabled);
    // Hold A to collect. Tap X to interrupt and reverse for half a second.
    driver.a().and(teleop).whileTrue(new CollectPiece(intake, full));
    driver.x().and(teleop).onTrue(
        intake.runEnd(intake::reverse, intake::stop)
            .withTimeout(Constants.REVERSE_SECONDS)
            .withInterruptBehavior(Command.InterruptionBehavior.kCancelIncoming));
  }

  public Command getAutonomousCommand() {
    // Drive straight, stop, then attempt one pickup.
    return Commands.sequence(
        drive.runEnd(() -> drive.arcade(Constants.AUTO_SPEED, 0), drive::stop)
            .withTimeout(Constants.AUTO_SECONDS),
        new CollectPiece(intake, full),
        Commands.either(
            Commands.print("Auto finished with a piece"),
            Commands.print("Auto pickup timed out"),
            full));
  }

  public void stopAll() {
    drive.stop();
    intake.stop();
  }
}
