/* =====================================================================
   Project Nine Clouds — data.js
   Every entry is tagged by provenance, per GDD Part 2.2:
     CANON           stated in Peerless Martial God ch. 1–99
     INTERPRETATION  reasonable inference from several canon facts
     MECHANIC        invented to make the game playable
   All prose in this file is original to the game.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

/* ---------- Names (MECHANIC; clan surnames are CANON) ---------- */
NC.SUR = ['Yan','Xie','Mu','Bai','Tang','Shen','Jiang','Cao','Ye','Han','Zhou','Song','Lu','Fang','Qin','He','Liang','Su'];
NC.CANON_CLANS = ['Lin','Na Lan','Gu','Qiu','Wen','Duan']; // CANON — appear as other people, never as the player's clan
NC.GIVEN_M = ['Yu','Zhen','Hao','Cheng','Wei','Kai','Ren','Shan','Bo','Jun','Tian','Ming','Xu','Lei','An','Zhao','Yun','Feng','Rui','Ze','Heng','Lang'];
NC.GIVEN_F = ['Xue','Qing','Yan','Lan','Rou','Shuang','Yue','Ning','Wan','Ling','Zhi','Mei','Xin','Jiao','Yi','Chun','Ruo','Hua','Qian','Su'];

/* ---------- Cultivation ladder (CANON) ----------
   Qi layer → Ling Qi layer → Xuan Qi layer → Sky Qi layer, nine sublayers each.
   Reaching the Ling Qi layer before twenty is "the dream of every young
   cultivator" (CANON, ch. ~20s). Ages below calibrated from canon examples:
   15 at sixth Qi layer is solid; 16–18 at ninth Qi layer is talented. */
NC.REALMS = [
  {n:'Unawakened', sub:0},
  {n:'Qi layer', sub:9},
  {n:'Ling Qi layer', sub:9},
  {n:'Xuan Qi layer', sub:9},
  {n:'Sky Qi layer', sub:9}
];
NC.ORD = ['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth'];

/* Lifespan bonus per realm reached — MECHANIC. Canon only says immortals have
   unlimited lifespan; everything below that is the game's own clock. */
NC.LIFESPAN_BONUS = [0, 4, 30, 85, 180];

/* ---------- Backgrounds (GDD 4.2) ----------
   The player's clan is never one of the canon great clans, so Lin Feng's
   story is untouched (GDD 2.3). Minor clans of Yangzhou are INTERPRETATION. */
