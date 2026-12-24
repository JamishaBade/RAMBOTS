// Bundled in the final robot only. No physical gamepad is required.
export const matchTest = `package frc.robot;

import static org.junit.jupiter.api.Assertions.*;

import edu.wpi.first.hal.HAL;
import edu.wpi.first.wpilibj.simulation.DriverStationSim;
import edu.wpi.first.wpilibj.simulation.SimHooks;
import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;
import org.junit.jupiter.api.Test;

class MatchTest {
  private void run(Robot robot, int cycles) {
    for (int i = 0; i < cycles; i++) {
      // Advance time without waiting on TimedRobot’s background timer.
      // This test calls the periodic method directly.
      SimHooks.stepTimingAsync(0.020);
      DriverStationSim.notifyNewData();
      robot.robotPeriodic();
    }
  }

  private void expect(String name, double value) {
    assertEquals(value, SmartDashboard.getNumber(name, Double.NaN), 0.000001, name);
  }

  private void expect(String name, boolean value) {
    assertEquals(value, SmartDashboard.getBoolean(name, !value), name);
  }

  @Test
  void playMatch() {
    assertTrue(HAL.initialize(500, 0));
    SimHooks.pauseTiming();
    DriverStationSim.setJoystickButtonCount(0, 10);
    DriverStationSim.setJoystickAxisCount(0, 6);
    DriverStationSim.setJoystickIsXbox(0, true);
    DriverStationSim.setDsAttached(true);
    DriverStationSim.setEnabled(false);
    DriverStationSim.notifyNewData();
    try (Robot robot = new Robot()) {
      robot.robotInit();
      run(robot, 2);
      expect("Allowed", false);

      // Auto drives, picks up, then stops even if the sensor misses a piece.
      DriverStationSim.setAutonomous(true);
      DriverStationSim.setEnabled(true);
      robot.autonomousInit();
      run(robot, 10);
      expect("Drive/Left", 0.25);
      run(robot, 45);
      expect("Drive/Left", 0);
      expect("Intake", 0.4);
      run(robot, 50);
      expect("Intake", 0);

      // Hand control to the driver. Each stick controls one side.
      DriverStationSim.setAutonomous(false);
      DriverStationSim.setJoystickAxis(0, 1, -0.5);
      DriverStationSim.setJoystickAxis(0, 5, 0.25);
      DriverStationSim.setJoystickButton(0, 1, true); // A
      run(robot, 3);
      expect("Drive/Left", 0.5);
      expect("Drive/Right", -0.25);
      expect("Intake", 0.4);
      DriverStationSim.setJoystickButton(0, 2, true); // B simulates a piece
      run(robot, 2);
      expect("Intake", 0);
      DriverStationSim.setJoystickButton(0, 1, false);

      // A recent camera frame allows a turn. An old frame cancels it.
      DriverStationSim.setJoystickButton(0, 7, true); // Back
      run(robot, 2);
      expect("Drive/Left", 0.2);
      expect("Drive/Right", -0.2);
      SmartDashboard.putNumber("AgeMs", 121);
      run(robot, 2);
      expect("Drive/Left", 0);
      expect("Drive/Right", 0);
      DriverStationSim.setJoystickButton(0, 7, false);

      // An early request expires. A fresh request can score once ready.
      DriverStationSim.setJoystickButton(0, 4, true); // Y raises both joints
      DriverStationSim.setJoystickButton(0, 6, true); // Right bumper spins the wheel
      DriverStationSim.setJoystickButton(0, 8, true); // Start requests feed
      run(robot, 2);
      expect("Feed", false);
      run(robot, 200);
      expect("Ready", true);
      expect("Feed", false);
      DriverStationSim.setJoystickButton(0, 8, false);
      run(robot, 1);
      DriverStationSim.setJoystickButton(0, 8, true);
      run(robot, 2);
      expect("Feed", true);

      // Block outputs even though the driver is still pressing buttons.
      SmartDashboard.putBoolean("Fault", true);
      run(robot, 2);
      expect("Feed", false);
      expect("Drive/Left", 0);
      SmartDashboard.putBoolean("Fault", false);
      DriverStationSim.setEnabled(false);
      run(robot, 2);
      expect("Allowed", false);
      expect("Drive/Right", 0);
      expect("Intake", 0);
    } finally {
      DriverStationSim.resetData();
      SimHooks.resumeTiming();
    }
  }
}
`
