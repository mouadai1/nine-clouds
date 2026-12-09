/* =====================================================================
   Project Nine Clouds — data.js  (v3)
   Provenance tags, per GDD Part 2.2:
     CANON    stated in Peerless Martial God (chapters 1–99, or the
              Peerless Martial God fan wiki where marked "wiki")
     INTERP   reasonable inference from canon facts
     MECH     invented to make the game playable
   All prose here is original to the game.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

/* ---------- names ---------- */
NC.SUR = ['Yan','Xie','Mu','Bai','Tang','Shen','Jiang','Cao','Ye','Han','Zhou','Song','Lu','Fang','He','Liang','Su','Tao'];
NC.CANON_SUR = ['Lin','Na Lan','Gu','Qiu','Wen','Duan','Yue','Yu'];
NC.GIVEN_M = ['Yu','Zhen','Hao','Cheng','Wei','Kai','Ren','Shan','Bo','Jun','Tian','Ming','Xu','Lei','An','Zhao','Yun','Rui','Ze','Heng','Lang','Chen','Mo'];
NC.GIVEN_F = ['Xue','Qing','Yan','Lan','Rou','Shuang','Yue','Ning','Wan','Ling','Zhi','Mei','Xin','Jiao','Yi','Chun','Ruo','Hua','Su','Die'];

/* ---------- realms — CANON (wiki) ----------
   Qi layer: spirits can be released but are not awakened.
   Ling Qi layer ("soul layer"): spirits awaken and take physical form. Lifespan 150.
   Xuan Qi layer ("profound layer"): control any Qi; fly on pure Qi. Lifespan 200.
   Tian Qi layer: draw on heaven and earth; godly awareness. (Early chapters translate it "Sky Qi".)
   Zun Qi layer: the realm of perception. */
NC.REALMS = [
  {n:'Unawakened', sub:0},
  {n:'Qi layer', sub:9},
  {n:'Ling Qi layer', sub:9},
  {n:'Xuan Qi layer', sub:9},
  {n:'Tian Qi layer', sub:9},
  {n:'Zun Qi layer', sub:9}
];
NC.ORD = ['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth'];
/* lifespan by peak realm. Ling 150 and Xuan 200 are CANON (wiki); the rest MECH */
NC.LIFESPAN = [0, 78, 150, 200, 300, 450];

/* =====================================================================
   CHARACTER CREATION
   ===================================================================== */
/* ---------- step 1: birthplace (places CANON; tilts MECH) ---------- */
NC.BIRTHPLACES = [
 {id:'yangzhou', name:'Yangzhou City', locale:'yangzhou',
  desc:'A walled city ruled by four great clans — Lin, Wen, Gu and Na Lan — and a dozen lesser ones clinging on.',
  tilt:{}, note:'Balanced. Most clans and backgrounds are open here.'},
 {id:'imperial', name:'The Imperial City', locale:'imperial',
  desc:'The seat of Xue Yue: home of the imperial Duan clan and the old Yue and Yu clans. Blood matters here more than anywhere.',
  tilt:{Unique:1.3}, twist:{adopted:1.4}, note:'Blood-spirit clans. Strange parentage is commoner here.'},
 {id:'duanren', name:'Duan Ren City', locale:'duanren',
  desc:'A trade city on the southern road, full of caravans, mercenaries and people passing through.',
  tilt:{Weapon:1.35}, note:'Weapon spirits come more often.'},
 {id:'snowvillage', name:'Snow Village', locale:'snowvillage',
  desc:'Sixty-one households under the frost line, two days from any cart road.',
  tilt:{Nature:1.4, ice:2.2, hurricane:1.4}, note:'Ice and wind spirits come more often.'},
 {id:'xueying', name:'The Xue Ying borders', locale:'xueying',
  desc:'Thin roads, thinner law, and ferocious beasts closer to the houses than anyone would like.',
  tilt:{Beast:1.5}, twist:{adopted:1.2}, note:'Beast spirits come more often. Life is short.'}
];

/* ---------- step 2: family ----------
   Canon clans appear as minor members; the player is never Lin Feng (GDD 2.3).
   Arrays [main line, side branch]. blood: CANON blood spirits (wiki) —
   "younger generations almost systematically inherit", though it "becomes
   weaker through the generations" in some lines. Chances by line are MECH. */
