/* =====================================================================
   Project Nine Clouds — combat.js   (GDD Part IX)  — all MECHANIC
   Exchange-based tactical combat. Each round the opponent shows a
   stance; your Perception decides how truthfully you read it.

   Foe intents:  press  — a quick attack
                 gather — winding up; next round it releases
                 release— the heavy blow (always obvious)
                 guard  — defending, ready to punish a heavy swing
   Your moves:   strike, heavy, guard, evade, technique, flee, yield

   Cultivation gap dominates (GDD 9.5): damage scales with the power
   ratio, so tactics win close fights, never impossible ones.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

NC.foeHp = (realm, layer, beast) => Math.round((70 + NC.tier(realm,layer)*6 + (realm>=2?40:0)) * (beast ? 1.3 : 1));

/* Start a fight. ctx.type names the after-handler in events.js */
NC.startFight = function(st, foe, ctx){
  const maxHp = NC.maxHp(st);
  const hpNow = Math.round(maxHp * Math.max(0.35, 1 - st.injury*0.08));
  const qiMax = 40 + NC.tier(st.realm, st.layer)*4;
  foe.maxHp = foe.maxHp || NC.foeHp(foe.realm, foe.layer, foe.beast);
  foe.hp = foe.maxHp;
  foe.power = foe.power || NC.tierPower(NC.tier(foe.realm,foe.layer), foe.realm) * (foe.mult || 1);
  foe.style = foe.style || {press:4, gather:2, guard:2};
  st.fight = {
    foe, ctx, round:0, hp:hpNow, maxHp, qi:qiMax, qiMax,
    charged:false, intent:null, shown:null, log:[], over:null, bloodUsed:false, echoUsed:false
  };
  NC.nextIntent(st);
  return st.fight;
};

NC.readChance = function(st){
  const a = st.attrs;
  let c = 0.5 + (a.per-10)*0.035 + Math.min(0.2, st.combatExp*0.01);
  if(st.spirit.id === 'arrow' || st.spirit.id === 'wolf') c += 0.08;
  return NC.clamp(c, 0.25, 0.95);
};

NC.nextIntent = function(st){
  const f = st.fight, foe = f.foe;
  f.round++;
  let intent;
  if(f.stun){ f.stun = false; f.charged = false; f.intent = 'reeling'; f.shown = 'reeling'; return; }
  if(f.charged){ intent = 'release'; f.charged = false; }
  else {
    const s = Object.assign({}, foe.style);
    if(foe.hp < foe.maxHp*0.35) s.gather += 2;   // desperation
    intent = NC.weighted([['press',s.press],['gather',s.gather],['guard',s.guard]]);
    if(intent === 'gather') f.charged = true;
  }
  f.intent = intent;
  if(intent === 'release'){ f.shown = 'release'; return; }
  if(f.readAll > 0){ f.readAll--; f.shown = intent; return; }
  if(NC.rnd() < NC.readChance(st)) f.shown = intent;
  else f.shown = NC.chance(0.6) ? 'unknown' : NC.pick(['press','gather','guard'].filter(x => x !== intent));
};

NC.TELLS = {
 human:{
  press:  ['He shifts his weight forward. He is coming, fast.', 'Her shoulders drop into a quick attack.', 'He closes the distance, hands already moving.'],
  gather: ['Qi is gathering in his palms. Something heavy is coming.', 'She steadies, breath deep, building toward one blow.', 'The air around him thickens. He is preparing something.'],
  guard:  ['He settles back, watching, waiting for you to overcommit.', 'Her stance closes. She is inviting a mistake.', 'He goes still. A guard, or a trap.'],
  release:['The gathered Qi breaks loose. The blow is coming now.'],
  reeling:['He is reeling. Nothing is coming this moment.'],
  unknown:['You cannot read him.', 'Her face gives you nothing.', 'You have no idea what he is about to do.']
 },
 beast:{
  press:  ['It lunges, low and quick.', 'It circles once and comes straight in.'],
  gather: ['It rears back, muscles bunching. A charge is building.', 'It lowers its head and the ground under its feet cracks.'],
  guard:  ['It holds its ground, hackles up, waiting.', 'It backs a step, watching your hands.'],
  release:['It charges — all of it, all at once.'],
  reeling:['It staggers, stunned.'],
  unknown:['Its eyes tell you nothing.', 'It moves in a way you cannot follow.']
 }
};
NC.tellText = function(st){
  const f = st.fight;
  const set = NC.TELLS[f.foe.beast ? 'beast' : 'human'][f.shown];
  let t = NC.pick(set);
  if(!f.foe.beast && !f.foe.male) t = t.replace(/\bHe\b/g,'She').replace(/\bhe\b/g,'she').replace(/\bhis\b/g,'her').replace(/\bhim\b/g,'her');
  return t;
};

