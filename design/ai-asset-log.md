AI-assisted copy record, 2026-12-05. Codex (GPT-6). Inputs: existing repository text and the installed game-ui-ux, humanizer and game-narrative-director skills. Human modifications: none recorded. Human authorship or human approval is not claimed. Coordinating-agent editorial review: accepted on 2026-12-05. Local verification results are recorded in `../UX_COPY_REVIEW.md`.

Exact source replacements follow. UI markup removals are recorded alongside text. New localization pairs contain the entire zh-TW and English strings.

Source: `src/SevenfoldCorridor.ts`

Before:
```text
el("span", kicker).className = "eyebrow";
```
After:
```text
if (/^\d{4}$/.test(kicker)) el("span", kicker).className = "note-year";
```

Before:
```text
"此瀏覽器無法保存進度", "Local saving is unavailable"
```
After:
```text
"無法儲存；關閉後可能遺失進度", "Cannot save; progress may be lost when you close"
```

Before:
```text
"沿著走廊，慢慢讀", "Take your time"
```
After:
```text
"探索旅館", "Exploring the inn"
```

Before:
```text
"收進紙頁的片刻", "Moments on paper"
```
After:
```text
"測繪手帳", "Field journal"
```

Before:
```text
"留在頁角的名字", "Names in the margin"
```
After:
```text
"素材與製作", "Materials and credits"
```

Before:
```text
function confirm(message: string, fn: () => void) {
```
After:
```text
function confirm(message: string, fn: () => void, actionLabel = t("重走本幕", "Restart this wing")) {
```

Before:
```text
button(t("確定", "Confirm"), fn, a, true);
```
After:
```text
button(actionLabel, fn, a, true);
```

Before:
```text
          intro();
        },
      ),
```
After:
```text
          intro();
        },
        t("清除全部進度", "Erase all progress"),
      ),
```

Before:
```text
            intro();
          },
        );
```
After:
```text
            intro();
          },
          t("切換章節", "Switch wings"),
        );
```

Before:
```text
"這項操作會替換已保存的進度。", "This will replace the saved progress."
```
After:
```text
"這會取代已儲存的進度，無法復原。", "This replaces your saved progress and cannot be undone."
```

Before:
```text
"方向鍵 / WASD 移動；E 或空白鍵閱讀、開門。也可點按地板走路。紅衣測繪員是你，朱紅小紙條可以閱讀。"
```
After:
```text
"你是圖上的紅衣測繪員。用方向鍵、WASD 或點按地板移動；走近朱紅紙條或門，按 E 或空白鍵互動。"
```

Before:
```text
"Move with arrows / WASD; press E or Space to read or open a door. You can also tap the floor to walk. You are the surveyor in red; red-edged notes can be read."
```
After:
```text
"You are the surveyor in red. Move with the arrow keys, WASD or a tap on the floor. Approach a red-edged note or door, then press E or Space."
```

Source: `src/data/wings.ts`

Before:
```text
先讀井西側的信。繞井時，年份紙頁會悄悄改變。
```
After:
```text
先讀井西側的信。繞井一圈後，看看紙頁上的年份。
```

Before:
```text
Read the letter west of the well. Walking around it changes the paper year.
```
After:
```text
Read the letter west of the well. Circle the well, then check the year on the paper.
```

Before:
```text
她每年多擺一副碗筷。不是為了等待，而是讓旅館記得來過的人。
```
After:
```text
她每年多擺一副碗筷，讓旅館記得來過的人。
```


Pinned source skills installed by the coordinating agent with the official skill installer:

- [game-ui-ux](https://github.com/parodyband/game-ui-ux/tree/f36ba36201ff210b365e4e8e8b0f184dae76f551/skills/game-ui-ux)
- [humanizer](https://github.com/blader/humanizer/tree/a32f24407364c74c812b43c15926d638bee1e072)
- [game-narrative-director](https://github.com/AlterLab-IEU/AlterLab_GameForge/tree/aff1a3a58613a2b78d4b7a5224f29c86414aff85/skills/agents/game-narrative-director)

## 2026-12-08 gameplay and Blender refactor

# AI assistance record

| Scope | Assistance | Human modifications | Status |
|---|---|---|---|
| New interaction copy and English translation | Codex, generated during the requested refactor | No human editorial revision is claimed | Integrated for user review; no production publication approval claimed |
| Procedural Blender scripts | Codex-authored geometric construction, Blender 5.3 rendering | No external character, voice or image references used | Generated outputs recorded with hashes in assets_manifest.json |

No runtime AI characters, generated voice or remote text service is used. Existing licensed recordings retain their licenses. This repository handoff does not claim human authorship review, market-platform certification, or finished commercial balance.

2026-12-08 final art follow-up: Codex authored the deterministic Canvas pigment/ink and paper-fiber compositor. This is locally generated source artwork, reviewed in desktop/mobile screenshots; no human editorial or Freestyle-render approval is claimed.


2026-12-08 replay additions: Codex authored the achievement predicates, local progression records, optional scene rules and paired zh/en notebook copy. Existing licensed assets and sound cues are reused; no new generated image or voice. Game UI/UX, narrative and humanizer guidance informed implementation. Automated checks and a peer review of wording are engineering review, not a claim of independent human editorial approval.

2026-12-27 · Red umbrella. Codex drafted and edited both languages of the interactions in src/engine/umbrella.ts, the first-wing notes and ending, and the optional achievement. All four caption cues in scripts/umbrella-titles.mjs were reviewed after the user's cadence feedback. The two middle cues now follow the visitor's immediate thoughts. The Traditional Chinese and English edits were captured again from gameplay. The voice is written, with no cloned voice or generated stills. The edit uses the credited music and game sounds. Two contact-sheet checks covered gameplay and caption close-ups.
