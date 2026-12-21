# Mossvile

A cozy HTML5 Canvas idle-farming game.

- **Current version:** `v112` (`?v=art134` / `mossvile-v112`)

## Folder Layout

### Live Game Files (root — do not move or rename)
These are the only files loaded by the browser and service worker:

| File | Purpose |
| --- | --- |
| `index.html` | Entry redirect into `Hollowbloom.html` |
| `Hollowbloom.html` | Main game page, UI layout, and script loader |
| `styles.css` | All game and modal styling |
| `sw.js` | Service worker cache & offline support |
| `manifest.json` | Web app manifest (name, icons, display settings) |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | App icons |

### Game Code (`js/`)
| File | Purpose |
| --- | --- |
| `js/assets.js` | Embedded base64 sprites and tilesets (`ASSETS`) |
| `js/audio.js` | Sound effects and audio helpers |
| `js/game.js` | Main canvas loop, rendering, map/ground, crops, drops, tools |
| `js/helpers.js` | Mossling AI (planter, waterer, harvester, orchard, shore, hauler) |
| `js/save.js` | Save/load system (`SAVE_KEY = 'hollowbloom_save2'`) |
| `js/ui.js` | HUD, shop, chest modal, hints, team panel, live-update checker |

### Raw & Reference Art (`source_art/`)
These files are **not** loaded by the live game (sprites are baked into `js/assets.js`):

| Folder | Contents |
| --- | --- |
| `source_art/gemini_exports/` | Raw generated image exports |
| `source_art/benches/` | Bench sprite exports (`.png` / `.webp`) |
| `source_art/tilesets/` | Wang tilesets, path overlays, grass tiles, PixelLab exports |
| `source_art/fences/` | Fence & gate rotation assets |
| `source_art/seating/` | Seating rotation assets |
| `source_art/trees/` | Main tree sprite folders |
| `source_art/trees_copy/` | Extra tree reference/backup folders |
| `source_art/misc_renders/` | Local-only UUID render PNGs (gitignored) |
| `source_art/assets_raw/` | Local-only raw `assets/` folder (gitignored) |

## Feature Toggle: Shore
Shore farming is **hidden, not deleted** (existing save data is preserved safely):
- To bring Shore back, change `const SHOW_SHORE=false;` to `true` near the top of `js/game.js`.
- When `SHOW_SHORE` is `false`, sand/water tiles, shore crops, Shore Mosslings (including any already hired), shore drops, shore chest frame icons, shore tools, shop tab, and shore hints are all hidden and paused.

## Bumping a New Version
To make the live auto-updater trigger cleanly for players, always update all 4 places together:
1. `Hollowbloom.html` — `?v=artXX` (7 places) and `>vXX<` badge text
2. `sw.js` — `const CACHE = 'mossvile-vXX';`
3. `js/ui.js` — `const APP_VER = 'mossvile-vXX';`
4. Push to `main`:
   ```bash
   git push origin main
   ```
