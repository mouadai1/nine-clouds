/* =====================================================================
   Project Nine Clouds — world.js  (v4: the living world)
   Alignment, reputation and grudges; enemies who act on their own;
   poison, crippling, slavery and bounties; inheritance trails; lectures;
   life-preserving jade, soul cultivation and reincarnation; and the wider
   canon world of chapters 99–500. Only death ends a life — and not always.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

/* ---------------- state ---------------- */
NC.worldInit = function(st){
  st.karma = st.karma || 0; st.infamy = st.infamy || 0; st.kills = st.kills || 0; st.cripples = st.cripples || 0; st.spared = st.spared || 0;
  st.enemies = st.enemies || []; st.status = st.status || {poison:null, crippled:false, slave:null, wanted:false};
  st.soul = st.soul || 0; st.purity = st.purity || 0; st.clues = st.clues || {};
  st.affil = st.affil || {academy:null, courtyard:false, army:null};
  st.reinc = st.reinc || {count:0, prev:null};
  st.seen = st.seen || 2; st.circles = st.circles || ['town'];
  ['life_jade','antidote','marrow_pill','xuan_pill'].forEach(k => st.items[k] = st.items[k] || 0);
  return st;
};

/* ---------------- alignment & reputation ---------------- */
NC.karma  = (st, d) => { st.karma = NC.clamp(st.karma + d, -100, 100); };
NC.infamy = (st, d) => { st.infamy = Math.max(0, st.infamy + d); if(st.infamy >= 18 && !st.status.wanted){ st.status.wanted = true; NC.deed(st,'wanted'); NC.rumor(st, 'There is a price on ' + st.name + '\'s head now.'); } };
NC.title = function(st){
  if(st.status.slave) return 'a branded slave';
  if(st.kills >= 20 && st.karma < -30) return 'the Butcher';
  if(st.karma <= -60) return 'the Demon';
  if(st.infamy >= 18) return 'the Wanted';
  if(st.cripples >= 3) return 'the Crippler';
  if(st.spared >= 10 && st.karma >= 30) return 'the Merciful';
  if(st.deeds.includes('high_official')) return 'High Official';
  if(st.deeds.includes('marquis')) return 'the Marquis';
  if(st.rep >= 20) return 'the Renowned';
  if(st.rep >= 8) return 'the Known';
  return null;
};
NC.reputationLine = function(st){
  if(st.status.slave) return 'The mark on your face says what you are before you open your mouth.';
  if(st.infamy >= 18) return 'Your face is on a notice at the city gate. People look twice, then away.';
  if(st.infamy >= 8) return 'People cross the street when they see you coming.';
  if(st.rep >= 20) return 'Strangers bow before they know why.';
  if(st.rep >= 8) return 'People know your name here. Some of them say it carefully.';
  return null;
};

/* ---------------- grudges: enemies who act on their own ---------------- */
NC.grudge = function(st, key, name, amt, power, kind){
  let e = st.enemies.find(x => x.key === key);
  if(!e){ e = {key, name, grudge:0, realm:(power||{}).realm||1, layer:(power||{}).layer||5, kind:kind||'person', last:-99}; st.enemies.push(e); }
  e.grudge = NC.clamp(e.grudge + amt, 0, 200);
  if(power){ e.realm = Math.max(e.realm, power.realm); e.layer = Math.max(e.layer, power.layer); }
  return e;
};
NC.clanOfName = name => NC.CANON_SUR.find(c => name.startsWith(c + ' '));
NC.activeEnemies = st => st.enemies.filter(e => e.grudge >= 40);

/* ---------------- after you beat someone: spare, cripple or kill ---------------- */
NC.SC.mercy = (st, d) => {
  const foe = d.foe, lethal = foe.lethal, crim = d.ctx.criminal;
  const body = [P((foe.name.charAt(0).toUpperCase() + foe.name.slice(1)) + ' is on the ground in front of you, and for a moment the whole world is waiting to see what you do.')];
  if(lethal && !crim) body.push(P('They came to kill you. Nobody would blame you for finishing it.'));
  if(crim) body.push(P('A thief and a killer. The law of Xue Yue would hang them anyway.'));
  const clan = NC.clanOfName(foe.name);
  if(clan) body.push(SYS('They are of the ' + clan + ' clan. Whatever you do here, the clan will hear of it.', 'warn'));
  const finish = (fn) => () => { fn(); const h = NC.AFTER[d.ctx.type] || NC.AFTER.generic; h(st, d.res, d.ctx); };
  return {title:'Mercy', body, choices:[
    {t:'Spare them', hint:'Alignment rises', fn:finish(() => {
      st.spared++; NC.karma(st, lethal ? 6 : 3); st.rep += 1; if(st.spared >= 10) NC.deed(st,'merciful');
      const n = foe.npcId && NC.person(st, foe.npcId); if(n){ n.hostility = Math.max(0, n.hostility - 25); n.bond += 10; NC.remember(n, 'you spared ' + (n.male?'him':'her')); }
      NC.note(st, 'Spared ' + foe.name + ' at ' + st.age + '.'); })},
    {t:'Cripple their cultivation', risk:true, hint:'Ruthless · a lifelong enemy', fn:finish(() => {
      st.cripples++; NC.deed(st,'crippler'); NC.karma(st, -8); NC.infamy(st, 2); st.rep += 1;
      const n = foe.npcId && NC.person(st, foe.npcId); if(n){ n.mortal = true; n.realm = 0; n.layer = 0; n.hostility = 100; NC.remember(n, 'you crippled ' + (n.male?'him':'her')); }
      if(clan) NC.grudge(st, 'clan:' + clan, 'the ' + clan + ' clan', 45, {realm:Math.min(3, (foe.realm||1)+1), layer:NC.ri(3,7)}, 'clan');
      NC.note(st, 'Crippled ' + foe.name + '\'s cultivation at ' + st.age + '.'); })},
    {t:'Kill them', risk:true, hint: crim || lethal ? 'Justified, by most standards' : 'Murder', fn:finish(() => {
      st.kills++; NC.deed(st,'first_kill'); if(st.kills >= 20) NC.deed(st,'butcher');
      NC.karma(st, crim ? -1 : lethal ? -4 : -15); NC.infamy(st, crim ? 0 : lethal ? 1 : 4); NC.seed(st,'death');
      if(st.energies.death && st.energies.death.pts > 0) NC.gainEnergy(st, 'death', 3);
      const n = foe.npcId && NC.person(st, foe.npcId); if(n) n.alive = false;
      if(clan) NC.grudge(st, 'clan:' + clan, 'the ' + clan + ' clan', crim ? 10 : 60, {realm:Math.min(3, (foe.realm||1)+1), layer:NC.ri(3,8)}, 'clan');
      else if(!crim && NC.chance(0.4)) NC.grudge(st, 'kin:' + foe.name, foe.name + '\'s family', 45, {realm:foe.realm||1, layer:Math.min(9,(foe.layer||5)+2)}, 'family');
      NC.note(st, 'Killed ' + foe.name + ' at ' + st.age + '.'); })}
  ]};
};

/* =====================================================================
   THREATS — the world comes for you
   ===================================================================== */
NC.threatCheck = function(st){
  const now = NC.mIdx(st);
  if(st.status.slave) return null;
  if(st.flags.threatAt !== undefined && now - st.flags.threatAt < 5) return null;
  const act = NC.activeEnemies(st).filter(e => now - e.last >= 8);
  let p = Math.min(0.32, act.reduce((s,e) => s + e.grudge, 0) / 900);
  if(st.status.wanted) p += 0.12;
  if(NC.rnd() >= p) return null;
  st.flags.threatAt = now;
  if(st.status.wanted && (!act.length || NC.chance(0.4))) return {id:'th_bounty'};
  const e = NC.weighted(act.map(x => [x, x.grudge]));
  e.last = now;
  const kinds = e.kind === 'clan' ? [['th_assassin',3],['th_poison',3],['th_frame',3],['th_cripple',2],['th_ambush',2]]
              : e.kind === 'family' ? [['th_ambush',3],['th_poison',2],['th_assassin',2]]
              : [['th_ambush',4],['th_cripple',2],['th_poison',1]];
  return {id: NC.weighted(kinds), data:{key:e.key}};
};
const enemyOf = (st, d) => st.enemies.find(e => e.key === (d||{}).key) || {name:'someone', realm:st.realm, layer:Math.min(9, st.layer+2), key:'?'};
const enemyFoe = (st, e, o) => NC.human(st, Object.assign({name:'an agent of ' + e.name, realm:e.realm, layer:e.layer, lethal:true, mult:1.0, killText:'Killed by ' + e.name + '\'s people. They had been patient.'}, o||{}));

