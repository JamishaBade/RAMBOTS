import type { Lesson } from './lessons.ts'

const root = 'https://docs.wpilib.org/en/stable/docs/'
const sources = {
  wiring: ['WPILib robot wiring guide', root + 'zero-to-robot/step-1/basic-robot-wiring.html'],
  battery: ['Robot battery basics', root + 'hardware/hardware-basics/robot-battery.html'],
  routing: ['Wiring best practices', root + 'hardware/hardware-basics/wiring-best-practices.html'],
  inspection: ['Preventing common electrical failures', root + 'hardware/hardware-basics/preemptive-troubleshooting.html'],
  can: ['CAN wiring basics', root + 'hardware/hardware-basics/can-wiring-basics.html'],
  digital: ['Digital inputs and switches', root + 'hardware/sensors/digital-inputs-hardware.html'],
  encoders: ['How encoders work', root + 'hardware/sensors/encoders-hardware.html'],
  voltage: ['Current draw and roboRIO brownouts', root + 'software/roborio-info/roborio-brownouts.html'],
  station: ['Reading the Driver Station', root + 'software/driverstation/driver-station.html'],
  logs: ['Driver Station Log File Viewer', root + 'software/driverstation/driver-station-log-viewer.html'],
  hub: ['REV Power Distribution Hub', 'https://docs.revrobotics.com/ion-control/pdh/overview'],
  safety: ['FIRST safety resources', 'https://www.firstinspires.org/resources/library/safety'],
  manual: ['FIRST season manual and inspection checklist', 'https://www.firstinspires.org/resources/library/frc/season-materials'],
} satisfies Record<string, [string, string]>

type ElectricalLesson = Omit<Lesson, 'examples' | 'docs'> & {
  sections: [string, string][]
  sources: (keyof typeof sources)[]
}

function lesson({ sources: references, ...data }: ElectricalLesson): Lesson {
  return { ...data, examples: [], docs: references.map(key => sources[key]) }
}

const map = lesson({
  id: 'robot-power',
  title: 'Robot Electrical Map',
  description: 'Follow one intake motor from the battery to the roller, then find the separate signal that tells it to move.',
  start: [
    'What makes the intake spin?',
    'Find the motor controller first. It sits between the battery supply and the motor. The controller needs electrical power to do work and a request telling it what to do. In this example a computer called the roboRIO sends that request over a network called CAN.',
  ],
  sections: [
    ['Follow the power loop', 'Start at the battery’s positive terminal. The main breaker sits in the main positive path. The power distribution hub, or PDH, splits the supply into protected branches. One branch feeds the controller for this example’s brushed motor. Its return conductor goes back through distribution to battery negative. Both sides of the loop matter. The robot frame is not the return wire.'],
    ['Follow the information', 'A button press reaches the robot through the Driver Station and radio. The roboRIO runs your Java program. The program requests a speed and the controller manages power to the motor. A sensor can report what happened. The controller and roboRIO each need their own power, even though they share a data network.'],
    ['Read a diagram before touching hardware', 'This is a simplified system map. It omits physical pin locations and other branches. Use the diagrams and simulations here with no robot connected. For hardware work, follow the team’s isolation procedure with a trained mentor. A disabled robot can still have energized wiring.'],
  ],
  issues: [
    ['The controller lights up but the roller stays still', 'A light is evidence of some power. Check the saved command, controller status and measured speed at the same time. A light alone cannot confirm a valid command or motion.'],
    ['All devices disappear together', 'Look first for something they share. Consider the main supply, robot computer and communication link before treating every motor as a separate fault.'],
  ],
  exercise: 'The intake is silent. The robot still drives and the intake controller reports fresh status with a requested speed of zero. Where would you look first?',
  answer: 'Start with the command path. Check the button, mode, sensor guards and command ownership. The working drive and fresh status make a complete power loss less likely.',
  related: 'project',
  sources: ['wiring', 'hub', 'safety'],
})