NC.FAMILIES = [
 {id:'lin', name:'Lin clan', clan:true, canon:true, places:['yangzhou'], sur:'Lin',
  desc:'One of Yangzhou\'s four great clans, over five hundred strong, and eaten up by its own politics.',
  tags:[['Great clan','good'],['Annual meeting','good'],['Family schemes','bad']],
  wealth:[260,60], standing:[7,4], schooling:[7,5], allowance:[12,4], spiritBias:1.15, tilt:{ice:1.6, water:1.3},
  techs:['nine_heavy_waves'],
  open:'The Lin estate takes up most of a ward of Yangzhou City. Elders sit in judgment, uncles scheme for the family-head seat, and the young are measured against each other every year at the annual meeting. You are not Lin Feng; you are one more Lin child the elders have not yet decided about.'},
 {id:'nalan', name:'Na Lan clan', clan:true, canon:true, places:['yangzhou'], sur:'Na Lan',
  desc:'A great clan of Yangzhou. Its direct blood carries the Divine Arm Spirit.',
  tags:[['Blood spirit','good'],['Prestige','good'],['Pride','bad'],['Expectation','bad']],
  wealth:[300,70], standing:[8,4], schooling:[7,5], allowance:[14,4], spiritBias:1.2,
  blood:{id:'divine_arm', main:0.85, branch:0.4},
  open:'The Na Lan are not the largest clan in Yangzhou, but they are the one nobody insults to their face. Their direct blood carries the Divine Arm Spirit, and every child of the clan is watched at the stone to see whether the arm will rise behind them.'},
 {id:'gu', name:'Gu clan', clan:true, canon:true, places:['yangzhou'], sur:'Gu',
  desc:'A great clan of Yangzhou with a line of fire — its strongest genius holds a flame dragon.',
  tags:[['Great clan','good'],['Fire lineage','good'],['Rivalries','bad']],
  wealth:[250,55], standing:[7,4], schooling:[6,4], allowance:[12,3], spiritBias:1.15, tilt:{fire:2.0, flame_dragon:4},
  open:'The Gu run hot. Their courtyards have more forges than gardens, their tempers are famous, and their brightest young genius awakened a flame dragon. Every Gu child is asked the same question at the stone: will it burn?'},
 {id:'wen', name:'Wen clan', clan:true, canon:true, places:['yangzhou'], sur:'Wen',
  desc:'A great clan of Yangzhou that counts its strength in silver as much as in Qi.',
  tags:[['Wealth','good'],['Influence','good'],['Grudges','bad']],
  wealth:[400,90], standing:[7,4], schooling:[7,5], allowance:[16,5], spiritBias:1.1,
  open:'The Wen clan\'s counting-houses hold half of Yangzhou\'s debts, and the Wen remember every one. Your family\'s strength is real, but it was bought, and the other clans never let you forget it.'},
 {id:'qiu', name:'Qiu clan', clan:true, canon:true, places:['yangzhou'], sur:'Qiu',
  desc:'Once powerful in Yangzhou, until a night of slaughter nearly ended the line. What is left remembers.',
  tags:[['Survivors','good'],['A grudge','good'],['Poor','bad'],['Enemies','bad']],
  wealth:[60,20], standing:[4,2], schooling:[5,3], allowance:[3,1], spiritBias:1.12,
  open:'The Qiu were strong once — strong enough that another clan came for them one night and almost exterminated the line. The survivors rebuilt quietly. Nobody in your house names that night, and nobody has forgiven it.'},
 {id:'duan', name:'Duan clan (imperial)', clan:true, canon:true, places:['imperial'], sur:'Duan',
  desc:'The imperial clan of Xue Yue. Its blood carries the Sealed Doors Spirit — and weak blood can get a line expelled.',
  tags:[['Imperial blood','good'],['Sealed Doors','good'],['Court politics','bad'],['Blood is judged','bad']],
  wealth:[480,110], standing:[9,5], schooling:[9,6], allowance:[20,6], spiritBias:1.3,
  blood:{id:'sealed_doors', main:0.9, branch:0.55},
  open:'You are Duan — a minor cousin of the throne of Xue Yue. In this family the blood itself is inspected. Everyone knows of the Duan whose grandfather was expelled from the imperial family for too weak a blood spirit. Every Duan child is afraid of that story.'},
 {id:'yue', name:'Yue clan', clan:true, canon:true, places:['imperial'], sur:'Yue',
  desc:'An influential clan of the Imperial City that keeps its power through the Celestial Fang blood spirit.',
  tags:[['Celestial Fang','good'],['Old power','good'],['Secrets','bad'],['Envied','bad']],
  wealth:[420,100], standing:[9,5], schooling:[8,6], allowance:[18,6], spiritBias:1.28,
  blood:{id:'celestial_fang', main:0.6, branch:0.2},
  open:'The Yue clan has held its place in the Imperial City for generations on the strength of one thing: the Celestial Fang, which only a direct descendant can inherit. It does not always show itself at the stone. Sometimes it looks like something much smaller, for years.'},
 {id:'yu', name:'Yu clan', clan:true, canon:true, places:['imperial'], sur:'Yu',
  desc:'One of Xue Yue\'s overlord clans — wealthy and powerful, but without a blood spirit. Its children often carry sound.',
  tags:[['Wealth','good'],['Sound-wave lineage','good'],['No blood spirit','bad']],
  wealth:[420,90], standing:[8,4], schooling:[8,5], allowance:[16,5], spiritBias:1.15, tilt:{sound_wave:5},
  open:'The Yu clan stands just below the imperial Duan in wealth and power, and everyone knows why it stands below and not beside: the Yu have no blood spirit. What they have instead is a gift for sound that runs in the family, and a great deal of money.'},
 {id:'commoner', name:'Ordinary commoner family', places:['yangzhou','imperial','duanren','snowvillage','xueying'],
  desc:'No name, no technique, no protection. The purest test of what the heavens gave you.',
  tags:[['Anonymity','good'],['No protection','bad'],['No resources','bad']],
  wealth:[12], standing:[1], schooling:[2], allowance:[0], spiritBias:1.0, twist:{adopted:2.0},
  open:'Your father mends cart axles. Your mother sells what the garden gives. When cultivators pass on the road, everyone steps aside without being told, and no one looks up.'},
 {id:'orphan', name:'Orphan', places:['yangzhou','imperial','duanren'], noFamily:true,
  desc:'Nobody will avenge you. Nobody is watching you either.',
  tags:[['Invisible','good'],['Hardened','good'],['Nothing','bad']],
  wealth:[5], standing:[0], schooling:[1], allowance:[0], spiritBias:1.0, twist:{adopted:3.5},
  open:'You do not know the characters of your own surname. A temple took you in and fed you until you could carry water, and after that you fed yourself. You know which alleys the guard does not walk.'},
 {id:'merchant', name:'Merchant family', places:['yangzhou','duanren','imperial'],
  desc:'Money without standing. In Xue Yue that attracts exactly the wrong attention.',
  tags:[['Wealth','good'],['Information','good'],['No martial standing','bad'],['Prey','bad']],
  wealth:[340], standing:[3], schooling:[7], allowance:[10], spiritBias:1.05,
  open:'Your family\'s caravans run the southern road, and your father can price refined iron in four cities from memory. Twice a clan has simply taken a shipment. Twice your father smiled and wrote it off.'},
 {id:'martial', name:'Specialized martial family', places:['yangzhou','duanren'],
  desc:'One technique, refined for six generations. Narrow, and deep.',
  tags:[['Signature technique','good'],['Trained young','good'],['Narrow','bad']],
  wealth:[60], standing:[4], schooling:[4], allowance:[2], spiritBias:1.08, tilt:{blade:2.2}, techs:['family_blade'], startProf:18,
  open:'Your family has practised one blade form for six generations and refused to learn a second. You began its opening movement at five, before dawn, and have done it every morning since.'},
 {id:'sect', name:'Sect-servant family', places:['yangzhou'],
  desc:'Your family keeps the herb terraces for the Qing Yi Sect. Service is not membership, but it is proximity.',
  tags:[['Herb lore','good'],['Connections','good'],['Obligation','bad']],
  wealth:[90], standing:[4], schooling:[6], allowance:[4], spiritBias:1.12, techs:['low_river'],
  open:'Three generations of your family have kept the Qing Yi herb terraces. You know two hundred plants by smell. Nobody in your family has ever been offered a place.'},
 {id:'hunter', name:'Hunter family', places:['snowvillage','xueying'],
  desc:'Far from the cities and the sects. You learned to track before you learned to read.',
  tags:[['Wilderness','good'],['Unnoticed','good'],['Isolated','bad']],
  wealth:[15], standing:[1], schooling:[1], allowance:[0], spiritBias:1.02, tilt:{Beast:1.3, bow:2}, twist:{adopted:1.5}, techs:['hunter_spear'],
  open:'Your family hunts. You can read weather, follow a snow hare for a day, and go a winter on salted meat. One cousin reached the third Qi layer and came back from the high slopes with a limp. You have never seen a city.'},
 {id:'fallen', name:'Fallen minor noble house', places:['yangzhou','imperial'],
  desc:'The name still opens doors. Behind them there is nothing left to offer.',
  tags:[['Name','good'],['An incomplete manual','good'],['Debt','bad']],
  wealth:[70], standing:[5], schooling:[6], allowance:[3], spiritBias:1.1, techs:['split_bamboo'],
  open:'The east wing has been shut for eleven years because nobody can pay to re-roof it. Your father still receives guests in court dress. There are four manuals in the family vault. Three are incomplete.'}
];

/* ---------- the birth omen — not a choice. It is read from what the
   randomizer produced, and told as the story of your birth (MECH). ---------- */
NC.OMENS = [
 {id:'light',     name:'A pale light over the house', text:'The night you were born, a pale light stood over the house until dawn. The neighbours still argue about what it was.'},
 {id:'bloodmoon', name:'A blood moon',                text:'You were born under a blood moon. The midwife would not stay to be paid.'},
 {id:'greatdeath',name:'The night someone great died',text:'You were born the same night a great cultivator died somewhere far away. Old people say a strong soul goes looking for a new home.'},
 {id:'storm',     name:'A thunderstorm',              text:'You were born in a storm so loud nobody heard your first cry. Lightning struck the courtyard tree that night.'},
 {id:'frost',     name:'The deepest frost',           text:'You were born in the coldest night in years. The water jar by your cradle froze solid, and you did not cry once.'},
 {id:'fire',      name:'A fire in the street',        text:'The night you were born, a fire broke out three houses down. It burned until morning and never reached your door.'},
 {id:'beast',     name:'A beast at the gate',         text:'The night you were born, something large paced outside the gate until dawn. In the morning there were tracks, and nothing else.'},
 {id:'calm',      name:'A quiet birth in a good year',text:'You were born easily, in a good harvest year. Nothing happened. Your mother says it was the best night of her life.'},
 {id:'none',      name:'Nothing worth telling',       text:'Nothing in particular happened the night you were born. Most people can say the same.'}
];
/* which omen the roll produced — first match wins */
NC.readOmen = function(st){
  const S = NC.spiritOf(st), Q = NC.qualOf(st), P = NC.physOf(st);
  if((P.tier === 'king') || Q.id === 'exceptional' || (st.blood && st.blood.strength >= 3)) return 'light';
  if(st.spirit2 || S.k === 'Unique') return 'bloodmoon';
  if(P.tier) return 'greatdeath';
  if(S.id === 'lightning' || S.id === 'hurricane') return 'storm';
  if(S.id === 'ice' || S.id === 'water') return 'frost';
  if(S.id === 'fire' || S.id === 'flame_dragon') return 'fire';
  if(S.k === 'Beast' && Q.mult >= 1.18) return 'beast';
  if(st.hidden.luck >= 16 && st.hidden.flaw === 'none') return 'calm';
  return 'none';
};

