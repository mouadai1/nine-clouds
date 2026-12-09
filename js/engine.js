/* =====================================================================
   Project Nine Clouds — engine.js
   The engine owns the truth: realm, resources, injuries, lifespan and
   death are decided here, never by narration. State is plain JSON so a
   save always round-trips.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

/* ---------------- RNG (seeded, stored in state) ---------------- */
NC.cur = null;
NC.rnd = function(){
  const st = NC.cur;
  if(!st) return Math.random();
  st.seed = (st.seed + 0x6D2B79F5) >>> 0;
  let t = st.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
NC.ri = (a,b) => a + Math.floor(NC.rnd()*(b-a+1));
NC.pick = arr => arr[Math.floor(NC.rnd()*arr.length)];
NC.chance = p => NC.rnd() < p;
NC.weighted = function(pairs){
  let tot = 0; for(const p of pairs) tot += Math.max(0,p[1]);
  let r = NC.rnd()*tot;
  for(const p of pairs){ r -= Math.max(0,p[1]); if(r <= 0) return p[0]; }
  return pairs[pairs.length-1][0];
};
NC.clamp = (v,a,b) => Math.max(a, Math.min(b, v));

/* ---------------- lookups ---------------- */
NC.bgOf      = st => NC.BACKGROUNDS.find(b => b.id === st.bg);
NC.spiritOf  = st => NC.SPIRITS.find(s => s.id === st.spirit.id);
NC.qualOf    = st => NC.QUALITIES.find(q => q.id === st.spirit.q);
NC.latentOf  = st => NC.LATENT.find(l => l.id === st.hidden.latent);
NC.flawOf    = st => NC.FLAWS.find(f => f.id === st.hidden.flaw);
NC.place     = st => NC.PLACES[st.place];
NC.travelDays = function(a,b){
  return NC.TRAVEL[a+'-'+b] || NC.TRAVEL[b+'-'+a] || 12;
};

/* ---------------- realm helpers ---------------- */
NC.tier = (realm, layer) => realm <= 0 ? 0 : (realm-1)*9 + layer;
NC.realmName = function(realm, layer){
  if(realm <= 0) return 'Unawakened';
  realm = Math.min(realm, NC.REALMS.length-1); layer = NC.clamp(layer||1, 1, 9);
  const o = NC.ORD[layer-1];
  return o.charAt(0).toUpperCase() + o.slice(1) + ' ' + NC.REALMS[realm].n;
};
NC.stRealm = st => NC.realmName(st.realm, st.layer);
NC.isWall = st => st.layer === 9;   // next step crosses into a new realm

/* ---------------- deeds & journal ---------------- */
NC.deed = function(st, id){
  if(!st.deeds.includes(id)){ st.deeds.push(id); return true; }
  return false;
};
NC.note = function(st, text){
  st.journal.push({age: st.age, text});
  if(st.journal.length > 80) st.journal.splice(1, 1);
};
NC.rumor = function(st, text){
  st.rumors.unshift({t:text, when: NC.dateShort(st)});
  if(st.rumors.length > 30) st.rumors.pop();
};

/* ---------------- time ---------------- */
NC.MONTHS = ['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
NC.mIdx = st => st.year*12 + (st.month-1);
NC.dateShort = st => NC.MONTHS[st.month-1] + ' month, year ' + st.year;

/* ---------------- creation ---------------- */
NC.newLife = function(bgId){
  const bg = NC.BACKGROUNDS.find(b => b.id === bgId);
  const st = { v:2, seed: ((Date.now() ^ (Math.random()*1e9)) >>> 0) };
  NC.cur = st;
  const male = NC.chance(0.5);
  st.male = male;
  st.sur = bg.id === 'orphan' ? '' : NC.pick(NC.SUR);
  st.given = NC.pick(male ? NC.GIVEN_M : NC.GIVEN_F);
  st.name = st.sur ? st.sur + ' ' + st.given : st.given;
  st.bg = bg.id; st.bgName = bg.name;
  st.age = bg.age; st.year = 1; st.month = 3; st.birthMonth = NC.ri(1,12);
  st.place = bg.locale;

  // spirit: background only shifts the odds (GDD 4.6)
  const qPairs = NC.QUALITIES.map(q => {
    let w = q.w;
    if(q.mult > 1.1) w *= bg.spiritBias;
    if(q.mult < 0.8) w /= Math.max(1, bg.spiritBias*0.85);
    return [q.id, w];
  });
  st.spirit = { id: NC.weighted(NC.SPIRITS.map(s => [s.id, s.w])),
                q:  NC.weighted(qPairs), awakened:false };

  st.attrs = {str:NC.ri(8,13), spd:NC.ri(8,13), end:NC.ri(8,13), con:NC.ri(8,13),
              per:NC.ri(8,13), res:NC.ri(8,13), comp:NC.ri(7,13), ctl:NC.ri(7,12)};
  st.attrs.comp += Math.round(bg.schooling*0.45);

  st.hidden = {
    luck: NC.ri(1,20), potential: NC.ri(1,20),
    latent: NC.weighted(NC.LATENT.map(l => [l.id, l.w * (bg.hiddenBoost && l.id!=='none' ? 2.4 : 1)])),
    flaw:   NC.weighted(NC.FLAWS.map(f => [f.id, f.w]))
  };
  st.known = {latent:false, flaw:false};
  if(st.hidden.flaw === 'brittle')  st.attrs.con = Math.max(5, st.attrs.con-2);

  st.lifespanBase = 60 + Math.round(st.attrs.con*0.6) + NC.ri(-6,6);
  st.realm = 0; st.layer = 0; st.prog = 0; st.peak = 0;
  st.injury = 0; st.qiPenalty = 0;
  st.silver = bg.wealth; st.allowance = bg.allowance;
  st.items = {qi_pill: bg.wealth > 200 ? 2 : 0, mend_salve: bg.wealth > 60 ? 1 : 0, break_pill:0, beast_core:0};
  st.usePills = true;
  st.techs = {};
  if(bg.startTech) st.techs[bg.startTech] = bg.startProf || 6;
  st.combatExp = 0;
  st.rep = 0;                       // public renown
  st.standing = bg.standing;        // family/social standing
  st.sect = null;                   // {id:'yunhai', rank:'outer'|'inner'|'core', contrib, rankNo}
  st.family = []; st.people = [];
  // the seven paths
  const sp0 = NC.SPIRITS.find(x => x.id === st.spirit.id);
  st.dao = {path: Object.keys(NC.FORCES).find(k => NC.FORCES[k].from.includes(sp0.id)) || 'mind', insight:0, tier:0};
  st.spiritRes = 0; st.spiritStage = 0;
  st.talentKnown = false;
  st.blood = st.hidden.latent === 'dormant_blood' ? {id: NC.pick(NC.BLOODLINES).id, stage:0} : null;
  if(st.blood && st.blood.id === 'blade') st.dao.path = 'sword';
  st.flags = {}; st.cool = {}; st.queue = [];
  st.rumors = []; st.journal = []; st.deeds = [];
  st.dead = false; st.cause = ''; st.ended = false;
  NC.makeFamily(st, bg);
  NC.note(st, 'Born into ' + bg.name.toLowerCase() + '.');
  return st;
};

/* ---------------- NPCs (GDD Part XI) ---------------- */
let npcSeq = 0;
NC.makeNpc = function(st, o){
  o = o || {};
  const male = o.male !== undefined ? o.male : NC.chance(0.5);
  const sur = o.sur !== undefined ? o.sur : NC.pick(NC.SUR.concat(NC.CANON_CLANS));
  const n = {
    id: 'n' + (++npcSeq) + '_' + NC.ri(100,999),
    name: o.name || (sur ? sur + ' ' : '') + NC.pick(male ? NC.GIVEN_M : NC.GIVEN_F),
    male, rel: o.rel || '', tag: o.tag || '',
    age: o.age || st.age + NC.ri(-2,3),
    realm: o.realm !== undefined ? o.realm : 1,
    layer: o.layer !== undefined ? o.layer : NC.ri(1,5),
    talent: o.talent !== undefined ? o.talent : NC.weighted([[0,40],[1,30],[2,18],[3,9],[4,3]]),
    bond: o.bond || 0, hostility: o.hostility || 0,
    alive: true, mortal: !!o.mortal, memory: [], note: o.note || ''
  };
  if(n.mortal){ n.realm = 0; n.layer = 0; }
  return n;
};
NC.addPerson = function(st, n){ st.people.push(n); return n; };
NC.person = (st, id) => st.people.find(p => p.id === id) || st.family.find(p => p.id === id);
NC.remember = function(n, what){ n.memory.unshift(what); if(n.memory.length > 6) n.memory.pop(); };
NC.npcPower = function(n){
  const t = NC.tier(n.realm, n.layer);
  return Math.round(NC.tierPower(t, n.realm) * (0.9 + n.talent*0.08));
};

NC.makeFamily = function(st, bg){
  const sur = st.sur;
  if(bg.id === 'orphan'){
    st.family.push(NC.makeNpc(st, {name:'Old Gao', rel:'the one who fed you', mortal:true, age:58, bond:45, note:'Temple keeper.'}));
    return;
  }
  if(bg.id === 'hidden'){
    st.family.push(NC.makeNpc(st, {sur, male:false, rel:'mother', realm:1, layer:NC.ri(2,4), age:st.age+NC.ri(19,26), bond:75, talent:2, note:'Will not speak of your father.'}));
    return;
  }
  const strong = bg.standing >= 7, mid = bg.standing >= 4;
  const fL = strong ? NC.ri(4,9) : mid ? NC.ri(1,5) : 0;
  st.family.push(NC.makeNpc(st, {sur, male:true, rel:'father', realm: strong&&NC.chance(.35)?2:(fL?1:0), layer: fL||0,
    mortal: !fL, age: st.age+NC.ri(22,34), bond: NC.ri(40,72), talent:1}));
  st.family.push(NC.makeNpc(st, {sur:'', male:false, rel:'mother', mortal: !(strong && NC.chance(.5)),
    realm:1, layer:NC.ri(1,4), age: st.age+NC.ri(20,30), bond: NC.ri(55,85), talent:0}));
  const sibs = NC.weighted([[0,14],[1,30],[2,28],[3,16]]);
  for(let i=0;i<sibs;i++){
    const elder = NC.chance(0.5), male = NC.chance(0.5);
    const lay = NC.weighted([[0,30],[1,24],[2,18],[3,12],[4,8],[5,5],[7,3]]);
    st.family.push(NC.makeNpc(st, {sur, male, rel:(elder?'elder ':'younger ')+(male?'brother':'sister'),
      age: st.age + (elder ? NC.ri(1,5) : -NC.ri(1,4)), realm: lay?1:0, layer: lay, mortal: !lay,
      bond: NC.ri(25,80), talent: lay>=5 ? 3 : NC.ri(0,2), note: lay>=5 ? 'Considered the family\'s hope.' : ''}));
  }
};

/* ---------------- power & health (MECHANIC) ---------------- */
NC.tierPower = function(t, realm){
  if(t <= 0) return 60;
  let p = 100 * Math.pow(1.15, t-1);
  if(realm >= 2) p *= 1.35;   // CANON: breaking into Ling Qi brings "a mysterious and profound strength"
  if(realm >= 3) p *= 1.6;    // CANON: Xuan Qi is "an incomparably strong cultivation level"
  return p;
};
NC.power = function(st){
  const a = st.attrs, q = NC.qualOf(st);
  const af = (a.str*1.0 + a.spd*0.9 + a.end*0.6 + a.ctl*0.5 + a.per*0.4) / 34;
  let p = NC.tierPower(NC.tier(st.realm, st.layer), st.realm) * (0.6 + af*0.4) * (0.78 + 0.22*q.mult);
  p *= 1 + Math.min(0.25, st.combatExp*0.012);
  p *= 1 + 0.07*st.dao.tier + 0.04*st.spiritStage + (st.blood ? 0.06*st.blood.stage : 0);
  if(st.injury > 0) p *= Math.max(0.45, 1 - st.injury*0.07);
  return Math.round(p);
};
NC.maxHp = st => Math.round(40 + st.attrs.con*3 + st.attrs.end*2 + NC.tier(st.realm,st.layer)*5 + (st.realm>=2?40:0));

/* ---------------- lifespan (MECHANIC) ---------------- */
NC.lifespan = st => st.lifespanBase + NC.LIFESPAN_BONUS[st.peakRealm || 0];
NC.lifespanWords = function(st){
  const left = NC.lifespan(st) - st.age;
  if(left > 60) return 'long ahead';
  if(left > 30) return 'ample';
  if(left > 15) return 'thinning';
  if(left > 5)  return 'few';
  return 'nearly spent';
};

/* ---------------- techniques ---------------- */
NC.techList = st => Object.keys(st.techs).map(id => ({id, prof: st.techs[id], t: NC.TECHS[id]}));
NC.bestTech = function(st, kind){
  let best = null;
  for(const x of NC.techList(st)){
    if(x.t.kind !== kind) continue;
    const score = x.t.pow * (1 + x.prof/120);
    if(!best || score > best.score) best = {id:x.id, prof:x.prof, t:x.t, score};
  }
  return best;
};
NC.affinity = function(st, techId){
  const sp = NC.spiritOf(st);
  return sp.aff.includes(NC.TECHS[techId].fam);
};
NC.learnTech = function(st, id, prof){
  if(st.techs[id] === undefined){ st.techs[id] = prof || 1; return true; }
  return false;
};

/* ---------------- cultivation (GDD Part V) ---------------- */
NC.need = function(st){
  if(st.realm === 0) return 1;
  const i = NC.tier(st.realm, st.layer);
  return Math.round(6 + i*2.2 + i*i*0.5);
};
NC.cultRate = function(st, opts){
  opts = opts || {};
  const a = st.attrs, q = NC.qualOf(st);
  let r = 3.0 * q.mult * (0.7 + a.comp/40);
  const m = NC.bestTech(st, 'method');
  if(m) r *= m.t.pow * (1 + m.prof/240) * (NC.affinity(st, m.id) ? 1.08 : 1);
  if(st.sect) r *= st.sect.rank === 'outer' ? 1.15 : st.sect.rank === 'inner' ? 1.25 : 1.35;
  if(st.place === 'ninefrost' && st.hidden.latent === 'frost_body') r *= 1.35;
  if(st.hidden.latent === 'wide_meridians') r *= 1.3;
  if(st.hidden.flaw === 'narrow_meridians') r *= 0.65;
  if(st.hidden.flaw === 'scattered') r *= opts.long ? 0.72 : 0.88;
  r *= 0.72 + (st.hidden.potential/20)*0.6;
  r *= 1 + 0.3*(st.realm-1);
  r *= 1 + 0.03*st.spiritStage + 0.02*st.dao.tier;
  if(st.injury > 0) r *= Math.max(0.3, 1 - st.injury*0.1);
  return r;
};
/* Cultivate up to `months`. Stops early at a bottleneck so the player
   decides how to attempt the breakthrough (agency at the key moment). */
NC.cultivate = function(st, months){
  const out = {months:0, pillsUsed:0, reached:false, gainPct:0};
  const startPct = st.prog / NC.need(st);
  for(let m=0; m<months; m++){
    let r = NC.cultRate(st, {long: months >= 3}) * (0.6 + NC.rnd()*0.8);
    if(st.usePills && st.items.qi_pill > 0){ st.items.qi_pill--; out.pillsUsed++; r *= 1.45; }
    st.prog += r;
    out.months++;
    NC.passMonths(st, 1);
    if(st.dead) return out;
    if(st.prog >= NC.need(st)){ st.prog = NC.need(st); out.reached = true; break; }
  }
  out.gainPct = Math.round((st.prog/NC.need(st) - startPct)*100);
  return out;
};
NC.breakChance = function(st, o){
  o = o || {};
  const a = st.attrs, q = NC.qualOf(st);
  if(!NC.isWall(st)){
    let c = 0.9 - st.layer*0.025 + (a.comp-12)*0.012 + (a.ctl-10)*0.01 + (q.mult-1)*0.12;
    if(st.flags.consolidated) c += 0.08;
    if(o.pill) c += 0.18;
    if(st.hidden.latent === 'wide_meridians') c += 0.08;
    if(st.hidden.flaw === 'narrow_meridians') c -= 0.08;
    c -= st.injury*0.04;
    return NC.clamp(c, 0.04, 0.95);
  }
  // MECHANIC — a realm wall. Talent and spirit decide how wide the door is;
  // preparation multiplies it; every failure scars the foundation; age narrows it.
  let c = [0, 0.3, 0.035, 0.015][st.realm] || 0.01;
  c *= NC.clamp(((st.hidden.potential - 5) / 10) * (0.55 + 0.45*q.mult), 0.08, 1.6);
  c *= 1 + (a.comp-12)*0.02 + (a.ctl-10)*0.015;
  if(st.flags.consolidated) c *= 1.3;
  if(o.pill) c *= 1.5;
  if(st.realm === 2 && st.dao.tier >= 3) c *= 1.3;
  if(st.blood) c *= 1 + 0.1*st.blood.stage;
  if(st.flags.mentor) c *= 1.2;
  if(st.hidden.latent === 'wide_meridians') c *= 1.25;
  if(st.hidden.flaw === 'narrow_meridians') c *= 0.7;
  c *= Math.pow(st.realm >= 2 ? 0.7 : 0.78, (st.scar && st.scar[st.realm]) || 0);
  if(st.age > 35) c *= Math.max(0.25, 1 - (st.age-35)*0.025);
  c *= Math.max(0.3, 1 - st.injury*0.08);
  return NC.clamp(c, 0.01, 0.9);
};
NC.canBreak = function(st){
  if(st.realm >= 4 && st.layer >= 9) return {ok:false, why:'There is nothing above this that the known world describes.'};
  // MECHANIC: the Xuan Qi wall demands comprehension, not just Qi
  if(st.realm === 2 && st.layer === 9 && st.dao.tier < 2) return {ok:false, why:'Your Qi is ready but your understanding is not. Without at least a Grasp of force, the Xuan Qi wall will not even acknowledge you.'};
  return {ok:true};
};
NC.attemptBreak = function(st, o){
  o = o || {};
  if(o.pill){ st.items.break_pill--; }
  const wall = NC.isWall(st);
  const c = NC.breakChance(st, o);
  st.flags.consolidated = false;
  if(NC.rnd() < c){
    st.prog = 0;
    const fromRealm = st.realm;
    st.layer++;
    if(st.layer > 9){ st.layer = 1; st.realm++; }
    st.peakRealm = Math.max(st.peakRealm||0, st.realm);
    const k = NC.pick(['str','spd','end','con','ctl','per']);
    st.attrs[k] += 1;
    if(st.realm > fromRealm){
      st.attrs.str++; st.attrs.end++; st.attrs.spd++;
      if(st.realm === 2){ NC.deed(st,'ling'); if(st.age < 20) NC.deed(st,'ling_before_20'); }
      if(st.realm === 3) NC.deed(st,'xuan');
      NC.note(st, 'Broke into the ' + NC.REALMS[st.realm].n + ' at ' + st.age + '.');
    }
    return {ok:true, realm: st.realm > fromRealm, attr:k, chance:c};
  }
  if(wall){ st.scar = st.scar || {}; st.scar[st.realm] = (st.scar[st.realm]||0) + 1; }
  st.prog = Math.round(st.prog * (wall ? 0.45 : 0.65));
  let backlash = 0;
  if(NC.rnd() < (wall ? 0.45 : 0.2)){
    backlash = wall ? NC.ri(2, st.realm >= 2 ? 6 : 4) : NC.ri(1,3);
    if(st.hidden.latent === 'iron_marrow') backlash = Math.max(0, backlash-1);
    st.injury += backlash;
    if(st.injury >= 10){ NC.kill(st, 'Your Qi turned inward during a breakthrough at the ' + NC.stRealm(st) + '.'); }
  }
  return {ok:false, backlash, chance:c};
};

/* ---------------- passing time: the world moves (GDD 3.1, XII) ---------------- */
NC.passMonths = function(st, n){
  for(let i=0;i<n;i++){
    st.month++;
    if(st.month > 12){ st.month = 1; st.year++; }
    if(st.month === st.birthMonth){ st.age++; NC.onBirthday(st); if(st.dead) return; }
    NC.onMonth(st);
    if(st.dead) return;
  }
};
NC.passDays = function(st, d){
  st.days = (st.days || 0) + d;
  while(st.days >= 30 && !st.dead){ st.days -= 30; NC.passMonths(st, 1); }
};
NC.onMonth = function(st){
  // income
  if(st.allowance && st.family.some(f => f.alive && (f.rel==='father'||f.rel==='mother')) && !st.flags.disowned)
    st.silver += st.allowance;
  if(st.sect){
    if(st.sect.rank === 'outer' && st.month % 2 === 0) st.items.qi_pill++;
    if(st.sect.rank !== 'outer') st.items.qi_pill += 2;
  }
  // healing
  if(st.injury > 0 && NC.chance(st.hidden.flaw === 'brittle' ? 0.35 : 0.55)) st.injury--;
  // other people's lives
  for(const p of st.people.concat(st.family)){
    if(!p.alive || p.mortal) continue;
    if(NC.chance(0.035 + p.talent*0.025)){
      p.layer++;
      if(p.layer > 9){
        if(p.realm < 3 && NC.chance(p.realm === 1 ? 0.25 + p.talent*0.08 : 0.03 + p.talent*0.025)){ p.layer = 1; p.realm++; }
        else p.layer = 9;
      }
      if(p.hostility > 30 && NC.chance(0.3)) NC.rumor(st, p.name + ' has broken through again — now at the ' + NC.realmName(p.realm,p.layer) + '.');
    }
  }
  if(NC.chance(0.33)) NC.rumor(st, NC.pick(NC.RUMORS));
  if(st.silver >= 1000) NC.deed(st,'rich');
};
NC.onBirthday = function(st){
  for(const p of st.people.concat(st.family)){
    if(!p.alive) continue;
    p.age++;
    const span = p.mortal ? 66 : 70 + (p.realm >= 2 ? 30 : 0);
    if(p.age > span - 12 && NC.chance((p.age - (span-12))*0.025)){
      p.alive = false;
      if(st.family.includes(p)) st.queue.push({at: NC.mIdx(st), ev:'family_death', id:p.id});
    }
  }
  if(st.age >= NC.lifespan(st)){
    NC.deed(st,'old_age');
    NC.kill(st, 'You died of old age at ' + st.age + ', at the ' + NC.stRealm(st) + '. Your lifespan was simply spent.');
  } else if(NC.lifespan(st) - st.age === 5){
    st.queue.push({at: NC.mIdx(st), ev:'lifespan_warning'});
  }
};

NC.kill = function(st, cause){
  st.dead = true; st.cause = cause;
  if(st.realm <= 1 && st.layer <= 1) NC.deed(st,'never_broke');
};

/* ---------------- persistence ---------------- */
NC.SAVE_KEY = 'nine-clouds-v2-save';
NC.LIVES_KEY = 'nine-clouds-v2-lives';
NC.store = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k,v); return true; } catch(e){ return false; } },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
NC.saveGame = function(st, scene){
  return NC.store.set(NC.SAVE_KEY, JSON.stringify({st, scene: scene || null}));
};
NC.loadGame = function(){
  const raw = NC.store.get(NC.SAVE_KEY);
  if(!raw) return null;
  try { const o = JSON.parse(raw); return (o && o.st && o.st.v === 2) ? o : null; } catch(e){ return null; }
};
NC.clearSave = () => NC.store.del(NC.SAVE_KEY);
NC.exportCode = function(st, scene){
  const json = JSON.stringify({st, scene});
  return 'NC2:' + btoa(unescape(encodeURIComponent(json)));
};
NC.importCode = function(code){
  try {
    code = code.trim();
    if(!code.startsWith('NC2:')) return null;
    const o = JSON.parse(decodeURIComponent(escape(atob(code.slice(4)))));
    return (o && o.st && o.st.v === 2) ? o : null;
  } catch(e){ return null; }
};
NC.lives = function(){
  try { return JSON.parse(NC.store.get(NC.LIVES_KEY) || '[]'); } catch(e){ return []; }
};
NC.recordLife = function(st){
  if(st.recorded) return;
  st.recorded = true;
  const L = NC.lives();
  L.unshift({
    name: st.name, bg: st.bgName, age: st.age,
    spirit: NC.spiritOf(st).n, q: NC.qualOf(st).name,
    peak: NC.realmName(st.realm, st.layer), cause: st.cause,
    deeds: st.deeds.slice(), latent: NC.latentOf(st).name, flaw: NC.flawOf(st).name,
    potential: st.hidden.potential, when: new Date().toISOString().slice(0,10)
  });
  if(L.length > 60) L.length = 60;
  NC.store.set(NC.LIVES_KEY, JSON.stringify(L));
};

