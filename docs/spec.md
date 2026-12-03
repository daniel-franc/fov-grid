# Spec: an angular grid over a live rectilinear view, to see what a field of view does

**Status:** Delivered
**Level:** M, by "a page with domain logic" · **Last update:** 2026-12-03
**Base:** `main`, the empty repository
**PRs:** one PR from `feat/rectilinear-fov-grid`

## 1. Scope

**Outcome.** A browser app shows a virtual camera inside a 360° panorama. A slider sets the horizontal field of view (FOV), a grid marks angles from the view axis every few degrees, and readouts give the vertical and diagonal FOV and how much the image stretches at the side edge. Moving the slider shows, on a real scene, what a given FOV does to the picture.

**In:**

| Id | Behaviour |
|---|---|
| FG-IN-01 | Rectilinear view of an equirectangular panorama, rendered per pixel with WebGL2; horizontal FOV on a slider, 10° to 170°, 90° by default |
| FG-IN-02 | Camera-locked angular grid: lines of constant longitude and latitude in the camera frame, step 5°, 10°, 15° or 30° (10° by default); the two lines through the view centre emphasised; can be hidden |
| FG-IN-03 | Look around by dragging, with the arrow keys, and change the FOV with the mouse wheel |
| FG-IN-04 | Readouts: vertical FOV, diagonal FOV, horizontal stretch at the side edge |
| FG-IN-05 | A default CC0 panorama, and loading a panorama from a local file |
| FG-IN-06 | Projections as strategies: a new projection is one file and one registry entry |
| FG-IN-07 | Frame aspect ratio: window, 16:9, 21:9, 4:3, 3:2, 1:1, 9:16; the horizontal FOV stays fixed |
| FG-IN-08 | Docker for development, checks, production image and end-to-end tests; CI runs the same stages |

**Out**, each a follow-up (section 12): other projections (fisheye, stereographic, Panini); a world-locked grid; 35 mm equivalent focal length; drag and drop of files; security headers and a deployment.

## 2. Sources read

| Source | What matters here |
|---|---|
| The request, 2026-12-03: "uma grid sobre uma projecção rectilinear para perceber de forma mais concreta os efeitos de diferentes valores de FOV", "a grid por cima de uma imagem ajustável a um valor FOV num slider" | The grid, the image and the slider are the product |
| The request, same day: "Strategy Pattern de acordo com o tipo de projecção escolhida, para já o foco será apenas rectilínea" | FG-IN-06 |
| The request, same day, later: "Diferentes definições de aspect ratio também poderiam ser uma boa adição" | FG-IN-07 |
| MDN browser compatibility data: WebGL2 in Chrome 56, Firefox 51, Safari 15; `createImageBitmap` resize options in Safari 15 and Firefox 98 | No fallback renderer, no fallback resizer |
| WebGL 2.0 specification: `UNPACK_FLIP_Y_WEBGL` is ignored for `ImageBitmap` sources | The shader maps latitude to `v` itself |
| `npm view typescript-eslint peerDependencies`: `typescript: '>=4.8.4 <6.1.0'` | TypeScript stays on 6.0 |
| Poly Haven, "Entrance Hall" by Sergej Majboroda, CC0 | The default panorama |

## 3. Specification check

| Id | Passage | Problem | Class | Resolution |
|---|---|---|---|---|
| FG-SC-01 | "uma imagem ajustável a um valor FOV" | A photo has one FOV; only a panorama can be re-viewed at any FOV | *what* | The user chose the panorama, 2026-12-03 (FG-OD-01) |
| FG-SC-02 | "uma grid" | Locked to the world or to the camera? | *how* | Camera-locked (FG-OD-02) |
| FG-SC-03 | "aspect ratio" | Which FOV holds when the aspect changes? | *how* | The horizontal FOV, the one the slider sets (FG-OD-08) |

## 4. Decisions