/* =====================================================================
   MARTIAL SPIRITS — CANON families (wiki): Nature, Weapon, Beast, Unique
   Variant, plus clan Blood Spirits. Quality tiers are MECH.
   fam = technique family it suits. CANON rule (wiki): an unsuited technique
   gives under 25% of its power. src: c = chapters, w = wiki, i = interp.
   ===================================================================== */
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
NC.SPIRITS = [
 {id:'fire',        n:'Fire Spirit',            k:'Nature', w:6,   fam:'fire',    energy:['fire'],          b:{str:2,end:-1,ctl:1}, a:'Burns Qi hot and fast.', src:'c'},
 {id:'ice',         n:'Ice Spirit',             k:'Nature', w:5,   fam:'ice',     energy:['ice','water'],   b:{ctl:2,end:1}, a:'Freezes the ground and everything on it. Lin Hai of the Lin clan holds one.', src:'c'},
 {id:'hurricane',   n:'Hurricane Spirit',       k:'Nature', w:5,   fam:'wind',    energy:['wind'],          b:{spd:3}, a:'Wind that cuts. Hard to pin down.', src:'c'},
 {id:'lightning',   n:'Lightning Spirit',       k:'Nature', w:2,   fam:'thunder', energy:['thunder'],       b:{spd:3,str:2,con:-1}, a:'Violent and fast; punishing to its host.', src:'c'},
 {id:'water',       n:'Water Spirit',           k:'Nature', w:4,   fam:'water',   energy:['water','ice'],   b:{ctl:2,res:1}, a:'Patient; turns force aside.', src:'i'},
 {id:'earth',       n:'Earth Spirit',           k:'Nature', w:4,   fam:'earth',   energy:['earth'],         b:{con:3,spd:-1}, a:'Immovable. Slow and sure.', src:'i'},
 {id:'sword',       n:'Sword Spirit',           k:'Weapon', w:7,   fam:'sword',   energy:['sword'],         b:{str:1,ctl:2}, a:'Sharpens intent; sword arts come faster.', src:'c'},
 {id:'blade',       n:'Knife Spirit',           k:'Weapon', w:6,   fam:'blade',   energy:['blade'],         b:{str:2,end:1}, a:'Heavy, committed strikes.', src:'c'},
 {id:'spear',       n:'Spear Spirit',           k:'Weapon', w:5,   fam:'spear',   energy:['sword','blade'], b:{str:1,spd:1,ctl:1}, a:'Reach and line.', src:'w'},
 {id:'halberd',     n:'Halberd Spirit',         k:'Weapon', w:3,   fam:'spear',   energy:['blade'],         b:{str:2,end:1}, a:'Sweeping, crushing reach.', src:'c'},
 {id:'bow',         n:'Arrow Spirit',           k:'Weapon', w:3,   fam:'bow',     energy:['arrow','wind'],  b:{per:3,spd:1}, a:'Strikes before contact. Liu Fei of Yun Hai holds one.', src:'c'},
 {id:'white_tiger', n:'White Tiger Spirit',     k:'Beast',  w:2,   fam:'body',    energy:['metal'],         b:{str:2,spd:1,per:1}, a:'A killer\'s pressure; few dare meet its eyes.', src:'c'},
 {id:'rhino',       n:'Crazy Rhinoceros Spirit',k:'Beast',  w:3,   fam:'body',    energy:['earth'],         b:{str:3,end:1,spd:-1}, a:'It charges, and keeps charging.', src:'c'},
 {id:'ape',         n:'Violent Ape Spirit',     k:'Beast',  w:4,   fam:'body',    energy:['earth'],         b:{str:3,con:1}, a:'Raw, brutal strength.', src:'c'},
 {id:'dragon_snake',n:'Dragon Snake Spirit',    k:'Beast',  w:1.5, fam:'body',    energy:['water','wind'],  b:{str:1,spd:2,end:1}, a:'Half serpent, half something greater.', src:'c'},
 {id:'snake',       n:'Snake Spirit',           k:'Beast',  w:7,   fam:'body',    energy:[],                b:{spd:1,per:1}, a:'Widely dismissed as worthless.', src:'c'},
 {id:'eagle',       n:'Eagle Spirit',           k:'Beast',  w:3,   fam:'body',    energy:['wind'],          b:{per:2,spd:1}, a:'Sight from above; strikes from the sky.', src:'c'},
 {id:'roc',         n:'Roc Spirit',             k:'Beast',  w:0.7, fam:'body',    energy:['wind'],          b:{spd:3,per:2,str:2}, a:'A Xuan-level beast\'s spirit. A Hao Yue core disciple flies on one.', src:'c'},
 {id:'flame_dragon',n:'Flame Dragon Spirit',    k:'Beast',  w:0.4, fam:'fire',    energy:['fire'],          b:{str:2,ctl:1,end:1}, a:'A dragon of fire. Gu Yan of the Gu clan holds the Eight Absurd Flame Dragon.', src:'w'},
 {id:'madness',     n:'Madness Spirit',         k:'Unique', w:0.5, fam:'body',    energy:['demonic'],       b:{str:3,res:-2}, a:'Strength paid for in self-control.', src:'w'},
 {id:'immortal',    n:'Immortal Spirit',        k:'Unique', w:0.2, fam:'any',     energy:['life','immortal'],b:{con:3,res:2}, a:'A soul spirit of terrible rarity.', src:'c'},
 {id:'sound_wave',  n:'Sound Wave Spirit',      k:'Unique', w:0.6, fam:'sound',   energy:['sound_wave'],    b:{res:2,per:2}, a:'Strikes the ear and the mind. The Yu clan\'s gift.', src:'w'},
 {id:'book',        n:'Book Spirit',            k:'Unique', w:0.5, fam:'any',     energy:['illusion'],      b:{per:1,res:1}, a:'Useless in a fight, say most people. Not all.', src:'c'}
];
/* blood spirits — CANON (wiki). Only inherited, never rolled at random. */
NC.BLOOD_SPIRITS = {
 divine_arm:    {id:'divine_arm', n:'Divine Arm Spirit', k:'Blood', fam:'body', energy:['earth','metal'], b:{str:4,end:1},
                 a:'A colossal arm rising behind you. Only the direct blood of the Na Lan holds it — "the strength of a god."', clan:'Na Lan'},
 sealed_doors:  {id:'sealed_doors', n:'Sealed Doors Spirit', k:'Blood', fam:'any', energy:['empty_space'], b:{res:2,ctl:2,con:1},
                 a:'The blood spirit of the imperial Duan clan. Doors open, one after another, as the blood deepens.', clan:'Duan'},
 celestial_fang:{id:'celestial_fang', n:'Celestial Fang', k:'Blood', fam:'body', energy:['demonic','water'], b:{str:2,spd:2,end:1},
                 a:'The Yue clan\'s blood spirit. It can look like something small for years before it shows its true form, and it grows by devouring beasts.', clan:'Yue', disguise:'snake'}
};
NC.BLOOD_STRENGTH = ['Thin','Pure','Strong','Ancestral']; // MECH tiers; canon: blood weakens over generations and can be changed after birth

/* ---------- physique — CANON names (wiki); effects MECH ----------
   "Physique is the innate potential of a human being… one becomes a great
   master depending on their physique." King bodies give high mastery over
   the energies tied to them. Lin Feng's Restriction Body is his alone. */
