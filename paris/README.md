# Voxel Paris

An explorable voxel model of central Paris in three.js, on its real street plan, from Notre-Dame to the
Eiffel Tower. Walk, fly or orbit, change the time of day, and get directions on foot, by Métro and by RER.

Serve the folder with any static server, such as `python3 -m http.server`. There is no build step.

- `city.js` holds the stops, routes and street life of Paris
- `landmarks.js` holds its building rules and hand-built landmarks
- `src/` is the engine, shared in spirit with `../mexico-city`

Buildings, streets, trees and stations come from the map. Façades and many heights are approximations,
and travel times are estimates.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the
Open Database License (ODbL). The files in `data/` are derived from it and stay under that license.