NC.BACKGROUNDS = [
 {id:'ancient', name:'Ancient noble clan', clan:true,
  desc:'Nine generations above you, and each of them is a measurement you will be held against.',
  tags:[['Wealth','good'],['Techniques','good'],['Expectation','bad'],['Inherited enemies','bad']],
  wealth:320, allowance:14, standing:8, schooling:8, spiritBias:1.35, locale:'yangzhou', age:13, startTech:'thousand_tide',
  open:'The Yan manor keeps its own drill yard, its own apothecary, and a hall of ancestral tablets that takes a grown man four breaths to walk the length of. You were taught to read at four and to hold a stance at six. You have never been hungry. You have also never, in thirteen years, been told that anything you did was enough.'},
 {id:'declining', name:'Declining noble clan', clan:true,
  desc:'The name still opens doors. Behind them there is nothing left to offer.',
  tags:[['Name','good'],['A technique','good'],['Debt','bad'],['Poor resources','bad']],
  wealth:70, allowance:3, standing:5, schooling:6, spiritBias:1.12, locale:'yangzhou', age:13, startTech:'split_bamboo',
  open:'The east wing of the Xie compound has been shut for eleven years because no one can pay to re-roof it. Your father still receives guests in court dress. The guests still come, because the Xie were somebody once, and in Yangzhou City memory is slower than money. There are four cultivation manuals in the family vault. Three are incomplete.'},
 {id:'commoner', name:'Ordinary commoner family',
  desc:'No name, no technique, no protection. The purest test of what the heavens gave you.',
  tags:[['Anonymity','good'],['No protection','bad'],['No resources','bad']],
  wealth:12, allowance:0, standing:1, schooling:2, spiritBias:1.0, locale:'yangzhou', age:13,
  open:'Your father mends cart axles on the eastern road out of Yangzhou City. Your mother sells what the garden gives. When cultivators pass on the road, everyone steps aside without being told, and no one looks up.'},
 {id:'orphan', name:'Orphan',
  desc:'Nobody will avenge you. Nobody is watching you either.',
  tags:[['Invisible','good'],['Hardened','good'],['Nothing','bad']],
  wealth:5, allowance:0, standing:0, schooling:1, spiritBias:1.0, locale:'yangzhou', age:14,
  open:'You do not know the characters of your own surname. The temple at the foot of the west wall took you in and fed you until you could carry water, and after that you fed yourself. You know which alleys the city guard does not walk. Nobody in Yangzhou City knows your face.'},
 {id:'royal', name:'Royal family', clan:true,
  desc:'A minor branch of the Imperial clan of Xue Yue. Politics will reach you before strength does.',
  tags:[['Wealth','good'],['Access','good'],['Watched','bad'],['Court politics','bad']],
  wealth:480, allowance:18, standing:9, schooling:9, spiritBias:1.3, locale:'imperial', age:13, startTech:'thousand_tide',
  open:'You are a fourth-degree cousin of the throne, which in the Imperial City means a courtyard, a tutor, an allowance, and no particular reason to exist. Your branch has not produced a cultivator worth naming in two generations. At audiences you are seated where you can be seen and not heard.'},
 {id:'sect', name:'Sect-associated family',
  desc:'Your family serves the Qing Yi Sect. Service is not membership, but it is proximity.',
  tags:[['Herb lore','good'],['Connections','good'],['Obligation','bad']],
  wealth:90, allowance:4, standing:4, schooling:6, spiritBias:1.18, locale:'yangzhou', age:13, startTech:'low_river',
  open:'Three generations of your family have kept the herb terraces for the Qing Yi Sect. You know the smell of a drying shed and the names of two hundred plants. Outer-sect robes came through the house often enough that you stopped staring. Nobody in your family has ever been offered a place.'},
 {id:'merchant', name:'Merchant family',
  desc:'Money without standing. In Xue Yue that attracts exactly the wrong attention.',
  tags:[['Wealth','good'],['Information','good'],['No martial standing','bad'],['Prey','bad']],
  wealth:380, allowance:10, standing:3, schooling:7, spiritBias:1.05, locale:'yangzhou', age:13,
  open:'The Tang caravans run south to Duan Ren City twice a season, and your father can price refined iron in four cities from memory. Twice in your lifetime a clan has simply taken a shipment. Both times your father smiled, wrote off the loss, and did not sleep for a week.'},
 {id:'martial', name:'Specialized martial family',
  desc:'One technique, refined for six generations. Narrow, and deep.',
  tags:[['Signature technique','good'],['Trained young','good'],['Narrow','bad'],['Rivals','bad']],
  wealth:60, allowance:2, standing:4, schooling:4, spiritBias:1.1, locale:'yangzhou', age:13, startTech:'shen_sabre', startProf:18,
  open:'The Shen family has practised one sabre form for six generations and refused to learn a second. You began its opening movement at five, in the yard, before dawn, and have done it every morning since. Three clans have tried to buy the form. None succeeded.'},
 {id:'village', name:'Remote village family',
  desc:'Far from Yangzhou, far from the sects. Nobody will find you — for better and worse.',
  tags:[['Wilderness','good'],['Unnoticed','good'],['Isolated','bad'],['No access','bad']],
  wealth:15, allowance:0, standing:1, schooling:1, spiritBias:1.02, locale:'snowvillage', age:14,
  open:'Snow Village sits two days from the nearest cart road, under mountains where the frost does not leave the ground until the fourth month. Sixty-one households. One hunter who reached the third Qi layer came back from Nine Frost with a limp. You can read weather and track a snow hare. You have never seen a city.'},
 {id:'hidden', name:'Hidden or unusual ancestry', hiddenBoost:true,
  desc:'Something in your blood is not accounted for. It may be nothing. It may be dormant.',
  tags:[['Unknown','good'],['Latent','good'],['No support','bad'],['Dangerous if found','bad']],
  wealth:25, allowance:0, standing:1, schooling:3, spiritBias:1.22, locale:'yangzhou', age:13,
  open:'Your mother came to Yangzhou City pregnant and alone, from a direction she would not name. She taught you characters your neighbours cannot read. Once, when you were feverish, she held your wrist a long time and wept, and would not say why. She tells you one thing often: do not let anyone measure you closely.'}
];