NC.PHYSIQUES = [
 {id:'none',          n:null, w:930},
 {id:'fire_body',     n:'Fire Body',                 tier:'special', w:14, energy:['fire'],               b:{str:1,ctl:1},       d:'Fire answers you before you call it.'},
 {id:'phoenix_body',  n:'Phoenix Body',              tier:'special', w:7,  energy:['fire','life'],        b:{con:2},             d:'You burn, and you recover from burning.'},
 {id:'celestial_body',n:'Celestial Body',            tier:'special', w:8,  energy:[],                     b:{comp:3},            d:'Every energy comes a little easier.', allEnergy:1.25},
 {id:'cdragon_body',  n:'Celestial Dragon Body',     tier:'special', w:6,  energy:['water','wind'],       b:{str:2,end:2},       d:'A dragon\'s vigour in a human frame.'},
 {id:'brutal_dragon', n:'Brutal Dragon Body',        tier:'special', w:7,  energy:['earth','demonic'],    b:{str:3,con:1},       d:'Ferocity in the bones.'},
 {id:'undying_king',  n:'Undying King Body',         tier:'king',    w:1.2,energy:['life','immortal'],    b:{con:4,end:3},       d:'A King body (later called the Imperial Immortal Body). It refuses to die.'},
 {id:'world_monarch', n:'Ancient World Monarch Body',tier:'king',    w:1,  energy:['empty_space','earth'],b:{con:2,ctl:3,res:2}, d:'A King body. The space around you obeys a little.'}
];

/* ---------- hidden nature (MECH) ---------- */
NC.LATENT = [
 {id:'wide_meridians',name:'Broad meridians', w:5},
 {id:'quiet_soul',    name:'Quiet soul',      w:4},
 {id:'iron_marrow',   name:'Iron marrow',     w:3},
 {id:'none',          name:null,              w:55}
];
NC.FLAWS = [
 {id:'narrow_meridians',name:'Narrow meridians', w:9},
 {id:'brittle',         name:'Brittle frame',    w:7},
 {id:'scattered',       name:'Scattered focus',  w:7},
 {id:'none',            name:null,               w:40}
];

/* =====================================================================
   DAO — the umbrella. CANON (wiki): cultivation is "the understanding of,
   and the manipulation of, the forces of the universe" — earth, sky, water,
   wind, sword, blade, arrow force. Martial Intent rises level 1–9 and needs
   mastery of the matching force first. Energy categories common / uncommon /
   rare are wiki. Natural opposites exist (wiki); these pairs are INTERP.
   ===================================================================== */
NC.ENERGIES = {
 sword:      {n:'Sword',       cat:'weapon',   opp:null,    where:['yunhai','zhangu'],         d:'The intent of the blade itself.'},
 blade:      {n:'Blade',       cat:'weapon',   opp:null,    where:['duanren'],                 d:'The weight behind a cut.'},
 arrow:      {n:'Arrow',       cat:'weapon',   opp:null,    where:['xueying'],                 d:'Distance, and what crosses it.'},
 fire:       {n:'Fire',        cat:'common',   opp:'water', where:['duanren'],                 d:'Heat that wants to spread.'},
 wind:       {n:'Wind',        cat:'common',   opp:'earth', where:['zhangu','blackwind'],      d:'Canon: Lin Feng first used it after the Precipice of Zhangu.'},
 water:      {n:'Water',       cat:'common',   opp:'fire',  where:['yunhai'],                  d:'What yields, and wins.'},
 ice:        {n:'Ice & Snow',  cat:'common',   opp:'fire',  where:['ninefrost','snowvillage'], d:'Stillness that cuts.'},
 earth:      {n:'Earth',       cat:'common',   opp:'wind',  where:['blackwind'],               d:'Weight and endurance.'},
 thunder:    {n:'Thunder',     cat:'uncommon', opp:null,    where:['zhangu'],                  d:'Speed that arrives as sound.'},
 empty_space:{n:'Empty Space', cat:'uncommon', opp:null,    where:[],                          d:'Distance that is not really there.'},
 metal:      {n:'Metal',       cat:'uncommon', opp:null,    where:['duanren'],                 d:'What does not bend.'},
 life:       {n:'Life',        cat:'uncommon', opp:'death', where:[],                          d:'Growth; the will to continue.'},
 death:      {n:'Death',       cat:'uncommon', opp:'life',  where:[],                          d:'Learned where people die.'},
 illusion:   {n:'Illusion',    cat:'uncommon', opp:null,    where:[],                          d:'What the mind accepts.'},
 demonic:    {n:'Demonic',     cat:'rare',     opp:null,    where:[],                          d:'Power with a price.'},
 curse:      {n:'Curse',       cat:'rare',     opp:null,    where:[],                          d:'Harm that lingers.'},
 immortal:   {n:'Immortal',    cat:'rare',     opp:null,    where:[],                          d:'Almost nobody in Xue Yue has seen it.'},
 sound_wave: {n:'Sound Wave',  cat:'rare',     opp:null,    where:['imperial'],                d:'A force that travels through everything.'}
};
NC.ENERGY_CAT_MULT = {weapon:1.0, common:1.0, uncommon:0.65, rare:0.4}; // MECH
NC.FORCE_STAGES = [
 {n:'—',        need:0},
 {n:'Glimpse',  need:40},
 {n:'Grasp',    need:150},
 {n:'Borrowed', need:320}   // CANON: talents "borrow the forces of the elements" around the ninth Qi layer
];
NC.INTENT_NEED = lv => Math.round(420 * Math.pow(1.55, lv-1));   // MECH; canon: each level rises exponentially
/* CANON (wiki): 3 energy types is very talented, 4 a genius, 5 monstrous */
NC.ENERGY_CAPACITY = p => p <= 6 ? 1 : p <= 11 ? 2 : p <= 15 ? 3 : p <= 18 ? 4 : 5;

/* ---------- talent (hidden until measured) — MECH ---------- */
NC.TALENT_TIERS = [
 {max:4,  n:'Dull',          cls:'q-bad'},
 {max:8,  n:'Mediocre',      cls:'q-plain'},
 {max:12, n:'Decent',        cls:'q-plain'},
 {max:15, n:'Gifted',        cls:'q-jade'},
 {max:18, n:'Prodigy',       cls:'q-gold'},
 {max:20, n:'Heaven-touched',cls:'q-gold'}
];
NC.talentTier = p => NC.TALENT_TIERS.find(t => p <= t.max);

/* ---------- spirit stages: CANON shape (released in the Qi layers, awakens
   at Ling Qi, evolves with cultivation); mastery numbers MECH ---------- */