| Id | Decision | Class | Proof or source | Date |
|---|---|---|---|---|
| FG-OD-01 | The image is an equirectangular panorama, re-projected live | *what* | The user's answer | 2026-12-03 |
| FG-OD-02 | The grid is locked to the camera | judgment | A world-locked grid mixes in the perspective of the tilt (meridians converge when looking up); camera-locked isolates the FOV. The camera's poles never enter a rectilinear view, so the grid needs no pole handling | 2026-12-03 |
| FG-OD-03 | One WebGL2 fragment shader draws image and grid; no 3D library | judgment | One full-screen triangle; O(1) work per pixel | 2026-12-03 |
| FG-OD-04 | A `Projection` holds `unproject` twice, in TypeScript and in GLSL, side by side; an end-to-end parity test guards the GLSL | judgment | No cheap single source exists for both languages | 2026-12-03 |
| FG-OD-05 | `unproject` maps an image-plane point to a ray; projections need not be radial | judgment | Panini and cylindrical projections are not radial | 2026-12-03 |
| FG-OD-06 | Readouts are computed from `unproject`, for any projection | judgment | Rectilinear closed forms in FG-AC-03 | 2026-12-03 |
| FG-OD-07 | Uploaded files: refused above 50 MB; decoded, then downscaled to fit `min(MAX_TEXTURE_SIZE, 8192)`; a warning when not about 2:1 | judgment | 8192×4096 with mipmaps is about 170 MB of GPU memory | 2026-12-03 |
| FG-OD-08 | The aspect presets keep the horizontal FOV | judgment | The slider is horizontal; the readouts show what moves | 2026-12-03 |
| FG-OD-09 | `switch` is banned by lint | rule | The user asked for no `switch` | 2026-12-03 |

## 5. Design

| Component | Module | Why there |
|---|---|---|
| `Projection` interface, `rectilinear`, registry | `src/projection` | The strategy and its implementations |
| FOV readouts | `src/projection/fov-metrics.ts` | Derived only from a projection |
| View state, its invariants, the store, camera rotation, gesture amounts | `src/view` | What the user is looking at |
| Shader composition, GL program, renderer | `src/render` | Drawing only |
| Panorama loading and limits | `src/panorama` | The one trust boundary: files from the user |
| Controls, readouts, look-around, status messages | `src/ui` | DOM only |

Camera frame: +X right, +Y up, +Z forward. World longitude `atan2(x, z)`, latitude `asin(y)`; texture `u = lon / 2π + 0.5`, `v = 0.5 - lat / π`. Yaw turns right, pitch looks up.

No stored data.

## 6. Acceptance criteria

| AC | Given / when / then | Item |
|---|---|---|
| FG-AC-01 | Given WebGL2, when the page opens, then the default panorama shows at 90° horizontal FOV, yaw 0, pitch 0, with the grid on at 10° | FG-IN-01, 05 |
| FG-AC-02 | The FOV slider spans the active projection's limits (rectilinear 10° to 170°); moving it redraws the view and updates the readouts | FG-IN-01 |
| FG-AC-03 | Rectilinear readouts: vertical `2·atan(tan h / aspect)`, diagonal `2·atan(tan h·√(1 + 1/aspect²))`, edge stretch `sec² h`, with `h` half the horizontal FOV | FG-IN-04 |
| FG-AC-04 | A grid line at camera longitude θ sits at `u = tan θ / tan h` across the view (u from -1 to 1), and one at camera latitude φ at `v = tan φ·√(1 + X²) / tan h` down a column whose ray points `X = u·tan h` across, within 1 px; the step, the emphasis of the two lines through the centre, and hiding work | FG-IN-02 |
| FG-AC-05 | Dragging across the whole width turns the view by the horizontal FOV, with one pointer and the main button (a second finger or another button does nothing); arrow keys on the focused view turn it by a tenth of the FOV; the wheel scales the FOV within its limits; pitch stays within ±90°, yaw wraps | FG-IN-03 |
| FG-AC-06 | A valid image file replaces the panorama, even while an earlier one is still loading; a file that is not an image, fails to decode or exceeds 50 MB shows an error and keeps the current panorama; an image not close to 2:1 shows a warning | FG-IN-05 |
| FG-AC-07 | Without WebGL2, or when a shader fails to compile or link, a message says the view cannot be drawn and the controls are disabled | FG-IN-01 |
| FG-AC-08 | When the default panorama fails to load, an error asks for a file | FG-IN-05 |
| FG-AC-09 | When the WebGL context is lost, a message asks to reload, the controls are disabled, and no later message replaces it | FG-IN-01 |
| FG-AC-10 | Projection math lives only in projection files; the selector, the slider limits, the shader and the readouts come from the active projection | FG-IN-06 |
| FG-AC-11 | Each aspect preset reshapes the frame to that ratio, centred; "window" fills the space; the horizontal FOV holds and the readouts follow | FG-IN-07 |
| FG-AC-12 | `docker compose` runs the dev server, the checks, the production image and the end-to-end tests; CI runs the same stages | FG-IN-08 |