NC.movesFor = function(st){
  const f = st.fight, mv = [];
  mv.push({id:'strike', t:'Strike', d:'Fast. Interrupts a gathering blow.'});
  mv.push({id:'heavy',  t:'Heavy blow', d:'Hits hard. Punished by a guard.'});
  mv.push({id:'guard',  t:'Guard', d:'Take far less. Counter a quick attack.'});
  mv.push({id:'evade',  t:'Evade', d:'Step out of the line entirely, if fast enough.'});
  if(st.dao.tier >= 2) mv.push({id:'force', t:NC.force(st).n, d:'Force strike · 25 Qi · cuts through guards', off: f.qi < 25});
  if(st.spiritStage >= 2 && !f.spiritUsed){ const ab = NC.SPIRIT_ABILITY[st.spirit.id]; mv.push({id:'spirit', t:ab.n, d:'Spirit ability · once per fight · '+ab.d}); }
  const tech = NC.bestTech(st, 'strike');
  if(tech) mv.push({id:'tech', t:tech.t.n, d:'Technique · '+tech.t.cost+' Qi', off: f.qi < tech.t.cost, techId:tech.id});
  mv.push({id:'flee', t:'Flee', d:'Run. A failed attempt costs you.', risky:true});
  if(!f.foe.lethal && !f.foe.beast) mv.push({id:'yield', t:'Yield', d:'Concede. You walk away hurt, and smaller.'});
  return mv;
};

