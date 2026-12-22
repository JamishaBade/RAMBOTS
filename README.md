# Rambots

An FRC study guide built with React DOM, TypeScript and Vite. The programming path has 60 lessons from project folders and Java fundamentals to a simulated match. The electrical path has 12 lessons on robot power, signals and troubleshooting. Each path tracks its own progress.

## Run locally

Use Node.js 22.12+ and npm. In this directory, run `npm ci` once to install dependencies, then `npm run dev` to start the site at [127.0.0.1:5173](http://127.0.0.1:5173/).

If port 5173 is in use, open the address first to check for an existing Rambots server. The browser stores personal notes, lesson completion, bookmarks and preferences in local storage. Team Code uses IndexedDB. Use the same host, port and browser profile to reopen your work. Clearing site data erases these copies. There is no server-side backup or team sync.

## Browse team projects

Open [Team Code](http://127.0.0.1:5173/#team-code), pick a season and choose **Import folder**. Select the extracted project root containing `build.gradle` and `src`. You can also add files or paste text using a relative path. Importing a folder replaces the saved season after confirmation. Adding files merges by path and asks before overwriting a match.

The read-only explorer keeps UTF-8 source and configuration files locally, up to 4 MB per file and 40 MB per season. It skips build output, Git history and binaries. Leave credentials out of your practice copies. Search by path or by a line of code, then use Find or Go to line inside the viewer. The site does not run robot code, update files on disk or follow later edits. Reimport to refresh a copy.

## Study and maintain

- Search for `wiring photos` to find all five pictures. Open one to zoom or follow the link beside it to switch between the wiring and Java explanations.
- Start with Project Structure. Read the annotated folder tree and examples of which Java file to edit for a change. The example project is independent of any team robot files.
- Choose [Electrical](http://127.0.0.1:5173/#electrical) to explore the power map, resistor model, DIO switch and voltage drop simulations. These exercises use fictional data and need no robot connection. Use the current FIRST rules and trained mentor supervision for physical work.
- Open [Programming](http://127.0.0.1:5173/#path) for ten stages or resume at the first incomplete lesson. Completion is self-reported for each learning path.
- Each stage ends with a downloadable Java exercise. With JDK 17 or newer, run the starter in its own practice folder, for example `java WheelLab.java`. It intentionally fails some checks. Edit the update method, save, run again and compare with the separate solution. The [final project](http://127.0.0.1:5173/#final-project/lab) covers a 20-step match simulation.
- In Subsystems and Practice Robot, scroll to Run it in simulation for the two Java files and instructions to test the button and sensor.
- Move the joystick slider, capture a reading, and move it again. Compare the saved value with the supplier. Try the A button in Triggers & Bindings to follow a command through release.
- Search lessons, code, and notes with Command+K or Ctrl+K. Use Code Library to filter snippets by topic.
- The stages in `src/lessons.ts` order the lessons and their topic modules. Keep lesson IDs stable because personal notes, progress and bookmarks refer to them.
- The Java examples were compile-checked in context with WPILib 2026.1.1 and the corresponding libraries for the vendor lessons. They are practice material for simulation. The interactive examples run in the browser and have no robot connection.
- Run `npm test` with JDK 17 or newer on PATH to check content, import filtering and all Java starter and solution files.
- Run `npm run check` for TypeScript checks or `npm run build` to check types and generate production files in `dist/`. Use `npm run preview` to inspect that build on a separate port.

## Wiring image credits

The five unmodified images in `public/wiring` are by WPILib contributors, distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) under the [WPILib documentation license](https://github.com/wpilibsuite/wpilib-docs/blob/main/license.txt). The control board, SPARK MAX power input and CAN endpoint photos come from [Introduction to FRC Robot Wiring](https://docs.wpilib.org/en/stable/docs/zero-to-robot/step-1/intro-to-frc-robot-wiring.html). The two diagrams come from [Digital Inputs](https://docs.wpilib.org/en/stable/docs/hardware/sensors/digital-inputs-hardware.html) and [Encoders](https://docs.wpilib.org/en/stable/docs/hardware/sensors/encoders-hardware.html).