/* ---------- Martial spirits (GDD Part VI) ----------
   CANON: weapon, nature and beast spirits; snake spirit treated as "trash";
   arrow spirit; roc spirit (a core disciple of Hao Yue holds one).
   Quality tiers and their numbers: MECHANIC. */
NC.QUALITIES = [
 {id:'crippled',    name:'Crippled',    cls:'q-bad',   mult:0.5,  w:7},
 {id:'common',      name:'Common',      cls:'q-plain', mult:0.78, w:30},
 {id:'low',         name:'Low',         cls:'q-plain', mult:0.9,  w:26},
 {id:'average',     name:'Average',     cls:'q-plain', mult:1.0,  w:18},
 {id:'fine',        name:'Fine',        cls:'q-jade',  mult:1.18, w:11},
 {id:'superior',    name:'Superior',    cls:'q-jade',  mult:1.4,  w:5},
 {id:'rare',        name:'Rare',        cls:'q-gold',  mult:1.75, w:2.2},
 {id:'exceptional', name:'Exceptional', cls:'q-gold',  mult:2.3,  w:0.55}
];
/* aff = technique families this spirit favours (MECHANIC, GDD 6.5: no
   universal bonuses — only the listed affinities apply). */
NC.SPIRITS = [
 {id:'sword',   n:'Sword Spirit',    k:'Weapon', w:7,   aff:['sword'],        a:'Sharpens intent; blade techniques come faster.', b:{str:1,ctl:2}},
 {id:'sabre',   n:'Sabre Spirit',    k:'Weapon', w:6,   aff:['sabre'],        a:'Heavy momentum; rewards committed strikes.', b:{str:2,end:1}},
 {id:'spear',   n:'Spear Spirit',    k:'Weapon', w:5,   aff:['spear','body'], a:'Reach and line; good against beasts.', b:{str:1,spd:1,ctl:1}},
 {id:'arrow',   n:'Arrow Spirit',    k:'Weapon', w:3,   aff:['move'],         a:'Sees far; strikes before contact.', b:{per:3,spd:1}},
 {id:'shield',  n:'Shield Spirit',   k:'Weapon', w:3,   aff:['guard','body'], a:'Endures. Wins fights other spirits do not survive.', b:{end:3,con:1}},
 {id:'fire',    n:'Fire Spirit',     k:'Nature', w:6,   aff:['palm'],         a:'Burns Qi hot and fast. Poor endurance.', b:{str:2,end:-1,ctl:1}},
 {id:'ice',     n:'Ice Spirit',      k:'Nature', w:5,   aff:['palm','guard'], a:'Slows and holds. Thrives in cold country.', b:{ctl:2,end:1}},
 {id:'wind',    n:'Wind Spirit',     k:'Nature', w:5,   aff:['move'],         a:'Mobility above all; hard to pin down.', b:{spd:3}},
 {id:'stone',   n:'Stone Spirit',    k:'Nature', w:5,   aff:['guard','body'], a:'Immovable. Cultivates slowly and surely.', b:{con:3,spd:-1}},
 {id:'thunder', n:'Thunder Spirit',  k:'Nature', w:1.6, aff:['palm','sword'], a:'Violent and fast; punishing to the body that holds it.', b:{spd:3,str:2,con:-1}},
 {id:'water',   n:'Water Spirit',    k:'Nature', w:4,   aff:['guard','method'],a:'Redirects force. Rewards patience over power.', b:{ctl:2,res:1}},
 {id:'snake',   n:'Snake Spirit',    k:'Beast',  w:7,   aff:[],               a:'Widely dismissed as a worthless spirit.', b:{spd:1,per:1}},
 {id:'wolf',    n:'Wolf Spirit',     k:'Beast',  w:5,   aff:['body'],         a:'Scent, stamina, a hunting instinct.', b:{per:2,end:1}},
 {id:'ox',      n:'Ox Spirit',       k:'Beast',  w:5,   aff:['body','palm'],  a:'Raw strength. Nothing subtle.', b:{str:3,spd:-1,con:1}},
 {id:'crane',   n:'Crane Spirit',    k:'Beast',  w:3,   aff:['move'],         a:'Balance and lightness; graceful footwork.', b:{spd:2,ctl:1}},
 {id:'python',  n:'Python Spirit',   k:'Beast',  w:2.5, aff:['body','guard'], a:'Constriction and patience. Grows with its host.', b:{str:2,end:2}},
 {id:'roc',     n:'Roc Spirit',      k:'Beast',  w:0.7, aff:['move','body'],  a:'The spirit of a Xuan-level beast. Far beyond your body.', b:{spd:3,per:2,str:2}},
 {id:'mirror',  n:'Mirror Spirit',   k:'Strange',w:1.2, aff:['method'],       a:'Echoes techniques it has watched. Slow to learn.', b:{per:2,res:1}},
 {id:'shadow',  n:'Shadow Spirit',   k:'Strange',w:1.1, aff:['move'],         a:'Hides presence. Nearly useless in open battle.', b:{spd:2,per:1}},
 {id:'bell',    n:'Bell Spirit',     k:'Strange',w:1.0, aff:['method'],       a:'Strikes the mind rather than the body.', b:{res:3,ctl:1}},
 {id:'vine',    n:'Vine Spirit',     k:'Strange',w:1.4, aff:['guard'],        a:'Binds and drains. Despised in duels, feared in ambush.', b:{end:2,ctl:1}},
 {id:'hollow',  n:'Hollow Spirit',   k:'Strange',w:0.6, aff:[],               a:'It appears to be empty. No record explains it.', b:{}, mystery:true}
];