/* ===================== the seven paths ===================== */
NC.force = st => NC.FORCES[st.dao.path];
NC.gainInsight = function(st, n){
  const tal = 0.6 + st.hidden.potential/20*0.8;
  const comp = 0.6 + st.attrs.comp/30;
  n = n / (1 + st.dao.tier*0.5);
  st.dao.insight += n * tal * comp * (st.blood && ((st.blood.id==='blade'&&st.dao.path==='sword')||(st.blood.id==='frost'&&st.dao.path==='element')) ? 1.3 : 1);
  let up = false;
  while(st.dao.tier < 4 && st.dao.insight >= NC.FORCE_TIERS[st.dao.tier+1].need){
    // Unity is walled behind cultivation (CANON: rare before Xuan Qi)
    const nt = st.dao.tier + 1;
    if(nt === 2 && NC.tier(st.realm, st.layer) < 7) break;          // CANON: talents borrow force around the ninth Qi layer
    if(nt === 3 && st.realm < 2) break;
    if(nt === 4 && st.realm < 3 && !(st.dao.path==='sword' && st.hidden.potential >= 17 && st.realm >= 2 && st.layer >= 5)) break; // CANON: unity force before Xuan Qi only for genius sword masters
    st.dao.tier++; up = true;
    if(st.dao.tier === 1) NC.deed(st,'force');
    NC.note(st, 'Reached ' + NC.FORCE_TIERS[st.dao.tier].n + ' of ' + NC.force(st).n + ' at ' + st.age + '.');
  }
  return up;
};
NC.gainResonance = function(st, n){
  st.spiritRes += n * (0.5 + NC.qualOf(st).mult*0.35) / (1 + st.spiritStage*0.4);
  let up = false;
  while(st.spiritStage < 4 && st.spiritRes >= NC.SPIRIT_STAGES[st.spiritStage+1].need){
    if(st.spiritStage === 2 && st.realm < 2) break;                                   // Resonant needs the Ling Qi layer
    if(st.spiritStage === 3 && !(st.realm >= 3 || (NC.qualOf(st).mult >= 1.75 && st.realm >= 2 && st.layer >= 5))) break;
    st.spiritStage++; up = true;
    NC.note(st, 'Spirit reached ' + NC.SPIRIT_STAGES[st.spiritStage].n + '.');
  }
  return up;
};
NC.bloodline = st => st.blood ? NC.BLOODLINES.find(b => b.id === st.blood.id) : null;
NC.raiseBlood = function(st){
  if(!st.blood || st.blood.stage >= 3) return false;
  st.blood.stage++;
  const b = st.blood.id;
  if(b==='beast'){ st.attrs.str+=2; st.attrs.end+=2; }
  if(b==='crown'){ st.attrs.res+=3; st.standing+=1; }
  if(b==='frost'){ st.attrs.ctl+=2; NC.gainInsight(st, 25); }
  if(b==='blade'){ st.attrs.str+=1; NC.gainInsight(st, 30); }
  st.lifespanBase += 4;
  return true;
};
NC.talentLabel = st => st.talentKnown ? NC.talentTier(st.hidden.potential).n : 'Unmeasured';
