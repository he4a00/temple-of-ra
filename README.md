# TEMPLE OF RA

An Ancient Egyptian **Card-Merge Turn-Based Gacha RPG** inspired by *Reverse: 1999* and *AFK Journey*, built with hand-painted Egyptian mural art, zero neon, and zero external runtime dependencies.

## Features
- **Interactive Temple Sanctuary Hub:** Chosen Favorite Deity with quotes + live **AFK Temple Tribute Chest**.
- **Card-Merge Turn-Based Combat (*Reverse: 1999* style):** 7-card Incantation hand, auto & manual card merging (`★1 → ★2 → ★3`), 5-pip Moxie bars, Golden Ultimate Cards with dramatic portrait cut-ins, enemy intent previews, 4-element cycle (`Sun > Duat > Nile > Flame > Sun`), and 5 status effects (`Burn`, `Shield`, `Armor Break`, `Stun`, `Weaken`).
- **3-Star Campaign & Battle Report:** 2 Chapters (10 stages) culminating in the **Sandstone Colossus** and **Apophis, Chaos Serpent**, with post-battle Damage / Healing / Tanked charts.
- **4-Banner Summon Hall:** Featured Mythic Ra (50/50 guarantee), Permanent Temple Vault, Sacred Weapons (Signature Synergy & `R1→R5` Refine), and Divine Scrolls (`Lv.1→Lv.5`), plus an animated **Sun-Disc Gate Ceremony**, **50-Pull History**, and **Scarab Dust Exchange Shop**.

## Project Structure
- `src/data/gameData.js` — Deities, Incantation Cards, Weapons, Scrolls, Stages, Banners, Shop, Quests
- `src/core/state.js` — Persistence (`localStorage`), AFK Tribute, derived stats
- `src/battle/engine.js` — Card-Merge Turn-Based Combat Engine & Canvas renderer
- `src/gacha/gacha.js` — 4-Banner Pity, 50/50 Guarantee, Pull History
- `src/audio/sound.js` — Procedural Web Audio SFX & Phrygian Egyptian Harp BGM
- `src/ui/` — Full-screen sunlit papyrus PC UI & styles
- `scripts/bundle.py` — Bundles `src/` + artwork into standalone `dist/index.html`

## Build
```bash
python3 scripts/bundle.py
```
