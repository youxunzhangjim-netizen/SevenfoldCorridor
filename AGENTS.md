# Sevenfold Corridor

Canonical folder: `personal_sideproject/Monetize/Games/Sevenfold_Corridor`.
Edit `src/`, not the generated `SevenfoldCorridor.html` or `dist/index.html`.

- `src/engine/`: pure strict TypeScript movement, paper changes, door logic, pathfinding and validated saves. No DOM or rendering imports.
- `src/data/wings.ts`: four authored wings, bilingual dialogue, memories, room geometry and progression requirements.
- `src/render/`: drafting-paper floorplan, photographic material blending, sea and era effects. Visible geometry must match engine geometry.
- `src/audio/`: embedded local audio, user-gesture start, pause/mute/visibility lifecycle. No external runtime requests.
- `src/assets/manifest.json`: sources, licenses, transformations and SHA-256 of every deployed material and font. Preserve attribution.
- `scripts/build.mjs`: offline single-file artifact and static Cloudflare `dist/`; CSP is calculated from the actual bundled script.
- `tests/engine.test.ts`: topology boundaries, walls, saves and four complete movement-only campaigns.
- `scripts/browser-test.mjs`: all four wings through keyboard/pointer input, no state mutation; mobile, offline and audio checks.

Run `node scripts/verify_all.mjs` after edits. Update Chinese font subset after changing text, and update its manifest SHA-256. `scripts/subset_fonts.py` uses the local `.tools/python` font tooling and the full licensed source in `_shared-assets/sevenfold-materials`. Do not install into Conda/base.

Traditional Chinese is the default. Every player-facing string needs English. Preserve quiet architectural nostalgia, no fantasy portal effects or visible mathematics jargon. No human voice-over is requested yet. User selected music and effects first.

The original Graphify registry does not include this game. Do not claim a graph refresh occurred. Standalone repository: `https://github.com/youxunzhangjim-netizen/Sevenfold_Corridor.git`. Stage only this project; never stage the parent repository's unrelated work.

## Publication boundary

This project has its own Git repository at `https://github.com/youxunzhangjim-netizen/Sevenfold_Corridor.git`. Keep local secrets, `.tools`, `node_modules`, build caches and reports excluded. Player-facing explanations use the story vocabulary; do not add signed-number motifs or equations. Third-party attribution must accompany every shipped asset.


- Obsolete original HTML snapshots were removed at the user’s request on 2026-12-04. Maintain src/ and current generated offline HTML; do not recreate archived versions.