## 7. Behaviour at the edges

- Files are the only input from outside. Size is checked before decoding; decoding errors are caught and shown; dimensions are capped before upload to the GPU.
- Progress and warnings use a polite `role="status"` region; errors use `role="alert"`.
- A failed load never replaces the panorama on screen.
- Loads can finish out of order: a panorama that arrives after a newer one is on screen is dropped, and only the newest request reports its outcome.
- When the view cannot be drawn (no WebGL2, a lost context, a shader that fails), the message stays and the controls are disabled.

## 8. Test plan

| AC | Test | Layer |
|---|---|---|
| FG-AC-01, 02, 07 | `e2e/smoke.spec.ts`, including a shader made to fail | End to end, production build |
| FG-AC-03, 10 | `src/projection/*.test.ts` | Unit |
| FG-AC-04 | `e2e/grid-parity.spec.ts`: at 60° and 120°, on a flat grey panorama, meridians and parallels centred within 1 px of the formula, measured on the difference between screenshots with and without the grid; none at the multiples of 5° between the 15° steps; the two axes red | End to end |
| FG-AC-05 | `src/view/view-gestures.test.ts` (drag, key and wheel amounts), `src/view/view-state.test.ts` (pitch and yaw limits), and the smoke tests (keys turn the view; one pointer with the main button drags, another button or a second finger does not) | Unit, end to end |
| FG-AC-06, 08 | `src/panorama/panorama-loader.test.ts` (size limit, 2:1 check, fitting), `src/panorama/newest-wins.test.ts` (loads that finish out of order) and the smoke tests (invalid file, warning, missing default panorama) | Unit, end to end |
| FG-AC-09 | Smoke test: `WEBGL_lose_context` drops the context; the alert shows, the controls are disabled, and a file opened afterwards does not hide the alert | End to end |
| FG-AC-10 | Review: `grep -rlE "\btan\(" src --exclude="*.test.ts"` returns only `src/projection/rectilinear.ts` | Review |
| FG-AC-11 | Smoke test: a preset changes the frame ratio and the vertical readout | End to end |
| FG-AC-12 | The CI run on the PR | CI |

Each new test is seen failing once by breaking the code it covers.

## 9. Rules for consumers

To add a projection: create `src/projection/<name>.ts` exporting a `Projection` (TypeScript `unproject`, its GLSL twin, FOV limits), add it to `src/projection/projections.ts`, and add its unit test. Nothing else changes.

## 10. Tasks

| Task | What | Proof |
|---|---|---|
| 1 | Scaffold: Vite, TypeScript, lint, format, unit tests | `npm run check` |
| 2 | Docker stages and compose | `docker compose run --rm dev npm run check` |
| 3 | Projection strategy, rectilinear, readouts | Unit tests |
| 4 | View state, store, camera | Unit tests |
| 5 | Renderer and shader, default panorama | Browser check |
| 6 | UI: FOV ring, grid controls, aspect presets, readouts, look-around | Browser check |
| 7 | Panorama from file | Unit and smoke tests |
| 8 | End-to-end tests in Docker | `docker compose --profile e2e run --rm --build e2e` |
| 9 | CI | Green run on the PR |
| 10 | README | Read against the code |

## 11. Definition of done

- Every AC green, each new test seen failing once; the CI steps green.
- The maturation checklist in the report.
- The PR description says what the head does, its limits and the follow-ups.

## 12. Follow-ups

| Follow-up | Destination |
|---|---|
| Fisheye, stereographic and Panini projections | New projection files (section 9) |
| World-locked grid as an option | Next iteration |
| 35 mm equivalent focal length readout | Next iteration |
| Drag and drop of files | Next iteration |
| Security headers in nginx, a deployment | When deploying |