NC.SPIRIT_STAGES = [
 {n:'Sealed'},
 {n:'Released',  realm:1, d:'You can call it out. It is not yet awake.'},
 {n:'Awakened',  realm:2, d:'At the Ling Qi layer a spirit awakens and takes physical form. Its ability opens.'},
 {n:'Evolved',   realm:3, d:'It has grown with your cultivation into something more.'},
 {n:'Ascendant', realm:4, d:'Few spirits in Xue Yue have ever looked like this.'}
];
NC.SPIRIT_ABILITY = {
 fire:{n:'Spirit Flame',fx:'burn'}, ice:{n:'Great Distance Ice-bound',fx:'slow'}, hurricane:{n:'Hurricane Slice',fx:'pierce'},
 lightning:{n:'Lightning Strike',fx:'heavy'}, water:{n:'Turning Tide',fx:'reflect'}, earth:{n:'Earth Wall',fx:'ward'},
 sword:{n:'Spirit Sword',fx:'pierce'}, blade:{n:'Falling Blade',fx:'heavy'}, spear:{n:'Piercing Line',fx:'pierce'},
 halberd:{n:'Sweeping Arc',fx:'heavy'}, bow:{n:'Spirit Arrow',fx:'first'},
 white_tiger:{n:'Tiger\'s Pressure',fx:'slow'}, rhino:{n:'Mad Charge',fx:'heavy'}, ape:{n:'Violent Smash',fx:'heavy'},
 dragon_snake:{n:'Coil and Strike',fx:'slow'}, snake:{n:'Venom Fang',fx:'burn'}, eagle:{n:'Diving Talon',fx:'first'},
 roc:{n:'Roc Descent',fx:'heavy'}, flame_dragon:{n:'Flame Dragon Prison',fx:'burn'},
 madness:{n:'Frenzy',fx:'heavy'}, immortal:{n:'Undying',fx:'drain'}, sound_wave:{n:'Sound Wave Strike',fx:'slow'}, book:{n:'Recorded Answer',fx:'read'},
 divine_arm:{n:'Divine Punch',fx:'heavy'}, sealed_doors:{n:'Opening Door',fx:'ward'}, celestial_fang:{n:'Devouring Fang',fx:'drain'}
};
NC.FX_DESC = {pierce:'Ignores guard.', heavy:'An instant heavy blow.', first:'Free damage before anything else.', ward:'Negates the next blow.',
  burn:'Keeps burning.', slow:'The foe loses its next action.', reflect:'Turns the next blow back.', read:'Read the next stances perfectly.', drain:'Damage that heals you.'};

/* =====================================================================
   PLACES (CANON names; travel days MECH)
   ===================================================================== */
NC.PLACES = {
 yangzhou:    {name:'Yangzhou City',      city:true,   desc:'Four great clans and a dozen clinging on.'},
 imperial:    {name:'The Imperial City',  city:true,   desc:'The seat of Xue Yue. Everything here is politics wearing other clothes.'},
 duanren:     {name:'Duan Ren City',      city:true,   desc:'A trade city on the southern road.'},
 yunhai:      {name:'Yun Hai Sect',       sect:true,   desc:'The dominant sect of Xue Yue, in the Yun Hai mountains.', gated:true},
 zhangu:      {name:'Precipice of Zhangu',wild:true,   desc:'A cliff in the Yun Hai mountains where the wind never stops.', gated:true},
 blackwind:   {name:'Black Wind Mountain',wild:true,   desc:'Ferocious beasts, and the bones of people who misjudged them.'},
 snowvillage: {name:'Snow Village',       village:true,desc:'Sixty-one households under the frost line.'},
 xueying:     {name:'Xue Ying',           wild:true,   desc:'Thin roads, thinner law.'},
 ninefrost:   {name:'Nine Frost',         wild:true,   desc:'Where the cold comes from.'}
};
NC.TRAVEL = {
 'yangzhou-imperial':9,'yangzhou-duanren':12,'yangzhou-yunhai':4,'yangzhou-blackwind':3,
 'yangzhou-snowvillage':16,'yangzhou-xueying':14,'yangzhou-ninefrost':20,
 'imperial-duanren':15,'imperial-yunhai':10,'imperial-blackwind':11,'imperial-snowvillage':24,
 'yunhai-blackwind':2,'yunhai-zhangu':1,'snowvillage-ninefrost':5,'snowvillage-xueying':9,'xueying-ninefrost':8
};

/* =====================================================================
   TECHNIQUES — CANON tiers (wiki): Yellow < Profound < Earth < Heaven,
   each Lower / Middle / Upper; unsuited = under 25% power.
   fam 'any' = movement and cultivation methods (INTERP: universal).
   Canon names: Nine Heavy Waves (Lin), Purity Technique, Hurricane Blade,
   Fleeting Shadow, Eight Strikes of Desolation, Sword of Nirvana.
   ===================================================================== */
NC.GRADES = ['Yellow Lower','Yellow Middle','Yellow Upper','Profound Lower','Profound Middle','Profound Upper','Earth Lower'];
/* Manuals — each is its own thing (GDD Part X):
   energy  : the Dao energies this manual opens to you (the Dao is not a free menu)
   forms   : stages unlocked as mastery grows (waves, strikes, forms)
   fx      : the manual's unique power (see NC.TECH_FX)
   line/next: a lineage — master the earlier manual and the next one "syncs"
   cap     : realm past which a method or art weakens; you need a higher manual
   src     : canon (chapters / wiki) or mech                                   */
