# Riverside Retreat Relaxation Farm (web)

A calm, walkable 3D farm on a lazy river, playable in the browser.
This is the web copy of the desktop app (`RiversideRetreatFarm.exe`). Same scene,
same settings and same controls. No goals, no timers, no pressure.

It is a static site: plain HTML, CSS and JavaScript modules, no build step.
Three.js (the 3D library) is loaded from the jsDelivr CDN, pinned to version 0.170.0.

## Live site

Deployed on Vercel as project `riverside-retreat`.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Walk around |
| Click the scene, then move the mouse | Look around (Esc releases the mouse) |
| Drag with the mouse | Look around without locking the mouse |
| `Shift` | Walk a little quicker |
| `R` | Switch between Walk around and Relaxed look-around |
| `M` or `Esc` | Open / close the settings menu |
| Mouse wheel (relaxed mode) | Zoom in and out |
| `F11` | Full screen |

### On a phone or tablet (touch screens only)

- **Left thumb stick**: walk.
- **Drag on the right side of the screen**: look around (or orbit in relaxed mode).
- **Settings** button (top right): open the settings menu. The panel scrolls.
- **Fast** button: toggle a quicker walk.
- **Relaxed / Walk** button: switch between walk around and relaxed look-around.

The touch controls only appear on touch screens. Mouse and keyboard users see
no change.
## Settings menu (press M)

- **Time of day**: Dawn, Clear day, Golden hour, Dusk, Night.
- **Day cycle speed**: 0 pauses time, higher rolls the day faster.
- **Camera**: Walk around or Relaxed look-around, walk speed, drift speed,
  automatic drift on/off, field of view.
- **Sound and picture**: gentle soundtrack on/off, volume, river flow speed,
  picture quality (Low / Medium / High).
- **Reset to defaults**.

Menu changes are saved in the browser (local storage) and restored next visit.
Sound starts after the first click or key press.

## Edit the values in one place

All tunable numbers live in `config.js`:

- `start` - default time of day, day cycle speed, camera mode, sound, FOV, quality.
- `timePresets` - sun position, colours, fog, window glow for each time of day.
- `camera` - walk speed, camera distance, look limits, relaxed orbit settings.
- `world` / `layout` - terrain, river bend, positions of house, shed, chook pen,
  veggie garden, jetty, paddock, sunflower field.
- `character` - hair length/wave/sway and outfit colours.
- `animals` - horses, kelpies, goats, chooks.
- `audio` - pad, water, wind, bird and cricket volumes, chord progression.

Commit and push to `main`; Vercel redeploys automatically if the project is linked to this repo.

## Graphics and quality

All textures are made in code with small canvas images (no downloads, no paid
assets). Picture quality in the menu scales the detail:

- **Low**: no shadows, no clouds, no dust, no birds, 650 grass tufts.
- **Medium**: soft shadows, clouds, dust and fireflies, 1700 grass tufts.
- **High**: sharper shadows, clouds, dust, fireflies, birds, 3400 grass tufts.

Other visual touches: wind in the grass and sunflowers, a cloud sky shader,
reflective river with sparkles, warm window glow, veranda fairy lights,
dust motes in golden light, fireflies at night, extra yard props.
Counts live in `config.js` under `graphics`.

## Files

- `index.html`, `style.css` - page shell and the settings menu.
- `app.js` - camera modes, walking, day cycle, menu wiring.
- `world.js` - sky, clouds, lights, terrain, river, red dirt paths, distant hills.
- `textures.js` - small procedural textures (dirt, grass, wood, roof, bark, petals).
- `effects.js` - sun halo, dust motes, fireflies, birds.
- `nature.js` - gum trees, sunflowers, grass tufts, fences, river rocks, jetty.
- `buildings.js` - farmhouse, veranda and porch items, shed, woodpile, chook pen, veggie garden.
- `character.js` - the farm woman.
- `animals.js` - horses, kelpies, goats, chooks.
- `audio.js` - generated ambient soundtrack.
- `util.js` - small helpers.
- `vercel.json` - static hosting settings.

## Run locally

Serve the folder with any static web server, for example:

```
python -m http.server 8123
```

then open http://127.0.0.1:8123/
