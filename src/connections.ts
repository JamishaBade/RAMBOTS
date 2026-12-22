const guide = 'https://docs.wpilib.org/en/stable/docs/'
const wiring = guide + 'zero-to-robot/step-1/intro-to-frc-robot-wiring.html'

type Connection = {
  title: string
  file: string
  source: string
  alt: string
  electrical: string
  programming: string
  wiringHint: string
  codeHint: string
}

export const connections: Connection[] = [
  {
    title: 'Control board layout',
    file: 'layout-kitbot.webp',
    source: wiring,
    alt: 'Kitbot control board with white SPARK MAX controllers, a distribution hub with orange levers and a gray roboRIO below.',
    electrical: 'robot-power',
    programming: 'lifecycle',
    wiringHint: 'Find the orange terminals on the **PDH**. The red and black leads carry power. The twisted yellow and green pair carries **CAN** messages.',
    codeHint: 'The gray **roboRIO** below the hub runs `Robot.java`. The white **SPARK MAX** controllers receive requests from that program.',
  },
  {
    title: 'SPARK MAX power input',
    file: 'pdh-motor-power.webp',
    source: wiring,
    alt: 'Three views of a SPARK MAX power pair and the red and black terminals of one REV PDH branch.',
    electrical: 'distribution',
    programming: 'spark',
    wiringHint: 'Follow the **red (+)** and **black (−)** input wires to the matching terminals of **one PDH channel**. Read the printed channel label under the pair.',
    codeHint: 'In the intake example, **PDH 6** identifies the power branch. **CAN ID 14** identifies the controller in software. The photo shows the power connection.',
  },
  {
    title: 'CAN connections',
    file: 'can-bus-ends.webp',
    source: wiring,
    alt: 'Close-ups of the twisted yellow and green CAN wires at the roboRIO on the left and the REV Power Distribution Hub on the right.',
    electrical: 'can-bus',
    programming: 'talon',
    wiringHint: 'Compare the **roboRIO** on the left with the **PDH** on the right. Trace yellow to **CAN H** and green to **CAN L**. Confirm the markings on your devices.',
    codeHint: 'The twisted pair carries requests and feedback. If `getVelocity()` reports a bad status, check the **bus** and **device ID** before trusting the speed.',
  },
  {
    title: 'Normally open limit switch',
    file: 'limit-switch-to-roborio.svg',
    source: guide + 'hardware/sensors/digital-inputs-hardware.html',
    alt: 'Switch wiring diagram with NO3 connected to the digital signal and COM1 to ground. NC2 and the red supply lead are unused.',
    electrical: 'switch-signals',
    programming: 'digital',
    wiringHint: 'For this switch, **NO3** goes to signal and **COM1** to ground. **NC2** and the red supply lead are unused. Pressing the switch pulls the signal low.',
    codeHint: 'The diagram uses the first DIO port. The beam sensor example uses **DIO 2**, so it reads `new DigitalInput(2)`. Use the channel on your robot.',
  },
  {
    title: 'Two-channel encoder',
    file: 'e4t-oem-miniature-optical-encoder-to-roborio.svg',
    source: guide + 'hardware/sensors/encoders-hardware.html',
    alt: 'E4T optical encoder with two separate signal lines going to adjacent roboRIO DIO channels and a shared supply and ground.',
    electrical: 'encoder-signals',
    programming: 'sensors',
    wiringHint: 'Trace **A** and **B** to two separate signal pins. This encoder also needs power and ground. Use its pinout to identify each lead.',
    codeHint: 'In `new Encoder(0, 1)`, **DIO 0** is A and **DIO 1** is B. Swapping the order reverses the reported direction.',
  },
]

export function connectionFor(id: string) {
  return connections.find(item => item.electrical === id || item.programming === id)
}