const quantities = lesson({
  id: 'electrical-units',
  title: 'Volts, Amps & Watts',
  description: 'Read the units on a battery label and calculate what one branch draws in a simple model.',
  start: [
    'What is the difference between 12 V and 12 A?',
    'Voltage is a difference in electrical potential between two points. Current is the rate at which charge flows through a path. A battery can have voltage across its terminals even when there is no closed path for external current.',
  ],
  sections: [
    ['Resistance sets the current in this model', 'Resistance is measured in ohms (Ω). For an ideal resistor, voltage equals current times resistance, written V = I × R. Divide 12 V by 6 Ω to get 2 A. Double the resistance with voltage unchanged and the current halves. A running motor also generates a voltage as it turns, so this simple resistor model cannot predict a motor’s full behavior.'],
    ['Power describes a rate', 'For steady direct current, electrical power in watts is voltage times current. A branch drawing 2 A at 12 V takes 24 W of electrical input. Some may become heat. The input alone cannot tell us the mechanical power at a shaft.'],
    ['Energy depends on time', 'Power multiplied by elapsed time gives energy. A 24 W load running for half an hour uses 12 watt-hours. Amp-hours describe charge. A battery’s amp-hour label alone does not promise a particular match runtime or maximum current.'],
  ],
  issues: [['The arithmetic is a thousand times too large', 'Check the prefix. One milliamp is 0.001 A, and 20 milliohms is 0.020 Ω. Convert the values before multiplying.']],
  exercise: 'An ideal 4 Ω load has 12 V across it. Predict the current and input power. Now halve the voltage.',
  answer: 'At 12 V the current is 3 A and the power is 36 W. At 6 V the current is 1.5 A and the power is 9 W. With fixed resistance, halving voltage quarters the power.',
  related: 'units',
  sources: ['battery', 'voltage'],
})

const branches = lesson({
  id: 'electrical-circuits',
  title: 'Circuits & Branches',
  description: 'Draw a complete return path and predict which devices lose power when one branch opens.',
  start: [
    'Why can one motor stop while the others keep working?',
    'A circuit needs a continuous path out from the supply and back. A break anywhere along one path makes that path open. A distribution device creates parallel branches so current for one mechanism does not have to pass through another mechanism.',
  ],
  diagram: [['Positive supply', 'Shared source'], ['Branches', '2 A + 3 A'], ['Return', '5 A total']],
  sections: [
    ['Trace both ends', 'On a drawing, start with a 12 V source. Draw two paths side by side, one through a 6 Ω load and one through a 4 Ω load. Bring both back to the negative terminal. Each ideal branch sees 12 V. Their currents are 2 A and 3 A. The shared part carries 5 A.'],
    ['Compare with a series circuit', 'Imagine those same ideal loads in a single path, one after the other. The resistances add to 10 Ω. The current is 1.2 A through both, and the drops are 7.2 V and 4.8 V. Opening that one path stops both. This is a paper exercise using ideal loads.'],
    ['An open and a short are different faults', 'An open interrupts a path. A short provides an unintended path with very little resistance and can let dangerous current flow. Never create either fault on a powered robot as a test. Mark the path on a drawing instead.'],
  ],
  issues: [['A return wire is missing from the sketch', 'The drawing may use repeated ground symbols for the same electrical node. Identify the documented return connection. A label alone does not establish that the physical return is intact.']],
  exercise: 'Erase the return from just the 4 Ω branch on your parallel sketch. What does each branch draw now if the source remains ideal?',
  answer: 'The open branch draws zero. The 6 Ω branch still draws 2 A. If you erase the shared return instead, neither branch has a complete path.',
  related: 'motors',
  sources: ['wiring', 'hub'],
})

