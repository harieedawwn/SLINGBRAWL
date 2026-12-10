# v2.0 manager decisions (override the kit docs where they differ)

The kit docs in this folder (00–04) are the owner's spec, in Vietnamese. These notes resolve gaps and conflicts.

1. **Names**: display names already renamed by the manager (heroes, biomes, bosses, Bánh Bao). Ids stay (`hem_chao_nong`, `quang_truong_bang`, `chao_gang`, `nguoi_tuyet_be_tong`, `banh_bao_hoi`, hero ids) so saves keep working. Don't rename ids or folders.
2. **Enemy HP**: the kit's "HP v1.0" column is a guess and doesn't match `enemies.json` (real v1 values are 45–110). Rule: normal enemies = current data HP × 1.7, rounded to 5. Bosses use the kit's absolute values: Vua Bình Xịt 1900, Vua Chảo 2600, Quái Vật Lông Tuyết 3400. Keep the existing per-wave scaling if present, else add +8%/wave inside a biome. Chaos does not scale normal-enemy HP further.
3. **Shot budget replaces `charges.regen`** (no more time refill). Realtime + slow-mo aim stays. Numbers live in `balance.json` (`shots.budget` per wave slot and mode, `shots.refund`, `shots.par`, `shots.overdraft`). Refund cap +2 per shot.
4. **Overdraft** costs real team HP, ignores shield, 12% → 16% → 20% of max HP per overdraft shot in that wave (counter resets each wave). Lethal cost leaves 1 HP once; an overdraft shot taken at 1 HP ends the run.
5. **Relic stacks**: Chơi Thường max 3 stacks, Hỗn Loạn max 99. Each stack adds its params linearly unless the kit text gives a stack rule (e.g. Băng 3 stacks = freeze). Description templates show the stacked total and a `×N` badge.
6. **24 → 36 relics**: map each existing relic to the closest kit entry and keep its id (rename + retune); add the rest as new entries. Save migration drops unknown relic ids silently.
7. **Daily mode is removed** (UI, `core/run/daily.ts`, achievements/strings that mention it, save fields via a v3 migration). Seeded RNG stays: Hỗn Loạn and normal runs still replay from a seed.
8. **Kit images are reference only.** Never load `docs/reference/v2/*.jpg` at runtime, never as a texture, sprite or CSS background. Relic card icons = inline SVG; materials = procedural `CanvasTexture` generated at boot and cached.
9. **Graphics presets** Thấp / Trung bình / Cao in settings (saved). Phones default to Trung bình; auto-drop one preset if fps < 45 for 3 s (once per session, toast). Desktop default Cao.
10. **Audio**: BGM synth removed, toggle kept, `public/audio/bgm.mp3` loaded if present (silent on 404/decode error, no console error). Combo SFX only at chain 3/5/8/12/18 from `public/audio/sfx/combo_tier_1..5.mp3`, highest newly reached tier once per shot.
11. **No manual playtesting** by executors. Proof = typecheck, unit tests, build, scripted Playwright checks. The owner and Gemini test on real devices.