/* ---------- Hidden nature (GDD 4.7, 8.2) — MECHANIC ----------
   Each has a discovery event in events.js. Most people have none. */
NC.LATENT = [
 {id:'dormant_blood', name:'Dormant bloodline',      w:5},
 {id:'frost_body',    name:'Frost-touched physique', w:4},
 {id:'wide_meridians',name:'Broad meridians',        w:4},
 {id:'quiet_soul',    name:'Quiet soul',             w:3.5},
 {id:'spirit_echo',   name:'Spirit echo',            w:3},
 {id:'iron_marrow',   name:'Iron marrow',            w:2.5},
 {id:'none',          name:null,                     w:48}
];
NC.FLAWS = [
 {id:'narrow_meridians',name:'Narrow meridians', w:9},
 {id:'brittle',         name:'Brittle frame',    w:7},
 {id:'scattered',       name:'Scattered focus',  w:7},
 {id:'cold_qi',         name:'Cold Qi',          w:4},
 {id:'none',            name:null,               w:40}
];

/* ---------- Places (CANON names; travel days MECHANIC) ---------- */
NC.PLACES = {
 yangzhou:    {name:'Yangzhou City',      city:true,  desc:'A walled city of clans: four great ones and a dozen clinging on.'},
 imperial:    {name:'The Imperial City',  city:true,  desc:'The seat of Xue Yue. Everything here is politics wearing other clothes.'},
 duanren:     {name:'Duan Ren City',      city:true,  desc:'A trade city on the southern road.'},
 yunhai:      {name:'Yun Hai Sect',       sect:true,  desc:'The dominant sect of Xue Yue. Its outer gate takes few.', gated:true},
 blackwind:   {name:'Black Wind Mountain',wild:true,  desc:'Ferocious beasts, and the bones of people who misjudged them.'},
 snowvillage: {name:'Snow Village',       village:true,desc:'Sixty-one households under the frost line.'},
 xueying:     {name:'Xue Ying',           wild:true,  desc:'Thin roads, thinner law.'},
 ninefrost:   {name:'Nine Frost',         wild:true,  desc:'Where the cold comes from.'}
};
NC.TRAVEL = { // days, symmetric
 'yangzhou-imperial':9,'yangzhou-duanren':12,'yangzhou-yunhai':4,'yangzhou-blackwind':3,
 'yangzhou-snowvillage':16,'yangzhou-xueying':14,'yangzhou-ninefrost':20,
 'imperial-duanren':15,'imperial-yunhai':10,'imperial-blackwind':11,'imperial-snowvillage':24,
 'yunhai-blackwind':2,'snowvillage-ninefrost':5,'snowvillage-xueying':9,'xueying-ninefrost':8
};

