# Nudge gallery prototype

A standalone page comparing four ways to lay out Nudge's screenshots on the Projects section's
violet field. It isn't wired into the React app and isn't part of the production build.

## Viewing it

```bash
npm run dev
```

Then open http://localhost:5173/prototypes/nudge-gallery/. It uses the real media in
`public/projects/nudge/`, so it needs the Nudge project's files in place.

## The options

- **A. Gallery wall**: framed, matted shots in a salon hang, with museum placards. *Chosen, and
  built as the `GalleryWall` molecule (in 1.2.1; 1.2.0 shipped B by mistake).*
- **B. Scattered prints**: tilted, overlapping prints; hover straightens one. Built for 1.2.0 as
  `PrintTable`, then replaced.
- **C. Device stage**: one layered scene of windows and a phone over a glow of the focus painting.
- **D. Tilted plane**: every screen on a 3D plane that lays flat on hover.

A shared **comes into focus** effect (each shot sharpens from the centre out as it scrolls in, like
Nudge's focus screen) can be toggled on any of them. It wasn't carried into the build.
