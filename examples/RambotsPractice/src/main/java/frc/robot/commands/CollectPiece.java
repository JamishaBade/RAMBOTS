package frc.robot.commands;

import edu.wpi.first.wpilibj.Timer;
import edu.wpi.first.wpilibj2.command.Command;
import frc.robot.Constants;
import frc.robot.subsystems.Intake;
import java.util.function.BooleanSupplier;

public class CollectPiece extends Command {
  private final Intake intake;
  private final BooleanSupplier full;
  private final Timer timer = new Timer();

  public CollectPiece(Intake intake, BooleanSupplier full) {
    this.intake = intake;
    this.full = full;
    // Only one command can control these rollers at a time.
    addRequirements(intake);
  }

  @Override
  public void initialize() {
    timer.restart();
    // Check the sensor before asking the rollers to move.
    if (full.getAsBoolean()) {
      intake.stop();
    } else {
      intake.collect();
    }
  }

  @Override
  public boolean isFinished() {
    // Poll the sensor again on every pass through the robot loop.
    return full.getAsBoolean() || timer.hasElapsed(Constants.COLLECT_SECONDS);
  }

  @Override
  public void end(boolean interrupted) {
    // This also runs if the driver releases A or taps X.
    timer.stop();
    intake.stop();
  }
}