/* Resolve one round. Returns lines for the log. */
NC.combatTurn = function(st, move){
  const f = st.fight, foe = f.foe, a = st.attrs;
  const lines = [];
  const mine = NC.power(st), theirs = foe.power;
  const ratio = mine / theirs;
  const base = 15;
  const deal = m => Math.max(0, Math.round(base * Math.pow(ratio, 0.9) * m * (0.85 + NC.rnd()*0.3)));
  const take = m => Math.max(0, Math.round(base * Math.pow(1/ratio, 0.9) * m * (0.85 + NC.rnd()*0.3)));
  const I = f.intent;
  const foeHit = {press:1.0, gather:0, guard:0, release:2.3, reeling:0}[I];
  let dealt = 0, taken = 0;

  if(move === 'yield'){
    f.over = 'yield';
    lines.push('You lower your hands and say the words. ' + (foe.name || 'Your opponent') + ' accepts — this time.');
    return lines;
  }
  if(move === 'flee'){
    let c = 0.35 + (a.spd - 10)*0.04 + (ratio - 1)*0.25;
    const mvT = NC.bestTech(st,'move'); if(mvT) c += 0.12 * mvT.t.pow;
    if(I === 'gather' || I === 'guard') c += 0.15;
    c = NC.clamp(c, 0.08, 0.9);
    if(NC.rnd() < c){ f.over = 'fled'; lines.push('You break away and do not stop running until your lungs give out.'); return lines; }
    taken = take(Math.max(1.0, foeHit));
    lines.push('You turn to run and it costs you: a blow across the back. ' + taken + ' damage.');
  }
  else if(move === 'strike'){
    if(I === 'guard'){ dealt = deal(0.4); lines.push('Your strike lands on a closed guard. ' + dealt + '.'); }
    else if(I === 'gather'){ dealt = deal(1.3); f.charged = false; lines.push('You strike into the gathering — it breaks apart. ' + dealt + ' damage, and the blow never comes.'); }
    else { dealt = deal(1.0); taken = take(foeHit); lines.push('You trade blows. You deal ' + dealt + ', take ' + taken + '.'); }
  }
  else if(move === 'heavy'){
    if(I === 'guard'){ dealt = deal(0.3); taken = take(0.9); lines.push('You commit everything and the guard was waiting for it. You deal ' + dealt + ', and eat the counter: ' + taken + '.'); }
    else if(I === 'release'){ dealt = deal(1.8); taken = take(foeHit); lines.push('Two heavy blows meet. You deal ' + dealt + '. You take ' + taken + '.'); }
    else { dealt = deal(1.8); taken = take(foeHit); lines.push('Your heavy blow lands clean: ' + dealt + '.' + (taken ? ' You take ' + taken + ' in return.' : '')); }
  }
  else if(move === 'guard'){
    const g = NC.bestTech(st,'guard');
    const red = g ? 0.35 / g.t.pow : 0.35;
    taken = take(foeHit * red);
    if(I === 'press'){ dealt = deal(0.6); lines.push('You catch the attack and answer it. You deal ' + dealt + ', take ' + taken + '.'); }
    else if(I === 'release'){ lines.push('You brace and the blow arrives like a wall. Your guard holds — mostly. ' + taken + ' damage.'); }
    else lines.push('You guard. Nothing comes. ' + (I === 'gather' ? 'Something is building.' : 'You both wait.'));
  }
  else if(move === 'evade'){
    let c = 0.32 + (a.spd - 10)*0.035 + (ratio-1)*0.2;
    const mvT = NC.bestTech(st,'move'); if(mvT) c += 0.14*mvT.t.pow;
    if(I === 'release') c -= 0.05;
    c = NC.clamp(c, 0.08, 0.88);
    if(foeHit === 0){ lines.push('You step aside from nothing. ' + (I==='gather' ? 'The gathering continues.' : 'Wasted motion.')); }
    else if(NC.rnd() < c){ dealt = deal(0.5); lines.push('You are not where the blow lands. You answer from the side: ' + dealt + '.'); }
    else { taken = take(foeHit); lines.push('Not fast enough. ' + taken + ' damage.'); }
  }
  else if(move === 'force'){
    f.qi -= 25;
    const m = 1.6 * (1 + 0.25*(st.dao.tier-2));
    dealt = deal(I === 'guard' ? m*0.85 : m);
    taken = (I === 'gather') ? 0 : take(foeHit*0.8);
    if(I === 'gather') f.charged = false;
    lines.push('You call the ' + NC.force(st).n + '. The air itself takes a side: ' + dealt + '.' + (taken ? ' You take ' + taken + '.' : ''));
    NC.gainInsight(st, 1.5);
  }
  else if(move === 'spirit'){
    f.spiritUsed = true;
    const ab = NC.SPIRIT_ABILITY[st.spirit.id], sm = 1 + 0.2*(st.spiritStage-2);
    switch(ab.fx){
      case 'pierce': dealt = deal(1.5*sm); taken = take(foeHit*0.6); lines.push(ab.n + ' passes straight through. ' + dealt + '.'); break;
      case 'heavy':  dealt = deal(2.0*sm); taken = take(foeHit*0.7); if(I==='gather') f.charged=false; lines.push(ab.n + ' — no wind-up, no warning. ' + dealt + '.'); break;
      case 'first':  dealt = deal(1.3*sm); lines.push(ab.n + ' lands before anything else happens. ' + dealt + '.'); break;
      case 'ward':   lines.push(ab.n + '. Whatever was coming finds nothing to hit.'); break;
      case 'burn':   dealt = deal(0.8*sm); f.burn = 3; f.burnDmg = Math.max(2, Math.round(dealt*0.5)); lines.push(ab.n + ' takes hold: ' + dealt + ', and it keeps working.'); break;
      case 'slow':   f.stun = true; taken = take(foeHit*0.5); lines.push(ab.n + '. Your opponent falters and loses its next move.'); break;
      case 'reflect':{ const back = Math.round(15*Math.pow(1/ratio,0.9)*Math.max(1,foeHit)*sm); dealt = back; lines.push(ab.n + ' turns the blow around. ' + dealt + ' returns to its owner.'); break; }
      case 'read':   f.readAll = 3; dealt = deal(0.6); lines.push(ab.n + '. For a while, every stance is an open book.'); break;
      case 'flee':   f.over = 'fled'; lines.push(ab.n + '. You are simply no longer there.'); return lines;
      case 'drain':  dealt = deal(1.0*sm); f.hp = Math.min(f.maxHp, f.hp + dealt); lines.push(ab.n + ' drinks from them and gives it to you: ' + dealt + '.'); break;
      default:
        if(st.spiritStage >= 4 || NC.chance(0.15)){ dealt = deal(3.2); lines.push('The hollow spirit opens. Something comes out of it that has no name. ' + dealt + '.'); }
        else { taken = take(foeHit); lines.push('You call the hollow spirit. Nothing answers.' + (taken ? ' You take ' + taken + '.' : '')); }
    }
    NC.gainResonance(st, 3);
  }
  else if(move === 'tech'){
    const T = NC.bestTech(st,'strike');
    f.qi -= T.t.cost;
    const aff = NC.affinity(st, T.id) ? 1.15 : 1;
    const m = T.t.pow * (1 + T.prof/150) * aff;
    if(I === 'guard'){ dealt = deal(m*0.75); lines.push('The ' + T.t.n + ' tears through the guard: ' + dealt + '.'); }
    else if(I === 'gather'){ dealt = deal(m*1.1); f.charged = false; lines.push('The ' + T.t.n + ' hits before the gathering completes. ' + dealt + '. The blow never comes.'); }
    else { dealt = deal(m); taken = take(foeHit); lines.push('The ' + T.t.n + ': ' + dealt + '.' + (taken ? ' You take ' + taken + '.' : '')); }
    st.techs[T.id] = Math.min(100, st.techs[T.id] + 0.6);   // mastery through use
  }

  // Spirit echo: the spirit sometimes moves on its own (latent trait)
  if(st.hidden.latent === 'spirit_echo' && !f.echoUsed && taken > 0 && NC.chance(0.25)){
    f.echoUsed = true; taken = Math.round(taken*0.3);
    lines.push('Your spirit moves before you do — it takes most of the blow for you.');
    if(!st.known.latent){ st.known.latent = true; lines.push('[You have a spirit echo.]'); }
  }

  if(f.burn > 0){ f.burn--; dealt += f.burnDmg; lines.push('The ' + (NC.SPIRIT_ABILITY[st.spirit.id].n) + ' burns on: ' + f.burnDmg + '.'); }
  foe.hp -= dealt; f.hp -= taken;
  if(move !== 'spirit' && move !== 'flee' && move !== 'yield') NC.gainResonance(st, 0.4);
  f.qi = Math.min(f.qiMax, f.qi + 6);

  // Dormant bloodline: wakes at the edge of death, once
  if(f.hp > 0 && f.hp < f.maxHp*0.25 && st.hidden.latent === 'dormant_blood' && !f.bloodUsed){
    f.bloodUsed = true;
    f.hp += Math.round(f.maxHp*0.35);
    foe.power *= 0.82;
    lines.push('Something in your blood answers. Heat floods outward from your spine and you are, for a moment, not tired at all.');
    if(!st.known.latent){ st.known.latent = true; NC.deed(st,'bloodline'); lines.push('[A dormant bloodline has stirred.]'); }
  }

  if(foe.hp <= 0){ f.over = 'win'; lines.push(foe.beast ? 'It goes down and does not get up.' : (foe.lethal ? 'It is finished.' : 'Your opponent is down.')); return lines; }
  if(f.hp <= 0){ f.over = 'lose'; return lines; }

  // non-lethal humans concede when beaten; beasts may break off
  if(!foe.lethal && !foe.beast && foe.hp < foe.maxHp*0.2 && NC.chance(0.6)){ f.over = 'win'; lines.push((foe.name||'Your opponent') + ' raises a hand. It is over.'); return lines; }
  if(foe.beast && foe.hp < foe.maxHp*0.15 && NC.chance(0.35)){ f.over = 'beast_fled'; lines.push('It breaks off and vanishes into the brush, bleeding.'); return lines; }

  NC.nextIntent(st);
  return lines;
};