/* ---------- Techniques — MECHANIC (original names) ----------
   CANON grades: Ling level and Xuan level skills exist. "Unranked" is ours.
   fam: technique family, matched against spirit affinity.
   kind: 'strike' used in combat as Technique; 'move' improves flee/dodge;
         'guard' improves Guard; 'method' improves cultivation. */
NC.TECHS = {
 thousand_tide:{n:'Thousand Tide Palm',      grade:'Ling level', fam:'palm',   kind:'strike', pow:1.55, cost:30, desc:'A clan palm art: wave behind wave.'},
 split_bamboo: {n:'Split Bamboo Sword',      grade:'Unranked',   fam:'sword',  kind:'strike', pow:1.35, cost:22, desc:'Incomplete. Three forms of seven.'},
 low_river:    {n:'Low River Breathing',     grade:'Unranked',   fam:'method', kind:'method', pow:1.15, desc:'A slow, safe cultivation method.'},
 shen_sabre:   {n:'Shen Family Sabre',       grade:'Ling level', fam:'sabre',  kind:'strike', pow:1.6,  cost:30, desc:'One form, six generations deep.'},
 nine_step:    {n:'Nine Step Palm',          grade:'Unranked',   fam:'palm',   kind:'strike', pow:1.3,  cost:20, desc:'Common, honest, everywhere.'},
 ash_sabre:    {n:'Falling Ash Sabre',       grade:'Unranked',   fam:'sabre',  kind:'strike', pow:1.35, cost:22, desc:'Third-rate, but complete.'},
 heron_steps:  {n:'Grey Heron Footwork',     grade:'Unranked',   fam:'move',   kind:'move',   pow:1.25, desc:'Stepping out of the line of a blow.'},
 iron_root:    {n:'Iron Root Stance',        grade:'Unranked',   fam:'guard',  kind:'guard',  pow:1.3,  desc:'Plant the feet; let it come.'},
 hunter_spear: {n:'Snow Hunter\'s Spear',    grade:'Unranked',   fam:'spear',  kind:'strike', pow:1.35, cost:22, desc:'Village technique for things with claws.'},
 cloud_sword:  {n:'Cloud-Sea Sword Art',     grade:'Ling level', fam:'sword',  kind:'strike', pow:1.75, cost:34, sect:'yunhai', price:60, desc:'Yun Hai outer-sect sword art.'},
 drift_steps:  {n:'Drifting Cloud Steps',    grade:'Ling level', fam:'move',   kind:'move',   pow:1.45, sect:'yunhai', price:45, desc:'Yun Hai agility technique.'},
 sea_breath:   {n:'Sea-Swallowing Breath',   grade:'Ling level', fam:'method', kind:'method', pow:1.35, sect:'yunhai', price:70, desc:'Yun Hai cultivation method.'},
 tide_guard:   {n:'Ebbing Tide Guard',       grade:'Ling level', fam:'guard',  kind:'guard',  pow:1.5,  sect:'yunhai', price:40, desc:'Yun Hai defensive art.'},
 rending_fist: {n:'Mountain-Rending Fist',   grade:'Xuan level', fam:'body',   kind:'strike', pow:2.1,  cost:44, sect:'yunhai', price:220, minRealm:2, desc:'Inner court. Breaks what it touches, including you.'}
};
NC.MARKET_TECHS = ['nine_step','ash_sabre','heron_steps','iron_root'];

