package frc.robot;

public final class DriveMath {
  private DriveMath() {}

  // Keep both wheel requests together so we cannot mix up their order.
  public record Wheels(double left, double right) {}

  public static Wheels mix(double forward, double turnRight) {
    if (Math.abs(forward) < Constants.DEAD_BAND) forward = 0;
    if (Math.abs(turnRight) < Constants.DEAD_BAND) turnRight = 0;

    // Turning right means the left side goes faster.
    double left = forward + turnRight;
    double right = forward - turnRight;

    // Scale the pair together if either side goes past full output.
    double scale = Math.max(1, Math.max(Math.abs(left), Math.abs(right)));
    return new Wheels(left / scale, right / scale);
  }
}
