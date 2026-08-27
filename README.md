# Salach Station — spatial safety analysis

An interactive cut of the UrbView explainer film for **Bahnhof Salach**
(Göppingen), Phase 1 for **NVBW — Nahverkehrsgesellschaft Baden-Württemberg**.

**→ [Open the experience](https://eaudedata.github.io/urbview-salach/)**

The Phase 1 report reads the station area twelve independent ways. Here that
grid *is* the interface:

- **Pick a reading** and it lifts out of the grid and plays — a ~30-second
  chapter that shows how the number is made, then what it found. When it
  finishes it drops back in, ticked off.
- **Open any map** full size, zoom and pan it. Every map is the report's own.
- **Compare two readings** with a draggable divider. The maps share one extent,
  so land use and lighting — or movement and sightlines — line up exactly.
- **Hover a priority** ("what first?") and the readings that agree on it light
  up. That is the report's whole argument: act where independent measures
  converge.
- **Play the film** end to end, 7 minutes, 20 chapters.

Progress is remembered in your browser. Keyboard: `space` play/pause,
`←` `→` scrub, `shift+←/→` change chapter, `f` fullscreen, `m` map, `Esc` back.

## What's in here

```
index.html  app.css  app.js  data.js
media/   the 20 rendered chapters (1080p)
maps/    the report's maps, web-sized (thumb + zoomable)
fonts/   Barlow, the UrbView typeface
brand/   the mark
```

The film itself is made with [3Blue1Brown's manim](https://github.com/3b1b/manim);
the scene sources, the map-extraction tooling and the narration script live in
the production project, not in this repo.

## Running it locally

Video seeking needs a server that honours HTTP `Range` requests — Python's
`http.server` does not. Use the small server shipped with the production
project, or any static server that does (`npx serve`, `caddy file-server`).

---

Maps, findings and references are from the Phase 1 report. Data: ALKIS
(LGL-BW), Overture Maps, © OpenStreetMap contributors.
