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

## v6 — Bonds, standing and consequence (found by crawling the game)

A crawler (`tools/crawl.js`) snapshots states from many lives, tries every choice from each, and plays 21 scenario lives (crippled, slave, wanted, poisoned, late bloomer, after Yun Hai's fall, Xuan and Tian Qi late game, demonic, saintly, famous, marquis, official, alone, each sect, assassin, courtyard, broke). `tools/force.js` forces every scene and choice from prepared states.

Dead ends it found and how they were opened:
- **Slavery** had no way out without winning fights → labour for trust, buy yourself out with stones, plot a revolt with a fellow slave, or be ransomed by someone who loves you.
- **Wanted** never ended (infamy never fell) → infamy fades each crime-free year; pay off the bounty, buy the warrant, serve at the border for amnesty, have someone respected vouch, or lie low.
- **Late game** (Xuan Qi and above) had nothing new → Legacy: found your own house, recruit members, become a sect elder, write a manual, go beyond Xue Yue toward Tian Qi.
- **Sectless adults** → rogue cultivator work: caravan contracts, bounties, serving a noble house, hiring a teacher.
- **Death** → besides replaying and reincarnating, continue as your heir (a disciple or your house), inheriting half your wealth, your manuals if you wrote them — and your enemies.
- Fixed: other sects never triggered sect events; sect texts said Yun Hai for every sect; the life journal showed "undefined"; a spar or exam could kill you through wounds.

Bonds and standing:
- Every person has a hidden loyalty. Friends warn you of plots, stand with you in attacks, ask for help (silver, a fight, pills) and remember whether you came. Low-loyalty acquaintances can sell you out.
- Sworn siblings and dao companions from deep bonds. Disciples who rise and carry your name, or betray you.
- Bitter rivals become active enemies. Enemies with blood feuds go after your family.
- Feuds end by blood price, stones, a mediator stronger than them, or their champion — or they simply yield once you are far stronger.
- Prestige (standing + renown − infamy) sets your seat at banquets, marriage offers, how magistrates treat you, and retainer pay. Commoners who get famous meet noble scorn.
- Renown brings challengers. Infamy and cruelty bring the righteous, demonic recruiters, and shut doors. Good deeds come back as kindness and clues.

## v7 — Voice, checks, traits and arcs (inspired by Path of Martial Arts)

What *Path of Martial Arts (IF)* does best, and how it is used here:
- **It tells you what a choice needs.** Players there quote exact stat checks ("30 Vitality, then 30 Perception"). Here, choices that test you show the attribute, the difficulty and your odds, e.g. `Comprehension 13 · 50%`. Passing checks can raise that attribute.
- **Your character's attitude is part of the story.** Its proud "evil path" dialogue is a favourite. Here, choices can carry a voice (proud, humble, warm, cold). Your voice builds up over a life, shows under Self, unlocks traits, and gates some later lines (only someone cold enough can do certain things).
- **Legendary traits.** It has traits like Paragon of Virtue and Demonic Overlord. Here there are ten earned traits (Paragon of Virtue, Demonic Overlord, Unbroken, Blood-Forged, Silver Tongue, Overbearing, Still Water, Prodigy of a Generation, Wanderer, Beloved), each with a scene and permanent attribute gains.
- **Named people with stories that remember you.** Its strongest feature is its authored cast and choices that come back. Here there are three arcs, played alongside the procedural world:
  - *The Rival* (Xu): a street confrontation → the tournament → hunted after a clan betrayal → repaid as a sworn rival, or back from the dead for revenge.
  - *The Mentor* (Old Bai): a beggar you can feed, insult or notice → one question (truth or lie; he may catch you) → three months of teaching (less if you lied) → his death: avenge him, take in his last student, or rob him.
  - *The Healer* (Su Ning): she saves you → her village → her past in a demonic sect comes for her: protect her, run with her, or step aside. If she stays, she cures poisons and speeds healing.
  Every branch of every arc is played by `tools/arcs.js` (180 paths, fights forced both ways).
- **Difficulty modes.** Story, Mortal and Heaven-Defying, picked when you choose your family.
- **A world that reacts to your strength.** Hub text now notices whether you are far ahead of or behind your generation.
- **Save to disk** — already added.

Avoided on purpose (players' complaints there): grinding a scarce resource for everything, money sinks that make fights a net loss, and deaths you cannot understand. Every death here says exactly what killed you.

## v8 — The storyteller

Feedback: the game had systems but no storytelling — no perspective, no flow, no world being described. v8 adds a narrator layer (`js/narrator.js`):
- **Perspective.** You live the story in the second person. A storyteller who knows how it ends speaks in italics: at chapter openings, at first arrivals, in codex asides, and in the closing word at death.
- **Chapters.** A life is cut into chapters at its turning points (The Stone, What the Stone Said, The Road Out, The Gate, Blood on the Hands, The Ling Qi Layer, The Fall, The Wider World, The Xuan Qi Layer, Roots, The Fall of Yun Hai, The Middle of the Road, Beyond the Border, The Long Evening). Each opens with a title card, a storyteller paragraph written from your state, and a short chronicle of what happened since the last chapter. The Chronicle is kept under World.
- **An ambition.** The night after the stone you swear what your life is for (raise your family's name, become the strongest, answer to no one, keep your people safe, find out what you really are). The narration returns to it, chapters remember it, and the storyteller judges it when you die.
- **Places that are described.** Every place has an arrival passage on your first visit, and sights, sounds and people that the hub draws on. Season and weather change every month.
- **A hub that reads like a page.** Season, weather and a detail of the place; then what is weighing on you (poison, a bottleneck, an enemy, an exam, your family, your vow); then how people see you. If you just came out of something, it begins there ("You come out of seclusion stiff and clear-headed…").
- **Actions are narrated.** Cultivation describes where you sit, how the season's Qi feels, your spirit, how near the next layer is, and what your mind keeps going back to (the last fight you lost or won, your vow). Breakthroughs and failures are described. Roads between places are described, by kind of road.
- **Recurring scenes remember.** The second, third and later sect exams and clan meetings open differently. Rejections now tell you why.
- **A codex** of the world unlocks as you meet it (Xue Yue, spirits, realms, sects, purity stones, Dao and intent, the Holy Courtyard, Mo Yue, beasts).
- **Previously…** When you come back to a saved life, the storyteller reminds you where you were and what happened last.
- People are given faces (build, features, a detail).