NC.TECHS = {
 // ---- canon ----
 nine_heavy_waves:{n:'Nine Heavy Waves',  g:1, fam:'body',  kind:'strike', pow:1.45,cost:26, forms:9, formName:'wave',   fx:'waves',     energy:['water'],        line:'waves', cap:2, canon:true,
   desc:'The Lin clan\'s fist art, also called Nine Heaven Waves. Usable for attack and defence. Each wave lands on top of the last.'},
 sword_unsheathing:{n:'Sword Unsheathing',g:1, fam:'sword', kind:'strike', pow:1.4, cost:24, forms:3, formName:'draw',   fx:'first_cut', energy:['sword'],        line:'sword', next:'cloud_sea_sword', cap:2, canon:true,
   desc:'A drawing cut. The first strike of a fight lands before the other side is ready.'},
 moonlight_feather:{n:'Moonlight Feather',g:2, fam:'any',   kind:'move',   pow:1.4,          forms:3, formName:'step',   fx:'feather',   energy:['wind'],         line:'move', next:'thunder_steps', cap:2, canon:true,
   desc:'An agility art light enough that flight becomes easy.'},
 roaring_thunder: {n:'Roaring Thunder',   g:2, fam:'thunder',kind:'strike',pow:1.7, cost:32, forms:3, formName:'roar',   fx:'shock',     energy:['thunder'],      line:'thunder', cap:3, canon:true,
   desc:'Thunder that arrives as sound. Canon: proof of a monstrous talent.'},
 shadow_sword:    {n:'Shadow Sword',      g:2, fam:'sword', kind:'strike', pow:1.6, cost:30, forms:4, formName:'shadow', fx:'feint',     energy:['sword','illusion'], line:'sword', cap:2, canon:true,
   desc:'A sword that is never quite where it appears.'},
 purity_technique:{n:'Purity Technique',  g:4, fam:'any',   kind:'move',   pow:1.5,          forms:5, formName:'cycle',  fx:'purity',    energy:['life'],         line:'purity', cap:4, canon:true,
   desc:'A Profound Middle agility skill. Absorbs heaven-and-earth energy to purify the body and give greater control over it.'},
 eight_desolation:{n:'Eight Strikes of Desolation',g:3, fam:'any', kind:'strike', pow:1.9, cost:40, forms:8, formName:'strike', fx:'desolation', energy:['earth','death'], line:'body', minRealm:2, cap:4, canon:true, pav:2, price:150,
   desc:'Bottom of the Profound tier, yet extremely powerful. The eighth strike takes a genius and a great deal of battle.'},
 nirvana_sword:   {n:'Sword of Nirvana',  g:4, fam:'sword', kind:'strike', pow:2.1, cost:44, forms:3, formName:'strike', fx:'nirvana',   energy:['sword','fire'], line:'sword', minRealm:2, cap:4, canon:true, pav:2, price:220,
   desc:'Profound tier. Master three strikes at full strength before you reach for anything higher.'},
 hurricane_blade: {n:'Hurricane Blade',   g:2, fam:'wind',  kind:'strike', pow:1.6, cost:30, forms:4, formName:'blade',  fx:'pierce',    energy:['wind'],         line:'wind', cap:2, canon:true, pav:1, price:40,
   desc:'Turns the air itself into blades. Cuts through guards.'},
 fleeting_shadow: {n:'Fleeting Shadow',   g:2, fam:'any',   kind:'move',   pow:1.45,         forms:3, formName:'step',   fx:'evade',     energy:['wind'],         line:'move', next:'thunder_steps', cap:2, canon:true, pav:1, price:35,
   desc:'Agility. Lin Feng used it at the eighth Qi layer.'},
 // ---- common Yellow manuals (MECH) ----
 low_river:       {n:'Low River Breathing',g:0, fam:'any',  kind:'method', pow:1.12,         forms:3, formName:'cycle',  fx:'steady',    energy:['water'],        line:'river', next:'sea_breath', cap:1, desc:'A slow, safe cultivation method. Failed breakthroughs scar you less.'},
 split_bamboo:    {n:'Split Bamboo Sword', g:0, fam:'sword', kind:'strike', pow:1.3, cost:22, forms:7, formName:'form', fx:'incomplete', energy:['sword'],        line:'sword', next:'sword_unsheathing', cap:1, desc:'Incomplete: only three of seven forms survive. Find the rest and it becomes something else.'},
 family_blade:    {n:'Six-Generation Blade',g:2,fam:'blade', kind:'strike', pow:1.55,cost:28, forms:1, formName:'form',   fx:'one_form',  energy:['blade'],        line:'blade', cap:3, desc:'One form, six generations deep. Never more than one movement — perfected.'},
 heron_steps:     {n:'Grey Heron Footwork',g:0, fam:'any',   kind:'move',   pow:1.2,          forms:3, formName:'step',   fx:'evade',     energy:['wind'],         line:'move', next:'fleeting_shadow', cap:1, desc:'Stepping out of the line of a blow.'},
 iron_root:       {n:'Iron Root Stance',   g:0, fam:'any',   kind:'guard',  pow:1.25,         forms:3, formName:'stance', fx:'root',      energy:['earth'],        line:'guard', next:'ebbing_guard', cap:1, desc:'Plant the feet; let it come.'},
 ash_blade:       {n:'Falling Ash Blade',  g:0, fam:'blade', kind:'strike', pow:1.3, cost:22, forms:3, formName:'cut',    fx:null,        energy:['blade'],        line:'blade', next:'tide_blade', cap:1, desc:'Third-rate, but complete.'},
 cinder_palm:     {n:'Cinder Palm',        g:0, fam:'fire',  kind:'strike', pow:1.3, cost:22, forms:3, formName:'palm',   fx:'burn',      energy:['fire'],         line:'fire', next:'burning_palm', cap:1, desc:'A common fire palm that leaves embers.'},
 frost_palm:      {n:'Frost Palm',         g:0, fam:'ice',   kind:'strike', pow:1.3, cost:22, forms:3, formName:'palm',   fx:'chill',     energy:['ice'],          line:'ice', next:'frost_lotus', cap:1, desc:'A common ice palm that slows.'},
 gale_palm:       {n:'Gale Palm',          g:0, fam:'wind',  kind:'strike', pow:1.3, cost:22, forms:3, formName:'palm',   fx:null,        energy:['wind'],         line:'wind', next:'hurricane_blade', cap:1, desc:'A common wind palm.'},
 hunter_spear:    {n:'Snow Hunter\'s Spear',g:0,fam:'spear', kind:'strike', pow:1.3, cost:22, forms:3, formName:'thrust', fx:'hunter',    energy:['arrow'],        line:'spear', next:'piercing_spear', cap:1, desc:'For things with claws. Stronger against beasts.'},
 stone_fist:      {n:'Stone Fist',         g:0, fam:'body',  kind:'strike', pow:1.25,cost:20, forms:3, formName:'fist',   fx:null,        energy:['earth'],        line:'body', next:'beast_fist', cap:1, desc:'Honest, and everywhere.'},
 long_arrow:      {n:'Long Draw',          g:0, fam:'bow',   kind:'strike', pow:1.3, cost:22, forms:3, formName:'draw',   fx:'first_cut', energy:['arrow'],        line:'bow', next:'falling_star', cap:1, desc:'Patience, then release.'},
 // ---- Yun Hai Star Pavilion, first floor (Yellow) ----
 cloud_sea_sword: {n:'Cloud-Sea Sword',    g:2, fam:'sword', kind:'strike', pow:1.6, cost:30, forms:5, formName:'form',   fx:'flow',      energy:['sword','water'],line:'sword', next:'nirvana_sword', cap:2, pav:1, price:40, desc:'Outer-sect sword art. Each form flows into the next.'},
 sea_breath:      {n:'Sea-Swallowing Breath',g:2,fam:'any',  kind:'method', pow:1.3,          forms:5, formName:'cycle',  fx:'sea',       energy:['water'],        line:'river', next:'deep_sea_method', cap:2, pav:1, price:45, desc:'Cultivation method. Draws Qi like a tide.'},
 ebbing_guard:    {n:'Ebbing Tide Guard',  g:1, fam:'any',   kind:'guard',  pow:1.45,         forms:4, formName:'stance', fx:'root',      energy:['water'],        line:'guard', cap:2, pav:1, price:30, desc:'Defensive art.'},
 tide_blade:      {n:'Tide-Breaking Blade',g:2, fam:'blade', kind:'strike', pow:1.6, cost:30, forms:4, formName:'cut',    fx:'heavyhand', energy:['blade','water'],line:'blade', cap:2, pav:1, price:40, desc:'Outer-sect blade art. Heavy blows hit harder.'},
 burning_palm:    {n:'Burning Cloud Palm', g:2, fam:'fire',  kind:'strike', pow:1.6, cost:30, forms:4, formName:'palm',   fx:'burn',      energy:['fire'],         line:'fire', cap:2, pav:1, price:40, desc:'Outer-sect fire art.'},
 frost_lotus:     {n:'Frost Lotus Palm',   g:2, fam:'ice',   kind:'strike', pow:1.6, cost:30, forms:4, formName:'petal',  fx:'chill',     energy:['ice'],          line:'ice', cap:2, pav:1, price:40, desc:'Outer-sect ice art.'},
 tide_palm:       {n:'Rising Tide Palm',   g:2, fam:'water', kind:'strike', pow:1.6, cost:30, forms:4, formName:'palm',   fx:'flow',      energy:['water'],        line:'water', cap:2, pav:1, price:40, desc:'Outer-sect water art.'},
 mountain_palm:   {n:'Mountain-Moving Palm',g:2,fam:'earth', kind:'strike', pow:1.6, cost:30, forms:4, formName:'palm',   fx:'heavyhand', energy:['earth'],        line:'earth', cap:2, pav:1, price:40, desc:'Outer-sect earth art.'},
 thunder_palm:    {n:'Thunderclap Palm',   g:2, fam:'thunder',kind:'strike',pow:1.6, cost:30, forms:4, formName:'clap',   fx:'shock',     energy:['thunder'],      line:'thunder', next:'roaring_thunder', cap:2, pav:1, price:40, desc:'Outer-sect thunder art.'},
 piercing_spear:  {n:'Cloud-Piercing Spear',g:2,fam:'spear', kind:'strike', pow:1.6, cost:30, forms:4, formName:'thrust', fx:'pierce',    energy:['arrow','sword'],line:'spear', cap:2, pav:1, price:40, desc:'Outer-sect spear art.'},
 falling_star:    {n:'Falling Star Arrow', g:2, fam:'bow',   kind:'strike', pow:1.6, cost:30, forms:4, formName:'arrow',  fx:'first_cut', energy:['arrow'],        line:'bow', cap:2, pav:1, price:40, desc:'Outer-sect archery.'},
 beast_fist:      {n:'Hundred Beasts Fist',g:2, fam:'body',  kind:'strike', pow:1.55,cost:28, forms:5, formName:'beast',  fx:'hunter',    energy:['earth'],        line:'body', next:'eight_desolation', cap:2, pav:1, price:40, desc:'For beast and body spirits.'},
 echo_strike:     {n:'Echoing Strike',     g:2, fam:'sound', kind:'strike', pow:1.6, cost:30, forms:4, formName:'echo',   fx:'shock',     energy:['sound_wave'],   line:'sound', cap:3, pav:1, price:45, desc:'For sound spirits.'},
 // ---- second floor (Profound) ----
 thunder_steps:   {n:'Thunder Steps',      g:3, fam:'any',   kind:'move',   pow:1.65,         forms:4, formName:'step',   fx:'evade',     energy:['thunder'],      line:'move', minRealm:2, cap:4, pav:2, price:120, desc:'Profound agility.'},
 deep_sea_method: {n:'Deep Sea Method',    g:3, fam:'any',   kind:'method', pow:1.5,          forms:5, formName:'cycle',  fx:'sea',       energy:['water'],        line:'river', minRealm:2, cap:4, pav:2, price:180, desc:'Profound cultivation method.'}
};
/* unique powers (MECH) */
NC.TECH_FX = {
 waves:'Each use in a row stacks another wave on the last.', first_cut:'Your first technique of a fight hits much harder.', feather:'Fleeing and evading come far easier.',
 shock:'May stun: the foe loses its next action.', feint:'Sometimes the foe reads you wrong — and guards the wrong way.', purity:'Breakthrough backlash halved; wounds heal faster.',
 desolation:'Strikes build in a chain; the eighth is devastating — if you have mastered it.', nirvana:'The third strike in a row lands with enormous force.',
 pierce:'Cuts through guards.', evade:'Better evasion.', steady:'Failed breakthroughs scar you less.', incomplete:'Only three forms exist. Find the missing ones.',
 one_form:'A single perfected form: mastery counts double.', root:'A stronger guard.', burn:'Leaves burning damage.', chill:'May slow: the foe loses its next action.',
 hunter:'Stronger against ferocious beasts.', flow:'Each form flows into the next: consecutive uses grow stronger.', sea:'Cultivates faster in the sect and near water.', heavyhand:'Your heavy blows hit harder.'
};
NC.MARKET_TECHS = ['stone_fist','ash_blade','cinder_palm','frost_palm','gale_palm','heron_steps','iron_root','long_arrow','hunter_spear','low_river'];
/* found, taught or gifted only (luck): */
NC.RARE_TECHS = ['sword_unsheathing','moonlight_feather','roaring_thunder','shadow_sword','purity_technique'];