/* ---------- Items — MECHANIC (silver coins are CANON currency) ---------- */
NC.ITEMS = {
 qi_pill:   {n:'Qi-gathering pill', price:38, desc:'Speeds one month of cultivation.'},
 mend_salve:{n:'Bone-mending salve',price:30, desc:'Heals injuries.'},
 break_pill:{n:'Breakthrough pill', price:150,desc:'Steadies one breakthrough attempt.'},
 beast_core:{n:'Beast material',    price:0,  desc:'Sells well. Ling-level parts sell better.'}
};

/* ---------- World rumors (MECHANIC prose built on CANON facts) ---------- */
NC.RUMORS = [
 'The Yun Hai Sect is said to have nearly fallen once, centuries ago, to a flood of Xuan-level ferocious beasts. The old disciples still talk about it.',
 'Two minor clans in Yangzhou City came to blows over a herb terrace. Four dead, none of them important.',
 'A merchant train out of Duan Ren City was taken on the southern road. Nobody has claimed the bounty.',
 'Somebody in the Imperial City reached the ninth Qi layer at fifteen. The name is repeated at every table.',
 'Hunters on Black Wind Mountain report a Ling-level beast moving lower than it should. Three parties have not come back.',
 'A sword cultivator stayed one night in Yangzhou, broke a man\'s arm in the market, and left. Nobody asked his name twice.',
 'The Holy Courtyard of Xue Yue has made its yearly selection. Your name was not on any list, because nobody has heard of you.',
 'A Hao Yue core disciple flew over Yangzhou on the back of his roc spirit. Children talked about nothing else for a week.',
 'Frost came early to Nine Frost. Villages on the slopes are moving down.',
 'The Gu have married a daughter into the Qiu. Yangzhou City is recalculating.',
 'An ancient site is rumoured past Xue Ying. The rumour is almost certainly false. Forty people have already gone.',
 'A Qing Yi alchemist refined a pill above his grade. Three clans want to buy him.',
 'The price of refined iron has doubled. No one will say why.',
 'A commoner boy in the eastern quarter awakened a Superior spirit. Two clans were at his door by evening.',
 'Someone died in the Life or Death Arena at Yun Hai. The sect calls it a fair death. The family calls it something else.',
 'The Wen clan lost a shipment to bandits and executed the guards who survived.',
 'A Na Lan heir won a duel without drawing her weapon. The story improves every time it is told.',
 'Yun Hai\'s disciple ranking changed at the top. People who were not there describe the fight in detail.'
];

/* ---------- Deeds (BitLife-style ribbons for the Book of Lives) — MECHANIC ---------- */
NC.DEEDS = {
 rare_spirit:   'Awakened a spirit of Rare quality or above',
 crippled:      'Awakened a crippled spirit',
 ling_before_20:'Reached the Ling Qi layer before twenty',
 ling:          'Reached the Ling Qi layer',
 xuan:          'Reached the Xuan Qi layer',
 yunhai:        'Entered the Yun Hai Sect',
 inner:         'Promoted to the inner court',
 core:          'Became a core disciple',
 ranked:        'Entered the Yun Hai disciple ranking',
 ling_beast:    'Killed a Ling-level ferocious beast',
 arena_win:     'Walked out of the Life or Death Arena',
 meeting_win:   'Won the clan annual meeting',
 force:         'Glimpsed a force',
 bloodline:     'Woke a dormant bloodline',
 old_age:       'Died of old age',
 never_broke:   'Never broke through the first layer',
 celestial:     'Was invited to the Celestial Academy',
 rich:          'Held a thousand silver coins at once',
 avenged:       'Settled an old grudge',
 kept_promise:  'Kept a dying stranger\'s promise'
};

