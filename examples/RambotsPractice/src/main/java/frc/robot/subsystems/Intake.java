package frc.robot.subsystems;

import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;
import edu.wpi.first.wpilibj2.command.SubsystemBase;
import frc.robot.Constants;

public class Intake extends SubsystemBase {
  // Instead of setting a real motor, keep its requested speed here.
  private double speed;

  public void collect() {
    speed = Constants.COLLECT_SPEED;
  }

  public void reverse() {
    speed = Constants.REVERSE_SPEED;
  }

  public void stop() {
    speed = 0;
  }

  @Override
  public void periodic() {
    SmartDashboard.putNumber("Intake/Speed", speed);
  }
}
