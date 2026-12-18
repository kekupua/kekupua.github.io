# Tide & Timber

Open the gallery from the Featured Projects section or visit `/gallery/#red-fox` to open a specific piece. The six local GLBs pair an Oʻahu jelly shark with the Raincut woodland collection.

[Desktop preview](desktop.webp) · [Phone preview](mobile.webp)

## Controls

- Select a miniature or use the previous and next buttons. The URL keeps the current selection.
- Drag with one finger or the mouse to orbit. Pinch, scroll over the canvas or use the zoom controls. The expanded view works without the Fullscreen API.
- Focus the canvas to rotate with the arrow keys, zoom with + and − or reset with Home. Escape closes the expanded view.
- Tap the shark or use **Poke shark**. Enter plays a belly tap when the canvas has focus. Repeated taps can overlap. Spin is opt-in.

## Rendering and storage

The home page references one 11 KiB cover. The gallery has its own Vite entry and bundled fonts. Six WebP stills double as fallback illustrations. A browser without WebGL 2 skips the viewer chunk and the GLBs.

The viewer creates one context, cancels superseded requests, disposes the previous mesh and caps the drawing buffer at about 1.35 million pixels and 2× device scale. It redraws for interactions and resizing, suspends offscreen and sleeps at rest. The shark uses a single-pass surface shader for the glass effect. Its weight tracks encode damped spring responses. The viewer blends them by local hit position and limits overlapping impulses.

The [portfolio worker](../pwa/README.md) can retain requested models within the existing shared cache budget. Offline availability depends on the worker controlling the page before those requests and the assets remaining in the cache.

## Refresh the collection

The portfolio serves a snapshot. No repository API, credentials or external asset host are involved. From `packages/portfolio`, update `public/gallery/<id>.glb` and its transparent WebP still, then edit `src/gallery/collection.ts`. Keep the ID stable for links. The viewer expects a self-contained, Y-up GLB with a single indexed mesh, packed positions and one textured material at the root. The shark also carries the Snout, Belly and Tail animation tracks. Preserve the local X axis and the five morph targets when editing it.

## Check the production build

Run from the repository root with pnpm 10 and Chromium installed for Playwright.

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm typecheck
pnpm --filter portfolio build
pnpm --filter portfolio test:pwa:unit
pnpm --filter portfolio test:pwa
```

The desktop and iPhone profiles exercise a real WebGL draw, tap response, canvas reuse, model selection, keyboard controls, the narrow-screen fallback and offline reload. Chromium emulation uses software graphics. Test physical devices separately for Safari gestures, thermal behavior and frame pacing.
