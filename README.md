# SwaySpoke

[Open the console](https://fischerjooo.github.io/swayspoke/) · [Race](https://fischerjooo.github.io/swayspoke/#ride) · [Beta builds](https://fischerjooo.github.io/swayspoke/beta/) · [Screenshots](https://fischerjooo.github.io/swayspoke/screenshots/) · [CI](https://github.com/fischerjooo/swayspoke/actions)

A browser-based indoor cycling console and 3D racing game. Pedal a Sportstech SX600 to control speed and lean left or right to steer using your webcam.

Open in a supported browser and use its install menu for standalone mode. Use the fullscreen button to toggle fullscreen. After the first successful online load the app shell is available offline.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` and open [the console](http://localhost:8000) or [the race](http://localhost:8000/#ride) in Chrome. No install or build step is required. For remote hosting, serve the contents of `dist/` over HTTPS.

## Ride

1. Wake your bike and disconnect any other fitness apps. Select **Connect bike** in a browser with Web Bluetooth support.
2. Select **Start** to begin bike training. The console displays measurements received from the bike. Use the effort buttons to request levels 1–32. Rapid presses are combined into the latest target.
3. In **Config**, enable the camera and move gently left and right. Return to your usual riding position and press **Center here**. Adjust the tracking area, dead zone and smoothing as needed.
4. Choose **Race**, a course, a ride duration and a difficulty. Lean to change lanes and straighten up to hold your line. Race against nine computer riders, choose branches at forks and collect water bottles for short boosts. The rider who covers the most distance wins.

Without a bike, use **Try demo** for simulated console readings or **Demo speed** in the race. Steering still requires the camera. The game requires WebGL.

## Compatibility and privacy

Bluetooth support depends on console firmware. The app reads FTMS indoor bike data, uses the FTMS control point for workouts and supports SX600 FitPlus effort commands where available. Hardware compatibility is only partially verified. Compare effort changes with the bike display. A requested target is not a measured level. Pausing or ending a race does not stop the bike. Use the physical brake when needed.

Camera frames are processed locally. The app stores steering preferences in browser local storage. It does not upload camera frames or ride data. Turn the camera off in Config after riding.

## Development

See the [development, testing and release guide](CONTRIBUTING.md). Run `npm test` with Node.js 22. These simulations do not require a webcam or bike.

- `dist/app.js` handles Bluetooth, the console and effort requests.
- `dist/camera.js` tracks lateral motion.
- `dist/race.js`, `dist/ride.js` and `dist/scenery.js` handle race simulation, rendering and scenery.

Use short-lived branches and open pull requests against `main`.

## Credits

The bundled [Three.js](https://github.com/mrdoob/three.js/tree/r160) r160 renderer includes its [MIT license](dist/three.LICENSE.txt). SX600 protocol behavior was informed by the [QZ FitPlus implementation](https://github.com/cagnulein/qdomyos-zwift/blob/master/src/devices/fitplusbike/fitplusbike.cpp). The dashboard background is AI-generated. SwaySpoke is an independent project.