/* =====================================================================
   BRANCHING PROGRESSION — the seven paths
   ===================================================================== */

/* ---------- Dao / Force (CANON concept, MECHANIC tiers) ----------
   Canon: "sword force"; talented cultivators "borrow the forces from the
   elements" at the ninth Qi layer; "unity force" is comprehended before
   the Xuan Qi layer only by genius sword masters. */
NC.FORCES = {
 sword:  {n:'Sword Force',     from:['sword','sabre','spear','arrow','shield'], desc:'The intent of the blade itself.'},
 element:{n:'Elemental Force', from:['fire','ice','wind','stone','thunder','water'], desc:'Borrowing the force of the elements.'},
 beast:  {n:'Wild Force',      from:['snake','wolf','ox','crane','python','roc'], desc:'The pressure a predator puts on prey.', interp:true},
 mind:   {n:'Mind Force',      from:['mirror','shadow','bell','vine','hollow'], desc:'Force that strikes the will, not the flesh.', mech:true}
};
NC.FORCE_TIERS = [
 {n:'None',    need:0},
 {n:'Glimpse', need:40,  desc:'You have felt it. Your blows carry a trace of it.'},
 {n:'Grasp',   need:170, desc:'You can call it on purpose. Unlocks a Force strike.'},
 {n:'Mastery', need:420, desc:'It answers easily. Strong against anyone at your realm.'},
 {n:'Unity',   need:850, desc:'Canon calls this rare before the Xuan Qi layer. It is.'}
];

/* ---------- Talent (MECHANIC) — hidden potential, revealed by measurement ---------- */
NC.TALENT_TIERS = [
 {max:4,  n:'Dull',          cls:'q-bad'},
 {max:8,  n:'Mediocre',      cls:'q-plain'},
 {max:12, n:'Decent',        cls:'q-plain'},
 {max:15, n:'Gifted',        cls:'q-jade'},
 {max:18, n:'Prodigy',       cls:'q-gold'},
 {max:20, n:'Heaven-touched',cls:'q-gold'}
];
NC.talentTier = p => NC.TALENT_TIERS.find(t => p <= t.max);

/* ---------- Spirit resonance (MECHANIC) ----------
   A spirit grows with its host. Stages unlock abilities. */
