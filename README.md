# RamCodes

Learn to build, program, and understand FRC robots. You can try Java and explore robot wiring in your browser without a robot or an account.

## Try your first exercise

[Open RamCodes](https://jamishabade.github.io/RambotCodes/) or [run it on your computer](#run-it-on-your-computer).

1. Choose **Practice → Start building**.
2. Click **Run checks**. You should see **3 of 4 checks passed**. That’s intentional.
3. The starter code lets the robot move even when something’s wrong. Change one line so it stops when `fault` is true, then run the checks again.

If you get stuck, click **Hint**. You can also click a dotted word in a lesson to see what it means.

## Where to go next

- **Programming → Project Structure** shows which Java file to edit when you want to change a button.
- **Electrical → Robot Electrical Map** follows power from the battery to a motor.
- **Team Code** lets you explore a [practice robot](examples/RambotsPractice/README.md). Look for `driver.a()` in [RobotContainer.java](examples/RambotsPractice/src/main/java/frc/robot/RobotContainer.java) to see what happens when you press A.

## Run it on your computer

Install [Node.js](https://nodejs.org/) 22.13 or newer. If you downloaded this project as a ZIP, unzip it first. Open a terminal in the folder containing `package.json` and run both commands.

```sh
npm ci
npm run dev
```

Leave the terminal running and [open RamCodes locally](http://127.0.0.1:5173/RamCodes/). Next time, just run `npm run dev`. If port 5173 is already in use, try the link first.

<details>
<summary>How do I run my Java code outside the browser?</summary>

The browser checks a small set of Java expressions and statements. For a full Java check, choose **Download my .java file**. With JDK 17 or newer installed, run `java FileName.java` in the download folder using the actual filename.

For a whole robot, open **Setup Prep** and follow the Windows, Mac or Ubuntu guide. After each passing build step, **Download my robot ZIP** includes your work and fills in skipped steps with sample code. Extract the ZIP and open the folder containing `build.gradle` in WPILib VS Code 2026.

The final build runs a simulated match without a gamepad. The [practice robot guide](examples/RambotsPractice/README.md) also shows how to try driving and picking up a piece.

</details>

<details>
<summary>What gets saved and who can see it?</summary>

Your progress, drafts, bookmarks and imported code stay in this browser. On GitHub Pages, this includes anything you save in **My Notes**. Use the same browser profile and site address to find them again. Clearing site data removes these copies.

Everyone using the same server can read **Team Notes**. Sign in to write, edit or restore a shared note. Only its author can delete it, which also removes its history. Notes under **On this device** stay private unless you share a copy.

Anyone with server access can register. There’s no email password reset. Use a unique password and sign out on shared computers.

</details>

<details>
<summary>For teammates maintaining the site</summary>

- Run `npm run check` to check TypeScript. Run `npm test` with JDK 17 or newer to test the lessons, Java exercises, imports and notes.
- GitHub Actions builds the site on pushes to `main` and publishes only `dist/`. It sets `VITE_STATIC_SITE=true` so the browser skips the notes API on GitHub Pages.
- Run `npm run build` and then `npm start` to [open the built site](http://127.0.0.1:3000/RamCodes/). Team Notes needs the Node server even after the build.
- To share notes across computers, use one school-approved HTTPS server with persistent storage. Route `/RamCodes/` and `/api/` to Node, preserve the original Host header and restrict access to the team.
- Keep `.rambots/` private. Both local servers use `.rambots/notebook.sqlite` by default. Stop them before copying the entire folder for a backup. Set `RAMBOTS_DATA_DIR` to use another private location outside the web root.

</details>

<details>
<summary>Wiring image credits</summary>

The five images in `public/wiring` are unmodified works by WPILib contributors, shared under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) through the [WPILib documentation license](https://github.com/wpilibsuite/wpilib-docs/blob/main/license.txt).

The three photos come from [Introduction to FRC Robot Wiring](https://docs.wpilib.org/en/stable/docs/zero-to-robot/step-1/intro-to-frc-robot-wiring.html). The diagrams come from [Digital Inputs](https://docs.wpilib.org/en/stable/docs/hardware/sensors/digital-inputs-hardware.html) and [Encoders](https://docs.wpilib.org/en/stable/docs/hardware/sensors/encoders-hardware.html).

</details>
