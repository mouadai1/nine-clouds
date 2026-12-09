# Project Nine Clouds 九霄

A text cultivation RPG set in **Xue Yue Country**, the opening world of *Peerless Martial God*.
You are not Lin Feng. You are one more child brought before the spirit stone. One life, no reloads.

**Play:** open `index.html` in a browser, or the GitHub Pages site for this repository.
No build step, no dependencies: plain HTML, CSS and JavaScript.

## What you do
- **Awaken** a randomly generated martial spirit at a staged ceremony. Most are ordinary.
- **Live** month by month: cultivate, train, earn, hunt, travel, and deal with the events that find you.
- **Fight** by reading your opponent's stance: strike breaks a gathering blow, guard catches a quick one, a heavy blow into a guard gets punished. Your Perception decides how truthful the stance you see is.
- **Die**, permanently. Each life goes into the Book of Lives with its hidden traits revealed.

## The seven paths
| Path | How it grows |
|---|---|
| Realm | Qi → Ling Qi → Xuan Qi layers. Realm walls are rare to cross; failures scar your foundation. |
| Dao · Force | Contemplation, fights, watching masters → Glimpse, Grasp, Mastery, Unity. |
| Talent | Fixed at birth and hidden until measured. Shapes every other path. |
| Spirit | Resonance grows with use; Manifest unlocks a once-per-fight spirit ability. |
| Manuals | Grades plus mastery from Novice to Perfected; spirit affinity matters. |
| Sect | Yun Hai outer sect → inner court → core: missions, contribution, pavilion, ranking, Life or Death Arena. |
| Bloodline | Usually nothing. Sometimes something dormant that climbs as your realm does. |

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
