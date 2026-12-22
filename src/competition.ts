import type { Lesson } from './lessons'

export const git: Lesson = {
  id: 'git',
  title: 'Git for Robot Teams',
  description: 'Create a branch, inspect a small change and save a commit a teammate can understand.',
  start: [
    'How do I change code without losing the working version?',
    'Git records snapshots called commits. A branch gives a name to a line of work. Your working folder holds current edits. The staging area holds the next snapshot you plan to commit. Knowing which two states you are comparing prevents accidental changes from slipping into a review.',
  ],
  diagram: [['Working tree', 'Edit a file'], ['Stage', 'Choose the change'], ['Commit', 'Save a snapshot']],
  examples: [{
    title: 'Practice on a disposable local copy',
    file: 'Terminal',
    context: 'Use a separate local Git practice repository with an initial commit containing FirstRun.java at its root. Start with a clean status. Run the lines individually. After switching branches, change the displayed request in FirstRun.java, save and run its four input cases.',
    code: `git status --short
git switch -c practice/intake
git diff -- FirstRun.java
git add -- FirstRun.java
git diff --staged
git commit -m "Adjust the simulated intake request"
git log -1 --oneline`,
    explanation: 'The first status should be empty. Before staging, diff shows your change. After staging, diff --staged shows what the commit will include. The last line displays the new commit identifier and subject. These commands stay local.',
    steps: [
      'If the first status lists changes, stop the exercise there and identify their owner. Switching branches can carry uncommitted work along.',
      'Read the changed lines, including deleted lines. Stage only the practice file. Leave generated output and local editor settings out of the change.',
      'A commit saves the staged snapshot. If you edit again after staging, inspect both diffs and stage the intended final version before committing. Sharing on a remote is a separate team step.',
    ],
  }],
  issues: [['My branch already exists', 'Use git status to see where you are. To resume an existing local practice branch from a clean working tree, omit the creation flag and run git switch practice/intake.']],
  exercise: 'You stage a change from 0.4 to 0.3, then edit it again to 0.2 without staging again. What will the commit contain?',
  answer: 'The staged 0.3 change. The 0.2 edit remains in the working tree. Compare both diffs and rerun the test against the version you intend to save.',
  docs: [['Switch branches', 'https://git-scm.com/docs/git-switch'], ['Inspect a diff', 'https://git-scm.com/docs/git-diff'], ['Staging changes', 'https://git-scm.com/docs/git-add']],
}