const batteries = lesson({
  id: 'battery-safety',
  title: 'Battery Safety',
  description: 'Recognize the difference between disabled and disconnected, and know when to stop and get help.',
  start: [
    'Is a disabled robot safe to rewire?',
    'No. Disable is a software state. The battery can still supply high current, and wiring can remain energized. Even a battery disconnected from the robot has voltage between its terminals. Treat the battery as an energy source at all times.',
  ],
  diagram: [['Disable', 'Stop commands'], ['Isolate', 'Mentor-led procedure'], ['Verify', 'Address stored energy']],
  sections: [
    ['Know when to step back', 'A cracked or swollen case, a leak, unusual heat, smoke, a damaged connector or exposed conductor is a reason to stop. Keep others away and alert a mentor or event safety lead immediately. Leave handling, cleanup and charging decisions to trained people following FIRST and site procedures.'],
    ['Understand what isolation means', 'For a physical inspection, a trained mentor should oversee power isolation, including disconnecting the robot battery and addressing stored pneumatic or mechanical energy. A raised arm can fall even without electrical power. Follow the team’s eye protection and work-area rules.'],
    ['Read a battery record', 'A useful log identifies the battery, date, charge history, observations and any issue reported during a match. A nominal 12 V label describes the battery type. A single resting voltage cannot establish its performance under load or override visible damage.'],
  ],
  issues: [['A teammate says the lights are off', 'Dark indicators can also mean an open branch or failed device. They do not verify isolation. Stop and ask the trained lead to confirm the work area is ready.']],
  exercise: 'A robot is disabled, the battery is connected and an intake arm is raised. Someone wants to reach behind the arm to inspect a cable. What risks remain?',
  answer: 'The circuit may still be live and the arm has stored mechanical energy. Keep clear and have a trained mentor isolate the energy sources and secure the mechanism before an inspection.',
  related: 'lifecycle',
  sources: ['safety', 'battery', 'manual'],
})

const distribution = lesson({
  id: 'distribution',
  title: 'Power Distribution',
  description: 'Match a PDH channel to a device, its return and its protection on a wiring plan.',
  start: [
    'How does one battery supply a whole robot?',
    'The main feed reaches a power distribution device. Common examples are the REV Power Distribution Hub (PDH) and the CTRE Power Distribution Panel (PDP). They have different layouts. Identify the actual model before reading a drawing or interpreting a channel number.',
  ],
  diagram: [['Battery', 'Main supply'], ['Main breaker', 'Shared protection'], ['PDH', 'Branch protection'], ['Controller', 'Intake load']],
  sections: [
    ['What a breaker does', 'A circuit breaker opens a circuit in response to excessive current according to its trip behavior. It helps protect the wiring. A breaker rating is not an instantaneous software current limit. A controller current setting and a branch breaker serve different purposes.'],
    ['Read a channel record', 'Suppose the drawing says “Intake controller · PDH 6 · CAN 14”. Channel 6 identifies the power branch. ID 14 identifies the controller on its communication network. To compare current with a speed request, find the power data for channel 6 and the controller data for ID 14.'],
    ['Check the right documents', 'For each branch record the device, port, protection, wire specification and both ends of the cable. Check the current season manual and the exact device instructions with a mentor. Ratings, permitted devices and wire requirements depend on the circuit. Never increase protection ratings to hide a trip.'],
  ],
  issues: [['The chart says the intake draws nothing', 'Confirm the physical channel in the latest wiring record, the distribution model and the sample time. A zero on a spare channel says nothing about the intake.']],
  exercise: 'The drawing now lists PDH channel 9 for the intake but the controller still has CAN ID 14. Which chart should change?',
  answer: 'Use channel 9 for branch current. Keep ID 14 for controller status. Update the wiring record and any code that labels channel 6 as the intake.',
  related: 'networktables',
  sources: ['hub', 'wiring', 'manual'],
})

const controllers = lesson({
  id: 'motor-wiring',
  title: 'Motor Controllers',
  description: 'Identify a controller’s supply, command, motor output and feedback connections.',
  start: [
    'Where does the motor get its energy?',
    'A motor controller receives power from a protected branch. A separate control signal requests an output. Electronics inside the controller switch power to the motor. Depending on the hardware, feedback can come from an integrated sensor or a separate encoder.',
  ],
  diagram: [['Request', '0.4 duty cycle'], ['Controller', 'Switches power'], ['Motor', 'Turns the shaft'], ['Encoder', 'Reports motion']],
  sections: [
    ['Separate input and output', 'On a diagram, label the supply pair coming from distribution and the output leads going to the motor. Follow the device labels. Motor type, phase wiring, sensor connectors and configuration must match the exact hardware. Similar-looking connectors do not establish compatibility.'],
    ['Read the control signal', 'A PWM control cable can carry a timing signal that represents a command. A CAN connection carries digital messages shared with other devices. Neither signal cable supplies the motor’s working power. A controller’s internal power switching is another use of pulse width modulation.'],
    ['Compare three readings', 'A 0.4 duty-cycle request is a fraction of available output. In a simple ideal brushed motor model at 12 V, 40% gives about 4.8 V average. Measured speed also depends on load, gearing, current limits and voltage. You cannot infer 40% of maximum speed from that request.'],
  ],
  issues: [['The sign of speed disagrees with the diagram', 'Compare the documented positive shaft direction, controller inversion and encoder sign. Record the disagreement before changing any settings. A second inversion can mask the first one.']],
  exercise: 'A log shows request 0.4, applied output 0 and measured speed 0. Which boundary needs investigation first?',
  answer: 'Investigate why the controller applied no output. Check enable state, limits, device faults and whether the request reached the intended device. A speed reading of zero alone cannot identify a motor failure.',
  related: 'motors',
  sources: ['wiring', 'voltage'],
})

