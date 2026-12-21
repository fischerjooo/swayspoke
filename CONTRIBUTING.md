# Developing SwaySpoke

## From rider need to review

1. Open a feature or regression issue. Give each observable acceptance criterion a name and a reproducible input. For example, after a rider taps effort several times during a delayed acknowledgement, only the final pending level should reach the bike.
2. Sketch the affected state transitions in the issue. For changes spanning devices and gameplay, record the alternatives, privacy implications and failure behavior. Keep the final decision with the PR.
3. Branch from current main. Add a failing regression test, implement the smallest change that satisfies it and run the checks below. Keep generated builds, user data and camera recordings out of Git.
4. Open a PR and link the issue. Map each criterion to a test or manual observation. Review the beta on a phone and desktop. Inspect reports and screenshots before merging. Squash merge to keep one version increment per PR.

## Local checks

Use a full Git checkout with Node 22, npm and Python 3.

```sh
npm ci --ignore-scripts
npx playwright install --with-deps chromium
npm run verify
npm start
```

Open http://127.0.0.1:8000 for development. Edit dist directly. Build creates a fresh _site directory. For a local preview version, run PR_NUMBER=42 npm run build followed by npm run e2e.

| Command | What it checks |
| --- | --- |
| npm run check | Syntax, asset references, unique IDs, manifest scope, offline inventory, simulated Pages builds and preview cleanup |
| npm test | Node tests for packet parsing, signed fields, effort bounds, checksums and simulated GATT writes. Synthetic pixels cover partial visibility, lighting flicker, aspect changes and stale steering. |
| npm test | Race playtests simulate five minutes at each difficulty with nine rivals. Other tests cover scene transitions, steering, boosts, gate feedback, 5–50 rider fields, dot placement and grade limits. Mocked FTMS checks validate baseline restoration and manual override. |
| npm test | Gravel checks power, gradients, steering, balance, wheel contact, braking, technical descents, continuity at junctions and recovery across four seeded slaloms. Hard and glancing impacts, skids and steep banks exercise crash thresholds. Tests check limb and frame lengths, contact, separation, settling, remount time and distance. |
| npm run build && npm run budget | Under 4 MiB before screenshots, 64 KiB compressed core HTML/CSS/JS plus 40 KiB compressed Gravel modules including the crash solver. Ten minutes of simulated Race must finish in 12 seconds and one minute of Gravel in two seconds. Three additional impact and recovery runs share a two-second CPU budget. |
| npm run e2e | Chromium opens a local project subpath, checks pairing defaults, demo controls, fullscreen, settings, WebGL course selection, manual speed, horizontal overflow and offline reload. Local load must finish in six seconds. |

Reports include artifacts/browser.json and artifacts/budget.json. Compare on similar runners. Local navigation time and simulation cost cannot establish real network latency, battery use or sustained WebGL frame rate. The 34 screenshot views include five console sizes, Config and camera controls, race setup and ten simulated riding scenes with three additional first-person captures, plus eight Gravel views across three starting areas, touch steering and a fall. Playwright exercises touch capture, cancellation and release, verifies camera handoff, accelerates simulated rides through a real terrain collision, and checks braking, remount and cockpit restoration. The screenshots are review aids. CI checks for empty captures but does not judge visual quality.

## Device and playtest checklist

- Record app version, browser, viewport and firmware. Check permission denial, reconnect, start, pause, resume and stop. Compare power, cadence and live effort against the console. Try a short sequence of low effort changes and verify the final reading. Keep the physical brake accessible.
- Test mirrored camera movement with a partial head, daylight and artificial lighting. Center, lean, straighten, hold a side lane, then stop the camera. Verify stale movement ceases and the camera indicator clears.
- Check Demo speed with camera access denied. Start both rides, drag the steering bar past each end, release it and verify neutral steering. Repeat with camera tracking active and verify that it takes over on release.
- In Gravel, compare assist on and off, follow a fork, turn back, and ride over loose ground. Switch camera views, hold and release Brake, and confirm the bike remains independent of the virtual brake. Verify effort offsets and baseline restoration using the bike display.
- Ride a complete timed course. Check both forks, overtaking, bottles, gate colors and final ranking. Profile a crowded scene on the intended device. Check portrait, landscape, touch reach, fullscreen exit and installed app updates. Report hardware checks separately from simulations.

## Releases

Validate runs on PR updates and pushes to main. It retains reports for 14 days and a tested static build for 90 days. The Pages job assembles the latest successful main build and successful open same-repository PR builds under /beta/pr-N/. Fork PRs can run tests but cannot publish previews. Only trusted contributors should have write access. Previews are public and share the Pages origin with production. Never use secrets or sensitive data in a preview.

The preview index refreshes after successful validations and PR closure. Check the displayed beta revision against the tested merge commit. A failed update can leave the prior preview visible until the next deployment. Closing removes the hosted preview on republish. An offline browser may retain cached files.

The version uses the major number in version.json and the main first-parent commit count minus the initial commit. PR builds append a beta number and short Git revision. No release branch or version-bump commit is needed. After merging, check Validate and Publish Pages, then compare /swayspoke/version.json with main and open the console in a fresh tab. Installed users can apply updates between rides.

For a regression, revert the offending change in a PR, verify and merge it. This publishes a new version while retaining history. If the stable artifact has expired, run Validate on main again. For a transient deployment error, rerun Publish Pages. Avoid rewriting main history.