/* ---------- items (silver coins are CANON currency) ---------- */
NC.ITEMS = {
 qi_pill:   {n:'Qi-gathering pill',  price:38},
 mend_salve:{n:'Bone-mending salve', price:30},
 break_pill:{n:'Breakthrough pill',  price:150},
 blood_pill:{n:'Blood-refining pill',price:420},
 comp_tablet:{n:'Comprehension tablet',price:600},   // CANON concept (wiki): treasures such as abstruse crystals and tablets aid comprehension   // MECH; canon: blood strength can be changed after birth
 beast_core:{n:'Beast material',     price:0}
};

/* ---------- sect (CANON wiki: Yun Hai disciples are ordinary, elite and core,
   with ranked outer and inner disciples; Star Pavilion. Contribution MECH) ---------- */
NC.SECT_RANKS = {
 outer:{n:'Outer disciple', next:'inner', req:{realm:1, layer:9, contrib:40}},
 inner:{n:'Inner disciple', next:'elite', req:{realm:2, layer:2, contrib:120}},
 elite:{n:'Elite disciple', next:'core',  req:{realm:2, layer:5, contrib:200, rank:40}},
 core: {n:'Core disciple',  next:null}
};
NC.MISSIONS = [
 {id:'herbs',   n:'Gather herbs on the lower slopes', months:1, contrib:[4,8],  risk:0.05},
 {id:'escort',  n:'Escort a sect caravan to Yangzhou', months:1, contrib:[6,12], risk:0.15},
 {id:'beasts',  n:'Cull ferocious beasts near the outer wall', months:1, contrib:[10,18], risk:0.35, fight:true},
 {id:'bandits', n:'Clear thieves from the Xue Ying road', months:2, contrib:[18,30], risk:0.5, fight:true, minRealm:1, minLayer:6}
];

/* ---------- rumours (MECH prose on CANON facts) ---------- */
NC.RUMORS = [
 'The Yun Hai Sect nearly fell once, centuries ago, to a flood of Xuan-level ferocious beasts. Old disciples still talk about it.',
 'Two minor clans in Yangzhou City came to blows over a herb terrace. Four dead, none of them important.',
 'Somebody in the Imperial City reached the ninth Qi layer at fifteen. The name is repeated at every table.',
 'Hunters on Black Wind Mountain report a Ling-level beast moving lower than it should.',
 'The Holy Courtyard of Xue Yue has made its yearly selection.',
 'A Hao Yue core disciple flew over Yangzhou on his roc spirit. Children talked about nothing else for a week.',
 'A Na Lan heir won a bout with a single Divine Punch. The story improves every time it is told.',
 'A Duan cousin\'s blood spirit was judged too weak at the family inspection. The family has not been seen at court since.',
 'The Yu clan bought a whole street in the Imperial City. Nobody asked what for.',
 'Frost came early to Nine Frost. Villages on the slopes are moving down.',
 'An ancient site is rumoured past Xue Ying. The rumour is almost certainly false. Forty people have gone anyway.',
 'A commoner boy in the eastern quarter showed a Superior spirit at the stone. Two clans were at his door by evening.',
 'Someone died in the Life or Death Arena at Yun Hai. The sect calls it a fair death.',
 'Yun Hai\'s inner ranking changed at the top. People who were not there describe the fight in detail.',
 'A cultivator in Duan Ren City is said to have borrowed the force of fire at the ninth Qi layer.',
 'The Celestial Academy, they say, takes from the whole country and takes very few.'
];

/* ---------- deeds ---------- */
NC.DEEDS = {
 rare_spirit:'Showed a spirit of Rare quality or above', crippled:'Showed a crippled spirit', blood_spirit:'Inherited a blood spirit',
 twin:'Awakened twin spirits', physique:'Discovered a special physique', king_body:'Discovered a King body', adopted:'Learned the truth of your birth',
 ling_before_20:'Reached the Ling Qi layer before twenty', ling:'Reached the Ling Qi layer', xuan:'Reached the Xuan Qi layer', tian:'Reached the Tian Qi layer',
 yunhai:'Entered the Yun Hai Sect', inner:'Became an inner disciple', elite:'Became an elite disciple', core:'Became a core disciple',
 ranked:'Entered the Yun Hai ranking', ling_beast:'Killed a Ling-level ferocious beast', arena_win:'Walked out of the Life or Death Arena',
 meeting_win:'Won the clan annual meeting', force:'Borrowed a force', intent:'Comprehended a Martial Intent', three_energies:'Held three energies — very talented',
 four_energies:'Held four energies — a genius', old_age:'Died of old age', never_broke:'Never broke through the first layer',
 celestial:'Was invited to the Celestial Academy', rich:'Held a thousand silver coins at once', avenged:'Settled an old grudge', kept_promise:'Kept a dying stranger\'s promise'
};

/* =====================================================================
   v4 — THE LIVING WORLD  (canon from chapters 99–500 unless marked)
   ===================================================================== */
Object.assign(NC.PLACES, {
 border:      {name:'Duan Ren Border',       wild:true, desc:'The frontier with Mo Yue Country, which has no sects and is united — and stronger for it. Few who go there come back.'},
 haoyue:      {name:'Hao Yue Sect',          sect:true, gated:true, desc:'Now the strongest sect in Xue Yue, and it knows it.'},
 wanshou:     {name:'Wan Shou Sect',         sect:true, gated:true, desc:'Every disciple carries a beast spirit. They tame what others kill.'},
 icesnow:     {name:'Ice and Snow Mountain Village', sect:true, gated:true, desc:'Every disciple carries an ice or snow spirit.'},
 luoxia:      {name:'Luo Xia Sect',          sect:true, gated:true, desc:'One of the eight great powers of Xue Yue.'},
 celriver:    {name:'Celestial River',       city:true, desc:'A river town of geniuses, blades for sale and the Dream Pavilion.'},
 ninedragon:  {name:'Nine Dragon Mountain Chain', wild:true, desc:'Ancient ferocious beasts, Mount Sword, and veins of the earth.'}
});
Object.assign(NC.TRAVEL, {'imperial-border':14,'duanren-border':5,'yangzhou-border':17,'imperial-haoyue':8,'yangzhou-haoyue':6,
 'imperial-wanshou':12,'yangzhou-wanshou':10,'snowvillage-icesnow':6,'imperial-icesnow':20,'imperial-luoxia':9,'yangzhou-luoxia':11,
 'imperial-celriver':7,'yangzhou-celriver':10,'imperial-ninedragon':16,'yangzhou-ninedragon':13,'celriver-ninedragon':8});
