/* =====================================================================
   Project Nine Clouds — fates.js  (v6: bonds, standing and consequence)
   People remember. Friends warn you, fight beside you, buy you out of chains,
   ask for help and sometimes sell you. Rivals turn into enemies, enemies go
   after your family, and feuds can be ended in blood or in silver. Renown,
   infamy, prestige and alignment open doors and close them. Every state you
   can survive in has a way forward.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};
(function(){

/* ---------------- people helpers ---------------- */
const _makeNpc = NC.makeNpc;
NC.makeNpc = function(st, o){ const n = _makeNpc(st, o); if(n.loyal === undefined) n.loyal = Math.round(NC.rnd()*100); return n; };
NC.everyone = st => st.people.concat(st.family).filter(p => p.alive);
NC.friends = (st, min) => NC.everyone(st).filter(p => p.bond >= (min||50) && p.hostility < 30);
NC.strongFriends = (st, min) => NC.friends(st, min).filter(p => !p.mortal && NC.tier(p.realm,p.layer) >= NC.tier(st.realm,st.layer) - 2);
NC.rivals = (st, min) => st.people.filter(p => p.alive && p.hostility >= (min||50));
NC.prestige = st => (st.standing||0) + Math.floor(st.rep/4) - Math.floor(st.infamy/3) - (st.status.slave ? 8 : 0);
NC.prestigeWords = v => v >= 12 ? 'illustrious' : v >= 7 ? 'esteemed' : v >= 3 ? 'respectable' : v >= 0 ? 'unremarkable' : v >= -4 ? 'looked down on' : 'despised';
NC.inSect = st => !!st.sect && NC.SECTS[st.sect.id] && st.place === NC.SECTS[st.sect.id].place;
NC.crime = (st) => { st.flags.crimeAt = NC.mIdx(st); };
const pron = (n, cap) => { const w = n.male ? 'he' : 'she'; return cap ? w[0].toUpperCase()+w.slice(1) : w; };
const his = n => n.male ? 'his' : 'her';
const backTo = id => ({t:'Back', fn:()=>NC.go(id), back:true});

/* ---------------- monthly: rivals harden, enemies reach for your family, friends act ---------------- */
const _worldMonth = NC.worldMonth;
NC.worldMonth = function(st){
  _worldMonth(st);
  if(st.dead) return;
  const now = NC.mIdx(st);
  // a bitter rival can become an active enemy
  NC.rivals(st, 60).forEach(p => {
    if(!st.enemies.find(e => e.key === 'npc:' + p.id) && NC.chance(0.03)){
      NC.grudge(st, 'npc:' + p.id, p.name, p.hostility, {realm:p.realm, layer:p.layer}, 'person');
      NC.rumor(st, p.name + ' has been asking people where you sleep.');
    }
  });
  // infamy fades if you keep your hands clean
  if(st.infamy > 0 && st.month === 1 && (st.flags.crimeAt === undefined || now - st.flags.crimeAt >= 12)){
    st.infamy = Math.max(0, st.infamy - (st.karma >= 20 ? 3 : 2));
    if(st.status.wanted && st.infamy < 10){ st.status.wanted = false; NC.rumor(st, 'The notice with your face on it has finally rotted off the city gate.'); }
  }
  // someone outside buys you out of the arena
  if(st.status.slave && !st.flags.rescueAt){
    const f = NC.friends(st, 60)[0];
    if(f && NC.chance(0.06)) { st.flags.rescueAt = now; st.queue.push({at:now, ev:'fate_ransom', id:f.id}); }
  }
  // enemies strike at your family
  const hard = st.enemies.filter(e => e.grudge >= 70);
  const fam = st.family.filter(f => f.alive);
  if(hard.length && fam.length && !st.status.slave && NC.chance(0.025) && (st.flags.famHitAt === undefined || now - st.flags.famHitAt > 30)){
    st.flags.famHitAt = now; st.queue.push({at:now, ev:'fate_family_hit', key:NC.pick(hard).key, id:NC.pick(fam).id});
  }
  // a founded house pays, and draws attention
  if(st.house){ st.silver += 20 + st.house.members*6; if(st.month === 6) st.rep += 1; }
  if(st.elder) { st.items.qi_pill += 1; if(st.sect) st.sect.contrib += 8; }
};

