package frc.robot;

import edu.wpi.first.wpilibj.RobotBase;

public final class Main {
  private Main() {}

  // Java starts here. WPILib takes over timing and calls Robot's methods.
  public static void main(String... args) {
    RobotBase.startRobot(Robot::new);
  }
}
