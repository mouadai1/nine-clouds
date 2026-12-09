/* =====================================================================
   Nine Clouds World — story.js  (v7: voice, checks, traits, arcs)
   Inspired by what Path of Martial Arts (IF) does best:
   - visible stat checks, so you know what a choice asks of you;
   - a voice (proud, humble, warm, cold) that shapes who you are and
     which words become available later;
   - legendary traits earned by how you live, with real effects;
   - authored characters with multi-part arcs whose later chapters
     remember what you chose in the earlier ones;
   - difficulty modes, and a world that reacts to your strength.
   ===================================================================== */
'use strict';
(function(){
const P = t => ['p', t], SAID = t => ['said', t], SYS = (t, c) => ['sys', t, c || ''];
const pron = (n, cap) => { const w = n.male ? 'he' : 'she'; return cap ? w[0].toUpperCase()+w.slice(1) : w; };
const obj = n => n.male ? 'him' : 'her', his = n => n.male ? 'his' : 'her';
const cont = () => ({t:'Continue', fn:()=>{ NC.cur.roll = 0; NC.proceed(); }});

/* ---------------- stat checks ---------------- */
NC.ATTR_N = {str:'Strength', spd:'Speed', end:'Endurance', con:'Constitution', per:'Perception', res:'Resilience', comp:'Comprehension', ctl:'Control'};
NC.checkVal = (st, a) => (st.attrs[a] || 10) + (['str','spd','end','con'].includes(a) ? Math.max(0, st.realm - 1) * 1.5 : 0) + (a === 'res' || a === 'per' ? (st.soul||0)/25 : 0);
NC.checkOdds = (st, a, dc) => NC.clamp((NC.checkVal(st, a) - dc + 7) / 14, 0.05, 0.95);
NC.check = function(st, a, dc){ const ok = NC.rnd() < NC.checkOdds(st, a, dc); if(ok){ st.checksWon = (st.checksWon||0) + 1; if(NC.chance(0.15)) st.attrs[a]++; } return ok; };
NC.diffMul = st => ({story:0.6, mortal:1, heaven:1.4})[st.diff || 'mortal'];

/* ---------------- voice ---------------- */
NC.voice = function(st, v){
  st.temper = st.temper || {pride:0, warmth:0};
  const T = st.temper, d = 7;
  if(v === 'proud') T.pride = Math.min(100, T.pride + d);
  if(v === 'humble') T.pride = Math.max(-100, T.pride - d);
  if(v === 'warm') T.warmth = Math.min(100, T.warmth + d);
  if(v === 'cold') T.warmth = Math.max(-100, T.warmth - d);
};
NC.voiceWords = st => { const T = st.temper || {pride:0, warmth:0};
  const p = T.pride >= 40 ? 'proud' : T.pride <= -40 ? 'humble' : 'measured', w = T.warmth >= 40 ? 'warm' : T.warmth <= -40 ? 'cold' : 'guarded';
  return p + ' and ' + w; };
NC.needMet = (st, need) => { if(!need) return true; const T = st.temper || {pride:0, warmth:0};
  return (need.pride === undefined || (need.pride >= 0 ? T.pride >= need.pride : T.pride <= need.pride)) && (need.warmth === undefined || (need.warmth >= 0 ? T.warmth >= need.warmth : T.warmth <= need.warmth)); };
NC.needText = need => [need.pride !== undefined ? (need.pride >= 0 ? 'Proud ' + need.pride : 'Humble ' + (-need.pride)) : null, need.warmth !== undefined ? (need.warmth >= 0 ? 'Warm ' + need.warmth : 'Cold ' + (-need.warmth)) : null].filter(Boolean).join(' · ');

/* ---------------- legendary traits ---------------- */
NC.TRAITS = {
  paragon:   {n:'Paragon of Virtue', d:'You have spared and saved until it became who you are. The righteous treat you as one of their own.', how:'Alignment 70+, ten lives spared', bonus:{res:2, comp:1}, test:st => st.karma >= 70 && st.spared >= 10},
  demon:     {n:'Demonic Overlord', d:'Killing intent hangs on you like a smell. Lesser enemies yield before the fight begins.', how:'Alignment −70 or lower, fifteen lives taken', bonus:{str:2, res:2}, test:st => st.karma <= -70 && st.kills >= 15},
  unbroken:  {n:'Unbroken', d:'You were broken once and built yourself back. Nothing breaks the same way twice.', how:'Rebuild a crippled dantian, or win your freedom from slavery', bonus:{res:3, end:1}, test:st => st.deeds.includes('rebuilt') || st.deeds.includes('freed')},
  bloodforged:{n:'Blood-Forged', d:'You have walked out of enough killing grounds that you wake before the knife moves.', how:'Ten lives taken, and survive an assassin or the Death Game', bonus:{per:3}, test:st => st.kills >= 10 && (st.deeds.includes('survived_assassin') || st.deeds.includes('death_game'))},
  tongue:    {n:'Silver Tongue', d:'People find themselves agreeing with you before they notice.', how:'A warm voice and twelve checks passed', bonus:{comp:2}, test:st => (st.temper||{}).warmth >= 40 && (st.checksWon||0) >= 12},
  overbearing:{n:'Overbearing', d:'You expect the world to step aside. Often, it does.', how:'A proud voice', bonus:{str:1, res:1}, test:st => (st.temper||{}).pride >= 60},
  stillwater:{n:'Still Water', d:'Humility has made you very hard to provoke and very easy to underestimate.', how:'A humble voice', bonus:{ctl:2, per:1}, test:st => (st.temper||{}).pride <= -50},
  prodigy:   {n:'Prodigy of a Generation', d:'Your generation measures itself against you, and loses.', how:'Be a monster of your generation before 26', bonus:{comp:2}, test:st => st.age <= 25 && NC.genStanding && NC.genStanding(st).d >= 6},
  wanderer:  {n:'Wanderer', d:'Roads are a kind of home to you now.', how:'See eight places', bonus:{spd:2}, test:st => (st.visited||[]).length >= 8},
  beloved:   {n:'Beloved', d:'Enough people would die for you that it has changed how you walk.', how:'Three bonds of 80 or more', bonus:{res:2}, test:st => NC.friends && NC.friends(st, 80).length >= 3}
};
NC.traitCheck = function(st){
  st.traits = st.traits || [];
  for(const id in NC.TRAITS){
    if(st.traits.includes(id)) continue;
    let ok = false; try { ok = NC.TRAITS[id].test(st); } catch(e){}
    if(ok){ st.traits.push(id); const b = NC.TRAITS[id].bonus; for(const a in b) st.attrs[a] += b[a]; st.queue.push({at:NC.mIdx(st), ev:'trait_gain', id}); }
  }
};
NC.SC.trait_gain = (st, d) => { const T = NC.TRAITS[d.id];
  return {title:T.n, kind:'ceremony', body:[P('Somewhere along the way, without deciding to, you became something.'), SYS('<b>Trait gained: ' + T.n + '.</b> ' + T.d + ' (' + Object.keys(T.bonus).map(a => NC.ATTR_N[a] + ' +' + T.bonus[a]).join(', ') + ')', 'boon')],
   choices:[cont()]}; };

/* ---------------- monthly: traits, arcs, places ---------------- */
const _month = NC.worldMonth;
NC.worldMonth = function(st){ _month(st); if(st.dead) return; NC.traitCheck(st); };
const _travel = NC.act.travel;
NC.act.travel = function(st, dest){ st.visited = st.visited || [st.birth]; if(!st.visited.includes(dest)) st.visited.push(dest); return _travel(st, dest); };

/* ---------------- difficulty ---------------- */
const _threat = NC.threatCheck;
NC.threatCheck = function(st){ if(st.diff === 'story' && NC.chance(0.5)) return null; const t = _threat(st); if(!t && st.diff === 'heaven' && NC.chance(0.15)) return _threat(st); return t; };
const _bc = NC.breakChance;
NC.breakChance = function(st){ const c = _bc(st); return st.diff === 'story' ? Math.min(0.97, c * 1.3) : st.diff === 'heaven' ? c * 0.8 : c; };
const _sf = NC.startFight;
NC.startFight = function(st, foe, ctx){ _sf(st, foe, ctx); if(st.fight){ const m = st.diff === 'story' ? 0.88 : st.diff === 'heaven' ? 1.12 : 1; st.fight.foe.power *= m; } };
NC.DIFFS = [
  {id:'story', n:'Story', d:'For the tale. Fewer ambushes, kinder walls, softer enemies, and a life-preserving jade to start with.'},
  {id:'mortal', n:'Mortal', d:'The world as it is. Balanced around the novel.'},
  {id:'heaven', n:'Heaven-Defying', d:'Enemies hit harder and come more often. Breakthroughs are crueller. Lives here are short and famous.'}
];

/* ---------------- the world reacts to your strength ---------------- */
const _rep = NC.reputationLine;
NC.reputationLine = function(st){
  const base = _rep(st); if(base) return base;
  const g = NC.genStanding ? NC.genStanding(st) : null; if(!g) return null;
  if(g.d >= 6) return 'People your age go quiet when you walk past. Older people start calculating.';
  if(g.d >= 2.5) return 'You are ahead of your generation, and your generation has noticed.';
  if(g.d <= -6) return 'Children younger than you cultivate further than you have. Nobody says it. Everyone knows.';
  return null;
};

/* =====================================================================
   ARCS — three people whose stories run alongside yours
   ===================================================================== */
NC.arc = (st, k) => { st.arcs = st.arcs || {}; return st.arcs[k] = st.arcs[k] || {stage:0, at:-99, f:{}}; };
const due = (st, k, stage, gap) => { const A = NC.arc(st, k); return A.stage === stage && NC.mIdx(st) - A.at >= (gap||0); };
const adv = (st, k, f) => { const A = NC.arc(st, k); A.stage++; A.at = NC.mIdx(st); if(f) Object.assign(A.f, f); };
const npcOf = (st, k) => { const A = NC.arc(st, k); return A.id ? NC.person(st, A.id) : null; };

/* ---- The Rival: Xu ---- */
NC.SC.arc_rival_1 = st => {
  const A = NC.arc(st, 'rival'); const n = NC.addPerson(st, NC.makeNpc(st, {sur:'Xu', tag:'rival', realm:Math.max(1, st.realm), layer:Math.min(9, (st.layer||1) + 2), talent:3, age:st.age + 1})); A.id = n.id;
  return {title:'Xu ' + n.name.split(' ')[1], kind:'story', body:[P('A young noble in white has stopped in the middle of the street because a servant boy spilled water on ' + his(n) + ' boots. ' + n.name + ' is the kind of genius people talk about in the same breath as the weather.'),
    P('The boy is on his knees. ' + n.name + ' raises a hand to strike him, sees you watching, and smiles.'), SAID('"Something to say?"')],
   choices:[
    {t:'"Pick on someone who can hit back."', voice:'proud', risk:true, fn:()=>{ adv(st, 'rival', {r1:'challenged'}); NC.fight(st, NC.human(st, {name:n.name, male:n.male, realm:n.realm, layer:n.layer, lethal:false, npcId:n.id}), {type:'arc_rival_1', mercy:false}); }},
    {t:'Shame ' + obj(n) + ' in front of the crowd', voice:'warm', check:{a:'comp', dc:13}, fn:()=>{ const ok = NC.check(st, 'comp', 13); adv(st, 'rival', {r1: ok ? 'shamed' : 'failed'}); n.hostility = ok ? 55 : 25; st.rep += ok ? 2 : 0; st.roll = 0;
      NC.show(n.name, ok ? [P('You say it so the whole street can hear: a genius who beats servants. The crowd laughs. The boy runs. ' + n.name + ' goes very white.'), SYS(n.name + ' will remember your face.','warn')] : [P('You try. It comes out clumsy. ' + n.name + ' laughs at you instead, strikes the boy anyway, and walks on.'), SYS('You failed the check.','warn')]); }},
    {t:'Lower your eyes and walk on', voice:'humble', fn:()=>{ adv(st, 'rival', {r1:'bowed'}); n.hostility = 5; NC.karma(st, -2); st.roll = 0; NC.show('Walked On', [P('You walk on. Behind you, the sound of a slap. ' + n.name + ' does not even look at you; you were never worth it.')]); }}]};
};
NC.AFTER.arc_rival_1 = function(st, res){ st.roll = 0; const n = npcOf(st, 'rival');
  if(res.outcome === 'win'){ n.hostility = 70; st.rep += 3; n.layer = Math.min(9, n.layer + 1); return NC.show('Beaten', [P('Nobody has ever knocked ' + n.name + ' down in public. The crowd does not know whether to cheer. The servant boy does.'), SYS(n.name + ' will train like a madman now, for one reason: you.','warn')]); }
  n.hostility = 35; return NC.show('Humbled', [P(n.name + ' puts you in the dirt without effort and steps over you. "Know your place," ' + pron(n) + ' says.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
NC.SC.arc_rival_2 = st => { const n = npcOf(st, 'rival'), A = NC.arc(st, 'rival');
  n.realm = Math.max(n.realm, st.realm); n.layer = Math.min(9, Math.max(n.layer, st.layer + (A.f.r1 === 'challenged' ? 2 : 1)));
  const open = {challenged:'"I have thought about you every day," ' + n.name + ' says.', shamed:'"You made me a joke in front of a city," ' + n.name + ' says. "Now let them watch this."', failed:'"The clumsy one," ' + n.name + ' says, amused. "Let\'s see if your hands are better than your mouth."', bowed:'"I know you," ' + n.name + ' says slowly. "You are the one who looked away."'}[A.f.r1];
  return {title:'The Tournament', kind:'story', body:[P('The bracket for the young talents\' tournament goes up on a wall, and your name is beside one you know.'), SAID(open)],
   choices:[{t:'Fight', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:n.name, male:n.male, realm:n.realm, layer:n.layer, lethal:false, mult:1.05, npcId:n.id, style:{press:4,gather:3,guard:2}}), {type:'arc_rival_2', mercy:false})},
            {t:'Withdraw from the tournament', voice:'humble', fn:()=>{ adv(st, 'rival', {r2:'withdrew'}); st.rep = Math.max(0, st.rep - 3); st.roll = 0; NC.show('Withdrawn', [P('You withdraw. ' + n.name + ' wins the tournament and makes sure to mention, in the speech, that you were afraid.'), SYS('Renown falls.','warn')]); }}]};
};
NC.AFTER.arc_rival_2 = function(st, res){ st.roll = 0; const n = npcOf(st, 'rival'), A = NC.arc(st, 'rival');
  if(res.outcome === 'win'){ st.rep += 4; adv(st, 'rival', {r2:'won'});
    return NC.go('arc_rival_2b'); }
  adv(st, 'rival', {r2:'lost'}); n.hostility = Math.max(0, n.hostility - 20); st.combatExp++;
  return NC.show('Defeat', [P('You lose. It is close enough that ' + n.name + ' does not gloat.' + (A.f.r1 === 'bowed' ? ' "Better than I thought," ' + pron(n) + ' admits.' : '')), SYS('Renown holds. ' + n.name + ' respects you a little more.')]); };
NC.SC.arc_rival_2b = st => { const n = npcOf(st, 'rival');
  return {title:'Victory', body:[P(n.name + ' is on one knee on the stage, breathing hard, and for the first time in ' + his(n) + ' life looking up at someone.')],
   choices:[
    {t:'Offer ' + obj(n) + ' your hand', voice:'warm', fn:()=>{ NC.arc(st,'rival').f.hand = true; n.hostility = 10; n.bond = 35; st.roll = 0; NC.show('A Hand', [P(n.name + ' stares at your hand. Takes it. Something changes that neither of you will talk about.'), SYS(n.name + '\'s hatred cools into rivalry.','boon')]); }},
    {t:'"Remember this."', voice:'proud', fn:()=>{ n.hostility = 85; st.rep += 2; st.roll = 0; NC.show('Remember', [P('You say it so the stands can hear. ' + n.name + ' will remember. ' + pron(n,true) + ' will remember for the rest of ' + his(n) + ' life.'), SYS('Renown rises. So does a hatred.','warn')]); }},
    {t:'Walk away without a word', voice:'cold', fn:()=>{ n.hostility = 50; st.roll = 0; NC.proceed(); }}]};
};
NC.SC.arc_rival_3 = st => { const n = npcOf(st, 'rival'), A = NC.arc(st, 'rival');
  const why = A.f.hand ? 'because you were the only one who ever offered ' + obj(n) + ' a hand' : n.hostility >= 60 ? 'because, ' + pron(n) + ' says through blood, you are the only one ' + pron(n) + ' is sure will not sell ' + obj(n) + ' — you would rather kill ' + obj(n) + ' yourself' : 'because there was nowhere else';
  return {title:'Hunted', kind:'story', body:[P('Your door, after midnight. ' + n.name + ' falls through it, cut in four places. The Xu clan has been betrayed from inside; ' + his(n) + ' father is dead; ' + pron(n) + ' is next. ' + pron(n,true) + ' came to you ' + why + '.'), P('Outside, torches.')],
   choices:[
    {t:'Hide ' + obj(n) + ' and fight the hunters', voice:'warm', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the leader of the hunters', realm:Math.max(st.realm,2), layer:Math.min(9, st.layer + 2), lethal:true, mult:1.05, killText:'Killed protecting ' + n.name + ' from the hunters.'}), {type:'arc_rival_3', mercy:false})},
    {t:'Talk the hunters away from your door', check:{a:'comp', dc:16}, risk:true, hint:'If they see through you, they fight', fn:()=>{ if(NC.check(st, 'comp', 16)) NC.AFTER.arc_rival_3(st, {outcome:'win', talked:true}); else NC.fight(st, NC.human(st, {name:'the leader of the hunters', realm:Math.max(st.realm,2), layer:Math.min(9, st.layer + 2), lethal:true, killText:'Killed when the hunters saw through your lie.'}), {type:'arc_rival_3', mercy:false}); }},
    {t:'Hand ' + obj(n) + ' over', voice:'cold', fn:()=>{ adv(st, 'rival', {r3:'betrayed'}); st.silver += 300; NC.karma(st, -18); st.roll = 0; const lives = NC.chance(0.4);
      if(lives){ n.hostility = 100; n.bond = 0; NC.remember(n, 'you sold ' + obj(n) + ' to the hunters'); } else { n.alive = false; }
      NC.show('Sold', [P('You open the door. They take ' + obj(n) + '. They pay you, which is the worst part.'), SYS(lives ? 'Weeks later, a rumour: ' + n.name + ' escaped. You know who ' + pron(n) + ' will come for.' : n.name + ' dies in a cell. +300 silver.', 'warn')]); }},
    {t:'Finish ' + obj(n) + ' yourself', voice:'cold', need:{warmth:-30}, risk:true, fn:()=>{ adv(st, 'rival', {r3:'killed'}); n.alive = false; st.kills++; NC.karma(st, -20); NC.infamy(st, 3); NC.crime(st); st.roll = 0;
      NC.show('Mercy, of a Kind', [P('You do it quickly. It is the only kindness you can afford, and you are not sure it was a kindness.'), SYS('Your rival is dead by your hand.','warn')]); }}]};
};
NC.AFTER.arc_rival_3 = function(st, res){ st.roll = 0; const n = npcOf(st, 'rival');
  if(res.outcome === 'win'){ adv(st, 'rival', {r3:'saved'}); n.hostility = 0; n.bond = 85; NC.karma(st, 10); NC.remember(n, 'you hid ' + obj(n) + ' when the whole world wanted ' + obj(n) + ' dead');
    return NC.show('Saved', [P(res.talked ? 'You lie to the hunters with a straight face and a full purse. They go.' : 'The hunters do not come back up your street.'), P('In the morning ' + n.name + ' is gone. On the table: ' + his(n) + ' family\'s jade token, and three words. "I owe you."'), SYS(n.name + ' will repay this.','boon')]); }
  adv(st, 'rival', {r3:'failed'}); n.alive = NC.chance(0.4); if(!n.alive) NC.note(st, n.name + ' was taken by the hunters.');
  return NC.show('Failed', [P('They take ' + obj(n) + ' from you. You could not stop them.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
NC.SC.arc_rival_4 = st => { const n = npcOf(st, 'rival'), A = NC.arc(st, 'rival');
  if(A.f.r3 === 'saved'){ adv(st, 'rival'); n.realm = Math.max(n.realm, st.realm); n.layer = Math.min(9, n.layer + 2); n.tag = 'sworn rival'; n.bond = 95;
    const id = NC.pickManualFor(st, NC.RARE_TECHS.concat(['shadow_sword','roaring_thunder','moonlight_feather','flood_dragon_fist'])); const r = id ? NC.learnTech(st, id, 6) : null;
    return {title:'A Debt Repaid', kind:'story', body:[P(n.name + ' comes back two years later wearing ' + his(n) + ' father\'s ring. The Xu clan is ' + his(n) + ' now. The traitors are not anybody\'s now.'), SAID('"I said I owed you. A Xu pays."')].concat(r ? NC.learnMsg(st, id, r) : [SYS('The Xu clan is your ally.','boon')], [SYS(n.name + ' is now your sworn rival: the person most determined to beat you, and the first to arrive when you are in danger.','boon')]),
     choices:[cont()]}; }
  if(A.f.r3 === 'betrayed' && n.alive){ adv(st, 'rival'); NC.grudge(st, 'npc:' + n.id, n.name, 95, {realm:Math.max(n.realm, st.realm), layer:Math.min(9, st.layer + 3)}, 'clan');
    return {title:'Back from the Dead', kind:'story', body:[P('A letter in handwriting you know, delivered by nobody, on your pillow.'), SAID('"You sold me for three hundred silver. I have spent every day since becoming worth more than that. I am coming. — Xu."'), SYS(n.name + ' has rebuilt the Xu clan around one purpose: you.','warn')], choices:[cont()]}; }
  adv(st, 'rival'); return {title:'—', body:[P('Sometimes you think of the Xu clan, and of what might have been.')], choices:[cont()]};
};

/* ---- The Mentor: Old Bai ---- */
NC.SC.arc_mentor_1 = st => { const A = NC.arc(st, 'mentor'); const n = NC.addPerson(st, NC.makeNpc(st, {name:'Old Bai', male:true, tag:'beggar', realm:3, layer:7, mortal:false, age:140})); A.id = n.id;
  return {title:'An Old Beggar', body:[P('An old beggar by the roadside, all bones and beard, with a bowl that has nothing in it. He does not ask. He just looks at your food.')],
   choices:[
    {t:'Share your meal', voice:'warm', fn:()=>{ n.bond = 25; adv(st, 'mentor', {m1:'shared'}); NC.go('arc_mentor_1b'); }},
    {t:'Toss him a coin and keep walking', fn:()=>{ st.silver = Math.max(0, st.silver - 1); adv(st, 'mentor', {m1:'coin'}); n.bond = 8; st.roll = 0; NC.show('A Coin', [P('The coin rings in the bowl. He does not thank you. He watches you go a long time.')]); }},
    {t:'"Find work, old man."', voice:'proud', fn:()=>{ adv(st, 'mentor', {m1:'insulted'}); n.bond = 0; n.hostility = 10; st.roll = 0; NC.show('Insulted', [P('"Yes," he agrees mildly. "I should." Something about the way he says it stays with you all day.')]); }}]};
};
NC.SC.arc_mentor_1b = st => { const n = npcOf(st, 'mentor');
  return {title:'Old Bai', body:[P('He eats slowly and says his name is Bai, and that he is very old, and that the rice is good.')],
   choices:[
    {t:'Look at him more carefully', check:{a:'per', dc:15}, fn:()=>{ st.roll = 0; if(NC.check(st, 'per', 15)){ NC.arc(st, 'mentor').f.noticed = true; n.bond += 10; NC.show('Calluses', [P('His hands. A beggar\'s hands are soft from holding a bowl. His have the calluses of fifty years of a sword, in exactly the places a sword wears them. He sees you notice and, very slightly, smiles.'), SYS('You noticed what others do not.','boon')]); } else NC.show('An Old Man', [P('Just an old man. You leave him the rest of your rice.')]); }},
    {t:'Leave him in peace', fn:()=>{ st.roll = 0; NC.proceed(); }}]};
};
NC.SC.arc_mentor_2 = st => { const n = npcOf(st, 'mentor');
  return {title:'Old Bai Returns', kind:'story', body:[P('Old Bai is sitting on your step as if he lives there. He is not a beggar today. The air around him is so heavy that birds land elsewhere.'), SAID('"I have watched you for a while. Before I teach you anything, one question. Have you ever killed someone who did not deserve it?"')],
   choices:[
    {t:'Tell him the truth', voice:'humble', fn:()=>{ const guilty = st.kills > 0 && st.karma < 0; adv(st, 'mentor', {m2:'honest', guilty}); n.bond += 15; st.roll = 0;
      NC.show('The Truth', [P(guilty ? 'You tell him. All of it. He listens without moving.' : st.kills ? 'You tell him about the ones you killed and why. He nods at each.' : '"No," you say, and it is true.'), SAID('"Good," he says. "A liar\'s sword wavers. Yours will not."'), SYS('Old Bai will teach you.','boon')]); }},
    {t:'Lie', voice:'cold', need: undefined, fn:()=>{ const caught = !NC.check(st, 'comp', 18); adv(st, 'mentor', {m2: caught ? 'caught' : 'lied'}); st.roll = 0;
      if(caught){ n.bond -= 10; return NC.show('Caught', [P('He looks at you the way you look at a bad coin.'), SAID('"I asked because I already knew," he says. "I will still teach you. But less."')]); }
      NC.show('A Lie', [P('He believes you. You think he believes you.')]); }},
    {t:'"That is none of your business."', voice:'proud', fn:()=>{ adv(st, 'mentor', {m2:'refused'}); n.bond -= 5; st.roll = 0; NC.show('Refused', [P('"Everything you are is my business, if I am to teach you," he says, and leaves. He will be back. Probably.')]); }}]};
};
NC.SC.arc_mentor_3 = st => { const n = npcOf(st, 'mentor'), A = NC.arc(st, 'mentor');
  const good = A.f.m2 === 'honest' || A.f.m2 === 'lied'; adv(st, 'mentor');
  const id = NC.pickManualFor(st, NC.RARE_TECHS.concat(['cloud_sea_sword','hurricane_blade','tide_blade','burning_palm','frost_lotus','thunder_palm','falling_star','purity_technique'])); const r = id ? NC.learnTech(st, id, good ? 15 : 5) : null;
  NC.insight(st, good ? 25 : 8); NC.passMonths(st, 3);
  return {title:'Three Months', kind:'story', body:[P('Three months on a mountain with an old man who does not believe in rest. He breaks everything you thought you knew about how force moves, and then, slowly, gives it back to you in better shape.'),
    A.f.m2 === 'caught' ? SAID('"Less," he says, on the last day, "because you lied. You will remember that every time this technique is not quite enough."') : SAID('"I have taught three people in my life. Two are dead. Do not be the third."')].concat(r ? NC.learnMsg(st, id, r) : [], [SYS('Great Dao insight.','boon')]), choices:[cont()]};
};
NC.SC.arc_mentor_4 = st => { const n = npcOf(st, 'mentor'), A = NC.arc(st, 'mentor');
  return {title:'The Last Lesson', kind:'story', body:[P('A message, in a hand that has lost its strength: come quickly. You find Old Bai on his mat, grey, with a black line climbing his arm. An old enemy found him at last.'),
    SAID('"Two things," he says. "The one who did this is called the Grey Crane. And there is a child. My last student. Nobody else knows she exists."')],
   choices:[
    {t:'Swear to avenge him', voice:'proud', risk:true, fn:()=>{ adv(st, 'mentor', {m4:'avenge'}); n.alive = false; NC.note(st, 'Old Bai died at ' + st.age + '. You swore vengeance.'); NC.fight(st, NC.human(st, {name:'the Grey Crane', realm:3, layer:Math.min(9, Math.max(1, st.realm >= 3 ? st.layer + 1 : 2)), lethal:true, mult:1.05, killText:'Killed by the Grey Crane, avenging Old Bai.'}), {type:'arc_mentor_4', mercy:true}); }},
    {t:'Swear to protect the child', voice:'warm', fn:()=>{ adv(st, 'mentor', {m4:'child'}); n.alive = false; const c = NC.addPerson(st, NC.makeNpc(st, {tag:'disciple', male:false, bond:70, realm:1, layer:2, talent:4, age:11})); st.disciples = (st.disciples||0) + 1; NC.karma(st, 8); st.items.life_jade++; NC.note(st, 'Old Bai died at ' + st.age + '. You took in his last student, ' + c.name + '.'); st.roll = 0;
      NC.show('A Promise', [P('He dies holding your wrist, which is how you know he believed you. In his sleeve: a life-preserving jade, and a letter to ' + c.name + ' that begins "Trust this one."'), SYS(c.name + ' is your disciple. Old Bai\'s life-preserving jade is yours.','boon')]); }},
    {t:'Take his ring while he still breathes', voice:'cold', need:{warmth:-40}, fn:()=>{ adv(st, 'mentor', {m4:'robbed'}); n.alive = false; st.purity += 40; NC.karma(st, -30); NC.grudge(st, 'org:bai', 'Old Bai\'s sect brothers', 70, {realm:3, layer:3}, 'clan'); st.roll = 0;
      NC.show('The Ring', [P('He watches you do it. He does not have the strength to stop you, but he has the strength to say one word, and he says it.'), SYS('+40 purity stones. Old Bai\'s sect brothers will hunt you.','warn')]); }}]};
};
NC.AFTER.arc_mentor_4 = function(st, res){ st.roll = 0;
  if(res.outcome === 'win'){ st.kills++; NC.deed(st,'avenged'); st.rep += 5; st.items.life_jade++; NC.insight(st, 15);
    return NC.show('Avenged', [P('The Grey Crane dies surprised. In his robes: Old Bai\'s jade, which he took from the mat, and which you take back.'), SYS('A life-preserving jade. Great Dao insight from a fight above your level.','boon')]); }
  return NC.show('Not Yet', [P('The Grey Crane is beyond you, for now. You will come back for him.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };

/* ---- The Healer: Su Ning ---- */
NC.SC.arc_healer_1 = st => { const A = NC.arc(st, 'healer'); const n = NC.addPerson(st, NC.makeNpc(st, {name:'Su Ning', male:false, tag:'healer', realm:2, layer:2, age:st.age + 3})); A.id = n.id;
  st.injury = Math.max(0, st.injury - 3); if(st.status.poison) st.status.poison.months += 3;
  return {title:'Su Ning', kind:'story', body:[P('You wake on a cot in a small clinic that smells of bitter herbs. A young woman with ink on her fingers is changing your bandages with the efficiency of someone who has done it a thousand times.'),
    SAID('"You would have died in the street," she says. "Two more days in bed. Then you can thank me."')].concat(st.status.poison ? [SYS('She has slowed your poison. You have more time.','boon')] : [SYS('Your wounds are tended.','boon')]),
   choices:[
    {t:'Pay her everything you have on you', voice:'warm', fn:()=>{ st.silver = Math.floor(st.silver/2); n.bond = 40; adv(st, 'healer', {h1:'paid'}); st.roll = 0; NC.show('Paid', [P('She looks at the silver, then at you. "That is too much." You make her keep it.'), SYS('Bond with Su Ning.','boon')]); }},
    {t:'Promise to repay her', fn:()=>{ n.bond = 20; adv(st, 'healer', {h1:'promised'}); st.roll = 0; NC.show('A Promise', [P('"Everyone promises," she says, not unkindly.')]); }},
    {t:'Slip out while she sleeps', voice:'cold', fn:()=>{ n.bond = 0; n.hostility = 10; adv(st, 'healer', {h1:'fled'}); st.roll = 0; NC.show('Gone', [P('You are out of the window before dawn. You do not look back. You think about it anyway.')]); }}]};
};
NC.SC.arc_healer_2 = st => { const n = npcOf(st, 'healer');
  return {title:'Su Ning\'s Village', body:[P('A letter in Su Ning\'s hand finds you: bandits have taken over the road to her village and are taking a cut of every harvest. The village magistrate is one of the people taking it.')],
   choices:[
    {t:'Go and deal with the bandits', voice:'warm', risk:true, fn:()=>{ NC.passDays(st, 12); NC.fight(st, NC.human(st, {name:'the bandit chief', realm:st.realm, layer:Math.min(9, st.layer + 1), lethal:true, killText:'Killed by bandits near Su Ning\'s village.'}), {type:'arc_healer_2', criminal:true}); }},
    {t:'Negotiate with the magistrate', check:{a:'comp', dc:15}, cost:'200 silver', off: st.silver < 200, fn:()=>{ st.silver -= 200; NC.passDays(st, 12); if(NC.check(st, 'comp', 15)) NC.AFTER.arc_healer_2(st, {outcome:'win', talked:true}); else { adv(st, 'healer', {h2:'failed'}); st.roll = 0; NC.show('Failed', [P('The magistrate takes your silver and does nothing. Su Ning writes again, shorter.')]); } }},
    {t:'Write back that you cannot come', fn:()=>{ n.bond -= 15; adv(st, 'healer', {h2:'refused'}); st.roll = 0; NC.show('Refused', [P('You write it three times before it sounds like something you can send.')]); }}]};
};
NC.AFTER.arc_healer_2 = function(st, res){ st.roll = 0; const n = npcOf(st, 'healer');
  if(res.outcome === 'win'){ adv(st, 'healer', {h2:'helped'}); n.bond = Math.min(100, n.bond + 30); NC.karma(st, 8); st.rep += 2;
    return NC.show('The Road Is Clear', [P(res.talked ? 'The magistrate decides, after an hour with you, that he has always opposed banditry.' : 'The bandits are gone from the road.'), P('Su Ning meets you at the village gate. She does not say anything. She hugs you, quickly, as if she is embarrassed to.'), SYS('Bond with Su Ning deepens.','boon')]); }
  adv(st, 'healer', {h2:'failed'}); return NC.show('Beaten', [P('You come back to Su Ning\'s clinic as a patient instead of a hero.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
NC.SC.arc_healer_3 = st => { const n = npcOf(st, 'healer');
  return {title:'Who Su Ning Was', kind:'story', body:[P('Three strangers in red at Su Ning\'s door, very polite. She goes white when she sees them, and tells you, in a rush, what she never told anyone: she was raised in a demonic sect beyond the border, trained to poison, and ran. They have found her.'),
    SAID('"Step aside," the eldest tells you. "Or be paid to. Your choice."')],
   choices:[
    {t:'Stand between them and her', voice:'warm', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the eldest of the red envoys', realm:Math.max(2, st.realm), layer:Math.min(9, st.layer + 2), lethal:true, mult:1.08, killText:'Killed defending Su Ning from her old sect.'}), {type:'arc_healer_3', mercy:true})},
    {t:'Take her and run, tonight', check:{a:'spd', dc:14}, risk:true, hint:'If they catch you, they fight', fn:()=>{ NC.passMonths(st, 2); if(st.dead) return NC.proceed(); if(NC.check(st, 'spd', 14)){ adv(st, 'healer', {h3:'fled'}); n.bond = Math.min(100, n.bond + 25); st.place = NC.pick(['snowvillage','celriver','duanren']); st.roll = 0; NC.show('Run', [P('Two months on back roads, sleeping in turns. When the red envoys finally lose the trail, Su Ning laughs for the first time since you have known her.'), SYS('Su Ning stays with you.','boon')]); }
      else NC.fight(st, NC.human(st, {name:'the eldest of the red envoys', realm:Math.max(2, st.realm), layer:Math.min(9, st.layer + 2), lethal:true, killText:'Caught by the red envoys while fleeing with Su Ning.'}), {type:'arc_healer_3', mercy:true}); }},
    {t:'Step aside, and take their stones', voice:'cold', fn:()=>{ adv(st, 'healer', {h3:'sold'}); n.alive = false; st.purity += 25; NC.karma(st, -25); st.roll = 0; NC.note(st, 'Stepped aside when Su Ning\'s old sect came for her.');
      NC.show('Stepped Aside', [P('You step aside. She does not look at you as they take her. That is the part you keep.'), SYS('+25 purity stones.','warn')]); }}]};
};
NC.AFTER.arc_healer_3 = function(st, res){ st.roll = 0; const n = npcOf(st, 'healer');
  if(res.outcome === 'win'){ adv(st, 'healer', {h3:'protected'}); n.bond = 100; NC.karma(st, 10); NC.grudge(st, 'org:redsect', 'a demonic sect beyond the border', 50, {realm:3, layer:2}, 'clan');
    return NC.show('Protected', [P('The envoys leave two of their three behind. Su Ning cleans your wounds with shaking hands and does not let go of your sleeve afterwards.'), SYS('Su Ning is yours to protect now — and her old sect is your enemy.','boon')]); }
  n.alive = false; adv(st, 'healer', {h3:'lost'}); return NC.show('Taken', [P('They take her. You wake hours later on the clinic floor.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
// Su Ning's lasting help
const _cure = NC.SC.cure;
NC.SC.cure = st => { const sc = _cure(st); const n = npcOf(st, 'healer'); const A = NC.arc(st, 'healer');
  if(n && n.alive && ['protected','fled'].includes(A.f.h3) && st.status.poison) sc.choices.unshift({t:'Ask Su Ning', hint:'She knows every poison there is', fn:()=>{ NC.passDays(st, 6); st.status.poison = null; NC.deed(st,'survived_poison'); n.bond = Math.min(100, n.bond + 3); st.roll = 0; NC.show('Su Ning', [P('She takes one look at your fingernails and names the poison, the maker, and the price he charges. A week later it is gone.'), SYS('The poison is gone.','boon')]); }});
  return sc; };
const _rest = NC.act.rest;
NC.act.rest = function(st){ const n = npcOf(st, 'healer'), A = NC.arc(st, 'healer'); if(n && n.alive && ['protected','fled'].includes(A.f.h3) && st.injury > 0) st.injury = Math.max(0, st.injury - 1); return _rest(st); };

/* ---------------- arc scheduling ---------------- */
const city = st => NC.place(st).city, wild = st => NC.place(st).wild;
NC.EVENTS.push(
 {id:'arc_rival_1',  w:5, cd:6, once:true, cond:st => due(st,'rival',0) && st.age >= 14 && st.age <= 24 && (city(st) || NC.inSect(st)) && !st.status.slave},
 {id:'arc_rival_2',  w:6, cd:6, cond:st => due(st,'rival',1,10) && npcOf(st,'rival') && npcOf(st,'rival').alive && st.realm >= 1 && !st.status.slave},
 {id:'arc_rival_3',  w:6, cd:6, cond:st => due(st,'rival',2,12) && npcOf(st,'rival') && npcOf(st,'rival').alive && (st.realm >= 2 || st.age >= 20) && !st.status.slave},
 {id:'arc_rival_4',  w:6, cd:6, cond:st => due(st,'rival',3,20) && npcOf(st,'rival') && ['saved','betrayed'].includes(NC.arc(st,'rival').f.r3) && (NC.arc(st,'rival').f.r3 === 'saved' || npcOf(st,'rival').alive) && !st.status.slave},
 {id:'arc_mentor_1', w:4, cd:6, once:true, cond:st => due(st,'mentor',0) && st.age >= 13 && (wild(st) || city(st))},
 {id:'arc_mentor_2', w:6, cd:6, cond:st => due(st,'mentor',1,6) && NC.arc(st,'mentor').f.m1 === 'shared' && !st.status.slave},
 {id:'arc_mentor_3', w:7, cd:6, cond:st => due(st,'mentor',2,2) && ['honest','lied','caught'].includes(NC.arc(st,'mentor').f.m2) && !st.status.slave},
 {id:'arc_mentor_4', w:6, cd:6, cond:st => due(st,'mentor',3,36) && !st.status.slave},
 {id:'arc_healer_1', w:9, cd:6, once:true, cond:st => due(st,'healer',0) && (st.injury >= 4 || st.status.poison) && city(st) && !st.status.slave},
 {id:'arc_healer_2', w:5, cd:6, cond:st => due(st,'healer',1,8) && NC.arc(st,'healer').f.h1 !== 'fled' && !st.status.slave},
 {id:'arc_healer_3', w:6, cd:6, cond:st => due(st,'healer',2,10) && NC.arc(st,'healer').f.h2 === 'helped' && !st.status.slave}
);
NC.ARC_INFO = {
  rival:{n:'The Rival', who:'Xu', steps:['A scene in the street','The tournament','Hunted','What comes back']},
  mentor:{n:'The Mentor', who:'Old Bai', steps:['An old beggar','One question','Three months','The last lesson']},
  healer:{n:'The Healer', who:'Su Ning', steps:['A clinic','Her village','Who she was']}
};
})();