const can = lesson({
  id: 'can-bus',
  title: 'The CAN Bus',
  description: 'Read the shared data path separately from power and spot a duplicate device address.',
  start: [
    'How can one pair of wires talk to several devices?',
    'CAN stands for Controller Area Network. Devices share a pair called CAN High and CAN Low. Receivers interpret the difference between those signals. A device can listen for messages relevant to it while several other devices use the same network.',
  ],
  diagram: [['roboRIO', 'One bus end'], ['Drive', 'Controller ID 3'], ['Intake', 'Controller ID 14'], ['Distribution', 'Other bus end']],
  sections: [
    ['Trace the trunk on paper', 'The common FRC layout is a continuous bus with devices along it. Yellow generally marks CAN High and green CAN Low. Check printed labels as well as colors. The order on this drawing describes the cable route. Every node shares the bus, and a controller does not need to relay each message to its neighbor.'],
    ['Why the ends matter', 'Termination reduces unwanted signal reflections. A conventional FRC CAN bus has a 120 Ω termination at each physical end. Some devices include fixed or selectable termination. Identify which ones in the exact hardware documents before drawing the two ends. Do not assume every controller should be terminated.'],
    ['Keep a device inventory', 'Record bus name, manufacturer, device type, numeric ID and mechanism. Two identical controllers on the same bus need distinct IDs. The ID does not have to equal the PDH channel or the position in the wire chain. A separate bus has its own inventory.'],
  ],
  issues: [['Several controllers vanish from diagnostics', 'Compare their shared network segment and power branches against the drawing. A CAN fault can affect devices elsewhere on the bus. A list of missing devices does not prove an exact break location.']],
  exercise: 'Two identical controllers on the same bus are both listed as ID 3. One is on PDH channel 1 and the other on channel 8. Does that solve the conflict?',
  answer: 'No. Separate power channels do not create different CAN addresses. Flag the duplicate for the team and reconcile the inventory, device configuration and Java configuration together.',
  related: 'talon',
  sources: ['can', 'wiring', 'hub'],
})

const switches = lesson({
  id: 'switch-signals',
  title: 'Switches & DIO',
  description: 'Translate a switch contact into an electrical level, then into a true or false reading.',
  start: [
    'Why can pressing a switch produce false?',
    'A digital input/output port, or DIO, can read a high or low voltage level. In this example a normally open contact connects a roboRIO input signal to ground when pressed. An internal pull-up resistor makes the signal high when the contact is open.',
  ],
  sections: [
    ['Read the three layers', 'The physical state is pressed or released. The electrical state is high or low. The program assigns a meaning such as “at bottom”. For this particular switch, pressing closes the contact, pulls the signal low and gives a raw false. Inverting once produces true for at bottom.'],
    ['Normally open and normally closed', 'Normally refers to the unpressed position. A normally closed contact is connected at rest and opens when pressed. Its logic is reversed in this example. A disconnected wire can look like an open contact for either style. One reading cannot distinguish the cause.'],
    ['Recognize a powered sensor', 'A simple contact and a powered optical sensor are different devices. A powered sensor may have separate supply, ground and signal pins. Verify the pinout, voltage compatibility and output type in the manufacturer’s documentation with the electrical lead.'],
  ],
  issues: [['The sensor is always high', 'In the drawing, a released contact and a disconnected signal both leave the pull-up active. Check the recorded channel and compare both intended contact positions before changing software polarity.']],
  exercise: 'For a normally closed switch in this model, predict the raw Boolean at rest, when pressed and after an open-wire fault.',
  answer: 'At rest the contact is closed, so raw is false. Pressing opens it, so raw is true. An open wire also reads true. The software needs additional evidence to distinguish those last two situations.',
  related: 'digital',
  sources: ['digital', 'wiring'],
})

