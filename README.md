# fov-grid

See what a field of view does. fov-grid puts a virtual camera inside a 360° panorama, draws an angular grid over the view, and lets you change the horizontal field of view (FOV) on a slider, so the stretch at the edges and the trade between width and height show on a real scene.

![The view at 100° with the 15° grid: the readouts in the top left, the FOV ring and the settings in the dock at the bottom](docs/screenshot.jpg)

## Features

- **Live rectilinear view** of an equirectangular panorama, drawn per pixel with WebGL2.
- **FOV ring:** horizontal FOV from 10° to 170°, 90° by default. It responds to dragging, the keyboard and the mouse wheel.
- **Angular grid**, locked to the camera:
  - lines of equal angle from the view axis, every 5°, 10°, 15° or 30°;
  - the two lines through the centre drawn in red;
  - can be hidden.
- **Readouts:** vertical FOV, diagonal FOV, and how much the image stretches at the side edge.
- **Out of the way:** the readouts and controls float over the view, and fade while you drag it.
- **Frame presets:** window, 16:9, 21:9, 3:2, 4:3, 1:1, 9:16. The horizontal FOV holds, so the readouts show what changes.
- **Look around:**
  - drag with the mouse or one finger;
  - use the arrow keys on the focused view;
  - zoom with the mouse wheel.
- **Your own panorama:** open any equirectangular image up to 50 MB.
  - It is shrunk to fit the GPU.
  - Images that are not 2:1 load with a warning.
- **Clear failures:** errors are announced in an alert region:
  - a file that cannot be read;
  - a missing default panorama;
  - a browser without WebGL2;
  - a shader that fails to compile;
  - a lost graphics context.
