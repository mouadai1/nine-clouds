# Project Nine Clouds 九霄

A text cultivation RPG set in **Xue Yue Country**, the opening world of *Peerless Martial God*.
You are not Lin Feng. You are one more child brought before the spirit stone. One life, no reloads.

**Play:** open `index.html` in a browser, or the GitHub Pages site for this repository.
No build step, no dependencies: plain HTML, CSS and JavaScript.

## What you do
- **Be born.** Choose a birthplace and a family — a commoner house, or a minor member of a canon clan (Lin, Na Lan, Gu, Wen, Qiu, Duan, Yue, Yu), main line or side branch. Then the dice roll everything else: spirit, quality, talent, physique, blood strength, twin spirits, even whether you were adopted. The omen of your birth is read from the result.
- **Live** month by month: cultivate, contemplate the Dao, master manuals, earn, hunt, travel, and deal with what finds you.
- **Fight** by reading stances. Each strike manual is its own move — chain Nine Heavy Waves, build toward the eighth Strike of Desolation.
- **Die**, permanently. The Book of Lives reveals what you never learned about yourself.

## The paths
| Path | How it works |
|---|---|
| Realm | Qi → Ling Qi → Xuan Qi → Tian Qi. Walls are rare to cross; failures scar your foundation. Canon lifespans: Ling 150, Xuan 200. |
| Manuals | Yellow → Profound tiers. Forms unlock with mastery; each has a unique power; unsuited manuals give under 25% (canon). Lineages sync; outgrown manuals weaken. |
| Dao | Opened by manuals, spirit, experience and treasures. Force (Glimpse → Grasp → Borrowed) → Martial Intent 1–9. Techniques shape the power; Dao is control of it. |
| Talent & physique | Hidden. Talent caps how many energies you can hold (canon: 3 very talented, 4 genius, 5 monstrous). Physiques from the wiki reveal themselves only under pressure. |
| Spirit | Released in the Qi layers, awakens at Ling Qi (canon). Blood spirits inherited, thin or deepen. Twin spirits exist. |
| Sect | Yun Hai: outer → inner → elite → core, Star Pavilion, ranking, Life or Death Arena. |

## Files
- `js/data.js` — world data, every entry tagged CANON, INTERPRETATION or MECHANIC
- `js/engine.js` — state, time, cultivation, lifespan, NPCs, saves (state is plain JSON)
- `js/combat.js` — stance-reading combat
- `js/events.js` — scenes, the event deck, milestones
- `js/ui.js` — prologue, menu, transitions, rendering, panels
- `DESIGN.md` — research behind the design, and balance targets

## Saves
Progress is kept in this browser. Use **Save Codes** in the menu to copy a life to another device.

## Canon
A non-commercial fan work. All prose is original. Canon facts are limited to chapters 1–99; everything numeric is a game mechanic. See the in-game About page.