const encoders = lesson({
  id: 'encoder-signals',
  title: 'Encoder Signals',
  description: 'Read the order of two digital signals to identify motion and direction.',
  start: [
    'What does the robot actually measure?',
    'A quadrature encoder produces two repeating signals called A and B. Each changes between low and high. The two signals change at slightly different times, so their order can tell us which way the shaft turned.',
  ],
  diagram: [['00', 'Both low'], ['10', 'A rises'], ['11', 'B rises'], ['01', 'A falls']],
  sections: [
    ['Read one full cycle', 'Write the A value first and B second. In this example the sequence 00 → 10 → 11 → 01 → 00 means positive rotation. A leads B. Read the sequence backward and B leads A. Positive direction depends on the team’s chosen reference.'],
    ['Count edges carefully', 'An edge is one transition between electrical levels. The sample cycle contains four edges. A sensor specified at 100 complete cycles per shaft revolution produces 400 edges if all four are counted. Check the data sheet and the counting convention of the software before converting to distance.'],
    ['Recognize the limits of the evidence', 'An incremental encoder reports changes after a reference point. An absolute encoder can report position within its measurement range on startup. A single-turn absolute angle alone does not reveal how many turns occurred before startup.'],
  ],
  issues: [['The recorded states jump from 00 to 11', 'A slow logger might have skipped a transition. Compare sampling rate, hardware counts and the encoder type. A missing point in a display does not prove a bad sensor.']],
  exercise: 'Using the convention above, read 00 → 01 → 11 → 10 → 00. How many edges occurred and which direction is it?',
  answer: 'Four transitions complete one cycle. B rose first, so this is the negative direction in our chosen convention.',
  related: 'sensors',
  sources: ['encoders', 'digital'],
})

const sag = lesson({
  id: 'voltage-drop',
  title: 'Voltage Drop & Brownouts',
  description: 'Estimate how shared resistance can lower the voltage seen by multiple devices during acceleration.',
  start: [
    'Why do the lights dip when the drive accelerates?',
    'A battery and its connections have some resistance. When current rises, more voltage drops across that resistance. The controls can see a lower supply voltage even when their own current barely changes. This temporary decrease is often called voltage sag.',
  ],
  sections: [
    ['Estimate the drop', 'In this fictional model the unloaded source is 12.6 V. The battery and common wiring together contribute 20 milliohms, or 0.020 Ω. At 100 A the drop is 100 × 0.020 = 2 V. Subtract the drop to estimate 10.6 V at distribution. Real batteries and motors change as the load changes.'],
    ['Look at the common path', 'If two loads have 40 A and 60 A flowing through their branches, their common supply path carries 100 A in this simplified case. Resistance in a shared connector affects both loads. Resistance in just one branch can create a local symptom.'],
    ['Distinguish sag from a brownout', 'The roboRIO has staged protection that can shut down outputs when its input voltage gets too low. A voltage dip alone does not prove a protective action occurred. Compare the timestamp with the Driver Station brownout record and any communication or device reset events.'],
  ],
  issues: [['The battery looks fine after the match', 'Voltage can recover when a load ends. Review the recorded voltage during the event and compare several runs. A single resting reading cannot rule out a supply-path problem.']],
  exercise: 'Keep the 12.6 V source and 100 A current. Change the modeled resistance from 20 to 30 milliohms. What changes?',
  answer: 'The drop grows from 2 V to 3 V. The estimated supply decreases from 10.6 V to 9.6 V. These numbers illustrate sensitivity to resistance and are not operating limits.',
  related: 'plant',
  sources: ['voltage', 'battery', 'logs'],
})