/* Settle a finished fight: injuries, experience, possible death. */
NC.settleFight = function(st){
  const f = st.fight, foe = f.foe;
  const res = {outcome: f.over, foe};
  const lost = 1 - Math.max(0, f.hp)/f.maxHp;
  st.combatExp += f.over === 'win' ? 2 : 1;
  let inj = Math.round(lost*5);
  if(f.over === 'lose'){
    if(foe.lethal){
      const save = 0.12 + st.hidden.luck/20*0.2 + (st.hidden.latent === 'iron_marrow' ? 0.15 : 0);
      if(NC.rnd() < save){ inj = 8; res.survivedBarely = true; }
      else { NC.kill(st, foe.killText || ('Killed by ' + (foe.name || 'an opponent you misjudged') + '.')); res.died = true; }
    } else inj = Math.max(inj, NC.ri(3,5));
  }
  if(f.over === 'yield') inj = Math.max(1, inj);
  if(st.hidden.latent === 'iron_marrow' && inj >= 4 && !st.known.latent){
    inj -= 2; st.known.latent = true; res.ironMarrow = true;
  }
  if(st.hidden.flaw === 'brittle' && inj >= 2 && !st.known.flaw){ inj += 1; st.known.flaw = true; res.brittle = true; }
  st.injury = NC.clamp(st.injury + inj, 0, 10);
  if(st.injury >= 10 && !st.dead){ NC.kill(st, 'Your wounds from the fight with ' + (foe.name||'the beast') + ' did not close.'); res.died = true; }
  res.injury = inj;
  st.fight = null;
  return res;
};