NC.PLACES.zhangu.gatedSect = 'yunhai';
/* sects — CANON names; the Yun Hai details apply to all for play (MECH) */
NC.SECTS = {
 yunhai: {n:'Yun Hai Sect',  place:'yunhai',  bar:92,  req:null,                 d:'The sect of the Yun Hai mountains. Its outer gate takes few.'},
 haoyue: {n:'Hao Yue Sect',  place:'haoyue',  bar:110, req:null,                 d:'The strongest sect in Xue Yue. Harder to enter than any other.'},
 wanshou:{n:'Wan Shou Sect', place:'wanshou', bar:85,  req:s => s.k === 'Beast' || s.id === 'celestial_fang', d:'Beast spirits only.'},
 icesnow:{n:'Ice and Snow Mountain Village', place:'icesnow', bar:85, req:s => ['ice','water'].includes(s.id), d:'Ice and snow spirits only.'},
 luoxia: {n:'Luo Xia Sect',  place:'luoxia',  bar:95,  req:null,                 d:'One of the eight great powers.'}
};
/* new canon manuals */
Object.assign(NC.TECHS, {
 surplus_souls:   {n:'Surplus Souls',          g:4, fam:'any',  kind:'soul',   pow:1.0, forms:9, formName:'soul', fx:'souls', energy:[], line:'soul', canon:true,
   desc:'Canon: break the soul into many small surplus souls to train it. A strong enough soul is a life-saving ability.'},
 new_body:        {n:'New Body Reincarnation', g:3, fam:'any',  kind:'soul',   pow:1.0, forms:1, formName:'rite', fx:'reincarnate', energy:['demonic'], line:'demon', canon:true, demonic:true,
   desc:'Canon: "just a lower demonic skill… it relies on the strength of the soul." When the body dies, the soul takes a new one.'},
 deadly_lotus:    {n:'Deadly Black Lotus',     g:4, fam:'fire', kind:'strike', pow:2.0, cost:42, forms:9, formName:'lotus', fx:'burn', energy:['fire','death'], line:'lotus', minRealm:2, cap:4, canon:true,
   desc:'Black flames heavy with a sinister deadly Qi. Canon: Hei Mo\'s art, split into nine small lotuses.'},
 flood_dragon_fist:{n:'Flood Dragon Warp Fist',g:4, fam:'body', kind:'strike', pow:2.0, cost:40, forms:5, formName:'coil', fx:'waves', energy:['water','earth'], line:'body', minRealm:2, cap:4, canon:true,
   desc:'A Profound fist art of coiling force.'},
 sun_sword:       {n:'Sword of the Rising Sun',g:4, fam:'sword',kind:'strike', pow:2.05,cost:44, forms:3, formName:'sun', fx:'nirvana', energy:['sword','fire'], line:'sword', minRealm:2, cap:4, canon:true,
   desc:'Canon: a sword art created by Lin Feng himself — here, a lost copy of its idea, not the original.'}
});
NC.TECH_FX.souls = 'Trains the soul. A strong soul resists illusions and assassins, and can outlive the body.';
NC.TECH_FX.reincarnate = 'If you die with a strong enough soul, it seizes a new body. The price is your conscience.';
/* items */
Object.assign(NC.ITEMS, {
 life_jade:  {n:'Life-preserving jade', price:0, d:'Shatters in place of your death, once. (MECH — genre staple, not named in canon)'},
 antidote:   {n:'Antidote pill',        price:120},
 marrow_pill:{n:'Marrow-reforging pill',price:0, d:'Canon: "only monstrously powerful pills" can save the dying or rebuild the broken. Rebuilds a shattered dantian.'},
 xuan_pill:  {n:'Xuan Qi layer pill',   price:0, d:'Canon: pills prized at the Xuan Qi layer.'}
});
/* auction square — CANON: purity stones buy weapons, slaves, skills and techniques */
NC.AUCTION = [
 {id:'life_jade',  n:'Life-preserving jade', cost:30, d:'Shatters in place of your death, once.'},
 {id:'marrow_pill',n:'Marrow-reforging pill',cost:45, d:'Rebuilds a shattered dantian.'},
 {id:'antidote',   n:'Antidote pill',         cost:4,  d:'Cures most poisons.'},
 {id:'xuan_pill',  n:'Xuan Qi layer pill',    cost:12, d:'A month of cultivation in one swallow, at the Ling Qi layer and above.'},
 {id:'comp_tablet',n:'Comprehension tablet',  cost:10, d:'Deepens your Dao.'},
 {id:'break_pill', n:'Breakthrough pill',     cost:5,  d:'Steadies a breakthrough.'},
 {id:'tech:surplus_souls', n:'Manual: Surplus Souls', cost:40, d:'Soul cultivation.'},
 {id:'tech:flood_dragon_fist', n:'Manual: Flood Dragon Warp Fist', cost:28, d:'Profound fist art.'},
 {id:'tech:deadly_lotus', n:'Manual: Deadly Black Lotus', cost:32, d:'Profound fire-and-death art.'}
];
/* titles by deed and alignment (MECH) */
NC.KARMA_WORDS = k => k >= 60 ? 'saintly' : k >= 30 ? 'righteous' : k >= 10 ? 'decent' : k > -10 ? 'unremarkable' : k > -30 ? 'ruthless' : k > -60 ? 'cruel' : 'demonic';
NC.DEEDS = Object.assign(NC.DEEDS, {
 first_kill:'Took a life', butcher:'Killed more than twenty people', merciful:'Spared ten defeated enemies', crippler:'Crippled someone\'s cultivation',
 crippled_self:'Had your cultivation crippled', rebuilt:'Rebuilt a shattered dantian', survived_poison:'Survived poison', survived_assassin:'Survived an assassin',
 slave:'Was made a slave', freed:'Won your freedom', inheritance:'Claimed an inheritance', saved_by_jade:'Was saved by a life-preserving jade',
 reincarnated:'Reincarnated', academy:'Entered the Celestial Academy', courtyard:'Entered the Holy Courtyard', officer:'Became an officer at the border',
 marquis:'Was made a marquis with a fief', death_game:'Survived the Death Game', high_official:'Became one of the eight high officials of Xue Yue',
 yunhai_fall:'Lived through the fall of Yun Hai', betrayer:'Betrayed your sect', wanted:'Had a price on your head'
});
NC.RUMORS.push(
 'Mo Yue riders were seen on this side of the Duan Ren Border. The Chi Xie cavalry rode out at dawn.',
 'The Holy Courtyard of Xue Yue is recruiting the country\'s young talents. The sects are not pleased.',
 'A disciple of the Celestial Academy\'s third category was seen in the city. Someone important died that night.',
 'The Prisoner Arena paid out three hundred purity stones last night. The loser did not need his share.',
 'The eight high officials of Xue Yue have a new eighth. The old eighth is not speaking to anyone.',
 'At the Auction Square, a daemonic fire lion sold for more purity stones than a small clan owns.',
 'A cultivator in Celestial River had his cultivation crippled in a duel over a blade. He is begging at the Dream Pavilion now.'
);