const diagnostics = lesson({
  id: 'electrical-logs',
  title: 'Driver Station Evidence',
  description: 'Separate a network interruption, a program stop and a power event using a saved timeline.',
  start: [
    'What does “the robot died” actually mean?',
    'Start with the time of the symptom. The driver may have lost control, one mechanism may have stopped or the whole robot may have gone offline. The Driver Station has separate indicators for communication, robot code and joysticks. A screenshot taken after recovery loses the sequence.',
  ],
  diagram: [['12.0 s', 'Robot connected'], ['12.2 s', 'Voltage falls'], ['12.3 s', 'Brownout logged'], ['12.6 s', 'Voltage recovers']],
  sections: [
    ['Read the network path', 'The driver computer communicates through a network and the robot radio to the roboRIO. The radio needs power as well as a data connection. If communication drops, the display can lose fresh robot measurements. Missing data is different from a measured zero.'],
    ['Compare events on one clock', 'Open a saved Driver Station log and locate the reported time. Compare battery voltage, packet loss, trip time and event messages before and after it. When available, line up total and branch currents with that same event. Verify the distribution channel labels first.'],
    ['Write what the evidence supports', 'In this example voltage fell shortly before a recorded brownout. That supports investigating shared supply and load demand. It does not identify a particular battery, connector or motor. Record the run, battery identity and mechanism requests so another person can check the same interval.'],
  ],
  issues: [['The voltage trace stops when packets disappear', 'Treat the gap as unknown. Look for a robot-side log and the first communication event. A missing voltage sample is not proof that the battery disconnected.']],
  exercise: 'The voltage trace is steady, communication stays present and the Robot Code indicator goes out. What would you inspect before blaming the battery?',
  answer: 'Look for program exceptions, a restart or a stalled robot program at that moment. Then compare with any power or network events. The observations point first toward software execution.',
  related: 'debugging',
  sources: ['station', 'logs', 'voltage'],
})

const audit = lesson({
  id: 'wiring-audit',
  title: 'Wiring Review',
  description: 'Reconcile a mechanism diagram, device inventory and fault log before handing a finding to a teammate.',
  start: [
    'Can someone else trace the intake from your notes?',
    'A useful wiring record identifies each device, where its power comes from, how it communicates and what measurement confirms its behavior. A drawing and a dated port list make it possible to compare a fault report with the actual design.',
  ],
  diagram: [['Power', 'PDH channel 6'], ['Control', 'CAN ID 14'], ['Feedback', 'DIO 2'], ['Evidence', 'Time and value']],
  sections: [
    ['Build a port map', 'In My Notes, write one row per device. For the simulated intake, list the controller model, branch 6, CAN bus and ID 14, motor and encoder. Give the separate piece switch its own row with DIO 2, normally open contact and the expected raw values. Record who verified the diagram and when.'],
    ['Review a drawing or team photo', 'Look for unclear labels, exposed conductors, unsupported connectors or cable routes that cross sharp edges and moving mechanisms. Record exactly what is visible. A photograph cannot confirm terminal tightness or electrical continuity. Leave physical checks to a supervised, isolated inspection.'],
    ['Hand off a reproducible finding', 'Suppose a log lists CAN 14 as online, DIO 2 as low and requested output as zero. For the active-low switch, a low input means occupied. The stop could be intentional. Compare the sensor interpretation with the expected mechanism state before suggesting a repair.'],
  ],
  issues: [['Two drawings disagree', 'Keep both revision dates. Mark the disputed port as unverified and ask the electrical and software leads to reconcile it against the same robot configuration. Update the drawing and software labels together.']],
  exercise: 'The inventory lists the intake on PDH 6. The current chart is labeled “Intake” but reads PDH 9. CAN 14 reports a fresh status and DIO 2 is high. What can you conclude and what must you verify?',
  answer: 'The chart and inventory disagree. DIO 2 high is consistent with an open contact in this model. Fresh status shows communication at that instant. Verify the branch mapping and current timestamp before interpreting the chart. None of these readings proves the roller moved.',
  related: 'triage',
  sources: ['inspection', 'routing', 'manual', 'safety'],
})

export const electricalStages = [
  {
    title: 'Electrical foundations',
    outcome: 'Identify the main parts, read electrical units and trace a complete circuit safely on paper.',
    lessons: [map, quantities, branches, batteries],
  },
  {
    title: 'Power & signals',
    outcome: 'Match distribution channels, motor controllers, CAN addresses and switch signals to one mechanism.',
    lessons: [distribution, controllers, can, switches],
  },
  {
    title: 'Troubleshooting',
    outcome: 'Use recorded measurements to explain a failure and write a wiring review for a teammate.',
    lessons: [encoders, sag, diagnostics, audit],
  },
]
