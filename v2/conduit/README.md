# CONDUIT V2 — The Brass Atlas

Independent playable three-wave prototype for OzBot2. Its miniature Australian-inspired landscape, trains, pylons, houses, bridge geometry, river and route overlays are original procedural Three.js objects. The existing pinned Three.js distribution is shared at `../after-the-storm/vendor/three.module.min.js`; no network/CDN requests are needed. V1 remains untouched.

## Play

Open `v2/conduit/` from the OzBot2 site. Start with North railway and dispatch the first wave. Credits earned can upgrade feeder track and power capacity or build a bypass. The flood closes Old Bridge in wave 2, so use the Copper Viaduct. In wave 3, Split dispatches north first, then the rest south. A complete contract pays two credits; partial service pays one credit when any goods reach the town. The forecast always derives from the actual route, shared feeder and grid capacities and upcoming disruption. Rail deliveries are measured in tonnes; the electricity goal measures simulated megawatts of capacity supplied, separate from wheat. The game is a stylised planning exercise, not a physical infrastructure model.

- Click a route or feature on the map or control bar, then the explicit Build/Upgrade button.
- Dispatch locks planning while freight animation runs. Change viewing speed up to 4× using the speed button.
- WASD translates the camera, IJKL pans angles; drag to orbit and wheel to zoom, Reset view or R restores framing. On touch devices tap the visible map labels and controls.
- The on-screen Help explains the loop. Restart resets all progress. No persistent personal data.
- Browser tests can read the snapshot from `window.Conduit.snapshot()` without changing the game.

The app falls back to the same functional route planner if WebGL fails. Texture artwork is generated locally in the browser and no images are sourced from outside the prototype.
