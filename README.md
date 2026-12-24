# Rambots

An FRC study guide built with React DOM, TypeScript and Vite. The programming path has 60 lessons from project folders and Java fundamentals to a simulated match. The electrical path has 12 lessons on robot power, signals and troubleshooting. Each path tracks its own progress.

## Run locally

Use Node.js 22.13+ and npm. In this directory, run `npm ci` once to install dependencies, then `npm run dev` to start [Rambots](http://127.0.0.1:5173/RAMBOTS/). If the port is in use, check that link for a running copy first. Keep the terminal open.

Open [Setup Prep](http://127.0.0.1:5173/RAMBOTS/#setup-prep) for Windows, Mac and Ubuntu instructions. The five-step WPILib 2026 walkthrough ends with a live AdvantageScope graph. The following sections cover team repositories, device-specific apps and the Windows Driver Station.

Each platform’s checklist, lesson completion, bookmarks, preferences and older personal notes stay in this browser. Team Code stores imported projects in IndexedDB. Use the same host, port and browser profile to reopen them. Clearing site data removes these local copies.

## Practice and feedback

Each of the 72 lessons has a short check with an explanation. Select a dotted word for an in-place definition or use the searchable [Glossary](http://127.0.0.1:5173/RAMBOTS/#glossary). The quick checks are for review. They do not change lesson completion.

[Practice](http://127.0.0.1:5173/RAMBOTS/#practice) has 27 editable Java exercises. Try [the first build](http://127.0.0.1:5173/RAMBOTS/#practice/enable), follow all 10 build steps, debug 7 faults, then complete 10 stage projects. Run checks with the button or Ctrl/Command + Enter. Each case shows the inputs, expected result and returned value. The hint is always available. A solution is available after the first attempt.

The browser interprets a small set of Java statements and numeric expressions locally. It does not run arbitrary code or fully implement Java types, numeric overflow, string identity, loops, imports or library calls. Use **Download my .java file** and run `java FileName.java` with JDK 17 or later for a full Java check. Drafts and passing status stay in this browser. Changing a method clears its passing status until the next successful run.

Each completed build step offers **Download my robot ZIP**. The ZIP combines your passing methods with the WPILib simulation project. Any missing step uses the sample method named on the download panel. The final build runs `MatchTest.java` with simulated buttons and a stepped clock, so no gamepad is needed for the test. The ten method exercises focus on decisions. You can compare the generated `TimedRobot` class with the command-based example to see two ways to organize a project.

## Practice robot

[Team Code](http://127.0.0.1:5173/RAMBOTS/#team-code/example) includes an original WPILib 2026 example. Start at Main.java, follow Next through the files, or search for `driver.a()`. **How to run it** opens the project README. **Download project ZIP** packages the files from `examples/RambotsPractice` with the Gradle wrapper. After extracting the archive, open the folder that contains `build.gradle` in WPILib VS Code 2026.

This example has a simulated drivetrain, intake, automatic pickup, seven drive checks and a WPILib simulation test. It contains no motor hardware or deployment target. The **Project** menu also includes tank drive, combined mechanisms, swerve kinematics, simulated vision and a full match example. These are original teaching projects with simulated outputs. Choose a year from **Project** to import your own code into this browser. The built-in examples stay separate from saved seasons.

## Team Notes

Anyone who can reach [Team Notes](http://127.0.0.1:5173/RAMBOTS/#notes) can read the shared notes. Choose **New note** or **Sign in to edit** and create an account with a nickname and a unique password. Anyone with server access can register. There is no email password reset or team membership check. On shared computers sign out from Team Notes before leaving.

Signed-in users can edit any shared note and restore previous versions. Only the original author can delete a note, which also removes its history. Visible notebooks refresh every five seconds and on focus. If a save conflicts, keep the draft as a new note or reopen the latest version. Older personal notes stay under **On this device**. Only **Share a copy** followed by **Share with team** publishes a copy.

The local server stores notes, revisions, accounts and sessions in `.rambots/notebook.sqlite`. Keep this directory private. For a backup, stop all server instances before copying the entire `.rambots` directory. Set `RAMBOTS_DATA_DIR` to choose a persistent location outside the web root.

## Run the built site

Run `npm run build` followed by `npm start` to serve the app and notes API at [127.0.0.1:3000](http://127.0.0.1:3000/RAMBOTS/). The development server and built app use the same database by default. Serving only the `dist` folder leaves the notes API unavailable.

The default address is local to this computer. For team access, use one school-approved server with persistent storage and a shared HTTPS address. Route both `/RAMBOTS/` and `/api/` to the Node service, preserving the original Host header. Restrict network access to the intended audience. Running separate copies on teammates’ laptops creates independent databases.

Run `npm run check` to check TypeScript. With JDK 17 or newer installed, `npm test` checks the course, import filters, Java exercises and notebook. The notebook tests use temporary data and a separate local port.

## Wiring image credits

The five unmodified images in `public/wiring` are by WPILib contributors, distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) under the [WPILib documentation license](https://github.com/wpilibsuite/wpilib-docs/blob/main/license.txt). The control board, SPARK MAX power input and CAN endpoint photos come from [Introduction to FRC Robot Wiring](https://docs.wpilib.org/en/stable/docs/zero-to-robot/step-1/intro-to-frc-robot-wiring.html). The two diagrams come from [Digital Inputs](https://docs.wpilib.org/en/stable/docs/hardware/sensors/digital-inputs-hardware.html) and [Encoders](https://docs.wpilib.org/en/stable/docs/hardware/sensors/encoders-hardware.html).