NC.SPIRIT_STAGES = [
 {n:'Dormant',   need:0},
 {n:'Bonded',    need:25,  desc:'The spirit answers when called.'},
 {n:'Manifest',  need:95,  desc:'It can take visible form. Unlocks its ability.'},
 {n:'Resonant',  need:230, desc:'Spirit and body move as one. Ability strengthens.'},
 {n:'Awakened',  need:440, desc:'Something in the spirit opens. Few ever see this.'}
];
/* ability: used in combat from stage 2 (Manifest). kind decides effect. */
NC.SPIRIT_ABILITY = {
 sword:  {n:'Spirit Blade',     fx:'pierce', d:'A blade of the spirit itself; ignores guard.'},
 sabre:  {n:'Falling Sabre',    fx:'heavy',  d:'A heavy cleave with no wind-up.'},
 spear:  {n:'Piercing Line',    fx:'pierce', d:'A thrust that ignores guard.'},
 arrow:  {n:'Spirit Arrow',     fx:'first',  d:'Strike before contact; free damage.'},
 shield: {n:'Spirit Bulwark',   fx:'ward',   d:'Negate the next blow entirely.'},
 fire:   {n:'Spirit Flame',     fx:'burn',   d:'Burns; damage continues.'},
 ice:    {n:'Frost Bind',       fx:'slow',   d:'The foe loses its next action.'},
 wind:   {n:'Wind Step',        fx:'ward',   d:'Be elsewhere when the blow lands.'},
 stone:  {n:'Stone Skin',       fx:'ward',   d:'Negate the next blow entirely.'},
 thunder:{n:'Thunder Strike',   fx:'heavy',  d:'Instant heavy blow.'},
 water:  {n:'Turning Tide',     fx:'reflect',d:'Turn the next blow back on its owner.'},
 snake:  {n:'Coiled Venom',     fx:'burn',   d:'Poison that keeps working.'},
 wolf:   {n:'Pack Howl',        fx:'read',   d:'Read the next three stances perfectly.'},
 ox:     {n:'Ox Charge',        fx:'heavy',  d:'Instant heavy blow.'},
 crane:  {n:'Crane Dance',      fx:'ward',   d:'Be elsewhere when the blow lands.'},
 python: {n:'Constrict',        fx:'slow',   d:'The foe loses its next action.'},
 roc:    {n:'Roc Descent',      fx:'heavy',  d:'An instant blow from above.'},
 mirror: {n:'Mirror Echo',      fx:'reflect',d:'Turn the next blow back on its owner.'},
 shadow: {n:'Vanish',           fx:'flee',   d:'Leave any fight.'},
 bell:   {n:'Soul Toll',        fx:'slow',   d:'The foe loses its next action.'},
 vine:   {n:'Draining Vine',    fx:'drain',  d:'Damage that heals you.'},
 hollow: {n:'—',                fx:'hollow', d:'Nothing happens. Or nothing you can see.'}
};

/* ---------- Manual mastery (MECHANIC) ---------- */
NC.MASTERY = [
 {max:15, n:'Novice'},
 {max:35, n:'Practiced'},
 {max:60, n:'Proficient'},
 {max:85, n:'Mastered'},
 {max:100,n:'Perfected'}
];
NC.masteryOf = p => NC.MASTERY.find(m => p <= m.max);

/* ---------- Sect ranks (CANON: Yun Hai outer sect, inner court,
   core disciples, a disciple ranking; contribution is MECHANIC) ---------- */
NC.SECT_RANKS = {
 outer:{n:'Outer sect disciple', next:'inner', req:{realm:2, layer:1, contrib:60}},
 inner:{n:'Inner court disciple', next:'core', req:{realm:2, layer:4, contrib:150}},
 core: {n:'Core disciple', next:null}
};
NC.MISSIONS = [
 {id:'herbs',   n:'Gather herbs on the lower slopes', months:1, contrib:[4,8],  risk:0.05},
 {id:'escort',  n:'Escort a sect caravan to Yangzhou', months:1, contrib:[6,12], risk:0.15},
 {id:'beasts',  n:'Cull ferocious beasts near the outer wall', months:1, contrib:[10,18], risk:0.35, fight:true},
 {id:'bandits', n:'Clear thieves from the Xue Ying road', months:2, contrib:[18,30], risk:0.5, fight:true, minRealm:1, minLayer:6}
];

/* ---------- Bloodlines (MECHANIC; only if the hidden latent is a dormant bloodline) ---------- */
NC.BLOODLINES = [
 {id:'blade',  n:'Blood of an extinct sword clan', boon:'+Sword Force insight; sword affinity for any spirit.'},
 {id:'beast',  n:'Beast-touched blood',             boon:'+Strength and endurance; beasts hesitate before you.'},
 {id:'frost',  n:'Old blood of the north',          boon:'Cold strengthens you; Elemental Force insight.'},
 {id:'crown',  n:'A fallen royal line',             boon:'+Resilience; people of power look at you twice.'}
];
NC.BLOOD_STAGES = ['Dormant','Stirring','Awakened','Ascendant'];
