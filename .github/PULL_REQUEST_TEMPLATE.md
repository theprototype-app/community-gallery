# Scene submission

<!-- One scene per PR keeps review fast. -->

- Scene title:
- One-line description:

## Checklist

- [ ] One new folder `<slug>/` with `scene.tpscene`, `thumb.webp` (480x270) and `entry.json`
- [ ] A matching row added to the root `gallery.json`
- [ ] License is CC0-1.0, CC-BY-4.0 or MIT — I have the rights to everything in the scene
- [ ] `scene.tpscene` is under 25 MB, safe-for-work, and loads in the current app
- [ ] `node scripts/validate.cjs` passes locally (CI runs it too)
