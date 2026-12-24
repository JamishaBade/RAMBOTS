package frc.robot;

import edu.wpi.first.wpilibj.TimedRobot;
import edu.wpi.first.wpilibj2.command.Command;
import edu.wpi.first.wpilibj2.command.CommandScheduler;

public class Robot extends TimedRobot {
  private final RobotContainer controls = new RobotContainer();
  private Command autonomous;

  // About 50 times a second, check buttons and update active commands.
  @Override
  public void robotPeriodic() {
    CommandScheduler.getInstance().run();
  }

  @Override
  public void autonomousInit() {
    autonomous = controls.getAutonomousCommand();
    CommandScheduler.getInstance().schedule(autonomous);
  }

  @Override
  public void teleopInit() {
    // The driver takes over, even if the routine was still running.
    if (autonomous != null) {
      autonomous.cancel();
    }
  }

  @Override
  public void disabledInit() {
    CommandScheduler.getInstance().cancelAll();
    controls.stopAll();
  }

  @Override
  public void testInit() {
    CommandScheduler.getInstance().cancelAll();
    controls.stopAll();
  }
}
