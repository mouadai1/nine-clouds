# Design notes

## What the research said
Surveyed text and browser cultivation games (Blade RPG's genre guides, itch.io text cultivation titles, Text Cultivation and its mods), life sims (BitLife, A Dark Room) and larger cultivation sims (Tale of Immortal, Amazing Cultivation Simulator).

| Lesson | Applied as |
|---|---|
| A narrator left alone agrees with any power level the player claims; an engine must own realm, resources and death | No AI narration. `engine.js` decides every outcome; scenes only display |
| Sims allow reloads, idle games lack stakes, deckbuilders lack a sense of life | Permadeath, autosave only, a whole life from 13 to death |
| Players of single-ladder games ask for more realms and paths that matter | Seven interacting paths with their own gates |
| BitLife: random starts, short impactful text, "one more life" | Random spirit and hidden nature, terse prose, Book of Lives with deeds |
| Wuxia Logs: tactical turns, mastery through use | Stance-reading combat; techniques improve when used |
| Common complaint: poor tutorials and confusing UI | Short tutorial scene, How to Play page, every choice shows its time cost and risk |
| Cultivation's own fiction is long grinding | Lifespan is the real clock; only realms buy more |

## Canon calibration (chapters 1–99)
- Fifteen at the sixth Qi layer is respectable; sixteen to eighteen at the ninth marks real talent.
- Reaching the Ling Qi layer before twenty is "the dream of every young cultivator".
- Breaking into Ling Qi brings "a mysterious and profound strength"; Xuan Qi is "incomparably strong".
- Talented cultivators borrow elemental force around the ninth Qi layer; unity force before Xuan Qi only for genius sword masters.
- Adult Ling-level ferocious beasts are at least level five. Currency is silver coins.

## Balance targets (simulated, 400 careful lives)
| Outcome | Result |
|---|---|
| Death of old age | ~81% |
| Reach the Ling Qi layer | ~62% |
| Ling Qi before twenty | ~1–2% |
| Reach the Xuan Qi layer (usually late in life) | ~14% |
| Enter Yun Hai | ~39% |
| Inner court | ~29% |
| Core disciple / Celestial Academy | ~1% each |

A reckless player (random choices) dies at about thirty on average.

Simulator: `node sim.js <repo> <lives> careful|random` (kept outside the repo).

## v3 — canon systems (from the chapters and the Peerless Martial God fan wiki)
- Creation: birthplace + family (+ line) are the only choices; luck rolls spirit, quality, talent, physique, blood strength, twin spirit and adoption. The birth omen is derived from the roll, not chosen.
- Blood spirits (Divine Arm, Sealed Doors, Celestial Fang) are inherited and can be thin; the Celestial Fang may hide as a snake until awakening.
- Spirits are released in the Qi layers and awaken at Ling Qi; twin spirits and hidden physiques can surface there.
- Dao is the umbrella: energies are opened by manuals, spirit, experience and treasures; capacity is set by talent. Force → Intent 1–9; Abstruse and beyond lie past Xue Yue.
- Techniques and Dao are separate but codependent: drilling raises a technique's power; contemplation and treasures raise Dao; a technique without Dao in its energy only guides the power weakly.
- Simulated balance (careful player): old age ~85%, Ling Qi ~60%, Xuan ~6%, sect ~38%, elite ~24%, core ~3%, Celestial Academy ~1%.

## v4 — The living world (chapters 99–500)

- **Who you become.** Alignment (karma), renown, infamy, lives taken / crippled / spared, and an earned title (the Merciful, the Butcher, the Wanted, High Official, the Marquis…). Hub text, family reactions and lectures adapt.
- **Mercy.** After beating a person: spare, cripple, or kill. Killing someone who came to kill you, or a criminal, weighs less than murder. Clans remember.
- **Enemies act on their own.** Grudges grow into assassins (perception and soul decide whether you wake), poison (cure with antidotes, healers, or forcing it out), ambushes, frame-ups, crippling elders, and bounty hunters once you are wanted.
- **Statuses.** Poisoned, crippled (rebuild with a marrow-reforging pill, a divine doctor, or demonic Qi), enslaved (win five Prisoner Arena fights or escape).
- **Inheritance trails.** Mount Sword, the Ancient Cauldron, a demonic tomb, plus forged maps that lead to ambushes.
- **Only death ends a life.** A life-preserving jade breaks in its place once. With New Body Reincarnation, or a strong enough soul (Surplus Souls) at high realm, your soul is reborn: you remember, keep part of your soul, Dao and manuals, and may wake with a second spirit (canon: fused soul).
- **Canon world.** Other sects (Hao Yue, Wan Shou, Ice and Snow Mountain Village, Luo Xia), the Celestial Academy's three categories, the Holy Courtyard, the Imperial City's Auction Square (purity stones), Prisoner Arena and slave exchange, the Duan Ren Border war against Mo Yue (soldier → officer → Marquis with a fief), the Death Game and the Great Competition for a seat among the eight high officials, and the fall of Yun Hai.

## v5 — Age, advancement and the power structure

- **Circles of the world:** your town, then the sects, then Xue Yue, then beyond. Each opens with a short scene when your strength, your travels or your affiliations bring you there.
- **Realms:** every name is common knowledge from the start. What a realm means (strength, lifespan) stays ??? until you witness it in a fight, at a sect, or through inherited memories. Canon anchors: Xuan Qi is already very strong in Xue Yue and Mo Yue; nobody knows whether Tian Qi exists there; a Zun Qi can crush a mountain with a fist.
- **Your generation:** your realm is compared with a typical cultivator of your age, from "left behind" to "a monster of your generation". Canon anchors: 15–16-year-olds at Qi 6–7 in Yun Hai; Nan Gong Ling became Patriarch at forty.
- **Hard age gates (INTERP, the novel gives no numbers):** sect entrance by 21, the Academy by 24, the Death Game and Great Competition by 30, the sect ranking by 35. No exceptions.
- **The Power tab:** a map of the circles (where you are, how far your reach extends), your rank in each circle, the realm ladder, a tree of who rules whom, and the doors of your youth.
- Time passes at the same pace for your whole life.
