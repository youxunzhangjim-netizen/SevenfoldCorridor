# Sevenfold Corridor

Canonical folder: `personal_sideproject/Monetize/Games/SevenfoldCorridor`.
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

The original Graphify registry does not include this game. Do not claim a graph refresh occurred. Standalone repository: `https://github.com/youxunzhangjim-netizen/SevenfoldCorridor.git`. Stage only this project; never stage the parent repository's unrelated work.

## Publication boundary

This project has its own Git repository at `https://github.com/youxunzhangjim-netizen/SevenfoldCorridor.git`. Keep local secrets, `.tools`, `node_modules`, build caches and reports excluded. Player-facing explanations use the story vocabulary; do not add signed-number motifs or equations. Third-party attribution must accompany every shipped asset.


- Obsolete original HTML snapshots were removed at the user’s request on 2026-12-04. Maintain src/ and current generated offline HTML; do not recreate archived versions.


<!-- YFind visual production -->
## 遊戲標誌與精準排版（所有代理必讀）

製作或更改 Logo、圖騰、幾何線條、標題、文字圖、卡片及宣傳圖前，先讀並遵守 [design/GAME_VISUAL_STANDARD.md](design/GAME_VISUAL_STANDARD.md)。嚴禁以擴散模型生成幾何或文字。使用參數化向量和實際字型，保留可編輯版與外框版，至少兩輪開圖檢視並記錄修正，最後檢查 32／64 px 與深淺底。
