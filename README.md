# TEMPLE OF RA — Chronicles of the Eternal Sun

An Ancient Egyptian **Card-Merge Turn-Based Gacha RPG** inspired by *Reverse: 1999*, built with **Vite**, Vanilla ES Modules, HTML5 Canvas, and a Hybrid Web Audio SoundEngine.

## Features
- **6 Playable Egyptian Deities** (Medjay Guard, Lotus Priestess, Bastet, Anubis, Horus, RA, Sun King) with full-bleed widescreen splash art.
- ***Reverse: 1999*-style Card-Merge Combat**: Pointer-Event drag-to-merge (`I → II → III`), hover damage & weakness preview, Tuned Shuffle, Enemy Weakness Break / Stagger, 4th Reserve slot, Element Resonance, Multi-Wave stages, and Boss Phase 2 enrages.
- **Progression & Endgame**: Insight Ascension (`I1–I3`), Weapon & Scroll manual leveling (`Lv.1–40`), Campaign Normal & Hard Mode, Quick Sweep, and the 10-floor **Trials of Ma'at** Pyramid Tower.
- **Gacha & Cutscenes**: 4 banners with Featured Rate-Up selector (`Ra / Anubis / Horus`), 10-pull Beginner Selector, pity progress bars, 8 dedicated relic splashes, and streamed MP4 summon cutscenes.
- **Hybrid Audio & QoL**: Physical-modeling Web Audio SFX + 3 musical moods (`hub`, `battle`, `boss`) with automatic MP3 override support (`public/audio/bgm_hub.mp3`, `bgm_battle.mp3`, `bgm_boss.mp3`), Settings modal, Save Export/Import JSON, and PC keyboard shortcuts (`1–7`, `Space`, `A`, `S`, `Q/E`, `Esc`).

## Run Locally
```bash
npm install
npm run dev
```

## Production Build & Deploy
```bash
npm run build
npm run preview
```
`vite.config.js` uses `base: './'`, so the `dist/` folder deploys cleanly out-of-the-box to **Vercel**, **Cloudflare Pages**, **Netlify**, or **GitHub Pages** (just point the output directory to `dist`).

## Optional Custom Art & Audio Drop-Ins
- **Custom Skill Tarot Cards:** Drop `public/art/skill_<cardId>.jpg` (e.g., `skill_medjay_1.jpg`, `skill_ra_1.jpg`) and register it in `src/main.js` — Battle and Roster automatically display it.
- **Custom Music Tracks:** Drop `public/audio/bgm_hub.mp3`, `public/audio/bgm_battle.mp3`, or `public/audio/bgm_boss.mp3` — `SoundEngine` detects and loops them automatically while keeping the procedural synth as fallback.