- **Projections as strategies:** a new projection is one file and one registry entry (see [Adding a projection](#adding-a-projection)).

## Quick start

Requirements:

- **Docker, with Compose v2.** Tested with Docker 28.1 and Compose 2.35. Node is not needed on the host.
- **Free ports:** 5173 for development and 8080 for the production image.
- **A browser:** a current Chrome, Edge, Firefox or Safari. The page needs WebGL2, CSS container query units, subgrid and `:has()`.

```sh
git clone https://github.com/daniel-franc/fov-grid.git
cd fov-grid
docker compose up dev                               # http://localhost:5173, reloads on save
```

## Using the app

Things to try:

- At 90° with the 15° grid, the 45° lines touch the left and right edges.
- At 120°, one degree at the side edge is 4 times wider than at the centre (the edge stretch readout).
- In the 9:16 frame at 90°, the vertical FOV reaches about 121°, and the top and bottom of the view stretch hard.
- Past 150°, the edges smear: a rectilinear view cannot reach 180°.

| Control | Effect |
|---|---|
| FOV ring | Horizontal FOV, within the projection's limits (rectilinear: 10° to 170°) |
| Drag the view | Turns it; a drag across the whole width turns it by the horizontal FOV. One pointer, main button |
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

## Development

Every command runs in Docker:

```sh
docker compose up dev                               # dev server, http://localhost:5173
docker compose run --rm dev npm run check           # typecheck, lint, knip, unit tests
docker compose run --rm dev npm run format          # format with Prettier
docker compose --profile e2e run --rm --build e2e   # end-to-end tests against a fresh production build
docker compose --profile e2e down                   # stop the web container the tests started
docker compose --profile prod up --build web        # production image, http://localhost:8080
```

After a dependency change, rebuild the image and renew the `node_modules` volume: `docker compose up --build -V dev`.

| npm script | Does |
|---|---|
| `dev` | Vite dev server |
| `build` | Production build into `dist` |
| `typecheck` | TypeScript, for the app and for the end-to-end tests |
| `lint` | ESLint (strict type-checked rules; `switch` is banned) and Prettier |
| `knip` | Unused files, exports and dependencies |
| `test` | Vitest unit tests |
| `check` | `typecheck`, `lint`, `knip` and `test`, in that order |
| `e2e` | Playwright tests; run them through the `e2e` service, which has the browsers |

The Dockerfile stages, in order:

| Stage | Built from | Role |
|---|---|---|
| `deps` | `node:26-alpine` | Installs the dependencies |
| `dev` | `deps` | Runs the dev server |
| `check` | `dev` | Runs `npm run check`, so a failing check stops `build` and `runtime` |
| `build` | `check` | Runs `npm run build` |
| `runtime` | `nginx/nginx-unprivileged:alpine` | Serves `dist` on port 8080 |
| `e2e` | `mcr.microsoft.com/playwright` | Holds the Playwright tests and browsers |

## Testing

- **Unit tests:** in `src/**/*.test.ts`. They cover the projection maths, the readouts, the view's invariants, the gestures, panorama limits and the order of panorama loads.
- **End-to-end tests:** in `e2e/`, against the nginx production build, in Chromium. They cover:
  - the controls, the frame presets and dragging;
  - the error paths, including a lost WebGL context and a shader that fails to compile.
- **Grid parity test:** guards the GLSL copy of `unproject`. At 60° and 120°, on a flat grey panorama, every meridian and parallel must be centred within 1 px of where the projection formula puts it.
- **Every new test is seen failing once,** by breaking the code it covers.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`, and by hand from the Actions tab. It builds the `web` and `e2e` images (which runs the checks), then runs the end-to-end tests.

## Deployment

The `runtime` stage is a static nginx image that runs as a non-root user on port 8080:

```sh
docker buildx build --target runtime -t fov-grid --load .
docker run --rm -p 8080:8080 fov-grid
```

The image has no security headers yet (see the roadmap). Add them before exposing it publicly.

## How it works

One fragment shader does all the drawing, per pixel:

1. The pixel's point on the image plane goes through the projection's `unproject` and becomes a ray in the camera frame (+X right, +Y up, +Z forward).
2. The ray's longitude and latitude in the camera frame give the grid, so the grid stays put while the scene turns.
3. The ray, rotated by yaw and pitch, gives a longitude and latitude in the panorama, which pick the texel.

The readouts come from the same `unproject`, in TypeScript. The page redraws only when the view changes, once per animation frame.

| Path | Holds |
|---|---|
| `src/projection` | The `Projection` strategy, the rectilinear projection, the registry, the readouts |
| `src/view` | The view state and its invariants, the store, the camera rotation, the gesture amounts |
| `src/render` | Shader composition and the WebGL2 renderer |
| `src/panorama` | Loading panoramas, with size limits; loads that finish out of order |
| `src/ui` | DOM bindings: FOV ring, grid controls, frame presets, readouts, look-around, messages |
| `e2e` | Playwright tests, including the grid parity test |
| `docs/spec.md` | The spec: scope, decisions, acceptance criteria and test plan |

### Adding a projection

1. Create `src/projection/<name>.ts` exporting a `Projection`, with three parts:
   - its TypeScript `unproject`;
   - the same function in GLSL;
   - its FOV limits.
2. Add it to `src/projection/projections.ts`.
3. Give it a unit test.

The selector, the slider limits, the shader and the readouts follow from the registry.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `port is already allocated` on 8080 | An end-to-end run left the `web` container up: `docker compose --profile e2e down` |
| The dev server cannot find a package after a dependency change | `docker compose up --build -V dev` renews the `node_modules` volume |
| "This browser cannot draw the view" | The browser has no WebGL2, or hardware acceleration is off in its settings |
| "The graphics context was lost" | The GPU reset or ran out of memory; reload the page |

## Known limits

- The GLSL copy of each `unproject` is covered by the end-to-end grid parity test, not by unit tests.
- The end-to-end tests run in Chromium only.
- After the browser drops the WebGL context, the page asks for a reload instead of recovering.
- A change of pixel ratio alone, such as moving the window to another screen, takes effect at the next redraw.
- The default panorama is 4096 × 2048, so it looks soft below about 40°. Open a larger one (up to 8192 px wide) for narrow FOVs.

## Roadmap

- Fisheye, stereographic and Panini projections.
- A world-locked grid as an option.
- A readout of the 35 mm equivalent focal length.
- Opening a file by drag and drop.
- Security headers in nginx, and a deployment.

## Contributing

1. Read [docs/spec.md](docs/spec.md) first. A change in behaviour also changes its acceptance criteria.
2. Branch from `main`.
3. Make one logical change per commit, with [Conventional Commits](https://www.conventionalcommits.org) messages.
4. Before opening a pull request, make sure `npm run check` and the end-to-end tests pass, and see each new test fail once.
5. Keep decisions in data rather than in branches: `switch` is banned by lint, and the projections, presets and key bindings are tables.

## Credits

- **Default panorama:** [Entrance Hall](https://polyhaven.com/a/entrance_hall) by Sergej Majboroda, Poly Haven, CC0.
- **Typeface:** [Archivo](https://github.com/Omnibus-Type/Archivo) by The Archivo Project Authors, SIL Open Font License 1.1, self-hosted through Fontsource.

## License

[MIT](LICENSE). Use, change and share the code freely; keep the copyright notice, which points back to this repository.
