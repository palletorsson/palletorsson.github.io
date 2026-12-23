# Voxel Mexico City

An explorable voxel model of Mexico City in three.js, on its real street plan: the Zócalo, Reforma and
Chapultepec, and Coyoacán with the Casa Azul. Walk, fly or orbit, change the time of day, and get
directions on foot and by Metro between the landmarks.

Serve the folder with any static server, such as `python3 -m http.server`. There is no build step.

- `src/worker.js` turns map data into voxel tiles, in web workers
- `src/voxel-kit.js` is the toolkit for hand-built models, and `src/landmarks.js` holds the landmarks
- `src/main.js` renders, streams tiles and moves the camera
- `src/life.js`, `src/sound.js` add traffic, people and synthesised sound
- `src/phone.js` is the compact menu for small screens
- `src/people.js` adds people to talk to, when another page embeds the city and supplies them
- `src/route.js` finds routes; `node tools/check-routes.js` tests it
- `private/` is a login page for places that are not public. They are encrypted, and unreadable without the password
- `tools/` rebuilds `data/` from OpenStreetMap extracts

Streets, stations and mapped footprints are real. Gaps are filled with invented buildings, and travel
times are estimates.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the
Open Database License (ODbL). The files in `data/` are derived from it and stay under that license.
