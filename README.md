# fov-grid

See what a field of view does: a virtual camera inside a 360° panorama, with an angular grid over the view and a slider for the horizontal field of view (FOV).

## What to try

- At 90° with the 15° grid, the 45° lines touch the left and right edges.
- At 120°, one degree at the side edge is 4 times wider than at the centre (the edge stretch readout).
- In the 9:16 frame at 90°, the vertical FOV reaches about 121°, and the top and bottom of the view stretch hard.
- Past 150°, the edges smear: a rectilinear view cannot reach 180°.

## Run it

Everything runs in Docker; Node is not needed on the host.

```sh
docker compose up dev                               # http://localhost:5173, reloads on save
docker compose run --rm dev npm run check           # typecheck, lint, knip, unit tests
docker compose --profile e2e run --rm --build e2e   # end-to-end tests against a fresh production build
docker compose --profile prod up --build web        # production image, http://localhost:8080
docker compose --profile e2e down                   # stop the web container the tests started
```

After a dependency change, rebuild and renew the `node_modules` volume: `docker compose up --build -V dev`.

## How it works

One fragment shader does all the drawing, per pixel:

1. The pixel's point on the image plane goes through the projection's `unproject` and becomes a ray in the camera frame (+X right, +Y up, +Z forward).
2. The ray's longitude and latitude in the camera frame give the grid, so the grid stays put while the scene turns.
3. The ray, rotated by yaw and pitch, gives a longitude and latitude in the panorama, which pick the texel.

The readouts (vertical FOV, diagonal FOV, edge stretch) come from the same `unproject`, in TypeScript.

| Folder | Holds |
|---|---|
| `src/projection` | The `Projection` strategy, the rectilinear projection, the registry, the readouts |
| `src/view` | The view state and its invariants, the store, the camera rotation, the gesture amounts |
| `src/render` | Shader composition and the WebGL2 renderer |
| `src/panorama` | Loading panoramas, with size limits; loads that finish out of order |
| `src/ui` | DOM bindings: FOV ring, grid controls, frame presets, readouts, look-around, messages |
| `e2e` | Playwright tests, including the grid parity test |

The spec, with the acceptance criteria and decisions, is [docs/spec.md](docs/spec.md).

### Adding a projection

Create `src/projection/<name>.ts` exporting a `Projection`: its TypeScript `unproject`, the same function in GLSL, and its FOV limits. Add it to `src/projection/projections.ts` and give it a unit test. The selector, the slider limits, the shader and the readouts follow from the registry.

## Reference

| Control | Effect |
|---|---|
| FOV ring | Horizontal FOV, within the projection's limits (rectilinear: 10° to 170°) |
| Drag the view | Turns it; a drag across the whole width turns it by the horizontal FOV |
| Arrow keys on the view | Turn it by a tenth of the FOV |
| Mouse wheel on the view | Zooms by a constant ratio per notch |
| Grid | Shows or hides the grid; the step sets the spacing (5°, 10°, 15°, 30°) |
| Frame | Shape of the view; the horizontal FOV holds, so the vertical one changes |
| Open panorama | An equirectangular image of your own, up to 50 MB, shrunk to fit the GPU |

| Readout | Rectilinear value, with h half the horizontal FOV |
|---|---|
| Vertical FOV | 2·atan(tan h / aspect) |
| Diagonal FOV | 2·atan(tan h · √(1 + 1/aspect²)) |
| Edge stretch | sec² h: pixels per degree at the side edge over the same at the centre |

## Known limits

- The GLSL copy of each `unproject` is covered by the end-to-end grid parity test, not by unit tests.
- The end-to-end tests run in Chromium only.
- After the browser drops the WebGL context, the page asks for a reload instead of recovering.
- A change of pixel ratio alone, such as moving the window to another screen, takes effect at the next redraw.
- The default panorama is 4096 × 2048, so it looks soft below about 40°; open a larger one (up to 8192 px wide) for narrow FOVs.

## Credits

Default panorama: [Entrance Hall](https://polyhaven.com/a/entrance_hall) by Sergej Majboroda, Poly Haven, CC0.
