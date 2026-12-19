# TEMPLE OF RA

An Illuminated Ancient Egyptian **Card-Merge Turn-Based Gacha RPG** built with **Vite**, ES Modules, HTML5 Canvas, and Web Audio.

## Run Locally
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run preview
```

## Project Structure
- `index.html` — Vite HTML entry
- `src/main.js` — App bootstrapper
- `src/data/gameData.js` — 6 Deities, 1★–3★ Incantation Cards, 4 Weapons, 4 Scrolls, 10 Campaign Stages, 4 Banners, Exchange Shop, Quests
- `src/core/state.js` — `localStorage` persistence, AFK Tribute Chest, derived stats
- `src/battle/engine.js` — *Reverse: 1999*-style Card-Merge Turn-Based Combat Engine
- `src/gacha/gacha.js` — 4-Banner Pity (10/40, soft pity 30), 50/50 Guarantee, 50-Pull History
- `src/gacha/cutscene.js` — Interactive "Break the Royal Seal" Canvas Summon Cutscene
- `src/audio/sound.js` — Procedural Web Audio SFX & Phrygian Egyptian Harp BGM
- `src/ui/` — Illuminated Royal Manuscript UI & 3D foil Tarot cards
- `src/assets/assets.json` — Embedded hand-painted Egyptian art sprites & splash art