NC.SC.th_assassin = (st, d) => { const e = enemyOf(st, d);
  let wake = st.attrs.per + st.soul/10 + (st.hidden.latent === 'quiet_soul' ? 3 : 0) + (st.affil.academy === 'assassin' ? 4 : 0) + NC.ri(0,8);
  const woke = wake >= 17;
  return {title:'In the Night', body:[P(woke ? 'You wake because the room has changed. A shadow is standing where no shadow should be, and the starlight catches a blade.' : 'You wake to a blade already moving toward your throat.'),
   SYS('An assassin sent by <b>' + e.name + '</b>.', 'warn')],
  choices:[{t: woke ? 'Fight' : 'Roll away and fight', risk:true, fn:()=>{ if(!woke) st.injury += 2; const f = enemyFoe(st, e, {name:'the assassin', style:{press:6,gather:2,guard:1}}); NC.fight(st, f, {type:'survive', what:'assassin', key:e.key}); }},
    woke ? {t:'Throw yourself out of the window', hint:'Speed', fn:()=>{ if(NC.chance(0.3 + (st.attrs.spd-10)*0.04)){ st.roll = 0; NC.show('Out the Window', [P('You land badly, but you land, and you run until the city wakes up around you.'), SYS('You escaped. ' + e.name + ' will try again.','warn')]); } else { st.injury += 2; NC.fight(st, enemyFoe(st, e, {name:'the assassin'}), {type:'survive', what:'assassin', key:e.key}); } }} : null].filter(Boolean)};
};
NC.SC.th_poison = (st, d) => { const e = enemyOf(st, d);
  const sense = st.attrs.per + (st.fam === 'sect' ? 8 : 0) + st.soul/10 + (NC.hasFx(st,'purity') ? 4 : 0) + NC.ri(0,8);
  if(sense >= 19) return {title:'A Bitter Note', body:[P('The soup is perfect, which is what makes you stop. Under the ginger there is something that tastes faintly of metal.'), SYS('You caught a poison meant for you. Somebody in ' + e.name + '\'s pay is close.', 'boon')],
    choices:[{t:'Find out who', risk:true, fn:()=>{ const f = enemyFoe(st, e, {name:'the poisoner', lethal:false, layer:Math.max(1, e.layer-2)}); NC.fight(st, f, {type:'survive', what:'poisoner', key:e.key}); }},
             {t:'Leave, quietly', fn:()=>{ st.roll = 0; NC.proceed(); }}]};
  const sev = NC.ri(1,3);
  return {title:'Poison', body:[P('By the time you notice it, it is already in your blood. A coldness that starts in the fingertips and walks inward.'), SYS('You have been poisoned by <b>' + e.name + '</b>. Without a cure, it will kill you within months.', 'warn')],
   choices:[{t:'Seek a cure', fn:()=>{ st.status.poison = {sev, months: 6 - sev, by:e.name}; st.roll = 0; NC.go('cure'); }}]};
};
NC.SC.th_ambush = (st, d) => { const e = enemyOf(st, d);
  return {title:'Ambush', body:[P('Three of them, from the trees, in silence. Whoever paid for this paid for professionals.'), SYS('Sent by <b>' + e.name + '</b>.', 'warn')],
   choices:[{t:'Fight', risk:true, fn:()=>NC.fight(st, enemyFoe(st, e, {name:'the leader of the ambush', mult:1.1}), {type:'survive', what:'ambush', key:e.key})},
            {t:'Run', hint:'Speed', fn:()=>{ if(NC.chance(0.35 + (st.attrs.spd-10)*0.04)){ st.roll = 0; NC.show('Escape', [P('You do not stop running until you reach a road with people on it.')]); } else NC.fight(st, enemyFoe(st, e, {name:'the leader of the ambush'}), {type:'survive', what:'ambush', key:e.key}); }}]};
};
NC.SC.th_cripple = (st, d) => { const e = enemyOf(st, d);
  return {title:'An Elder Comes', body:[P('He is old, and he is far above you, and he has come alone, which is worse. "' + e.name + ' would like you to live," he says. "Without your cultivation."')],
   choices:[{t:'Fight for your dantian', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the elder of ' + e.name, realm:Math.max(st.realm, e.realm), layer:Math.min(9, st.layer + NC.ri(2,4)), lethal:false, mult:1.15, style:{press:3,gather:4,guard:2}}), {type:'cripple_attempt', key:e.key})},
            {t:'Run', hint:'Speed', fn:()=>{ if(NC.chance(0.25 + (st.attrs.spd-10)*0.04 + (NC.bestTech(st,'move') ? 0.1 : 0))){ st.roll = 0; NC.show('Escape', [P('You escape with your cultivation intact and your pride somewhere behind you.')]); } else NC.fight(st, NC.human(st, {name:'the elder of ' + e.name, realm:Math.max(st.realm, e.realm), layer:Math.min(9, st.layer + 3), lethal:false, mult:1.15}), {type:'cripple_attempt', key:e.key}); }}]};
};
NC.AFTER.cripple_attempt = function(st, res, ctx){
  st.roll = 0;
  if(res.outcome === 'win' || res.outcome === 'fled') return NC.show('Intact', [P(res.outcome === 'win' ? 'He did not expect you to win. Neither did you.' : 'You get away.'), SYS('Your cultivation is intact.','boon')]);
  NC.crippleMe(st, 'An elder of ' + (enemyOf(st, ctx).name));
  return NC.go('crippled_scene');
};
NC.SC.th_frame = (st, d) => { const e = enemyOf(st, d);
  return {title:'Accused', body:[P('Guards at your door at dawn. A merchant has been robbed and killed, and three witnesses — all, you notice, in ' + e.name + '\'s employ — swear it was you.')],
   choices:[
    {t:'Argue your innocence', hint:'Comprehension', fn:()=>{ st.roll = 0; if(NC.chance(st.attrs.comp/28 + st.rep*0.01)){ NC.grudge(st, e.key, e.name, 10); NC.show('Cleared', [P('You find the hole in their story and pull until it comes apart. The magistrate is embarrassed. ' + e.name + ' is furious.'), SYS('Cleared.','boon')]); } else { st.silver = Math.floor(st.silver/2); NC.infamy(st, 3); NC.show('Condemned', [P('The magistrate has been paid more than you can pay. You lose half of what you own in fines and all of your good name.'), SYS('Half your silver gone. Infamy rises.','warn')]); } }},
    {t:'Pay the magistrate', cost:'200 silver', off: st.silver < 200, fn:()=>{ st.silver -= 200; st.roll = 0; NC.show('Paid', [P('Justice in Xue Yue has a price, and you can afford it this time.')]); }},
    {t:'Flee the city', fn:()=>{ NC.infamy(st, 6); st.roll = 0; const away = NC.pick(['xueying','celriver','duanren','blackwind'].filter(p => p !== st.place)); st.place = away; NC.passDays(st, 10); NC.show('Fugitive', [P('You leave by the back wall with what you can carry. By noon your name is on the gate.'), SYS('You fled to ' + NC.PLACES[away].name + '. Infamy rises.','warn')]); }}]};
};
NC.SC.th_bounty = st => ({title:'Bounty Hunters', body:[P('Two hunters with a notice that has your face on it, folded and refolded until it is soft. They are polite about it, which means they are good.')],
 choices:[{t:'Fight', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the bounty hunter', realm:st.realm, layer:Math.min(9, st.layer+NC.ri(1,3)), lethal:true, mult:1.1, killText:'Killed by bounty hunters for the price on your head.'}), {type:'survive', what:'bounty'})},
          {t:'Surrender', fn:()=>{ st.roll = 0; NC.enslave(st, 'Sold to the Prisoner Arena by bounty hunters.'); NC.go('slave_scene'); }}]});
NC.AFTER.survive = function(st, res, ctx){
  st.roll = 0;
  const e = ctx.key && st.enemies.find(x => x.key === ctx.key);
  if(res.outcome === 'win'){
    if(ctx.what === 'assassin') NC.deed(st,'survived_assassin');
    if(e) e.grudge = Math.max(0, e.grudge - 10);
    return NC.show('Survived', [P(ctx.what === 'assassin' ? 'The assassin is dead or gone. You do not sleep again that night.' : 'It is over, and you are the one still standing.'), e ? SYS(e.name + ' will hear how this went. They may think again — or they may send more.') : null]);
  }
  if(res.outcome === 'fled') return NC.show('Escaped', [P('You get away. They know where you live.')]);
  if(ctx.what === 'bounty' || (NC.chance(0.25) && ctx.what === 'ambush')){ NC.enslave(st, 'Taken alive after a lost fight and sold.'); return NC.go('slave_scene'); }
  return NC.show('Beaten', [P('You lose, and somehow live.'), SYS('Injury +' + res.injury + '.','warn')]);
};

/* =====================================================================
   STATUSES — poison, crippled, slave
   ===================================================================== */
NC.worldMonth = function(st){
  const s = st.status;
  if(s.poison){
    s.poison.months--;
    st.injury = Math.min(9, st.injury + s.poison.sev);
    if(NC.hasFx(st,'purity') && NC.chance(0.25)){ s.poison = null; NC.note(st,'The Purity Technique burned the poison out.'); NC.deed(st,'survived_poison'); return; }
    if(s.poison && s.poison.months <= 0) NC.kill(st, 'Poisoned by ' + s.poison.by + '. The cure never came.');
  }
  if(NC.structCheck) NC.structCheck(st);
  if(st.affil.army && st.affil.army.fief) st.silver += 25 * st.affil.army.fief;
  if(st.affil.courtyard && st.month % 2 === 0) st.items.qi_pill++;
  if(st.place === 'imperial' && st.flags.stoneIncome) st.purity += 1;
};
NC.SC.cure = st => {
  const p = st.status.poison;
  if(!p) return {title:'Cured', body:[P('The poison is gone.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  const ch = [];
  if(st.items.antidote > 0) ch.push({t:'Swallow an antidote pill', fn:()=>{ st.items.antidote--; st.status.poison = null; NC.deed(st,'survived_poison'); NC.show('Cured', [P('The cold recedes from your hands first, then from your chest.'), SYS('The poison is gone.','boon')]); }});
  if(NC.place(st).city) ch.push({t:'Pay a healer', cost:'150 silver', off: st.silver < 150, fn:()=>{ st.silver -= 150; NC.passDays(st, 10); if(NC.chance(0.75)){ st.status.poison = null; NC.deed(st,'survived_poison'); NC.show('Cured', [P('A week of foul draughts and needles. It works.'), SYS('The poison is gone.','boon')]); } else NC.show('Not Yet', [P('"Stronger than I thought," the healer says, and keeps your silver.'), SYS('Still poisoned.','warn')]); }});
  if(NC.place(st).city) ch.push({t:'Buy an antidote at the market', cost:NC.ITEMS.antidote.price+' silver', off: st.silver < NC.ITEMS.antidote.price, fn:()=>{ st.silver -= NC.ITEMS.antidote.price; st.items.antidote++; NC.go('cure'); }});
  ch.push({t:'Force it out with your Qi', risk:true, hint:'Higher realms do this better', fn:()=>{ NC.passMonths(st,1); if(st.dead) return NC.proceed(); const c = 0.15 + st.realm*0.12 + st.layer*0.01;
    if(NC.rnd() < c){ st.status.poison = null; NC.deed(st,'survived_poison'); NC.show('Purged', [P('You drive it out through your palms, black and stinking. It takes a month and most of your strength.'), SYS('The poison is gone.','boon')]); }
    else if(NC.chance(0.2)){ NC.crippleMe(st, 'Forcing out a poison went wrong'); NC.go('crippled_scene'); }
    else NC.show('Failed', [P('It will not move.'), SYS('Still poisoned.','warn')]); }});
  ch.push({t:'Carry on and hope', fn:()=>NC.go('hub')});
  return {title:'Poisoned', body:[P('The poison sits in you like a stone in a river.'), SYS('About <b>' + p.months + '</b> month' + (p.months===1?'':'s') + ' before it kills you.', 'warn')], choices:ch};
};
NC.crippleMe = function(st, why){
  st.status.crippled = {realm:st.realm, layer:st.layer, why};
  st.prog = 0; NC.deed(st,'crippled_self');
  NC.note(st, 'Cultivation crippled at ' + st.age + ': ' + why + '.');
};
NC.SC.crippled_scene = st => ({title:'Crippled', kind:'story', body:[P('Your dantian breaks the way ice breaks: one clean sound, and then a great many smaller ones.'),
  P('The Qi you spent years gathering pours out of you into the dirt. You can still walk. You can still see. You are nothing anyone would call a cultivator.'),
  SYS('<b>Your cultivation is crippled.</b> You cannot cultivate, and your strength is a shadow of what it was. Canon says only monstrously powerful pills rebuild what was broken — or darker means.', 'warn')],
 choices:[{t:'Get up', fn:()=>{ st.roll = 0; NC.proceed(); }}]});
NC.SC.rebuild = st => {
  const ch = [];
  if(st.items.marrow_pill > 0) ch.push({t:'Swallow the marrow-reforging pill', fn:()=>{ st.items.marrow_pill--; NC.rebuilt(st, 'A marrow-reforging pill'); }});
  if(NC.daoOpen(st).has('demonic') || st.techs.new_body !== undefined) ch.push({t:'Rebuild it with demonic Qi', risk:true, hint:'Your conscience pays', fn:()=>{ NC.karma(st, -25); NC.seed(st,'demonic'); NC.rebuilt(st, 'Demonic Qi'); }});
  ch.push({t:'Seek a divine doctor', cost:'months', hint:'Luck', fn:()=>{ NC.passMonths(st, 4); if(st.dead) return NC.proceed(); if(NC.rnd() < 0.1 + st.hidden.luck*0.012){ NC.rebuilt(st, 'A wandering doctor with no name'); } else NC.show('Nothing', [P('Four months of following rumours of a doctor who heals what cannot be healed. The rumours were only rumours.')]); }});
  ch.push(back);
  return {title:'Rebuilding', body:[P('A shattered dantian does not mend itself. Something has to be done to it.'), SYS('Marrow-reforging pills are sold at the Auction Square in the Imperial City, for purity stones. Inheritances sometimes hold them.')], choices:ch};
};
NC.rebuilt = function(st, how){
  const c = st.status.crippled || {realm:st.realm, layer:st.layer}; st.status.crippled = false;
  st.layer = Math.max(1, c.layer - 1); st.realm = c.realm; st.prog = 0;
  NC.deed(st,'rebuilt'); NC.note(st, 'Rebuilt the dantian at ' + st.age + ' (' + how + ').');
  NC.show('Rebuilt', [P('It takes a month of agony. At the end of it, something in the centre of you is whole again — and different. Stronger in the places where it broke.'), SYS('Cultivation restored at the <b>' + NC.stRealm(st) + '</b>.', 'boon')]);
};
NC.enslave = function(st, why){
  st.status.slave = {wins:0, why}; st.place = 'imperial'; NC.deed(st,'slave'); st.rep = Math.max(0, st.rep - 5);
  NC.note(st, 'Made a slave at ' + st.age + '. ' + why);
};
NC.SC.slave_scene = st => ({title:'The Slave Mark', kind:'story', body:[P('They burn the mark into your face with a hot iron and a cultivator\'s Qi, so that it will not fade on its own.'),
  P('In the Imperial City there is a place called the Prisoner Arena. Slaves fight there for the amusement of people with purity stones. Win enough, and you can buy yourself back.'),
  SYS('<b>You are a slave.</b> Fight in the Prisoner Arena to earn your freedom, or try to escape.', 'warn')],
 choices:[{t:'Survive', fn:()=>{ st.roll = 0; NC.go('hub'); }}]});
NC.SC.slave_hub = st => {
  const s = st.status.slave;
  return {title:'The Prisoner Arena', body:[P(NC.pick(['Stone cells, iron doors, and the roar of a crowd that comes through the walls like weather.', 'You eat what they give you and you wait to be called.', 'Somebody in the next cell was taken out this morning and did not come back.'])),
    SYS('Victories toward your freedom: <b>' + s.wins + ' / 5</b>.')],
   choices:[
    {t:'Fight in the arena', risk:true, hint:'Lethal', fn:()=>NC.fight(st, NC.human(st, {name:'another slave of the arena', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(-1,2),1,9), lethal:true, killText:'Killed in the Prisoner Arena, still wearing the slave mark.'}), {type:'arena_slave', mercy:false})},
    {t:'Cultivate in your cell', cost:'1 month', fn:()=>NC.act.cultivate(st, 1), off: !!st.status.crippled},
    {t:'Try to escape', risk:true, hint:'Speed · Perception', fn:()=>{ NC.passDays(st, 10); if(NC.chance(0.12 + (st.attrs.spd-10)*0.02 + (st.attrs.per-10)*0.02)){ st.status.slave = null; NC.infamy(st, 5); NC.deed(st,'freed'); st.place = NC.pick(['xueying','duanren','celriver']); NC.show('Escaped', [P('A loose bar, a guard who drank, a wall in the dark. You are out — and the mark on your face will tell everyone what you were.'), SYS('Free, and wanted.','warn')]); } else { st.injury += 3; NC.show('Caught', [P('They catch you at the second gate and make an example of you.'), SYS('Injury +3.','warn')]); } }}]};
};
NC.AFTER.arena_slave = function(st, res){
  st.roll = 0;
  if(res.outcome === 'win'){ st.status.slave.wins++; st.purity += 2; st.combatExp++;
    if(st.status.slave.wins >= 5){ st.status.slave = null; NC.deed(st,'freed'); st.rep += 4; NC.note(st,'Won freedom in the Prisoner Arena at '+st.age+'.');
      return NC.show('Free', [P('The fifth win. The arena master spits, signs, and turns you out into the street. The crowd chants a name — yours.'), SYS('<b>You are free.</b> The mark stays until your cultivation can burn it away.','boon')]); }
    return NC.show('Victory', [P('The crowd roars for you. It would roar just as loud for whoever killed you.'), SYS('Wins: ' + st.status.slave.wins + ' / 5. +2 purity stones.')]); }
  return NC.show('Lost', [P('You lose, and live, which in the arena is a kind of luck.'), SYS('Injury +' + res.injury + '.','warn')]);
};

/* =====================================================================
   INHERITANCE TRAILS — clues, research, journeys, trials (and fakes)
   ===================================================================== */
NC.TRAILS = {
 mount_sword:{n:'The Broken Hilt', clue:'A broken sword hilt engraved with a mountain shaped like a blade, and nine dragons around it.', where:'ninedragon', research:'celriver'},
 demon_tomb: {n:'The Whispering Jade', clue:'A piece of black jade that whispers when you hold it at night. It is warm, and it is not friendly.', where:'xueying'},
 cauldron:   {n:'The Alchemist\'s Note', clue:'A dying alchemist\'s note: "the ancient cauldron is under the third bridge at Celestial River. Do not let the Yu clan have it."', where:'celriver'}
};
NC.giveClue = function(st, id){ if(st.clues[id] !== undefined) return false; st.clues[id] = 1; NC.note(st, 'Found a clue: ' + NC.TRAILS[id].n + '.'); return true; };
NC.SC.ev_clue = st => {
  const pool = Object.keys(NC.TRAILS).filter(id => st.clues[id] === undefined && (id !== 'demon_tomb' || st.karma < 10 || NC.chance(0.3)));
  const id = pool.length ? NC.pick(pool) : Object.keys(NC.TRAILS).find(k => st.clues[k] === undefined), T = NC.TRAILS[id];
  if(!T) return {title:'Nothing', body:[P('Whatever you thought you saw, it was nothing.')], choices:[{t:'Continue', fn:()=>{ st.roll = 0; NC.proceed(); }}]};
  return {title:'A Clue', body:[P(id === 'cauldron' ? 'An old alchemist collapses in the street near you. With what is left of his breath he presses a folded note into your hand.' : 'Among the things you find today there is one that does not belong with the others.'), SYS(T.clue, 'boon')],
   choices:[{t:'Keep it', fn:()=>{ NC.giveClue(st, id); st.roll = 0; NC.show('Kept', [P('You do not know yet what it means. You know it means something.'), SYS('A trail has opened: <b>' + T.n + '</b>. See it under World.')]); }}]};
};
NC.SC.ev_fake_map = st => ({title:'A Map for Sale', body:[P('A thin man in a teahouse has a map to an ancient inheritance, and is willing — reluctantly, he says — to part with it.')],
 choices:[
  {t:'Buy it', cost:'120 silver', off: st.silver < 120, fn:()=>{ st.silver -= 120; st.roll = 0; st.flags.fakeMap = true; NC.show('A Map', [P('It looks very old. It looks, if anything, a little too old.')]); }},
  {t:'Study it before you pay', hint:'Perception', fn:()=>{ st.roll = 0; if(st.attrs.per + NC.ri(0,6) >= 15) NC.show('A Forgery', [P('The ink has bled into the folds the wrong way. Someone aged this paper with tea. You hand it back and he is gone before you finish smiling.'), SYS('You saw through a scam.','boon')]); else { st.silver = Math.max(0, st.silver - 120); st.flags.fakeMap = true; NC.show('Convinced', [P('It looks real. You pay.')]); } }},
  {t:'Walk away', fn:()=>{ st.roll = 0; NC.proceed(); }}]});
NC.SC.ev_fake_map_trap = st => ({title:'The Map Leads Here', body:[P('The map brings you to a ravine with no inheritance in it — only four men who sold the same map to a great many people, and have been waiting for whoever came.')],
 choices:[{t:'Fight', risk:true, fn:()=>{ st.flags.fakeMap = false; NC.fight(st, NC.human(st, {name:'the map-seller\'s partner', realm:st.realm||1, layer:NC.clamp((st.layer||1)+1,1,9), lethal:true, killText:'Killed in a ravine by the men who sold you a map.'}), {type:'generic', title:'The Ravine', criminal:true}); }}]});
NC.SC.trail = (st, d) => {
  const id = d.id, T = NC.TRAILS[id], stage = st.clues[id];
  if(id === 'mount_sword'){
    if(stage === 1) return {title:T.n, body:[P('Somebody in Celestial River will know what this hilt is. The Dream Pavilion is where people who know things drink.')],
      choices:[{t:'Ask at the Dream Pavilion', cost:'50 silver', off: st.place !== 'celriver' || st.silver < 50, hint: st.place !== 'celriver' ? 'Travel to Celestial River first' : '', fn:()=>{ st.silver -= 50; NC.passDays(st, 6); st.clues[id] = 2; NC.show('The Dream Pavilion', [P('An old blademaster turns the hilt over for a long time. "Mount Sword," he says. "In the Nine Dragon Mountain Chain. Whoever made this left the blade there on purpose."'), SYS('The trail leads to the Nine Dragon Mountain Chain.')]); }}, back]};
    if(stage === 2) return {title:T.n, body:[P('Mount Sword stands in the Nine Dragon Mountain Chain, a peak shaped like a blade driven into the earth.')],
      choices:[{t:'Climb Mount Sword', risk:true, off: st.place !== 'ninedragon', hint: st.place !== 'ninedragon' ? 'Travel to the Nine Dragon Mountain Chain' : 'A trial awaits', fn:()=>NC.fight(st, NC.human(st, {name:'the sword guardian', male:true, realm:Math.max(st.realm,1), layer:Math.min(9,(st.layer||1)+2), lethal:false, mult:1.1, style:{press:4,gather:3,guard:2}}), {type:'trail_win', id, mercy:false})}, back]};
  }
  if(id === 'demon_tomb'){
    return {title:T.n, body:[P('Past Xue Ying, the jade grows warmer with every step, until it leads you to a door cut into a hillside that does not look old enough to be ancient, or young enough to be anything else.')],
     choices:[{t:'Open the tomb', risk:true, off: st.place !== 'xueying', hint: st.place !== 'xueying' ? 'Travel to Xue Ying' : 'Something waits', fn:()=>NC.go('demon_tomb_in', {})}, back]};
  }
  if(id === 'cauldron'){
    return {title:T.n, body:[P('The third bridge at Celestial River. Under it, the water is shallower than it should be, as if something large is sitting on the bottom.')],
     choices:[{t:'Dive for it', risk:true, off: st.place !== 'celriver', hint: st.place !== 'celriver' ? 'Travel to Celestial River' : 'You may not be the only one looking', fn:()=>{ NC.passDays(st, 3); if(NC.chance(0.6)) NC.fight(st, NC.human(st, {name:'a Yu clan retainer', realm:st.realm||1, layer:NC.clamp((st.layer||1)+1,1,9), lethal:true, killText:'Killed under the third bridge at Celestial River.'}), {type:'trail_win', id}); else NC.AFTER.trail_win(st, {outcome:'win'}, {id}); }}, back]};
  }
  return {title:'Trail', body:[P('Nothing more to follow here.')], choices:[back]};
};
NC.SC.demon_tomb_in = st => ({title:'The Tomb', body:[P('Inside, the dark speaks. It knows your name. It knows the names of everyone you have ever wanted dead, and it offers to make them so.'),
  SAID('"A body is a coat," it says. "I will teach you to change coats. All you must do is stop caring about the person wearing the old one."')],
 choices:[
  {t:'Accept the teaching', risk:true, hint:'Demonic · your conscience pays', fn:()=>{ NC.karma(st, -20); NC.seed(st,'demonic'); const r = NC.learnTech(st, 'new_body', 1); st.clues.demon_tomb = 9; NC.deed(st,'inheritance'); st.soul += 10; NC.witness(st, 5, 'memory'); NC.note(st,'Accepted a demonic inheritance at '+st.age+'.');
    NC.show('Inheritance', [P('It pours into you like cold water into a cracked jar.')].concat(NC.learnMsg(st,'new_body',r))); }},
  {t:'Refuse, and resist it', hint:'Resilience · soul', fn:()=>{ st.clues.demon_tomb = 9; if(st.attrs.res + st.soul/8 + (st.hidden.latent==='quiet_soul'?5:0) + NC.ri(0,8) >= 18){ NC.karma(st, 12); st.soul += 15; NC.deed(st,'inheritance'); NC.show('Refused', [P('You hold on to yourself while it pulls, for an hour, for a day. When it lets go, your soul is harder than it was.'), SYS('Soul strength rises greatly. Alignment rises.','boon')]); } else { st.injury += 4; NC.karma(st, -5); NC.show('Torn', [P('It does not take no for an answer. You crawl out of the tomb with blood in your ears.'), SYS('Injury +4.','warn')]); } }}]});
NC.AFTER.trail_win = function(st, res, ctx){
  st.roll = 0; const id = ctx.id;
  if(res.outcome !== 'win') return NC.show('Not Yet', [P('The trial was too much for you. The inheritance will wait — they always do.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]);
  st.clues[id] = 9; NC.deed(st,'inheritance');
  if(id === 'mount_sword'){
    const r = NC.learnTech(st, 'sun_sword', 4); NC.seed(st,'sword'); NC.gainEnergy(st, 'sword', 40); st.items.life_jade++;
    NC.note(st,'Claimed the inheritance of Mount Sword at '+st.age+'.');
    return NC.show('Mount Sword', [P('At the summit a sword stands in the stone, and when you touch the hilt you finally understand why the old one was broken: so that someone would come looking for the rest.')].concat(NC.learnMsg(st,'sun_sword',r), [SYS('Sword force insight surges. A <b>life-preserving jade</b> hangs from the hilt.','boon')]));
  }
  if(id === 'cauldron'){
    st.items.marrow_pill++; st.items.xuan_pill += 3; st.items.comp_tablet = (st.items.comp_tablet||0) + 1; st.purity += 10;
    NC.note(st,'Recovered the ancient cauldron at '+st.age+'.');
    return NC.show('The Ancient Cauldron', [P('Bronze, green with age, and still warm inside. Whoever left it here left what it made, too.'), SYS('A marrow-reforging pill, three Xuan Qi layer pills, a comprehension tablet and 10 purity stones.','boon')]);
  }
  return NC.proceed();
};

/* =====================================================================
   LECTURES, CHANCE ENCOUNTERS
   ===================================================================== */
NC.SC.ev_lecture = st => {
  const cruel = st.karma < -15 || st.kills >= 5;
  return {title:'A Lecture', body:[P(cruel ? 'An old cultivator watches you clean your blade, and then sits down beside you uninvited.' : 'An elder you once helped, or once insulted, has decided you need to hear something.'),
    SAID(cruel ? '"Killing intent is a good servant and a terrible master," he says. "I have watched it eat better people than you. It starts in the hands. It ends behind the eyes."' : '"Strength without understanding is a sword with no handle," she says. "Sit. Listen. Then go and do what you like — you will anyway."')],
   choices:[
    {t:'Listen', cost:'days', fn:()=>{ NC.passDays(st, 5); NC.karma(st, cruel ? 4 : 2); NC.insight(st, 5); st.roll = 0; NC.show('Listened', [P('You listen. Some of it is nonsense. Some of it is not, and that part stays with you.'), SYS('Dao insight gained. Alignment rises.')]); }},
    {t:'Tell them to mind their own business', fn:()=>{ NC.infamy(st, cruel ? 1 : 0); NC.karma(st, -1); st.roll = 0; NC.show('Dismissed', [P('They shrug and go. "The world will teach you," they say, "and it charges more."')]); }}]};
};
NC.SC.ev_slavers = st => ({title:'Slavers', body:[P('A slaver\'s cart on the road, a dozen people chained in the back, and a man with a whip who has noticed you noticing.')],
 choices:[
  {t:'Free them', risk:true, hint:'Righteous', fn:()=>NC.fight(st, NC.human(st, {name:'the slaver', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), lethal:true, killText:'Killed trying to free slaves on the road.'}), {type:'slavers', criminal:true})},
  {t:'Keep walking', fn:()=>{ NC.karma(st, -2); st.roll = 0; NC.show('Walked On', [P('You keep walking. One of them watches you go the whole way.')]); }}]});
NC.AFTER.slavers = function(st, res){ st.roll = 0;
  if(res.outcome === 'win'){ NC.karma(st, 10); st.rep += 3; return NC.show('Freed', [P('You break the chains one by one. A girl of about ten asks your name so she can remember it. You tell her.'), SYS('Alignment and renown rise.','boon')]); }
  if(NC.chance(0.35)){ NC.enslave(st, 'Taken by slavers on the road.'); return NC.go('slave_scene'); }
  return NC.show('Beaten', [P('You lose. They take your silver and leave you in the ditch for being more trouble than you are worth.'), SYS('Injury +' + res.injury + '.','warn')]); };
NC.SC.ev_dying_master = st => ({title:'A Dying Master', body:[P('In a cave out of the rain you find a cultivator far beyond you, dying slowly of a wound that has gone bad. He looks at you without hope, and then — slowly — with interest.')],
 choices:[
  {t:'Tend his wound', cost:'1 month', fn:()=>{ NC.passMonths(st,1); if(st.dead) return NC.proceed(); NC.karma(st, 8); st.roll = 0;
    const id = NC.pickManualFor(st, ['surplus_souls','purity_technique','moonlight_feather','shadow_sword','roaring_thunder','flood_dragon_fist']);
    if(NC.chance(0.4)){ st.items.life_jade++; NC.show('Gratitude', [P('He lives. He leaves before dawn, and on the stone where he slept there is a small jade pendant that hums faintly.'), SYS('A <b>life-preserving jade</b>. It will break in place of your death, once.','boon')]); }
    else if(id){ const r = NC.learnTech(st, id, 6); NC.show('Gratitude', [P('He lives, and before he goes he teaches you the one thing he is proudest of.')].concat(NC.learnMsg(st,id,r))); }
    else NC.show('Gratitude', [P('He lives, and thanks you, and is gone.')]); }},
  {t:'Take his ring while he is too weak to stop you', risk:true, hint:'Ruthless', fn:()=>{ NC.karma(st, -15); st.purity += 15; st.silver += 200; st.roll = 0; NC.grudge(st, 'master:cave', 'a master you robbed', 70, {realm:Math.max(2, st.realm+1), layer:5}, 'person');
    NC.show('Taken', [P('His ring holds purity stones and silver. His eyes hold your face, very carefully, for later.'), SYS('+15 purity stones, +200 silver. You have made an enemy far above you.','warn')]); }},
  {t:'Leave him to it', fn:()=>{ st.roll = 0; NC.proceed(); }}]});

/* =====================================================================
   SOUL, LIFE-PRESERVING JADE, REINCARNATION
   ===================================================================== */
NC.soulWords = s => s >= 80 ? 'vast' : s >= 50 ? 'strong' : s >= 25 ? 'firm' : s >= 10 ? 'stirring' : 'ordinary';
NC.act.soul = function(st){
  NC.passMonths(st,1); if(st.dead) return NC.proceed();
  const g = (2 + NC.ri(0,3)) * (1 + st.techs.surplus_souls/100) * (0.7 + st.hidden.potential/30) / (1 + st.soul/120);
  st.soul = Math.min(100, st.soul + g); st.techs.surplus_souls = Math.min(100, st.techs.surplus_souls + 3); st.roll = 1;
  NC.show('Surplus Souls', [P('You break off a sliver of your own soul and make it work, and put it back stronger. It is the strangest pain you have ever chosen.'), SYS('Soul: <b>' + NC.soulWords(st.soul) + '</b> (' + Math.round(st.soul) + ').')]);
};
NC.canReincarnate = function(st){
  if(st.techs.new_body !== undefined && st.soul >= 30) return 'demonic';
  if((st.realm >= 4) || (st.realm >= 3 && st.soul >= 70)) return 'soul';
  return null;
};
/* Hooks the engine's death: a life-preserving jade breaks first. */
NC.preventDeath = function(st, cause){
  if(/old age/.test(cause)) return false;
  if(st.items.life_jade > 0){
    st.items.life_jade--; st.injury = 8; NC.deed(st,'saved_by_jade');
    st.queue.push({at:NC.mIdx(st), ev:'jade_saved', cause});
    NC.note(st, 'A life-preserving jade shattered in place of death at ' + st.age + '.');
    return true;
  }
  return false;
};
NC.SC.jade_saved = (st, d) => ({title:'The Jade Breaks', kind:'ceremony', body:[P('You were dead. You remember it clearly — ' + (d.cause||'').replace(/\.$/, '').toLowerCase() + '.'),
  P('Then the jade at your throat cracks with a sound like ice on a pond in spring, and the world puts you back.'), SYS('<b>Your life-preserving jade has shattered.</b> You live — badly hurt.', 'boon')],
 choices:[{t:'Breathe', fn:()=>{ st.roll = 0; NC.proceed(); }}]});
NC.reincarnationCarry = function(st){
  return {name:st.name, soul:st.soul, karma:st.karma, kills:st.kills, deeds:st.deeds.slice(), count:(st.reinc.count||0) + 1,
    techs:Object.keys(st.techs).reduce((o,id) => (o[id] = Math.round(st.techs[id]*0.3), o), {}),
    energies:Object.keys(st.energies).reduce((o,id) => (o[id] = st.energies[id].pts*0.5, o), {}), how:NC.canReincarnate(st)};
};
NC.applyCarry = function(st, c){
  st.reinc = {count:c.count, prev:c.name}; st.soul = Math.round(c.soul*0.7); st.karma = c.karma; st.kills = 0;
  NC.deed(st,'reincarnated');
  for(const id in c.techs) if(NC.TECHS[id] && st.techs[id] === undefined && c.techs[id] > 0) st.techs[id] = Math.max(1, c.techs[id]);
  for(const id in c.energies){ st.energies[id] = {pts:Math.min(c.energies[id], NC.FORCE_STAGES[2].need - 1), stage:0, intent:0, ip:0}; while(st.energies[id].stage < 1 && st.energies[id].pts >= NC.FORCE_STAGES[st.energies[id].stage+1].need) st.energies[id].stage++; }
  st.attrs.comp += 3;
  // canon: Lin Feng's fused soul gave him a second spirit
  if(!st.spirit2 && NC.chance(0.35)){ const others = NC.SPIRITS.filter(s => s.id !== st.spirit.id); st.spirit2 = {id:NC.pick(others).id, q:NC.pick(['average','fine','superior']), known:false}; }
  NC.note(st, 'Reborn. You remember being ' + c.name + '.');
};

/* =====================================================================
   THE WIDER WORLD (chapters 99–500)
   ===================================================================== */
NC.SC.m_imperial = st => {
  const ch = [
    {t:'The Auction Square', hint:'Purity stones: ' + st.purity, fn:()=>NC.go('auction')},
    {t:'The Prisoner Arena', risk:true, hint:'Fight for purity stones · lethal', fn:()=>NC.fight(st, NC.human(st, {name:'an arena fighter', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), lethal:NC.chance(0.5), killText:'Killed in the Prisoner Arena for a purse of purity stones.'}), {type:'arena_paid'})},
    {t:'The Slave Exchange', hint:'Buy someone\'s freedom', fn:()=>NC.go('slave_exchange')}
  ];
  if(st.affil.academy) ch.push({t:'The Celestial Academy', hint:{military:'Military',political:'Political',assassin:'Third category'}[st.affil.academy] + ' student', fn:()=>NC.go('academy')});
  if(st.affil.courtyard) ch.push({t:'The Holy Courtyard', fn:()=>NC.go('courtyard')});
  ch.push({t:'The Lovesick Forest', hint:'Mist, pavilions, and princes drinking', fn:()=>NC.go('ev_lovesick')});
  ch.push(back);
  return {title:'The Imperial City', body:[P('Everything in the Imperial City can be bought: weapons, techniques, pills, people. The currency here is not silver. It is purity stones.')], choices:ch};
};
NC.AFTER.arena_paid = function(st, res){ st.roll = 0;
  if(res.outcome === 'win'){ const g = NC.ri(3,8) + st.realm*2; st.purity += g; st.rep += 1; return NC.show('The Arena', [P('The crowd likes you. The purse likes you more.'), SYS('+' + g + ' purity stones.','boon')]); }
  return NC.show('The Arena', [P('You lose, and the crowd forgets you before you are carried out.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
NC.SC.auction = st => {
  const ch = NC.AUCTION.map(a => {
    const tech = a.id.startsWith('tech:') ? a.id.slice(5) : null;
    const have = tech && st.techs[tech] !== undefined;
    return {t:a.n, cost:a.cost + ' stones', off: st.purity < a.cost || have, hint: have ? 'Already known' : a.d + (tech && NC.compat(st,tech) < 1 ? ' · does not suit your spirit' : ''), fn:()=>{
      st.purity -= a.cost;
      if(tech){ const r = NC.learnTech(st, tech, 2); return NC.show('Won at Auction', [P('The hammer falls. Somebody in the noble seats curses your name.')].concat(NC.learnMsg(st,tech,r)), {id:'auction'}); }
      st.items[a.id] = (st.items[a.id]||0) + 1; NC.go('auction'); }};
  });
  if(st.items.beast_core > 0) ch.push({t:'Sell beast materials for stones', hint:Math.floor(st.items.beast_core/40) + ' stones', fn:()=>{ st.purity += Math.floor(st.items.beast_core/40); st.items.beast_core = 0; NC.go('auction'); }});
  ch.push({t:'Exchange 300 silver for 5 stones', off: st.silver < 300, fn:()=>{ st.silver -= 300; st.purity += 5; NC.go('auction'); }});
  ch.push({t:'Back', fn:()=>NC.go('m_imperial'), back:true});
  return {title:'Auction Square', body:[P('A ring of benches, a noble seating area above it, and an auctioneer who can make a pill sound like a prophecy.'), SYS('Purity stones: <b>' + st.purity + '</b>')], choices:ch};
};
NC.SC.slave_exchange = st => ({title:'The Slave Exchange', body:[P('People in chains on a raised stage, each with a slave mark on the face. Buyers walk past them the way they walk past horses.')],
 choices:[{t:'Buy someone\'s freedom', cost:'6 stones', off: st.purity < 6, fn:()=>{ st.purity -= 6; NC.karma(st, 6); const n = NC.addPerson(st, NC.makeNpc(st, {tag:'freed slave', bond:55, realm:1, layer:NC.ri(2,6)}));
   NC.show('Freed', [P('You pay, and then you break the chain yourself in front of the seller. ' + n.name + ' does not say anything for a long time. Then: "I will not forget this."'), SYS('Alignment rises. ' + n.name + ' is now loyal to you.','boon')], {id:'m_imperial'}); }},
  {t:'Back', fn:()=>NC.go('m_imperial'), back:true}]});
NC.SC.ev_lovesick = st => ({title:'The Lovesick Forest', body:[P('Mist lies on the ground like something spilled. In a pavilion, two young men in fine robes are drinking Lovesick Alcohol and talking about the throne as if it were the weather.')],
 choices:[
  {t:'Introduce yourself', hint:'Standing · renown', fn:()=>{ NC.passDays(st, 2); st.roll = 0; if(st.standing + st.rep/3 + NC.ri(0,6) >= 12){ st.rep += 2; st.standing += 1; const n = NC.addPerson(st, NC.makeNpc(st, {sur:'Duan', tag:'a prince\'s friend', bond:30, realm:2, layer:NC.ri(3,7)})); NC.show('A Cup', [P('They pour you a cup. ' + n.name + ' remembers your name when you leave, which in the Imperial City is worth more than the cup.'), SYS('A connection at court.','boon')], {id:'m_imperial'}); } else NC.show('Ignored', [P('They look through you until you leave.')], {id:'m_imperial'}); }},
  {t:'Leave them to it', fn:()=>NC.go('m_imperial')}]});
/* Celestial Academy — three categories (canon) */
NC.SC.academy_join = st => ({title:'The Celestial Academy', kind:'story', body:[P('The Celestial Academy does not take from cities or sects. It takes from the whole country, and it takes very few. Your name reached it.'),
  P('There are three kinds of people here, the instructor explains: those who will command armies, those who will govern, and the third category — those nobody sees, and when they are seen, blood flows.')],
 choices:[
  {t:'Military: commanders', hint:'The border, war, rank', fn:()=>NC.joinAcademy(st,'military')},
  {t:'Political: governors', hint:'Court, standing, influence', fn:()=>NC.joinAcademy(st,'political')},
  {t:'The third category: assassins', risk:true, hint:'Contracts, stones, and blood', fn:()=>NC.joinAcademy(st,'assassin')},
  {t:'Decline', fn:()=>{ st.roll = 0; NC.proceed(); }}]});
NC.joinAcademy = function(st, cat){ st.affil.academy = cat; NC.deed(st,'academy'); st.place = 'imperial'; st.rep += 4; st.roll = 0; NC.note(st,'Entered the Celestial Academy ('+cat+') at '+st.age+'.');
  NC.show('Admitted', [P('A token of white jade, a room in a palace you cannot afford to have looked at a week ago, and a hundred students who all assume they are better than you.'), SYS('<b>Celestial Academy, ' + {military:'military', political:'political', assassin:'third'}[cat] + ' category.</b> Find it in the Imperial City.','boon')]); };
NC.SC.academy = st => {
  const cat = st.affil.academy, ch = [];
  ch.push({t:'Attend lectures', cost:'1 month', fn:()=>{ NC.passMonths(st,1); if(st.dead) return NC.proceed(); NC.insight(st, 6); st.attrs.comp += NC.chance(.3)?1:0; st.roll = 1; NC.show('Lectures', [P('An instructor who has killed more people than you have met explains, patiently, how force moves through a blade.'), SYS('Dao insight gained.')]); }});
  if(cat === 'military') ch.push({t:'Request a posting at the Duan Ren Border', fn:()=>{ st.affil.army = st.affil.army || {rank:1, merit:0, fief:0}; st.affil.army.rank = Math.max(1, st.affil.army.rank); st.place = 'border'; NC.passDays(st, 14); NC.show('Posted', [P('You ride east with a letter that makes you an officer the day you arrive.'), SYS('You hold an officer\'s rank at the border.','boon')]); }});
  if(cat === 'political') ch.push({t:'Work the court', cost:'2 months', fn:()=>{ NC.passMonths(st,2); if(st.dead) return NC.proceed(); st.standing += 1; st.rep += 2; st.silver += 120; st.roll = 2; NC.show('The Court', [P('Two months of banquets, favours, and remembering which minister hates which.'), SYS('Standing, renown and silver rise.')]); }});
  if(cat === 'assassin') ch.push({t:'Take a contract', risk:true, hint:'Kill a target · purity stones', fn:()=>{ const t = NC.makeNpc(st, {sur:NC.pick(NC.SUR.concat(NC.CANON_SUR)), realm:st.realm, layer:NC.clamp(st.layer+NC.ri(0,2),1,9)});
    const f = NC.human(st, {name:t.name, male:t.male, realm:t.realm, layer:t.layer, lethal:true, killText:'Killed on a contract that went wrong.'}); NC.startFight(st, f, {type:'contract', mercy:false, name:t.name}); st.fight.foe.hp = Math.round(st.fight.foe.hp*0.7); NC.go('fight'); }});
  ch.push({t:'Back', fn:()=>NC.go('m_imperial'), back:true});
  return {title:'The Celestial Academy', body:[P('White jade, quiet corridors, and the sense of being measured at every step.')], choices:ch};
};
NC.AFTER.contract = function(st, res, ctx){ st.roll = 0;
  if(res.outcome === 'win'){ st.kills++; NC.deed(st,'first_kill'); NC.karma(st, -8); st.purity += NC.ri(6,12) + st.realm*2;
    if(NC.chance(0.25)) { const clan = NC.clanOfName(ctx.name); if(clan) NC.grudge(st, 'clan:'+clan, 'the '+clan+' clan', 50, {realm:Math.min(3,st.realm+1), layer:5}, 'clan'); }
    return NC.show('Done', [P('Nobody saw you. That is the whole art.'), SYS('Contract complete. Purity stones paid. Alignment falls.','boon')]); }
  return NC.show('Failed', [P('The target lives, and now knows your face.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
/* Holy Courtyard */
NC.SC.ev_courtyard_recruit = st => ({title:'The Holy Courtyard', body:[P('The Holy Courtyard of Xue Yue is recruiting the country\'s young talents, to counterbalance the sects. A recruiter in white has come to find you personally.')],
 choices:[{t:'Join the Holy Courtyard', fn:()=>{ st.affil.courtyard = true; NC.deed(st,'courtyard'); st.rep += 3; st.roll = 0; NC.show('Joined', [P('A white robe, a stipend, and a great many people in the sects who will now dislike you.'), SYS('<b>Holy Courtyard of Xue Yue.</b> A pill stipend, missions, and politics.','boon')]); }},
          {t:'Decline', fn:()=>{ st.roll = 0; NC.proceed(); }}]});
NC.SC.courtyard = st => ({title:'The Holy Courtyard', body:[P('A courtyard of white stone and ambition. Everyone here has been told they are the future of Xue Yue.')],
 choices:[{t:'Take a courtyard mission', cost:'1 month', risk:true, fn:()=>{ NC.passMonths(st,1); if(st.dead) return NC.proceed(); NC.fight(st, NC.human(st, {name:'a rogue cultivator', realm:st.realm, layer:NC.clamp(st.layer+1,1,9), lethal:true, killText:'Killed on a Holy Courtyard mission.'}), {type:'generic', title:'Mission', criminal:true}); }},
          {t:'Back', fn:()=>NC.go('m_imperial'), back:true}]});
/* The border: war with Mo Yue (canon) */
NC.SC.m_border = st => {
  const A = st.affil.army, ranks = ['','Soldier','Officer','General'];
  const ch = [];
  if(!A) ch.push({t:'Enlist with the Chi Xie troops', hint:'Become a soldier', fn:()=>{ st.affil.army = {rank:1, merit:0, fief:0}; st.roll = 0; NC.show('Enlisted', [P('They give you armour that belonged to someone, a horse that does not like you, and a place in the line.'), SYS('You are a soldier of Xue Yue.')]); }});
  else {
    ch.push({t:'Ride patrol', cost:'1 month', risk:true, fn:()=>{ NC.passMonths(st,1); if(st.dead) return NC.proceed(); if(NC.chance(0.55)) NC.fight(st, NC.human(st, {name:'a Mo Yue scout', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(-1,1),1,9), lethal:true, killText:'Killed on patrol at the Duan Ren Border.'}), {type:'war', merit:2, mercy:false}); else { A.merit += 1; st.roll = 1; NC.show('Patrol', [P('A month of dust and nothing. Nothing is a good result at the border.'), SYS('+1 merit.')]); } }});
    ch.push({t:'Join the battle line', cost:'1 month', risk:true, hint:'Great merit · great danger', fn:()=>{ NC.passMonths(st,1); if(st.dead) return NC.proceed(); NC.fight(st, NC.human(st, {name:'a Mo Yue officer', realm:Math.max(st.realm, 1), layer:NC.clamp(st.layer+NC.ri(1,3),1,9), lethal:true, mult:1.1, killText:'Killed in battle against Mo Yue at the Duan Ren Border.'}), {type:'war', merit:6, mercy:false}); }});
  }
  ch.push(back);
  return {title:'The Duan Ren Border', body:[P('Mo Yue has no sects. It is one country with one will, and that is why it is stronger. Here, Xue Yue holds the line with cavalry and stubbornness.'), A ? SYS('<b>' + ranks[A.rank] + '</b> · merit ' + A.merit + (A.fief ? ' · Marquis with a fief' : '')) : null], choices:ch};
};
NC.AFTER.war = function(st, res, ctx){ st.roll = 0; const A = st.affil.army;
  if(res.outcome === 'win'){ A.merit += ctx.merit; st.kills++; NC.seed(st,'death'); st.combatExp++;
    let up = null;
    if(A.rank === 1 && A.merit >= 12){ A.rank = 2; NC.deed(st,'officer'); up = 'You are made an officer.'; }
    else if(A.rank === 2 && A.merit >= 40 && !A.fief){ A.fief = 1; A.rank = 3; NC.deed(st,'marquis'); st.standing += 3; st.rep += 5; up = 'You are made a Marquis, with a fief of your own.'; NC.note(st,'Made a Marquis at '+st.age+'.'); }
    return NC.show('Battle', [P('You live. Some of the people next to you in the line do not.'), SYS('+' + ctx.merit + ' merit.' + (up ? ' <b>' + up + '</b>' : ''), up ? 'boon' : '')]); }
  return NC.show('Battle', [P('You are carried back behind the line.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
/* Death Game → Great Competition of Xue Yue (canon) */
NC.SC.death_game = st => ({title:'The Death Game', kind:'story', body:[P('An invitation with no signature: the Death Game, in the black poisonous fog. Inside, kill anyone as you please — the only rule is to kill. Those who walk out may enter the Great Competition of Xue Yue.')],
 choices:[{t:'Walk into the fog', risk:true, hint:'Three lethal fights in a row', fn:()=>{ st.flags.dgRound = 1; NC.go('dg_round'); }}, {t:'Burn the invitation', fn:()=>{ st.roll = 0; NC.proceed(); }}]});
NC.SC.dg_round = st => ({title:'In the Fog · ' + st.flags.dgRound + ' of 3', body:[P(NC.pick(['Shapes move in the fog. One of them stops moving toward someone else and starts moving toward you.', 'You hear someone scream, and then not scream.', 'The fog tastes of iron. Somebody has been bleeding here for a while.']))],
 choices:[{t:'Hunt', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'a contestant in the fog', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), lethal:true, killText:'Killed in the Death Game, in the black fog.'}), {type:'dg', mercy:false})},
          {t:'Hide and wait', hint:'Perception', fn:()=>{ if(NC.chance(0.35 + (st.attrs.per-10)*0.03)) NC.AFTER.dg(st, {outcome:'win', hid:true}); else NC.fight(st, NC.human(st, {name:'a hunter in the fog', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(1,2),1,9), lethal:true, killText:'Found hiding in the Death Game.'}), {type:'dg', mercy:false}); }}]});
NC.AFTER.dg = function(st, res){
  if(res.outcome !== 'win'){ st.roll = 0; st.flags.dgRound = 0; return NC.show('Out of the Fog', [P('You crawl out of the fog the wrong way. Your Death Game is over.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); }
  if(!res.hid){ st.kills++; NC.seed(st,'death'); }
  st.flags.dgRound++;
  if(st.flags.dgRound > 3){ NC.deed(st,'death_game'); st.rep += 4; st.flags.dgRound = 0; return NC.go('great_comp'); }
  NC.go('dg_round');
};
NC.SC.great_comp = st => ({title:'The Great Competition of Xue Yue', kind:'story', body:[P('It is the era of the geniuses. Every young power in Xue Yue is here, and the eight high officials of the country are watching from the top of the stands, because some of them are about to be replaced.')],
 choices:[{t:'Fight for a place among the eight', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'one of the eight high officials', realm:Math.max(2, st.realm), layer:Math.min(9, (st.realm >= 2 ? st.layer : 5) + NC.ri(1,3)), lethal:false, mult:1.15, style:{press:3,gather:3,guard:3}}), {type:'gc', mercy:false})},
          {t:'Withdraw with your honour', fn:()=>{ st.roll = 0; NC.show('Withdrawn', [P('You leave the stands knowing exactly how far you have to go.')]); }}]});
NC.AFTER.gc = function(st, res){ st.roll = 0;
  if(res.outcome === 'win'){ NC.deed(st,'high_official'); st.rep += 10; st.standing += 3; st.items.life_jade++; NC.note(st,'Became one of the eight high officials of Xue Yue at '+st.age+'.');
    NC.rumor(st, st.name + ' is now one of the eight high officials of Xue Yue.');
    return NC.show('High Official', [P('The stands stand up. All of them.'), SYS('<b>You are one of the eight high officials of Xue Yue.</b> The court sends a life-preserving jade, which tells you exactly how many people will now want you dead.','boon')]); }
  return NC.show('Defeated', [P('You lose to someone who has been preparing for this since before you could walk.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
/* The fall of Yun Hai — canon world event (the Holy Courtyard destroyed it) */
NC.SC.yunhai_fall = st => ({title:'The Fall of Yun Hai', kind:'story', body:[P('They come at dawn: the Holy Courtyard of Xue Yue, with an army behind it and traitors already inside the gate. The Yun Hai Sect is going to fall today. Nothing you do will change that.'),
  P('What you do will change what you are, afterwards.')],
 choices:[
  {t:'Defend the sect', risk:true, hint:'Lethal', fn:()=>NC.fight(st, NC.human(st, {name:'a Holy Courtyard elite', realm:Math.max(st.realm,2), layer:Math.min(9, st.layer+2), lethal:true, mult:1.1, killText:'Killed defending the Yun Hai Sect on the day it fell.'}), {type:'yh_fall', mercy:false})},
  {t:'Flee into the mountains', fn:()=>NC.yunhaiAfter(st, 'fled')},
  {t:'Open a side gate for them', risk:true, hint:'Betrayal · they will reward you', fn:()=>NC.yunhaiAfter(st, 'betrayed')}]});
NC.AFTER.yh_fall = (st, res) => NC.yunhaiAfter(st, res.outcome === 'win' ? 'defended' : 'lost');
NC.yunhaiAfter = function(st, how){
  st.flags.yunhaiFallen = true; st.roll = 0; NC.deed(st,'yunhai_fall');
  st.sect = null; st.place = 'yangzhou';
  if(how === 'betrayed'){ NC.karma(st, -30); NC.deed(st,'betrayer'); st.affil.courtyard = true; NC.deed(st,'courtyard'); st.purity += 20; NC.infamy(st, 4);
    return NC.show('The Side Gate', [P('You open it. They pour through. Later, in a clean white robe, you are told you made the right choice. You find you can sleep — not well, but you can.'), SYS('You joined the Holy Courtyard by betrayal. +20 purity stones. Alignment falls hard.','warn')]); }
  NC.rumor(st, 'The Yun Hai Sect has fallen to the Holy Courtyard of Xue Yue.');
  if(how === 'defended'){ NC.karma(st, 10); st.rep += 5; NC.grudge(st, 'org:courtyard', 'the Holy Courtyard', 50, {realm:3, layer:2}, 'clan');
    return NC.show('The Last Defenders', [P('You hold a gate for an hour that should have fallen in a minute. It falls anyway. You walk out of the ruins carrying someone who would otherwise have died there.'), SYS('Yun Hai is gone. The Holy Courtyard remembers who held the gate.','warn')]); }
  if(how === 'lost') return NC.show('Ruins', [P('You wake in the ruins two days later, under a beam that saved your life by falling on you.'), SYS('Yun Hai is gone.','warn')]);
  return NC.show('The Mountains', [P('You run. From a ridge you watch the smoke go up over the place you trained for years.'), SYS('Yun Hai is gone.','warn')]);
};

/* ---------------- register world events into the deck ---------------- */
NC.EVENTS.push(
 {id:'ev_clue',        w:2.5, cd:30, cond:st => Object.keys(NC.TRAILS).some(id => st.clues[id] === undefined) && (wildHere(st) || cityHere(st))},
 {id:'ev_fake_map',    w:2,   cd:40, cond:st => cityHere(st) && st.silver >= 120},
 {id:'ev_fake_map_trap',w:20, cd:1,  once:true, cond:st => st.flags.fakeMap},
 {id:'ev_lecture',     w:2.5, cd:24, cond:st => st.age >= 15},
 {id:'ev_slavers',     w:2,   cd:36, cond:st => wildHere(st) || st.place === 'border'},
 {id:'ev_dying_master',w:2,   cd:48, cond:st => wildHere(st) && st.realm >= 1},
 {id:'ev_courtyard_recruit', w:3, cd:60, once:true, cond:st => !st.affil.courtyard && !st.sect && st.age <= 25 && st.realm >= 2 && !st.flags.yunhaiFallen}
);