/* ---------------- threats: friends can warn you or stand with you ---------------- */
const _threat = NC.threatCheck;
NC.threatCheck = function(st){
  const th = _threat(st);
  if(!th) return null;
  const f = NC.friends(st, 55).filter(p => !p.mortal || p.bond >= 75);
  if(f.length && th.id !== 'th_bounty'){
    const w = NC.pick(f);
    if(NC.chance(0.18 + w.bond/400 + (w.loyal||50)/500)) return {id:'fate_warned', data:{id:w.id, threat:th.id, key:(th.data||{}).key}};
  }
  // a disloyal acquaintance sells you out: the threat comes with no warning, and you learn who
  const sellers = NC.everyone(st).filter(p => p.bond >= 15 && p.bond < 55 && (p.loyal||50) < 25 && !st.family.includes(p));
  if(sellers.length && NC.chance(0.25)){ const s = NC.pick(sellers); st.flags.soldBy = s.id; }
  return th;
};
NC.SC.fate_warned = (st, d) => {
  const f = NC.person(st, d.id), e = st.enemies.find(x => x.key === d.key);
  const what = {th_assassin:'a killer has been paid to visit you at night', th_poison:'someone in your kitchen has been bought', th_ambush:'men are waiting on the road you take', th_cripple:'an elder has been sent to break your dantian', th_frame:'witnesses are being paid to swear you killed a man'}[d.threat] || 'something is coming for you';
  return {title:'A Warning', body:[P(f.name + ' finds you before it happens, out of breath. "' + (e ? e.name : 'Someone') + '," ' + pron(f) + ' says. "' + what.charAt(0).toUpperCase() + what.slice(1) + '."'),
    SYS('Your bond with ' + f.name + ' paid for itself today.', 'boon')],
   choices:[
    {t:'Turn the trap around', risk:true, hint:'Strike first', fn:()=>{ f.bond = Math.min(100, f.bond + 5); NC.fight(st, NC.human(st, {name:'the agent of ' + (e ? e.name : 'your enemy'), realm:e ? e.realm : st.realm, layer:e ? Math.max(1, e.layer - 1) : st.layer, lethal:true, killText:'Killed by the agent you tried to ambush.'}), {type:'fate_turned', key:d.key}); }},
    {t:'Disappear for a while', cost:'2 months', fn:()=>{ NC.passMonths(st, 2); if(st.dead) return NC.proceed(); f.bond = Math.min(100, f.bond + 5); st.roll = 0; NC.show('Gone to Ground', [P('You sleep somewhere else for two months. When you come back, the trap has been taken down.')]); }},
    {t:'Go to the magistrate with ' + f.name + '\'s word', hint:'Renown and prestige count', fn:()=>{ st.roll = 0; if(NC.chance(0.25 + NC.prestige(st)*0.04)){ if(e) e.grudge = Math.max(0, e.grudge - 25); NC.show('The Law', [P('With a witness and a name people respect, the magistrate acts. ' + (e ? e.name + ' is fined, and warned, and furious.' : '')), SYS('The grudge cools.','boon')]); } else NC.show('The Law', [P('The magistrate listens politely and does nothing. Your name does not carry enough weight yet.')]); }}]};
};
NC.AFTER.fate_turned = function(st, res, ctx){ st.roll = 0; const e = st.enemies.find(x => x.key === ctx.key);
  if(res.outcome === 'win'){ if(e) e.grudge = Math.max(0, e.grudge - 20); st.rep += 1; return NC.show('Turned', [P('They came to spring a trap and walked into one.'), SYS('The grudge weakens. They will be more careful now.','boon')]); }
  return NC.show('Beaten', [P('Warned, and still beaten.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
// stand-by allies in the threat scenes
['th_assassin','th_ambush','th_bounty','th_cripple'].forEach(id => {
  const base = NC.SC[id];
  NC.SC[id] = (st, d) => {
    const sc = base(st, d);
    if(st.flags.soldBy){ const s = NC.person(st, st.flags.soldBy); st.flags.soldBy = null;
      if(s){ s.hostility = Math.max(s.hostility, 40); s.bond = 0; NC.remember(s, 'sold you to your enemies'); sc.body.push(SYS('Later you learn who told them where to find you: <b>' + s.name + '</b>.', 'warn')); } }
    const ally = NC.strongFriends(st, 65).filter(p => !st.family.includes(p) || p.bond >= 80)[0];
    if(ally) sc.choices.splice(1, 0, {t:'Shout for ' + ally.name, hint:'Bond ' + ally.bond + ' · ' + NC.realmName(ally.realm, ally.layer), fn:()=>{
      const foe = NC.human(st, {name: id === 'th_cripple' ? 'the elder' : 'your attacker', realm:Math.max(st.realm,1), layer:Math.min(9, st.layer + 2), lethal: id !== 'th_cripple', mult:0.7, killText:'Killed, with ' + ally.name + ' fighting beside you.'});
      NC.fight(st, foe, {type:'fate_ally', id:ally.id, key:(d||{}).key, mercy:false}); }});
    return sc;
  };
});
NC.AFTER.fate_ally = function(st, res, ctx){ st.roll = 0; const a = NC.person(st, ctx.id);
  a.bond = Math.min(100, a.bond + 8); NC.remember(a, 'fought beside you when you were attacked');
  const hurt = NC.chance(res.outcome === 'win' ? 0.12 : 0.35);
  if(hurt && !a.mortal && NC.chance(0.3)){ a.alive = false; NC.note(st, a.name + ' died defending you at ' + st.age + '.'); const e = st.enemies.find(x => x.key === ctx.key);
    if(e) e.grudge += 10; return NC.show('The Price', [P(res.outcome === 'win' ? 'You win. ' + a.name + ' does not get up.' : 'You both lose, and only you live.'), SYS(a.name + ' died for you. Your enemies have taken something they cannot give back.','warn')]); }
  if(res.outcome === 'win'){ const e = st.enemies.find(x => x.key === ctx.key); if(e) e.grudge = Math.max(0, e.grudge - 10);
    return NC.show('Together', [P('Back to back, it is not even close.'), SYS('Bond with ' + a.name + ' deepens.','boon')]); }
  return NC.show('Together', [P('You lose together, and drag each other out.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };

/* ---------------- family in the line of fire ---------------- */
NC.SC.fate_family_hit = (st, d) => {
  const f = NC.person(st, d.id), e = st.enemies.find(x => x.key === d.key) || {name:'your enemies', realm:st.realm, layer:st.layer};
  if(!f || !f.alive) return {title:'News', body:[P('A letter from home, delayed. Nothing you can act on now.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  const dead = NC.chance(f.mortal ? 0.45 : 0.25);
  if(dead){ f.alive = false; NC.note(st, 'Your ' + f.rel + ', ' + f.name + ', was killed by ' + e.name + ' at ' + st.age + '.'); }
  else { NC.remember(f, 'was beaten because of you'); f.bond = Math.max(0, f.bond - (st.karma < 0 ? 15 : 5)); }
  return {title: dead ? 'Blood at Home' : 'A Warning at Home', kind:'story', body:[
    P(dead ? 'The letter is short, because there is very little to say. ' + e.name + ' could not reach you, so they reached your ' + f.rel + ' instead. ' + f.name + ' is dead.'
           : e.name + ' could not reach you, so they reached your ' + f.rel + '. ' + f.name + ' will live. ' + (st.karma < 0 ? pron(f,true) + ' knows exactly whose enemies did it, and whose fault that is.' : 'The message is for you.')),
    SYS(dead ? 'Your feud has cost you family.' : 'Your feud has reached your family.', 'warn')],
   choices:[
    {t:'Go after them', risk:true, hint:'Avenge', fn:()=>NC.fight(st, NC.human(st, {name:'the ones who did it, sent by ' + e.name, realm:e.realm||st.realm, layer:Math.min(9,(e.layer||st.layer)+1), lethal:true, killText:'Killed seeking vengeance on ' + e.name + '.'}), {type:'fate_avenge', key:d.key, mercy:false})},
    {t:'Move your family somewhere safer', cost:'300 silver', off: st.silver < 300, fn:()=>{ st.silver -= 300; st.flags.famHitAt = NC.mIdx(st) + 60; NC.everyone(st).filter(x => st.family.includes(x)).forEach(x => x.bond = Math.min(100, x.bond + 6)); st.roll = 0; NC.show('Moved', [P('A smaller house, a different city, a different name on the door. They are safer. They are also further from you.')]); }},
    {t:'Swallow it, for now', fn:()=>{ st.roll = 0; NC.karma(st, 1); NC.proceed(); }}]};
};
NC.AFTER.fate_avenge = function(st, res, ctx){ st.roll = 0; const e = st.enemies.find(x => x.key === ctx.key);
  if(res.outcome === 'win'){ st.kills++; NC.deed(st,'avenged'); if(e) e.grudge = Math.max(0, e.grudge - 25); st.rep += 2; NC.karma(st, -2);
    return NC.show('Avenged', [P('It does not bring anybody back. It does make the next person think twice.'), SYS('The grudge weakens. Your name gets harder.','boon')]); }
  return NC.show('Failed', [P('You came for revenge and left with nothing but more wounds.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };

/* ---------------- ending feuds ---------------- */
NC.SC.m_feuds = st => {
  const list = st.enemies.filter(e => e.grudge > 0).sort((a,b) => b.grudge - a.grudge);
  const ch = [];
  list.slice(0, 5).forEach(e => ch.push({t:e.name, hint:(e.grudge >= 80 ? 'blood feud' : e.grudge >= 40 ? 'hunting you' : 'resentful') + ' · ' + NC.realmName(e.realm, e.layer), fn:()=>NC.go('feud', {key:e.key})}));
  ch.push(backTo('m_people'));
  return {title:'Feuds', body:[P(list.length ? 'Every grudge in Xue Yue can be ended. The question is only what it costs, and who pays.' : 'Nobody wants you dead. Enjoy it.')], choices:ch};
};
NC.SC.feud = (st, d) => {
  const e = st.enemies.find(x => x.key === d.key);
  if(!e) return {title:'Feud', body:[P('It is over.')], choices:[backTo('m_feuds')]};
  const price = Math.round(e.grudge * (e.kind === 'clan' ? 8 : 4)), stones = Math.max(4, Math.round(e.grudge/6));
  const yours = NC.tier(st.realm, st.layer), theirs = NC.tier(e.realm, e.layer);
  const patron = NC.strongFriends(st, 70).find(p => NC.tier(p.realm,p.layer) > theirs) || (st.deeds.includes('high_official') ? {name:'your office'} : null) || (st.affil.academy === 'political' ? {name:'your friends at court'} : null);
  return {title:e.name, body:[P(e.kind === 'clan' ? 'A clan does not forgive. It negotiates.' : 'Grudges between people end in three ways: one of you dies, one of you pays, or someone bigger tells you both to stop.'),
    SYS('Grudge ' + e.grudge + ' · their strength: the ' + NC.realmName(e.realm, e.layer) + (yours > theirs + 3 ? ' · <b>you are now far stronger</b>' : yours < theirs - 3 ? ' · they are far stronger' : ''))],
   choices:[
    {t:'Pay the blood price', cost:price + ' silver', off: st.silver < price, fn:()=>{ st.silver -= price; e.grudge = 0; st.roll = 0; NC.show('Paid', [P('It costs what it costs. They take it, and they stop.'), SYS('The feud with ' + e.name + ' is over.','boon')], {id:'m_feuds'}); }},
    {t:'Pay in purity stones', cost:stones + ' stones', off: st.purity < stones, fn:()=>{ st.purity -= stones; e.grudge = 0; st.roll = 0; NC.show('Paid', [P('Stones change hands in a back room. Nobody shakes on it.'), SYS('The feud is over.','boon')], {id:'m_feuds'}); }},
    {t:'Ask ' + (patron ? patron.name : 'someone powerful') + ' to mediate', off:!patron, hint: patron ? 'Affinity and standing' : 'You need a strong friend, or office', fn:()=>{ st.roll = 0; if(NC.chance(0.45 + NC.prestige(st)*0.03)){ e.grudge = Math.max(0, e.grudge - 60); if(patron.bond !== undefined) patron.bond -= 5;
      NC.show('Mediated', [P(patron.name + ' speaks to them. They do not like it. They listen.'), SYS('The grudge falls sharply.','boon')], {id:'m_feuds'}); } else { e.grudge += 10; NC.show('Refused', [P('They will not be told. The insult of being asked makes it worse.'), SYS('The grudge rises.','warn')], {id:'m_feuds'}); } }},
    {t:'Go to them and settle it yourself', risk:true, hint: yours > theirs + 3 ? 'They may simply yield' : 'Their champion will meet you', fn:()=>{
      if(yours > theirs + 3 && NC.chance(0.6)){ e.grudge = 0; st.rep += 2; st.roll = 0; return NC.show('Yielded', [P('You walk into their hall alone. Nobody stands up. After a while, somebody bows.'), SYS(e.name + ' yields. The feud is over, and everyone knows why.','boon')], {id:'m_feuds'}); }
      NC.fight(st, NC.human(st, {name:'the champion of ' + e.name, realm:e.realm, layer:Math.min(9, e.layer + 1), lethal:true, mult:1.05, killText:'Killed by the champion of ' + e.name + '.'}), {type:'feud_settle', key:e.key}); }},
    backTo('m_feuds')]};
};
NC.AFTER.feud_settle = function(st, res, ctx){ st.roll = 0; const e = st.enemies.find(x => x.key === ctx.key);
  if(res.outcome === 'win'){ if(e){ e.grudge = Math.max(0, e.grudge - 50); } st.rep += 2;
    return NC.show('Settled', [P('Their champion falls. In this world, that is an argument.'), SYS(e && e.grudge === 0 ? 'The feud is over.' : 'The grudge is broken in half. They are frightened now — and frightened people are dangerous in new ways.','boon')], {id:'m_feuds'}); }
  if(e) e.grudge += 10; return NC.show('Humiliated', [P('You came to end it and made it worse.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };

/* ---------------- clearing your name ---------------- */
NC.SC.m_name = st => {
  const ch = [];
  const fine = 40 * st.infamy, stones = Math.ceil(st.infamy * 1.2);
  ch.push({t:'Pay off the bounty and the magistrates', cost:fine + ' silver', off: st.silver < fine || !NC.place(st).city, hint: NC.place(st).city ? '' : 'Only in a city', fn:()=>{ st.silver -= fine; st.infamy = Math.min(st.infamy, 5); st.status.wanted = false; st.roll = 0; NC.show('Cleared', [P('Money does not wash blood off. It does take your face off the gate.'), SYS('No longer wanted.','boon')]); }});
  ch.push({t:'Pay in purity stones, quietly', cost:stones + ' stones', off: st.purity < stones, fn:()=>{ st.purity -= stones; st.infamy = Math.min(st.infamy, 6); st.status.wanted = false; st.roll = 0; NC.show('Cleared', [P('In the Imperial City, the right stones in the right sleeve make a warrant disappear.'), SYS('No longer wanted.','boon')]); }});
  ch.push({t:'Serve at the Duan Ren Border for amnesty', cost:'6 months', risk:true, hint:'The army forgives what the cities do not', fn:()=>{ st.place = 'border'; st.affil.army = st.affil.army || {rank:1, merit:0, fief:0};
    for(let i = 0; i < 6 && !st.dead; i++){ NC.passMonths(st, 1); if(NC.chance(0.18)){ st.injury += NC.ri(1,3); if(st.injury >= 9 && NC.chance(0.3)) NC.kill(st, 'Killed at the border while serving for amnesty.'); } }
    if(st.dead) return NC.proceed(); st.affil.army.merit += 6; st.infamy = Math.max(0, st.infamy - 12); st.status.wanted = st.infamy >= 18; st.roll = 0;
    NC.show('Amnesty', [P('Six months on the line. Your officer signs a paper that says you are somebody else now: a soldier of Xue Yue.'), SYS('Infamy falls sharply. +6 merit.','boon')]); }});
  const voucher = NC.friends(st, 70).find(p => p.realm >= 2) || (st.affil.academy ? {name:'the Celestial Academy'} : null) || (st.affil.courtyard ? {name:'the Holy Courtyard'} : null);
  ch.push({t:'Have ' + (voucher ? voucher.name : 'someone respected') + ' vouch for you', off:!voucher, hint: voucher ? 'Their standing for yours' : 'You need a respected friend or patron', fn:()=>{ st.roll = 0; if(NC.chance(0.5 + NC.prestige(st)*0.03)){ st.infamy = Math.max(0, st.infamy - 10); st.status.wanted = st.infamy >= 18; if(voucher.bond !== undefined) voucher.bond -= 8; NC.show('Vouched For', [P(voucher.name + ' puts their name next to yours. It is enough.'), SYS('Infamy falls.','boon')]); } else NC.show('Not Enough', [P('Even ' + voucher.name + '\'s word is not enough to outweigh what you did.')]); }});
  ch.push({t:'Lie low in the wilds', cost:'4 months', fn:()=>{ NC.passMonths(st, 4); if(st.dead) return NC.proceed(); st.infamy = Math.max(0, st.infamy - 3); st.status.wanted = st.infamy >= 18; st.roll = 0; NC.show('Forgotten, a Little', [P('Four months of caves and cold food. People forget faces faster than they forget names.'), SYS('Infamy falls a little.')]); }});
  ch.push(back);
  return {title:'Your Name', body:[P('Infamy does not fade while people still have reasons to say your name. Give them fewer, or make it worth their while to stop.'), SYS('Infamy <b>' + st.infamy + '</b>' + (st.status.wanted ? ' · <b>wanted</b>' : '') + ' · it also fades by itself each new year you commit no crime.')], choices:ch};
};

/* ---------------- slavery: more than one way out ---------------- */
const _slaveHub = NC.SC.slave_hub;
NC.SC.slave_hub = st => {
  const sc = _slaveHub(st); const s = st.status.slave;
  s.trust = s.trust || 0;
  sc.body.push(SYS('Your master\'s trust: <b>' + s.trust + ' / 10</b>. Purity stones: ' + st.purity + '.'));
  const fellow = st.people.find(p => p.alive && p.tag === 'fellow slave');
  sc.choices.splice(2, 0,
    {t:'Labour for the arena master', cost:'2 months', hint:'Trust · no fighting needed', fn:()=>{ NC.passMonths(st, 2); if(st.dead) return NC.proceed(); s.trust++; st.purity += 1;
      if(s.trust >= 10){ st.status.slave = null; NC.deed(st,'freed'); NC.note(st,'Earned freedom by labour at '+st.age+'.'); return NC.show('Released', [P('Years of carrying, cleaning, binding other people\'s wounds. One morning the master tells you to leave and not come back. It is the closest thing to thanks he has.'), SYS('<b>You are free.</b>','boon')]); }
      NC.show('Labour', [P(NC.pick(['You haul bodies out of the arena sand. Nobody thanks you.', 'You patch up a boy who will fight tomorrow. He asks if it hurts to die. You lie.', 'The master watches you work, and says nothing, which is approval.']))]); }},
    {t:'Buy your freedom', cost:'25 stones', off: st.purity < 25, fn:()=>{ st.purity -= 25; st.status.slave = null; NC.deed(st,'freed'); NC.show('Bought', [P('You put the stones on the table one by one. The master counts them twice. You walk out.'), SYS('<b>You are free.</b>','boon')]); }},
    fellow ? {t:'Plot a revolt with ' + fellow.name, risk:true, hint:'Bond ' + fellow.bond, off: fellow.bond < 45, fn:()=>{ NC.fight(st, NC.human(st, {name:'the arena guard captain', realm:Math.max(st.realm,1), layer:Math.min(9,(st.layer||1)+2), lethal:true, killText:'Killed in a slave revolt in the Prisoner Arena.'}), {type:'fate_revolt', id:fellow.id, mercy:false}); }}
           : {t:'Talk to the slave in the next cell', cost:'days', fn:()=>{ NC.passDays(st, 6); const n = NC.addPerson(st, NC.makeNpc(st, {tag:'fellow slave', bond:30, realm:Math.max(1, st.realm), layer:NC.ri(2,7)})); NC.show('Through the Wall', [P('A voice through the stone. ' + n.name + ' has been here three years and has a plan, or says so.'), SYS('A fellow slave: ' + n.name + '.')]); }}
  );
  if(fellow && fellow.bond < 45) sc.choices.splice(3, 0, {t:'Share your food with ' + fellow.name, cost:'days', fn:()=>{ NC.passDays(st, 10); fellow.bond += 8; NC.show('Shared', [P('Half a bowl of rice through the bars. It is the most valuable thing either of you owns.'), SYS('Bond with ' + fellow.name + ' deepens.')]); }});
  return sc;
};
NC.AFTER.fate_revolt = function(st, res, ctx){ st.roll = 0; const f = NC.person(st, ctx.id);
  if(res.outcome === 'win'){ st.status.slave = null; NC.deed(st,'freed'); NC.infamy(st, 4); NC.karma(st, 5); f.bond = 90; f.tag = 'friend'; NC.remember(f, 'broke out of the Prisoner Arena with you'); st.place = NC.pick(['duanren','border','celriver']);
    return NC.show('Revolt', [P('The captain goes down and the keys come off his belt and then there are forty of you running. ' + f.name + ' runs beside you the whole way.'), SYS('<b>Free</b> — and wanted, and with a friend for life.','boon')]); }
  if(NC.chance(0.5)){ f.alive = false; NC.note(st, f.name + ' was executed after a failed revolt.'); }
  st.injury += 2; return NC.show('Crushed', [P('The revolt is over in minutes. ' + (f.alive ? f.name + ' is beaten nearly to death.' : f.name + ' is hanged in the arena the next morning, as a lesson.')), SYS('Injury +' + (res.injury + 2) + '.','warn')]); };
NC.SC.fate_ransom = (st, d) => { const f = NC.person(st, d.id);
  if(!f || !f.alive || !st.status.slave) return {title:'—', body:[P('Nothing comes of it.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  return {title:'A Visitor', kind:'story', body:[P('The arena master comes to your cell himself, which he has never done. Behind him is ' + f.name + ', thinner than you remember, holding a purse that must have cost ' + his(f) + ' everything.'),
    SAID('"I told you," ' + f.name + ' says. "I said I would come."')],
   choices:[{t:'Walk out', fn:()=>{ st.status.slave = null; NC.deed(st,'freed'); f.bond = 100; NC.remember(f, 'bought you out of slavery'); NC.note(st, f.name + ' bought your freedom at ' + st.age + '.'); NC.proceed(); }}]};
};

/* ---------------- reputation, prestige, alignment: opportunities and misfortune ---------------- */
NC.SC.ev_challenger = st => { const n = NC.makeNpc(st, {sur:NC.pick(NC.CANON_SUR.concat(NC.SUR)), realm:st.realm, layer:Math.min(9, st.layer + NC.ri(0,2)), tag:'challenger'});
  return {title:'A Challenger', body:[P('Your name has started to mean something, and that means people want to take it from you. ' + n.name + ' blocks the road with a crowd behind ' + (n.male?'him':'her') + ', there to watch you lose.'), SAID('"They say you are good," ' + pron(n) + ' says. "Show me."')],
   choices:[
    {t:'Accept', risk:true, fn:()=>{ NC.addPerson(st, n); NC.fight(st, NC.human(st, {name:n.name, male:n.male, realm:n.realm, layer:n.layer, lethal:false, npcId:n.id}), {type:'fate_challenge', id:n.id}); }},
    {t:'Refuse', fn:()=>{ st.rep = Math.max(0, st.rep - 2); st.roll = 0; NC.show('Refused', [P('You walk past. The crowd jeers. By evening the story is that you were afraid.'), SYS('Renown falls.','warn')]); }}]};
};
NC.AFTER.fate_challenge = function(st, res, ctx){ st.roll = 0; const n = NC.person(st, ctx.id);
  if(res.outcome === 'win'){ st.rep += 3; if(n){ n.hostility = n.alive ? (NC.chance(0.5) ? 55 : 10) : 0; n.bond = n.hostility < 30 ? 25 : 0; }
    return NC.show('Victory', [P('The crowd that came to watch you lose goes home and tells everyone you won.'), n && n.alive ? SYS(n.hostility >= 50 ? n.name + ' will not forget this humiliation.' : n.name + ' bows. Something like respect.', n.hostility >= 50 ? 'warn' : 'boon') : null]); }
  st.rep = Math.max(0, st.rep - 3); if(n){ n.hostility = 0; n.bond = 15; }
  return NC.show('Defeat', [P('You lose in front of everybody.'), SYS('Renown falls.','warn')]); };
NC.SC.ev_marriage = st => { const clan = NC.pick(NC.CANON_SUR); const n = NC.makeNpc(st, {sur:clan, male:!st.male, tag:'betrothed', bond:30, realm:Math.max(1, st.realm), layer:NC.ri(3,8)});
  return {title:'A Proposal', body:[P('The ' + clan + ' clan sends a matchmaker with a red envelope and a long list of your virtues, some of them true. They propose a match with ' + n.name + '.'),
    P(st.standing >= 5 ? 'It is an alliance between equals.' : 'For a family like yours, it is a step up the mountain — and they know it.')],
   choices:[
    {t:'Accept the match', fn:()=>{ n.tag = 'spouse'; n.bond = 45; NC.addPerson(st, n); st.flags.allied = clan; st.standing += 2; st.silver += 300; st.enemies.filter(e => e.key === 'clan:' + clan).forEach(e => e.grudge = 0); st.roll = 0; NC.note(st, 'Married ' + n.name + ' of the ' + clan + ' clan at ' + st.age + '.'); NC.deed(st,'married');
      NC.show('Married', [P('A wedding with too many guests and one moment, in the middle of it, when you and ' + n.name + ' look at each other and realise this might actually be all right.'), SYS('The ' + clan + ' clan is now your ally. Standing rises. 300 silver dowry.','boon')]); }},
    {t:'Decline politely', fn:()=>{ st.roll = 0; NC.show('Declined', [P('The matchmaker smiles the smile of someone who will report every word.')]); }},
    {t:'Decline, and say why', hint:'Insult them', fn:()=>{ NC.grudge(st, 'clan:' + clan, 'the ' + clan + ' clan', 35, {realm:Math.min(3, st.realm+1), layer:NC.ri(2,6)}, 'clan'); st.roll = 0; NC.show('Insulted', [P('You tell the matchmaker exactly what you think of the ' + clan + ' clan. It is a satisfying minute. It will be an expensive decade.'), SYS('The ' + clan + ' clan resents you.','warn')]); }}]};
};
NC.SC.ev_banquet = st => {
  const trap = NC.activeEnemies(st).length && NC.chance(0.35);
  return {title:'An Invitation', body:[P('A banquet at a great house, and your name is on the list. ' + (NC.prestige(st) >= 7 ? 'You are seated near the top of the table.' : 'You are seated near the door, where everyone can see where you were seated.'))],
   choices:[
    {t:'Go, and work the room', cost:'days', fn:()=>{ NC.passDays(st, 4); st.roll = 0;
      if(trap && st.attrs.per + NC.ri(0,8) < 16){ st.status.poison = {sev:2, months:4, by:NC.pick(NC.activeEnemies(st)).name}; return NC.show('The Wine', [P('The wine is excellent. Halfway home, your hands go cold.'), SYS('Poisoned at the banquet.','warn')]); }
      const n = NC.addPerson(st, NC.makeNpc(st, {sur:NC.pick(NC.CANON_SUR), tag:'connection', bond:30 + NC.prestige(st)*2, realm:Math.max(2, st.realm), layer:NC.ri(2,8)}));
      st.standing += 1; NC.show('The Banquet', [P(trap ? 'Someone tries something with your cup. You notice. They notice you noticing.' : 'You say the right things to the right people.'), SYS('A new connection: ' + n.name + '. Standing rises.','boon')]); }},
    {t:'Send your regrets', fn:()=>{ st.roll = 0; NC.proceed(); }}]};
};
NC.SC.ev_disciple = st => { const n = NC.makeNpc(st, {tag:'disciple', bond:50, realm:1, layer:NC.ri(1,4), talent:NC.ri(0,3), age:NC.ri(12,16)});
  return {title:'A Would-be Disciple', body:[P('A thin kid has been kneeling outside your door since dawn. It is raining. ' + pron(n,true) + ' has not moved.'), SAID('"Teach me," ' + n.name + ' says. "Please. I will do anything."')],
   choices:[
    {t:'Take ' + (n.male?'him':'her') + ' as your disciple', fn:()=>{ NC.addPerson(st, n); st.disciples = (st.disciples||0) + 1; st.rep += 1; st.roll = 0; NC.deed(st,'master'); NC.show('Master', [P('You do not know how to teach. You will find out.'), SYS(n.name + ' is your disciple. Their rise — or fall — will be tied to your name.','boon')]); }},
    {t:'Send the kid home', fn:()=>{ st.roll = 0; NC.show('Sent Home', [P('You tell the kid to go home. The kid goes. You think about it later more than you expected.')]); }}]};
};
NC.SC.ev_disciple_news = st => { const d = st.people.find(p => p.alive && p.tag === 'disciple');
  if(!d) return {title:'—', body:[P('Quiet.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  const good = st.karma >= -10 ? NC.chance(0.7 + d.bond/400) : NC.chance(0.35);
  if(good){ d.layer = Math.min(9, d.layer + 2); if(d.layer >= 9 && d.realm < 3 && NC.chance(0.4)){ d.realm++; d.layer = 1; } st.rep += 2; d.bond = Math.min(100, d.bond + 5);
    return {title:'Your Disciple', body:[P(d.name + ' wins a tournament you did not even know ' + pron(d) + ' had entered, and when they ask who taught ' + (d.male?'him':'her') + ', ' + pron(d) + ' says your name.'), SYS('Renown rises. ' + d.name + ' is at the ' + NC.realmName(d.realm, d.layer) + '.','boon')], choices:[{t:'Continue', fn:()=>NC.proceed()}]}; }
  d.tag = 'former disciple'; d.hostility = 60; d.bond = 0; NC.grudge(st, 'npc:' + d.id, d.name, 55, {realm:d.realm, layer:d.layer}, 'person');
  return {title:'Betrayed', kind:'story', body:[P(d.name + ' is gone one morning, and so are your manuals. ' + (st.karma < -10 ? pron(d,true) + ' learned from you. That was the problem.' : 'Some people take what you give them and want the rest.')), SYS('Your disciple has turned against you.','warn')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
};
NC.SC.ev_righteous = st => ({title:'The Righteous', body:[P('Three cultivators in plain grey, from three different sects, who have nothing in common except that they have heard of you. "We are here," the eldest says, "to remove an evil from the world."')],
 choices:[
  {t:'Fight', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the eldest of the righteous', realm:Math.max(st.realm,1), layer:Math.min(9, st.layer + 2), lethal:true, mult:1.05, killText:'Killed by righteous cultivators who called you evil.'}), {type:'survive', what:'righteous', mercy:true})},
  {t:'Try to convince them you have changed', hint:'Alignment', fn:()=>{ st.roll = 0; if(st.karma > -30 && NC.chance(0.4 + st.attrs.comp*0.01)){ st.infamy = Math.max(0, st.infamy - 3); NC.show('Spared', [P('They watch you for a long time. "Prove it," the eldest says, and they leave.'), SYS('Infamy falls.','boon')]); } else { NC.fight(st, NC.human(st, {name:'the eldest of the righteous', realm:Math.max(st.realm,1), layer:Math.min(9, st.layer + 2), lethal:true, killText:'Killed by righteous cultivators.'}), {type:'survive', what:'righteous'}); } }}]});
NC.SC.ev_demonic_offer = st => ({title:'A Kindred Spirit', body:[P('He has a pleasant face and eyes that do not match it. "I have watched you work," he says. "You are wasted on these people. My masters could use you."'),
  SAID('"One small thing first. There is a village healer who owes us. Kill him, and the Deadly Black Lotus is yours."')],
 choices:[
  {t:'Do it', risk:true, hint:'Demonic · a terrible price', fn:()=>{ st.kills++; NC.karma(st, -25); NC.infamy(st, 3); NC.crime(st); NC.seed(st,'demonic'); const r = NC.learnTech(st, 'deadly_lotus', 2); st.roll = 0;
    NC.show('The Healer', [P('He does not fight. That is the worst part.')].concat(NC.learnMsg(st,'deadly_lotus',r))); }},
  {t:'Refuse', fn:()=>{ NC.karma(st, 5); st.roll = 0; NC.show('Refused', [P('"A pity," he says, and is gone, and you are very aware of how easily he could have stayed.')]); }},
  {t:'Kill him instead', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the demonic recruiter', realm:Math.max(st.realm,2), layer:Math.min(9, st.layer + 1), lethal:true, killText:'Killed by a demonic cultivator you tried to stop.'}), {type:'generic', title:'The Recruiter', criminal:true})}]});
NC.SC.ev_kindness_returned = st => ({title:'Kindness Returned', body:[P(NC.pick(['A woman you once helped on the road recognises you in the market and will not let you leave without a meal and a sack of herbs.', 'A village you protected years ago has sent a boy with a gift: a small box, and a note that says only "We remember."', 'A healer refuses your silver. "You are the one who freed the slavers\' cart," she says. "Keep it."']))],
 choices:[{t:'Accept it', fn:()=>{ st.roll = 0; const r = NC.ri(0,2); if(r === 0){ st.items.antidote++; st.injury = Math.max(0, st.injury - 2); } else if(r === 1){ st.items.qi_pill += 3; } else { st.silver += 150; }
   if(NC.chance(0.25) && Object.keys(NC.TRAILS).some(id => st.clues[id] === undefined)) return NC.go('ev_clue');
   NC.show('Gratitude', [P('It is a strange feeling, being paid back for something you did not do to be paid.'), SYS(['An antidote pill, and your wounds tended.','Three Qi-gathering pills.','150 silver.'][r],'boon')]); }}]});
NC.SC.ev_shunned = st => ({title:'Shunned', body:[P(NC.pick(['The inn has no rooms. The inn has, you can see from the door, plenty of rooms.', 'A mother pulls her child out of your path. The child looks back at you the whole way down the street.', 'A merchant doubles his prices when he sees your face, and dares you, with his eyes, to say something.']))],
 choices:[
  {t:'Pay what they ask', fn:()=>{ st.silver = Math.max(0, st.silver - 60); st.roll = 0; NC.show('Paid', [P('You pay. Nobody thanks you.')]); }},
  {t:'Take what you want', risk:true, hint:'Infamy', fn:()=>{ NC.infamy(st, 2); NC.karma(st, -3); NC.crime(st); st.silver += 40; st.roll = 0; NC.show('Taken', [P('Nobody stops you. That is how you know what you have become.')]); }}]});
NC.SC.ev_scorn = st => { const n = NC.makeNpc(st, {sur:NC.pick(NC.CANON_SUR), tag:'noble youth', realm:Math.max(1, st.realm), layer:Math.min(9, st.layer + NC.ri(-1,1))});
  return {title:'Scorn', body:[P(n.name + ', a young noble of the ' + n.sur + ' clan, has heard that a nobody is being talked about. ' + pron(n,true) + ' finds you in public on purpose.'), SAID('"So this is the commoner," ' + pron(n) + ' says to the street. "Kneel, and I will let you keep your fame."')],
   choices:[
    {t:'Kneel', fn:()=>{ st.rep = Math.max(0, st.rep - 3); NC.karma(st, 1); st.roll = 0; NC.show('Knelt', [P('You kneel. Your knees remember it longer than anyone else does.')]); }},
    {t:'Answer with words', hint:'Comprehension', fn:()=>{ st.roll = 0; if(st.attrs.comp + NC.ri(0,8) >= 16){ st.rep += 2; NC.addPerson(st, n).hostility = 45; NC.show('Words', [P('You say one sentence. The street laughs — at ' + (n.male?'him':'her') + '.'), SYS('Renown rises. ' + n.name + ' will not forget it.','warn')]); } else { st.rep = Math.max(0, st.rep - 1); NC.show('Words', [P('You answer. It comes out wrong. Nobody laughs, which is worse.')]); } }},
    {t:'Answer with your fists', risk:true, fn:()=>{ NC.addPerson(st, n); NC.fight(st, NC.human(st, {name:n.name, male:n.male, realm:n.realm, layer:n.layer, lethal:false, npcId:n.id}), {type:'fate_scorn', id:n.id, clan:n.sur}); }}]};
};
NC.AFTER.fate_scorn = function(st, res, ctx){ st.roll = 0; const n = NC.person(st, ctx.id);
  if(res.outcome === 'win'){ st.rep += 3; if(n && n.alive) n.hostility = 70; NC.grudge(st, 'clan:' + ctx.clan, 'the ' + ctx.clan + ' clan', 30, {realm:Math.min(3, st.realm+1), layer:NC.ri(2,6)}, 'clan');
    return NC.show('Victory', [P('A commoner beat a noble in the street. Half the city is delighted. The other half owns the city.'), SYS('Renown rises. The ' + ctx.clan + ' clan resents you.','warn')]); }
  st.rep = Math.max(0, st.rep - 3); return NC.show('Beaten', [P('You lose. The noble does not even look back.'), SYS('Renown falls.','warn')]); };
NC.SC.ev_friend_need = st => { const f = NC.pick(NC.friends(st, 40).filter(p => !st.family.includes(p)));
  if(!f) return {title:'—', body:[P('Quiet.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  const need = NC.pick(['silver','fight','pill']);
  const text = {silver:'"My family is going to lose the house," ' + f.name + ' says, not looking at you. "Two hundred silver. I would not ask if…"', fight:'"Someone has been leaning on my family," ' + f.name + ' says. "I cannot beat him. You can."', pill:'"I am stuck at the same layer for two years," ' + f.name + ' says. "If I had pills…"'}[need];
  return {title:f.name + ' Needs You', body:[P(text)],
   choices:[
    need === 'silver' ? {t:'Give the silver', cost:'200 silver', off: st.silver < 200, fn:()=>{ st.silver -= 200; f.bond = Math.min(100, f.bond + 20); f.debt = true; NC.remember(f, 'you saved ' + his(f) + ' family\'s house'); st.roll = 0; NC.show('Given', [P(f.name + ' does not say anything. ' + pron(f,true) + ' does not have to.'), SYS('Bond deepens. ' + f.name + ' owes you.','boon')]); }}
    : need === 'fight' ? {t:'Deal with it', risk:true, fn:()=>NC.fight(st, NC.human(st, {name:'the man leaning on ' + f.name + '\'s family', realm:st.realm, layer:Math.min(9, st.layer + 1), lethal:false}), {type:'fate_help', id:f.id, mercy:true})}
    : {t:'Give your pills', cost:'3 pills', off: st.items.qi_pill < 3, fn:()=>{ st.items.qi_pill -= 3; f.layer = Math.min(9, f.layer + 1); f.bond = Math.min(100, f.bond + 15); f.debt = true; st.roll = 0; NC.show('Given', [P('A month later ' + f.name + ' breaks through, and the first person ' + pron(f) + ' tells is you.'), SYS('Bond deepens.','boon')]); }},
    {t:'Refuse', fn:()=>{ f.bond = Math.max(0, f.bond - 25); NC.remember(f, 'you would not help when ' + pron(f) + ' asked'); if(f.bond < 15 && NC.chance(0.3)) f.hostility = 35; st.roll = 0; NC.show('Refused', [P('"I understand," ' + f.name + ' says, in the voice people use when they will understand for a very long time.'), SYS('Bond with ' + f.name + ' suffers.','warn')]); }}]};
};
NC.AFTER.fate_help = function(st, res, ctx){ st.roll = 0; const f = NC.person(st, ctx.id);
  if(res.outcome === 'win'){ f.bond = Math.min(100, f.bond + 20); f.debt = true; NC.remember(f, 'you fought for ' + his(f) + ' family'); return NC.show('Handled', [P('He will not lean on anyone for a while.'), SYS('Bond with ' + f.name + ' deepens. ' + f.name + ' owes you.','boon')]); }
  return NC.show('Beaten', [P('You lose. ' + f.name + ' helps you home, which is the wrong way round.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
NC.SC.ev_sworn = st => { const f = NC.friends(st, 85).filter(p => !st.family.includes(p) && !p.sworn)[0];
  if(!f) return {title:'—', body:[P('Quiet.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  return {title:'Sworn', body:[P('A night with too much wine and not enough talk, and then ' + f.name + ' sets down the cup and says what both of you have been thinking. "Let us swear it. Your enemies mine. Mine yours."')],
   choices:[
    {t:'Swear it', fn:()=>{ f.sworn = true; f.bond = 100; f.tag = 'sworn sibling'; NC.deed(st,'sworn'); st.roll = 0; NC.note(st, 'Swore brotherhood with ' + f.name + ' at ' + st.age + '.'); NC.show('Sworn', [P('Blood in the wine, words to the sky. It is old-fashioned. It is also, you find, true.'), SYS(f.name + ' is your sworn sibling. ' + pron(f,true) + ' will come when you are attacked — and ' + his(f) + ' enemies are now yours.','boon')]);
      if(NC.chance(0.5)) NC.grudge(st, 'npc:foe-of-' + f.id, f.name + '\'s old enemy', 30, {realm:f.realm, layer:Math.min(9, f.layer + 1)}, 'person'); }},
    {t:'Laugh it off', fn:()=>{ f.bond -= 5; st.roll = 0; NC.proceed(); }}]};
};
NC.SC.ev_companion = st => { const f = NC.friends(st, 80).filter(p => !st.family.includes(p) && !p.mortal && p.tag !== 'disciple' && !st.companion && p.age >= 18)[0];
  if(!f) return {title:'—', body:[P('Quiet.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  return {title:'The Same Road', body:[P('You have been cultivating side by side with ' + f.name + ' for a long time without either of you saying why. Tonight, under the stars, ' + pron(f) + ' does.')],
   choices:[
    {t:'Walk the road together', fn:()=>{ st.companion = f.id; f.tag = 'dao companion'; f.bond = 100; NC.deed(st,'companion'); st.roll = 0; NC.note(st, 'Became dao companions with ' + f.name + ' at ' + st.age + '.'); NC.show('Together', [P('Nothing changes, and everything does.'), SYS(f.name + ' is your dao companion. You cultivate faster together — and you can now be hurt through ' + (f.male?'him':'her') + '.','boon')]); }},
    {t:'Not yet', fn:()=>{ st.roll = 0; NC.proceed(); }}]};
};

/* ---------------- the road for the sectless and the late: work, legacy, beyond ---------------- */
NC.SC.m_legacy = st => {
  const ch = [];
  if(!st.house) ch.push({t:'Found your own house in ' + NC.place(st).name, cost:'1500 silver or 50 stones', off: !(st.silver >= 1500 || st.purity >= 50) || !NC.place(st).city, hint: NC.place(st).city ? 'Income, disciples, a name that outlives you · a target' : 'Only in a city', fn:()=>{ if(st.silver >= 1500) st.silver -= 1500; else st.purity -= 50;
    st.house = {name:'the House of ' + st.name.split(' ')[0], members:2, place:st.place}; st.standing += 3; st.rep += 4; NC.deed(st,'founder'); NC.note(st, 'Founded ' + st.house.name + ' at ' + st.age + '.'); st.roll = 0;
    NC.show('A House of Your Own', [P('A gate with your name over it. A courtyard. Two students who came before the paint was dry.'), SYS(st.house.name + ' is founded. It pays you each month, and it will grow — and your enemies now know where you live.','boon')]); }});
  if(st.house){ ch.push({t:'Recruit and train members', cost:'3 months', fn:()=>{ NC.passMonths(st, 3); if(st.dead) return NC.proceed(); const g = NC.ri(1, 2 + Math.floor(NC.prestige(st)/4)); st.house.members += g; st.rep += 1; st.roll = 0; NC.show(st.house.name, [P('You teach, you choose, you turn people away.'), SYS('+' + g + ' members (' + st.house.members + ').')]); }});
    if(NC.activeEnemies(st).length) ch.push({t:'Fortify the house', cost:'400 silver', off: st.silver < 400, fn:()=>{ st.silver -= 400; st.flags.famHitAt = NC.mIdx(st) + 48; st.roll = 0; NC.show('Fortified', [P('Walls, wards, and members who have been told what to watch for.')]); }}); }
  if(st.sect && st.sect.rank === 'core' && st.realm >= 3 && !st.elder) ch.push({t:'Become an elder of your sect', fn:()=>{ st.elder = true; st.standing += 3; NC.deed(st,'elder'); st.roll = 0; NC.show('Elder', [P('A robe of a different colour, a seat on the high terrace, and the strange experience of being the person young disciples are afraid of.'), SYS('You are an elder. A monthly stipend, and the sect\'s weight behind your name.','boon')]); }});
  if(st.realm >= 3) ch.push({t:'Set out beyond Xue Yue', cost:'1 year', risk:true, hint:'Toward the Tian Qi layer', fn:()=>NC.go('beyond_journey')});
  ch.push({t:'Write down what you know', cost:'6 months', hint:'A manual for whoever comes after', fn:()=>{ NC.passMonths(st, 6); if(st.dead) return NC.proceed(); st.flags.wroteManual = true; NC.insight(st, 8); st.rep += 2; st.roll = 0; NC.deed(st,'author'); NC.show('Your Manual', [P('Writing it down shows you what you never understood. That turns out to be most of it.'), SYS('Dao insight gained. An heir or disciple will inherit this manual.','boon')]); }});
  ch.push(back);
  return {title:'Legacy', body:[P('At some point the question stops being how strong you can become and starts being what will be left when you are gone.')], choices:ch};
};
NC.SC.beyond_journey = st => ({title:'Beyond Xue Yue', kind:'story', body:[P('Past the Duan Ren Border, past Mo Yue, the roads stop having names you know. People here talk about the Xuan Qi layer the way people at home talk about the Qi layer: as a beginning.'),
  SYS('The chapters you have shared end at Xue Yue\'s border. What lies beyond is shown as far as the novel has shown it so far.')],
 choices:[
  {t:'Seek a Tian Qi cultivator to learn from', risk:true, hint:'Lethal · you may witness the Tian Qi layer', fn:()=>{ NC.passMonths(st, 12); if(st.dead) return NC.proceed(); NC.fight(st, NC.human(st, {name:'a cultivator from beyond the border', realm:3, layer:Math.min(9, st.layer + NC.ri(1,3)), lethal:true, mult:1.15, killText:'Killed far beyond Xue Yue, where nobody knew your name.'}), {type:'beyond', mercy:false}); }},
  {t:'Turn back', fn:()=>NC.go('m_legacy')}]});
NC.AFTER.beyond = function(st, res){ st.roll = 0;
  if(res.outcome === 'win'){ NC.witness(st, 4, 'fight'); NC.insight(st, 15); st.rep += 4; NC.deed(st,'beyond'); if(st.energies) Object.values(st.energies).forEach(e => { if(e.pts > 0) e.pts += 25; });
    return NC.show('Beyond', [P('You win against someone who did not expect to lose to a cultivator from a small country. Afterwards, wounded and generous, they show you how far the sky really goes.'), SYS('Great Dao insight. You have seen what the Tian Qi layer means.','boon')]); }
  return NC.show('Beyond', [P('You learn, painfully, that strong in Xue Yue is not strong here.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };
NC.SC.m_rogue = st => ({title:'Rogue Cultivator', body:[P('No sect, no clan to answer to. The roads of Xue Yue are full of people like you, and the work that keeps them alive.')],
 choices:[
  {t:'Mercenary contract: escort a caravan', cost:'2 months', risk:true, fn:()=>{ NC.passMonths(st, 2); if(st.dead) return NC.proceed(); if(NC.chance(0.45)) NC.fight(st, NC.human(st, {name:'a bandit chief', realm:st.realm, layer:Math.min(9, st.layer + NC.ri(0,2)), lethal:true, killText:'Killed guarding a caravan.'}), {type:'rogue_job', pay:220, criminal:true}); else NC.AFTER.rogue_job(st, {outcome:'win', quiet:true}, {pay:160}); }},
  {t:'Bounty: hunt a wanted criminal', cost:'1 month', risk:true, fn:()=>{ NC.passMonths(st, 1); if(st.dead) return NC.proceed(); NC.fight(st, NC.human(st, {name:'a wanted murderer', realm:st.realm, layer:Math.min(9, st.layer + 1), lethal:true, killText:'Killed by the criminal you were hunting.'}), {type:'rogue_job', pay:260, criminal:true}); }},
  {t:'Serve a noble house as a retainer', cost:'6 months', hint:'Prestige matters', fn:()=>{ NC.passMonths(st, 6); if(st.dead) return NC.proceed(); const pay = 300 + NC.prestige(st)*30; st.silver += pay; st.standing += 1; st.roll = 0;
    if(NC.chance(0.25)){ const n = NC.addPerson(st, NC.makeNpc(st, {sur:NC.pick(NC.CANON_SUR), tag:'patron', bond:55, realm:Math.max(2, st.realm), layer:NC.ri(4,9)})); return NC.show('Retainer', [P('Six months guarding a great house. Its young master starts asking your opinion.'), SYS('+' + pay + ' silver. A patron: ' + n.name + '.','boon')]); }
    NC.show('Retainer', [P('Six months standing in doorways looking dangerous.'), SYS('+' + pay + ' silver.')]); }},
  {t:'Hire a wandering teacher', cost:'300 silver', off: st.silver < 300, fn:()=>{ st.silver -= 300; NC.passMonths(st, 2); if(st.dead) return NC.proceed(); NC.insight(st, 6); st.prog = Math.min(NC.need(st), st.prog + NC.cultRate(st)*2); st.roll = 0; NC.show('A Teacher', [P('Two months with an old man who has been everywhere and stayed nowhere.'), SYS('Insight and cultivation progress.','boon')]); }},
  backTo('m_out')]});
NC.AFTER.rogue_job = function(st, res, ctx){ st.roll = 0;
  if(res.outcome === 'win'){ st.silver += ctx.pay; st.rep += 1; return NC.show('Paid', [P(res.quiet ? 'Nothing happens. You get paid anyway.' : 'The job gets done.'), SYS('+' + ctx.pay + ' silver.','boon')]); }
  return NC.show('Failed', [P('The job goes wrong. No pay.'), res.injury ? SYS('Injury +' + res.injury + '.','warn') : null]); };

/* ---------------- heirs: a third way to go on ---------------- */
NC.heirOption = function(st){
  const heir = st.people.find(p => p.alive && (p.tag === 'disciple')) || (st.house ? {name:'a child of ' + st.house.name} : null);
  if(!heir || st.ended) return null;
  return {t:'Continue as ' + heir.name, hint:'Your heir inherits your silver, your manual — and your enemies', fn:()=>{
    const c = {how:'heir', name:st.name, house:st.house ? st.house.name : null, silver:Math.round(st.silver*0.5), purity:Math.round(st.purity*0.5), rep:Math.round(st.rep/2), karma:Math.round(st.karma/2),
            techs:st.flags.wroteManual ? Object.keys(st.techs).slice(0,3) : [], enemies:st.enemies.filter(e => e.grudge >= 40).map(e => Object.assign({}, e, {grudge:Math.round(e.grudge*0.6), last:-99})), count:(st.reinc.count||0)};
    NC.clearSave(); NC.ui.toBg(c); }};
};
NC.applyHeir = function(st, c){
  st.silver += c.silver; st.purity += c.purity; st.rep += c.rep; st.karma = c.karma; st.enemies = c.enemies; st.reinc = {count:c.count, prev:null, heirOf:c.name};
  (c.techs||[]).forEach(id => { if(NC.TECHS[id] && st.techs[id] === undefined) st.techs[id] = 5; });
  if(c.house){ st.house = {name:c.house, members:3, place:st.birth}; st.standing += 2; }
  NC.deed(st,'heir'); NC.note(st, 'Raised as the heir of ' + c.name + '.');
};

/* ---------------- register ---------------- */
const fCity = st => NC.place(st).city, fWild = st => NC.place(st).wild;
NC.EVENTS.push(
 {id:'ev_challenger',  w:3,   cd:18, cond:st => st.rep >= 10 && st.realm >= 1 && st.age <= 50},
 {id:'ev_marriage',    w:1.5, cd:60, once:true, cond:st => st.age >= 18 && st.age <= 40 && (st.rep >= 14 || st.standing >= 5) && !st.flags.allied && st.infamy < 8 && !st.status.slave},
 {id:'ev_banquet',     w:2,   cd:24, cond:st => fCity(st) && (st.rep >= 10 || st.standing >= 5) && st.infamy < 10},
 {id:'ev_disciple',    w:2,   cd:48, cond:st => st.rep >= 16 && st.realm >= 2 && st.age >= 25 && (st.disciples||0) < 3},
 {id:'ev_disciple_news', w:3, cd:24, cond:st => st.people.some(p => p.alive && p.tag === 'disciple')},
 {id:'ev_righteous',   w:3,   cd:24, cond:st => st.infamy >= 10 || st.karma <= -50},
 {id:'ev_demonic_offer', w:2, cd:48, once:true, cond:st => st.karma <= -30 && st.techs.deadly_lotus === undefined && st.realm >= 1},
 {id:'ev_kindness_returned', w:2, cd:30, cond:st => st.karma >= 30},
 {id:'ev_shunned',     w:2,   cd:18, cond:st => fCity(st) && (st.infamy >= 8 || st.karma <= -40)},
 {id:'ev_scorn',       w:2,   cd:36, cond:st => fCity(st) && st.rep >= 8 && st.standing <= 2 && st.realm >= 1},
 {id:'ev_friend_need', w:2.5, cd:20, cond:st => NC.friends(st, 40).some(p => !st.family.includes(p))},
 {id:'ev_sworn',       w:3,   cd:30, cond:st => NC.friends(st, 85).some(p => !st.family.includes(p) && !p.sworn)},
 {id:'ev_companion',   w:2,   cd:40, once:true, cond:st => st.age >= 18 && !st.companion && NC.friends(st, 80).some(p => !st.family.includes(p) && !p.mortal && p.tag !== 'disciple' && p.age >= 18)}
);

/* ---------------- hub, outing and people hooks ---------------- */
NC.extraTiles = function(st){
  const t = [];
  if(st.infamy >= 8) t.push({icon:'名', t:'Your name', s:(st.status.wanted ? 'Wanted · ' : '') + 'clear it', fn:()=>NC.go('m_name'), hot:st.status.wanted});
  if(st.realm >= 3 || (st.realm >= 2 && st.age >= 40) || st.house) t.push({icon:'承', t:'Legacy', s:st.house ? st.house.name : 'House · elder · beyond', fn:()=>NC.go('m_legacy')});
  return t;
};
NC.extraOut = st => (!st.sect || st.age > 35) && !st.status.slave ? [{t:'Rogue cultivator work', hint:'Contracts · bounties · retainer · teachers', fn:()=>NC.go('m_rogue')}] : [];
NC.extraPeople = st => st.enemies.some(e => e.grudge > 0) ? [{t:'Feuds', hint:st.enemies.filter(e => e.grudge >= 40).length + ' hunting you', fn:()=>NC.go('m_feuds')}] : [];
// a dao companion speeds cultivation
const _rate = NC.cultRate;
NC.cultRate = function(st){ let r = _rate(st); const c = st.companion && NC.person(st, st.companion); if(c && c.alive) r *= 1.15; if(st.house) r *= 1.03; return r; };

NC.DEEDS = Object.assign(NC.DEEDS, {married:'Married into a clan', master:'Took a disciple', founder:'Founded a house', elder:'Became a sect elder', author:'Wrote down a manual', beyond:'Went beyond Xue Yue', heir:'Carried on another\'s name', sworn:'Swore brotherhood', companion:'Found a dao companion'});

})();
