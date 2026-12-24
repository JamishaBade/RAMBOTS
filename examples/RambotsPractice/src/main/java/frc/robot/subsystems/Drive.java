package frc.robot.subsystems;

import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;
import edu.wpi.first.wpilibj2.command.SubsystemBase;
import frc.robot.DriveMath;

public class Drive extends SubsystemBase {
  private double left;
  private double right;

  // These numbers are requests. No real motors are connected.
  public void arcade(double forward, double turnRight) {
    DriveMath.Wheels output = DriveMath.mix(forward, turnRight);
    left = output.left();
    right = output.right();
  }

  public void stop() {
    left = 0;
    right = 0;
  }

  @Override
  public void periodic() {
    SmartDashboard.putNumber("Drive/Left", left);
    SmartDashboard.putNumber("Drive/Right", right);
  }
}
