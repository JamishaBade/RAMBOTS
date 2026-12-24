package frc.robot;

import static org.junit.jupiter.api.Assertions.*;

import edu.wpi.first.hal.HAL;
import edu.wpi.first.wpilibj.simulation.DriverStationSim;
import edu.wpi.first.wpilibj.simulation.SimHooks;
import edu.wpi.first.wpilibj.smartdashboard.SmartDashboard;
import edu.wpi.first.wpilibj2.command.CommandScheduler;
import org.junit.jupiter.api.Test;

class SimulationTest {
  private void runCycles(int count) {
    for (int i = 0; i < count; i++) {
      SimHooks.stepTiming(0.020);
      DriverStationSim.notifyNewData();
      CommandScheduler.getInstance().run();
    }
  }

  private void button(int number, boolean pressed) {
    DriverStationSim.setJoystickButton(0, number, pressed);
    runCycles(3);
  }

  private double speed() {
    return SmartDashboard.getNumber("Intake/Speed", Double.NaN);
  }

  @Test
  void testPracticeMatch() {
    assertTrue(HAL.initialize(500, 0));
    SimHooks.pauseTiming();
    try {
      DriverStationSim.setJoystickButtonCount(0, 10);
      DriverStationSim.setJoystickAxisCount(0, 6);
      DriverStationSim.setJoystickIsXbox(0, true);
      DriverStationSim.setDsAttached(true);
      DriverStationSim.setAutonomous(false);
      DriverStationSim.setEnabled(true);
      DriverStationSim.notifyNewData();
      RobotContainer controls = new RobotContainer();
      runCycles(3);

      button(1, true);  // A starts collection.
      assertEquals(0.4, speed());
      button(2, true);  // B means the intake is full.
      assertEquals(0, speed());
      button(1, false);
      button(2, false);
      button(1, true);
      button(1, false); // Releasing A also stops the rollers.
      assertEquals(0, speed());

      button(1, true);
      button(3, true);  // X interrupts collection.
      assertEquals(-0.3, speed());
      button(3, false);
      runCycles(30);
      assertEquals(0, speed());
      button(1, false);

      DriverStationSim.setAutonomous(true);
      runCycles(2);
      var auto = controls.getAutonomousCommand();
      CommandScheduler.getInstance().schedule(auto);
      runCycles(10);
      assertEquals(0.25, SmartDashboard.getNumber("Drive/Left", Double.NaN));
      runCycles(45);
      assertEquals(0.4, speed());
      runCycles(110);  // No B button, so collection times out.
      assertEquals(0, speed());
      assertFalse(auto.isScheduled());
    } finally {
      CommandScheduler.getInstance().cancelAll();
      DriverStationSim.resetData();
      SimHooks.resumeTiming();
    }
  }
}
