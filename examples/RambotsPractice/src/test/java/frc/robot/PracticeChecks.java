package frc.robot;

// These checks need only Java 17. A thrown error makes the build fail.
public final class PracticeChecks {
  public static void main(String[] args) {
    check("centered sticks", 0, 0, 0, 0);
    check("small drift", 0.02, -0.03, 0, 0);
    check("drive forward", 0.6, 0, 0.6, 0.6);
    check("turn right", 0, 0.5, 0.5, -0.5);
    check("drive and turn", 0.5, 0.2, 0.7, 0.3);
    check("full forward and right", 1, 1, 1, 0);
    check("reverse and turn", -1, 0.5, -1.0 / 3, -1);
    System.out.println("All seven drive checks passed.");
  }

  private static void check(String name, double forward, double turn,
                            double expectedLeft, double expectedRight) {
    DriveMath.Wheels result = DriveMath.mix(forward, turn);
    if (!(Math.abs(result.left() - expectedLeft) < 0.000001
        && Math.abs(result.right() - expectedRight) < 0.000001)) {
      throw new AssertionError(name + " gave " + result);
    }
  }
}