export const review: Lesson = {
  id: 'review',
  title: 'Code Review',
  description: 'Turn an ambiguous request into a precise behavior, a small change and repeatable test evidence.',
  start: [
    'What does a reviewer need besides the code?',
    'Suppose the driver asks to make the intake stop when full. Agree on whether eject is still allowed, what happens on simultaneous buttons and how quickly a sensor change should take effect. These choices define the expected result before anyone reviews a line of Java.',
  ],
  diagram: [['Requirement', 'Stop if full'], ['Conflict', 'Can eject override?'], ['Evidence', 'Input and result']],
  examples: [{
    title: 'Review the priority of each return',
    file: 'ReviewRule.java',
    context: 'Run `java ReviewRule.java`. The proposed rule allows a deliberate eject even when full. Simultaneous collect and eject requests cancel each other. A positive value represents simulated collection.',
    code: `public class ReviewRule {
  static double decide(boolean collect, boolean eject,
                       boolean full) {
    if (collect && eject) return 0;
    if (eject) return -0.3;
    if (collect && !full) return 0.4;
    return 0;
  }

  public static void main(String[] args) {
    System.out.println(decide(true, false, true));
    System.out.println(decide(false, true, true));
    System.out.println(decide(true, true, false));
  }
}`,
    explanation: 'The results should be 0, −0.3 and 0. A pull request description can give the change, reason, input triples, actual results and the limitation that this was a desktop test.',
    steps: [
      'Three booleans give eight cases. Ask a reviewer to try one you did not show, then check the complete table.',
      'Review the order of the guards. Moving eject before the conflict guard changes the simultaneous-button outcome. A useful review comment names that input and the expected result.',
      'When two branches change the same block, agree on the desired behavior before resolving the conflict. Inspect the combined diff, rerun both sets of tests and record what remains unverified.',
    ],
  }],
  issues: [['A teammate cannot reproduce the result', 'Share the commit identifier, Java version, exact start state and input order. Verify the expected behavior is written down independently of the implementation.']],
  exercise: 'What two tests are lost if you only run the three shown cases and never test ordinary collection or release?',
  answer: 'Check true, false, false for +0.4 and then false, false, false for 0. These also make a useful two-cycle release test.',
  docs: [['GitHub pull requests', 'https://docs.github.com/en/pull-requests/reference/pull-requests'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}

export const triage: Lesson = {
  id: 'triage',
  title: 'Pit Troubleshooting',
  description: 'Find the first point where a recorded button press stops matching the expected behavior.',
  start: [
    'The driver pressed A and nothing happened. Where should I look?',
    'Capture the time, mode and software version before changing anything. In a simulation, follow one input through the controller, trigger, scheduler, subsystem request and measured result. Start at the earliest mismatch. A zero request can be correct when the sensor already says full.',
  ],
  diagram: [['Input', 'Button and mode'], ['Command', 'Start or interrupt'], ['Output', 'Request and reading']],
  examples: [{
    title: 'Classify one recorded cycle',
    file: 'Trace.java',
    context: 'Run `java Trace.java`. The rows describe established teleop samples after scheduling has settled. This simplified trace assumes an empty intake, no timeout and a known collecting direction.',
    code: `public class Trace {
  static String inspect(boolean enabled, boolean pressed,
                        boolean running, double request) {
    if (!enabled) return "Check mode";
    if (!pressed) return "Check joystick mapping";
    if (!running) return "Check binding and interruption";
    if (request <= 0) return "Check output guards";
    return "Compare requested and measured speed";
  }

  public static void main(String[] args) {
    System.out.println(inspect(true, true, false, 0));
  }
}`,
    explanation: 'The printed suggestion is Check binding and interruption. The input was present, so check whether another command took the intake, a trigger was already held, or a condition prevented scheduling.',
    steps: [
      'Compare the Driver Station joystick order, active mode and connection evidence in the same time window. If communication vanished, investigate that with the team before interpreting later measurements.',
      'Use command initialize, interrupt and finish events. An action that ended before your sample and one that never started look identical in a single row.',
      'If the requested speed is positive, compare controller status, applied output and measured speed. Preserve evidence and reproduce with simulated inputs before proposing a fix.',
    ],
  }],
  issues: [['Everything looks correct in one screenshot', 'Zoom out to include the previous and following cycles. Compare times for each signal. A display can show a new button state alongside an older command state.']],
  exercise: 'For enabled=true, pressed=true, running=true and request=0, which two signals would you add to the log first?',
  answer: 'Start with the interpreted piece sensor and the exact guard or fault reason that suppressed the request. Add raw input data if the interpretation looks wrong.',
  docs: [['Command scheduler', 'commandbased/command-scheduler'], ['Data logs', 'telemetry/datalog']],
}

export const replay: Lesson = {
  id: 'replay',
  title: 'Replaying a Fault',
  description: 'Reduce a long log to a few repeatable inputs and turn an intermittent bug into a regression test.',
  start: [
    'How do you debug something that happened once?',
    'Keep the original log. Find the first unexpected output and copy a few cycles before and after it. Record inputs, outputs and timestamps. A replay feeds the recorded inputs back through a decision rule in the same order, starting from a known state.',
  ],
  diagram: [['Capture', 'One lost reading'], ['Replay', 'Same sequence'], ['Check', 'First wrong tick']],
  examples: [{
    title: 'Inject a single missing frame',
    file: 'Replay.java',
    context: 'Run `java Replay.java`. Assume a held collect button. A blocked beam latches the full state until a separate clear event, so one false reading must not restart collection.',
    code: `public class Replay {
  public static void main(String[] args) {
    boolean[] beam = {false, true, false, true};
    boolean[] expected = {true, false, false, false};
    boolean full = false;

    for (int tick = 0; tick < beam.length; tick++) {
      full = full || beam[tick];
      boolean collecting = !full;
      if (collecting != expected[tick]) {
        throw new AssertionError("Mismatch at tick " + tick);
      }
    }
    System.out.println("Replay passed");
  }
}`,
    explanation: 'The original passes. Replace the assignment with `full = beam[tick];` and the replay fails at tick 2, the third sample. Restore the latch and keep the case to catch a future regression.',
    steps: [
      'In a saved WPILib data log line up signals by timestamp. Copy the smallest sequence that still shows the fault, including any earlier state needed to reproduce it.',
      'Write expected outputs from the requirement. Copying the original buggy outputs makes a failing behavior look correct.',
      'This example replays a boolean array. To test timeouts include recorded time as an input. A real log can have irregular intervals and signals that update at different rates.',
    ],
  }],
  issues: [['The replay passes even with the bug', 'Check whether your sequence includes a false reading after the first true one. Check how the initial state is restored before each run.']],
  exercise: 'Append false, false. How many times should this program request collection? What would a realistic intake need to collect a second piece?',
  answer: 'Only the initial sample collects. Add a separate confirmed release event and a new request. Include a test where the sensor flickers without a release.',
  docs: [['Data logs', 'telemetry/datalog'], ['Unit testing', 'wpilib-tools/robot-simulation/unit-testing']],
}

export const finalProject: Lesson = {
  id: 'final-project',
  title: 'Final Project',
  description: 'Build a match simulation from a written specification and give a teammate evidence that it works.',
  start: [
    'Can I build the behavior without following a finished file?',
    'Start with a blank practice folder. Design an intake that ignores manual controls during autonomous, remembers a captured piece and stops after a deadline. Decide what state must survive from one tick to the next. The project below supplies inputs and tests. You write the rule that connects them.',
  ],
  diagram: [['Specify', 'Mode and inputs'], ['Implement', 'State and priority'], ['Verify', 'Replay a match'], ['Handoff', 'Explain the evidence']],
  examples: [{
    title: 'Write a test before writing the behavior',
    file: 'MatchSpec.java',
    context: 'Run `java MatchSpec.java`. This first file describes one expected transition. It prints a test plan. Implement the working behavior in the separate MatchLab project below.',
    code: `public class MatchSpec {
  record Sample(int ms, boolean pressed,
                boolean piece, double expected) {}

  public static void main(String[] args) {
    Sample[] plan = {
        new Sample(0, true, false, 0.4),
        new Sample(20, true, true, 0),
        new Sample(40, true, false, 0)
    };
    for (Sample sample : plan) {
      System.out.println(sample);
    }
  }
}`,
    explanation: 'At 0 ms collection is allowed. At 20 ms a piece arrives. At 40 ms a lost sensor reading must leave the intake stopped. This is the teleop portion of the final design.',
    steps: [
      'In MatchLab, put lasting state on the object. Decide how a disabled sample, a valid release and a new autonomous run should affect that state. Run the same instance through each sequence.',
      'After the plain Java checks pass, extend the Practice Robot simulation. Put the latch in Intake, translate A, B and X in RobotContainer, and measure elapsed auto time from autonomous entry. Use a simulated clear input and reset rules that match your tests.',
      'Check the integration by logging mode, elapsed time, raw sensor, latched state and request. Compare a timeout, a capture and a mode switch. Add a test for an input sequence of your own and ask a teammate to reproduce it from a clean checkout.',
    ],
  }],
  issues: [['The Java checks pass but simulation disagrees', 'Compare the timing of trigger edges and command cancellation against your plain Java inputs. A held button can remain true after a command ends without producing another press event.']],
  exercise: 'Design an extra test for a capture at the exact autonomous deadline. Explain how a teammate can distinguish the two causes of a zero output.',
  answer: 'At 2000 ms with the sensor true the request must be zero. On the next teleop tick with the sensor clear and collect pressed it should still be zero because capture was recorded. Without the capture, manual collection can resume. Log the latch to confirm why.',
  docs: [['Unit testing', 'wpilib-tools/robot-simulation/unit-testing'], ['Simulation', 'wpilib-tools/robot-simulation/introduction'], ['Data logs', 'telemetry/datalog']],
}
