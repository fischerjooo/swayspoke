# SwaySpoke

[Open the console](https://fischerjooo.github.io/swayspoke/) · [Race](https://fischerjooo.github.io/swayspoke/#ride) · [Gravel](https://fischerjooo.github.io/swayspoke/#gravel) · [Beta builds](https://fischerjooo.github.io/swayspoke/beta/) · [Screenshots](https://fischerjooo.github.io/swayspoke/screenshots/) · [CI](https://github.com/fischerjooo/swayspoke/actions)

A browser-based indoor cycling console with timed road races and solo mountain biking. Pedal a Sportstech SX600 to control speed and lean left or right to steer using your webcam.

Open in a supported browser and use its install menu for standalone mode. Use the fullscreen button to toggle fullscreen. After the first successful online load the app shell is available offline.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist` and open [the console](http://localhost:8000) or [the race](http://localhost:8000/#ride) in Chrome. No install or build step is required. For remote hosting, serve the contents of `dist/` over HTTPS.

## Ride

1. Wake your bike and disconnect any other fitness apps. Select **Connect bike** in a browser with Web Bluetooth support.
2. Select **Start** to begin bike training. The console displays measurements received from the bike. Use the effort buttons to request levels 1–32. Rapid presses are combined into the latest target. Presets jump to 12, 16, 20, 24, 28 or 32.
3. In **Config**, enable the camera and move gently left and right. Return to your usual riding position and press **Center here**. Adjust the tracking area, dead zone and smoothing as needed.
4. Choose **Race**, a course, a ride duration and a difficulty. Lean to change lanes and straighten up to hold your line. Select 5–50 riders including yourself in Config before racing (default 10). Choose a target of 50–200 W in 10 W increments and a ride time of 15, 20, 25, 30, 40, 50 or 60 minutes. The target sets rival pace and gate speed. It does not set bike power. Follow the jersey dots on the right, choose branches at forks and collect water bottles for short boosts. The rider who covers the most distance wins.

On the seven ▲ courses, the slope changes resistance automatically during a running workout with live effort data. The default limit is three levels above or below the measured starting effort, always within 1–32. Choose Off or a smaller limit in Config. A confirmed manual change sets the base for subsequent slope bands. The hill panel shows the slope, distance to the next crest or valley, and bike reading versus target. The moving profile shows about 960 metres ahead. New races vary the lengths, grades and rests along the route. All riders start ahead of you. Pausing or ending the race requests the baseline again when automatic control and fresh readings are available. Confirm the level on the bike. The eight original courses and Demo speed do not apply hill changes.

### Gravel

Open [Gravel](https://fischerjooo.github.io/swayspoke/#gravel) for an untimed solo ride. **Alpine meadow** starts on broad hardpack. **Talus ridge** starts on a narrow, rocky climb. **Amber forest** starts among golden larches. Start bike training, enable your camera and choose **Start ride**. For a virtual ride without a bike, enable **Demo speed**. Drag the green steering dot to turn, or use your camera.

- Lean to turn. Straightening up lets **Trail assist** follow bends when you are on a trail. Switch it off to hold a free heading. The rider keeps balancing in either setting.
- The map rotates with the bike. The green arrow is you. Pale lines are the main tracks and amber lines mark connecting singletrack. You can ride off the trail or turn around and retrace your route.
- Hold **Brake** to slow the virtual bicycle. This button has no effect on the trainer. The training controls remain separate. Use **New ride** to reset the ride and unlock the starting area.
- A glancing impact can deflect the bike. Hard collisions with a trunk or boulder, a steep traverse, a heavy landing or a sustained skid can throw the rider. The camera pulls back to follow the fall and the terrain panel shows what happened. After about 2.6 seconds you remount on a nearby trail in the same camera view. Ride time continues, and the fall and remount add no distance. A virtual crash does not brake or stop your trainer.
- On the bike, power drives the model and cadence turns the pedals. Filtered ground slope uses the same configurable effort limit as hilly races. Manual effort changes set the baseline. Turn automatic effort off in **Config** if desired.
- The simulation runs at 120 steps per second. It models drive, drag, tyre grip, weight transfer, two sprung wheel contacts, leaning and steering feedback. The rider shifts weight as the ground changes. Two-joint inverse kinematics place hands and feet on the bars and pedals. During a fall, separate linked body and bike models respond to momentum, gravity, friction and ground contact. These are approximate dynamics for a game. Trees and large rocks affect motion. Trail posts, small stones and fallen logs are scenic details.

### Choose the camera

Tap the camera button in the upper right of Race or Gravel. **1st** switches to the handlebars and **3rd** returns to the chase camera. You can switch while moving. The stem display shows speed in km/h. The view stays selected between races until you reload the app.

### Explore the routes

| Course | Opening terrain |
| --- | --- |
| Rolling hills | Short field climbs and dips through villages |
| Alpine climbs | Forest approach, rock pass, high shelf and tunnel descent |
| Castle hills | Climb through town to the ramparts and drop into a courtyard |
| Vineyard steps | Three rising terraces with recovery sections |
| Skyline ridge | Elevated traverse with open valley views and gondolas |
| Harbour bluffs | Flat waterfront, headlands and a return to the sea |
| Twin summits | Two climbs separated by a mountain saddle |

At forks, read the overhead signs. One branch gives a 2–4% speed bonus and the other has one to three bottles. Sides can switch. Pass a new landmark to add it to the race summary. Both branches share the terrain grade. The routes are fictional.

Your dot has a white outline. Riders ahead appear above it, those behind appear below it. The scale compresses distant gaps. Reset a race to change its field size.

### Demo steering

On the Console, **Try demo** enables simulated readings and checks **Demo speed** for both games. You can also enable **Demo speed** directly in Race or Gravel. Start the ride, then touch and drag the green dot. Moving farther from center turns harder. Release to go straight or resume camera steering if tracking is active. The bar also accepts mouse drags and, when focused, the left and right arrow keys.

Demo rides work without camera access. Bike-powered rides still use camera steering. Both games require WebGL.

## Compatibility and privacy

Bluetooth support depends on console firmware. The app reads FTMS indoor bike data, uses the FTMS control point for workouts and supports SX600 FitPlus effort commands where available. Hardware compatibility is only partially verified. Compare effort changes with the bike display. A requested target is not a measured level. Pausing or resetting either game does not stop the bike. Use the physical brake when needed.

Camera frames are processed locally. The app stores steering preferences in browser local storage. It does not upload camera frames or ride data. Turn the camera off in Config after riding.

## Development

See the [development, testing and release guide](CONTRIBUTING.md). Run `npm test` with Node.js 22. These simulations do not require a webcam or bike.

- `dist/app.js` handles Bluetooth, the console and effort requests.
- `dist/camera.js` tracks lateral motion.
- `dist/race.js`, `dist/ride.js` and `dist/scenery.js` handle race simulation, rendering and scenery.
- The `dist/gravel-*.js` modules stream terrain and vegetation, simulate the bicycle and animate the rider and cockpit.

Use short-lived branches and open pull requests against `main`.

## Credits

The bundled [Three.js](https://github.com/mrdoob/three.js/tree/r160) r160 renderer includes its [MIT license](dist/three.LICENSE.txt). SX600 protocol behavior was informed by the [QZ FitPlus implementation](https://github.com/cagnulein/qdomyos-zwift/blob/master/src/devices/fitplusbike/fitplusbike.cpp). The dashboard background is AI-generated. SwaySpoke is an independent project.
