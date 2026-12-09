/* =====================================================================
   Nine Clouds World — engine.js  (v3)
   The engine owns the truth. State is plain JSON so saves round-trip.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

/* ---------------- seeded RNG ---------------- */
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
const at = (arr, i) => Array.isArray(arr) ? (arr[i] !== undefined ? arr[i] : arr[0]) : arr;

/* ---------------- lookups ---------------- */
NC.famOf    = st => NC.FAMILIES.find(f => f.id === st.fam);
NC.bpOf     = st => NC.BIRTHPLACES.find(b => b.id === st.birth);
NC.omenOf   = st => NC.OMENS.find(o => o.id === st.omen);
NC.spiritById = id => NC.BLOOD_SPIRITS[id] || NC.SPIRITS.find(s => s.id === id);
NC.spiritOf = st => NC.spiritById(st.spirit.id);
NC.shownSpirit = st => NC.spiritById(st.spirit.shownAs || st.spirit.id);   // what people see
NC.qualOf   = st => NC.QUALITIES.find(q => q.id === st.spirit.q);
NC.spirit2Of= st => st.spirit2 ? NC.spiritById(st.spirit2.id) : null;
NC.physOf   = st => NC.PHYSIQUES.find(p => p.id === st.physique);
NC.latentOf = st => NC.LATENT.find(l => l.id === st.hidden.latent);
NC.flawOf   = st => NC.FLAWS.find(f => f.id === st.hidden.flaw);
NC.place    = st => NC.PLACES[st.place];
NC.travelDays = (a,b) => NC.TRAVEL[a+'-'+b] || NC.TRAVEL[b+'-'+a] || 12;

/* ---------------- realm helpers ---------------- */
NC.tier = (realm, layer) => realm <= 0 ? 0 : (realm-1)*9 + layer;
NC.realmName = function(realm, layer){
  if(realm <= 0) return 'Unawakened';
  realm = Math.min(realm, NC.REALMS.length-1); layer = NC.clamp(layer||1,1,9);
  const o = NC.ORD[layer-1];
  return o.charAt(0).toUpperCase() + o.slice(1) + ' ' + NC.REALMS[realm].n;
};
NC.stRealm = st => NC.realmName(st.realm, st.layer);
NC.isWall = st => st.layer === 9;

/* ---------------- deeds / journal / rumours ---------------- */
NC.deed = (st, id) => { if(!st.deeds.includes(id)){ st.deeds.push(id); return true; } return false; };
NC.note = (st, text) => { st.journal.push({age:st.age, text}); if(st.journal.length > 90) st.journal.splice(1,1); };
NC.MONTHS = ['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
NC.mIdx = st => st.year*12 + (st.month-1);
NC.dateShort = st => NC.MONTHS[st.month-1] + ' month, year ' + st.year;
NC.rumor = (st, text) => { st.rumors.unshift({t:text, when:NC.dateShort(st)}); if(st.rumors.length > 30) st.rumors.pop(); };

/* =====================================================================
   CREATION — your three choices set the odds; luck sets the rest.
   ===================================================================== */
NC.optionsFor = birth => NC.FAMILIES.filter(f => f.places.includes(birth));

NC.newLife = function(o){
  const bp = NC.BIRTHPLACES.find(b => b.id === o.birth);
  const fam = NC.FAMILIES.find(f => f.id === o.fam);
  const L = fam.clan && o.line === 'branch' ? 1 : 0;
  const M = {};   // the omen no longer shifts the odds; it is read from the result
  const st = {v:4, seed: ((Date.now() ^ (Math.random()*1e9)) >>> 0)};
  NC.cur = st;
  st.birth = bp.id; st.fam = fam.id; st.line = fam.clan ? (L ? 'branch' : 'main') : null;
  st.place = bp.locale;
  st.male = NC.chance(0.5);
  st.sur = fam.noFamily ? '' : (fam.sur || NC.pick(NC.SUR));
  st.given = NC.pick(st.male ? NC.GIVEN_M : NC.GIVEN_F);
  st.name = (st.sur ? st.sur + ' ' : '') + st.given;
  st.famName = fam.name + (fam.clan ? (L ? ', side branch' : ', main line') : '');
  st.age = 13; st.year = 1; st.month = 3; st.birthMonth = NC.ri(1,12); st.days = 0;

  // ---- luck & talent (hidden) ----
  const variance = M.variance || 1;
  const roll20 = () => NC.clamp(Math.round(10.5 + (NC.ri(1,20) - 10.5) * variance), 1, 20);
  st.hidden = {
    luck: NC.clamp(NC.ri(1,20) + (M.luck||0), 1, 20),
    potential: roll20(),
    latent: NC.weighted(NC.LATENT.map(l => [l.id, l.w])),
    flaw: NC.weighted(NC.FLAWS.map(f => [f.id, f.id === 'none' ? f.w / (M.flaw||1) : f.w]))
  };
  const lucky = 0.85 + st.hidden.luck/20*0.3;

  // ---- twist: adoption (GDD 4.7 hidden circumstances) ----
  let pAdopt = 0.025 * ((fam.twist && fam.twist.adopted) || (fam.clan ? 0.3 : 1)) * ((bp.twist && bp.twist.adopted) || 1);
  st.adopted = null;
  if(NC.rnd() < pAdopt){
    const line = NC.weighted([['duan',3],['yue',2],['nalan',2],['outsider',4]]);
    st.adopted = {line, parentRealm: line === 'outsider' ? NC.ri(3,4) : NC.ri(2,3), known:false, stage:0};
  }

  // ---- blood spirit (CANON: inherited, can be weak) ----
  st.blood = null;
  if(fam.blood && NC.rnd() < at([fam.blood.main, fam.blood.branch], L)){
    st.blood = {id: fam.blood.id, strength: L ? NC.weighted([[0,55],[1,40],[2,5]]) : NC.weighted([[0,15],[1,50],[2,30],[3,5]]), known:true};
  } else if(st.adopted && st.adopted.line !== 'outsider' && NC.chance(0.75)){
    const id = {duan:'sealed_doors', yue:'celestial_fang', nalan:'divine_arm'}[st.adopted.line];
    st.blood = {id, strength: NC.weighted([[1,50],[2,40],[3,10]]), known:true};
  }

  // ---- spirit ----
  const tilt = Object.assign({}, bp.tilt || {});
  for(const k in (fam.tilt||{})) tilt[k] = (tilt[k]||1) * fam.tilt[k];
  for(const k of ['Nature','Weapon','Beast','Unique','lightning','ice']) if(M[k]) tilt[k] = (tilt[k]||1) * M[k];
  const spiritW = s => s.w * (tilt[s.k]||1) * (tilt[s.id]||1);
  const rollQual = (bias, pull) => {
    const pairs = NC.QUALITIES.map(q => {
      let w = q.w;
      if(q.mult > 1.1) w *= bias * (variance > 1 ? variance : 1) * (pull||1);
      if(q.mult < 0.8) w /= Math.max(1, bias*0.85) * (variance < 1 ? 1/variance : 1);
      if(variance < 1 && (q.mult >= 1.75)) w *= variance;
      return [q.id, w * (q.mult >= 1.4 ? lucky : 1)];
    });
    return NC.weighted(pairs);
  };
  if(st.blood){
    const qByStrength = [['average','fine'],['fine','superior'],['superior','rare'],['rare','exceptional']][st.blood.strength];
    st.spirit = {id: st.blood.id, q: NC.pick(qByStrength), blood:true};
    const B = NC.BLOOD_SPIRITS[st.blood.id];
    if(B.disguise && NC.chance(0.7)) st.spirit.shownAs = B.disguise;   // Celestial Fang can hide as a snake
  } else {
    st.spirit = {id: NC.weighted(NC.SPIRITS.map(s => [s.id, spiritW(s)])), q: rollQual(fam.spiritBias), blood:false};
  }
  // ---- twin spirit (canon: about one in a million; MECH odds raised to be reachable) ----
  st.spirit2 = null;
  let pTwin = 0.003 * (M.twin||1) * (st.adopted ? 2 : 1) * lucky;
  if(NC.rnd() < pTwin){
    const others = NC.SPIRITS.filter(s => s.id !== st.spirit.id);
    st.spirit2 = {id: NC.weighted(others.map(s => [s.id, spiritW(s)])), q: rollQual(1.1), known:false};
  }
  // ---- physique (wiki) ----
  let physMult = (M.physique||1) * (st.adopted ? (st.adopted.line === 'outsider' ? 6 : 3) : 1) * (st.blood && st.blood.strength >= 2 ? 1.6 : 1) * lucky;
  if(M.ice) physMult *= 1;
  st.physique = NC.weighted(NC.PHYSIQUES.map(p => [p.id, p.id === 'none' ? p.w / physMult : p.w * (p.id === 'fire_body' && st.spirit.id === 'fire' ? 2 : 1)]));
  st.physKnown = false;
  st.omen = null;   // set after the body is rolled

  // ---- body ----
  st.attrs = {str:NC.ri(8,13), spd:NC.ri(8,13), end:NC.ri(8,13), con:NC.ri(8,13), per:NC.ri(8,13), res:NC.ri(8,13), comp:NC.ri(7,13), ctl:NC.ri(7,12)};
  st.attrs.comp += Math.round(at(fam.schooling, L)*0.45);
  if(st.hidden.flaw === 'brittle') st.attrs.con = Math.max(5, st.attrs.con-2);
  const P = NC.physOf(st); if(P.b) for(const k in P.b) st.attrs[k] += P.b[k];   // physique shapes the body from birth, unseen
  st.lifeMod = Math.round(st.attrs.con*0.35) + NC.ri(-8,6) + (st.physique === 'undying_king' ? 25 : 0);

  // ---- progression state ----
  st.realm = 0; st.layer = 0; st.prog = 0; st.peakRealm = 0; st.scar = {};
  st.spiritMastery = 0;
  st.energies = {}; st.focus = null; st.seeds = []; st.synced = {};
  st.talentKnown = false; st.known = {latent:false, flaw:false};
  st.injury = 0;
  st.silver = at(fam.wealth, L); st.allowance = at(fam.allowance, L);
  st.standing = at(fam.standing, L); st.schooling = at(fam.schooling, L);
  st.items = {qi_pill: st.silver > 200 ? 2 : 0, mend_salve: st.silver > 60 ? 1 : 0, break_pill:0, blood_pill:0, beast_core:0, comp_tablet:0};
  st.usePills = true;
  st.techs = {};
  (fam.techs||[]).forEach(id => st.techs[id] = fam.startProf || (L ? 3 : 6));
  // a manual someone in the family taught you — luck and standing decide (MECH)
  if(NC.rnd() < 0.15 + st.standing*0.04 + st.hidden.luck*0.01){
    const suit = NC.MARKET_TECHS.filter(id => st.techs[id] === undefined && NC.compat(st, id) === 1);
    if(suit.length){ const g = NC.pick(suit); st.techs[g] = NC.ri(2,8); st.gift = g; }
  }
  st.combatExp = 0; st.rep = 0;
  st.sect = null;
  st.family = []; st.people = [];
  st.flags = {}; st.cool = {}; st.queue = []; st.roll = 0;
  st.rumors = []; st.journal = []; st.deeds = [];
  st.dead = false; st.cause = ''; st.ended = false;
  NC.makeFamily(st, fam, L);
  st.omen = NC.readOmen(st);
  NC.note(st, 'Born in ' + bp.name + ', ' + fam.name.toLowerCase() + (st.line ? ' (' + st.line + ')' : '') + '.');
  if(st.adopted) st.queue.push({at: NC.ri(2,4)*12 + NC.ri(0,11), ev:'ev_adopt_1'});
  if(NC.worldInit) NC.worldInit(st);
  return st;
};

/* ---------------- people (GDD Part XI) ---------------- */
let npcSeq = 0;
NC.makeNpc = function(st, o){
  o = o || {};
  const male = o.male !== undefined ? o.male : NC.chance(0.5);
  const sur = o.sur !== undefined ? o.sur : NC.pick(NC.SUR.concat(NC.CANON_SUR));
  const n = {
    id:'n' + (++npcSeq) + '_' + NC.ri(100,999),
    name: o.name || (sur ? sur + ' ' : '') + NC.pick(male ? NC.GIVEN_M : NC.GIVEN_F),
    male, rel:o.rel||'', tag:o.tag||'', age:o.age || st.age + NC.ri(-2,3),
    realm: o.realm !== undefined ? o.realm : 1, layer: o.layer !== undefined ? o.layer : NC.ri(1,5),
    talent: o.talent !== undefined ? o.talent : NC.weighted([[0,40],[1,30],[2,18],[3,9],[4,3]]),
    bond:o.bond||0, hostility:o.hostility||0, alive:true, mortal:!!o.mortal, memory:[], note:o.note||'', spirit:o.spirit||null
  };
  if(n.mortal){ n.realm = 0; n.layer = 0; }
  return n;
};
NC.addPerson = (st, n) => { st.people.push(n); return n; };
NC.person = (st, id) => st.people.find(p => p.id === id) || st.family.find(p => p.id === id);
NC.remember = (n, what) => { n.memory.unshift(what); if(n.memory.length > 6) n.memory.pop(); };

NC.makeFamily = function(st, fam, L){
  const sur = st.sur;
  if(fam.noFamily){ st.family.push(NC.makeNpc(st,{name:'Old Gao', rel:'the one who fed you', mortal:true, age:58, bond:45})); return; }
  const strong = at(fam.standing, L) >= 7, mid = at(fam.standing, L) >= 4;
  const fL = strong ? NC.ri(4,9) : mid ? NC.ri(1,6) : 0;
  // parents' spirits: blood clans pass their blood spirit (CANON); others are visible flavour
  const pSpirit = () => fam.blood && NC.chance(L ? 0.5 : 0.9) ? NC.BLOOD_SPIRITS[fam.blood.id].n : (NC.chance(0.6) ? NC.pick(NC.SPIRITS).n : null);
  st.family.push(NC.makeNpc(st,{sur, male:true, rel: st.adopted ? 'father (as far as you know)' : 'father', realm: strong && NC.chance(.4) ? 2 : (fL ? 1 : 0), layer:fL||0, mortal:!fL,
    age: st.age + NC.ri(22,34), bond:NC.ri(40,72), talent:1, spirit: fL ? pSpirit() : null}));
  const mL = strong ? NC.ri(2,7) : mid ? NC.ri(0,4) : 0;
  st.family.push(NC.makeNpc(st,{sur:'', male:false, rel: st.adopted ? 'mother (as far as you know)' : 'mother', realm:mL?1:0, layer:mL, mortal:!mL,
    age: st.age + NC.ri(20,30), bond:NC.ri(55,85), talent:0, spirit: mL ? pSpirit() : null}));
  const sibs = NC.weighted([[0,14],[1,30],[2,28],[3,16]]);
  for(let i=0;i<sibs;i++){
    const elder = NC.chance(0.5), male = NC.chance(0.5);
    const lay = NC.weighted([[0,26],[1,24],[2,18],[3,12],[4,9],[5,6],[7,3]]);
    st.family.push(NC.makeNpc(st,{sur, male, rel:(elder?'elder ':'younger ')+(male?'brother':'sister'),
      age: st.age + (elder ? NC.ri(1,5) : -NC.ri(1,4)), realm: lay?1:0, layer:lay, mortal:!lay,
      bond:NC.ri(25,80), talent: lay>=5 ? 3 : NC.ri(0,2), note: lay>=5 ? 'Considered the family\'s hope.' : ''}));
  }
};

/* =====================================================================
   POWER, HEALTH, LIFESPAN
   ===================================================================== */
NC.tierPower = function(t, realm){
  if(t <= 0) return 60;
  let p = 100 * Math.pow(1.15, t-1);
  if(realm >= 2) p *= 1.35;   // CANON: entering Ling Qi brings "a mysterious and profound strength"
  if(realm >= 3) p *= 1.6;    // CANON: Xuan Qi is "an incomparably strong cultivation level"
  if(realm >= 4) p *= 1.8;
  return p;
};
NC.bestEnergy = function(st){
  let best = null;
  for(const id in st.energies){ const e = st.energies[id]; const sc = e.stage*10 + e.intent*12; if(!best || sc > best.sc) best = {id, e, sc}; }
  return best;
};
NC.power = function(st){
  const a = st.attrs, q = NC.qualOf(st);
  const af = (a.str*1.0 + a.spd*0.9 + a.end*0.6 + a.ctl*0.5 + a.per*0.4) / 34;
  let p = NC.tierPower(NC.tier(st.realm, st.layer), st.realm) * (0.6 + af*0.4) * (0.78 + 0.22*q.mult);
  p *= 1 + Math.min(0.25, st.combatExp*0.012);
  const be = NC.bestEnergy(st);
  if(be) p *= 1 + 0.04*be.e.stage + 0.06*be.e.intent;
  p *= 1 + st.spiritMastery/100*0.12 + (st.spirit2 && st.spirit2.known ? 0.12 : 0);
  if(st.blood) p *= 1.08 + 0.06*st.blood.strength;
  if(st.injury > 0) p *= Math.max(0.45, 1 - st.injury*0.07);
  if(st.status && st.status.crippled) p *= 0.35;
  p *= 1 + (st.soul||0)/400;
  return Math.round(p);
};
NC.maxHp = st => Math.round(40 + st.attrs.con*3 + st.attrs.end*2 + NC.tier(st.realm,st.layer)*5 + (st.realm>=2?40:0) + (st.realm>=3?80:0));
NC.lifespan = st => (NC.LIFESPAN[st.peakRealm || 1] || 78) + st.lifeMod;
NC.lifespanWords = function(st){
  const left = NC.lifespan(st) - st.age;
  return left > 80 ? 'very long' : left > 40 ? 'long ahead' : left > 20 ? 'ample' : left > 10 ? 'thinning' : left > 4 ? 'few' : 'nearly spent';
};

/* =====================================================================
   TECHNIQUES — CANON compatibility: an unsuited technique gives under 25%.
   ===================================================================== */
NC.techList = st => Object.keys(st.techs).filter(id => NC.TECHS[id]).map(id => ({id, prof:st.techs[id], t:NC.TECHS[id]}));
NC.spiritFams = function(st){
  const f = new Set([NC.spiritOf(st).fam]);
  if(st.spirit2 && st.spirit2.known) f.add(NC.spirit2Of(st).fam);
  const P = NC.physOf(st); if(P.id === 'fire_body' || P.id === 'phoenix_body') f.add('fire');
  return f;
};
NC.compat = function(st, techId){
  const T = NC.TECHS[techId];
  if(T.fam === 'any') return 1;
  const fams = NC.spiritFams(st);
  if(fams.has('any')) return 1;
  return fams.has(T.fam) ? 1 : 0.25;          // CANON: an unsuited technique gives under 25% of its power
};
NC.formsReached = function(st, id){
  const T = NC.TECHS[id], p = st.techs[id] || 0;
  let f = NC.clamp(1 + Math.floor(p / (100 / T.forms)), 1, T.forms);
  if(T.fx === 'incomplete' && !st.flags.bambooComplete) f = Math.min(f, 3);
  return f;
};
NC.techPower = function(st, id){
  const T = NC.TECHS[id], p = st.techs[id] || 0;
  let m = T.pow * (0.55 + 0.45 * NC.formsReached(st, id) / T.forms) * (1 + p/150);
  if(T.fx === 'one_form') m *= 1 + p/200;
  if(T.cap && st.realm > T.cap) m *= 0.6;                   // you have outgrown it
  if(st.synced && st.synced[id]) m *= 1.15;
  return m * NC.daoShape(st, id) * NC.compat(st, id);
};
/* Dao and technique are separate but codependent: a technique shapes a
   power; your Dao is your control of that power. Without the Dao behind it,
   a technique only guides the power weakly. (From the design brief; canon-shaped.) */
NC.daoShape = function(st, id){
  const T = NC.TECHS[id]; if(!T.energy || !T.energy.length) return 1;
  let best = null;
  T.energy.forEach(en => { const e = st.energies[en]; if(e && e.pts > 0){ const v = e.stage + e.intent*1.4; if(!best || v > best.v) best = {e, v}; } });
  if(!best) return 0.85;
  return 1 + 0.1*best.e.stage + 0.08*best.e.intent;
};
NC.bestTech = function(st, kind){
  let best = null;
  for(const x of NC.techList(st)){
    if(x.t.kind !== kind) continue;
    const score = NC.techPower(st, x.id);
    if(!best || score > best.score) best = {id:x.id, prof:x.prof, t:x.t, score, compat:NC.compat(st, x.id)};
  }
  return best;
};
NC.hasFx = (st, fx) => NC.techList(st).some(x => x.t.fx === fx);
/* learning a manual: if you have mastered its predecessor in the same lineage,
   the two sync — you start further along and it hits harder (MECH) */
NC.learnTech = function(st, id, prof){
  if(st.techs[id] !== undefined) return false;
  st.synced = st.synced || {};
  const T = NC.TECHS[id];
  const prev = NC.techList(st).find(x => x.t.line === T.line && (x.t.next === id || x.t.g < T.g) && x.prof >= 61);
  if(prev){ st.synced[id] = prev.id; prof = Math.max(prof||1, 20); }
  if(T.fx === 'incomplete' && st.techs.split_bamboo !== undefined) st.flags.bambooComplete = true;
  st.techs[id] = prof || 1;
  return {synced: !!prev, from: prev ? prev.t.n : null};
};
NC.masteryOf = p => p <= 15 ? 'Novice' : p <= 35 ? 'Practiced' : p <= 60 ? 'Proficient' : p <= 85 ? 'Mastered' : 'Perfected';
NC.gradeName = g => NC.GRADES[g] || 'Unranked';

/* =====================================================================
   DAO — many energies under one umbrella
   ===================================================================== */
NC.energyAffinity = function(st, id){
  let m = 1;
  const S = NC.spiritOf(st);
  if(S.energy.includes(id)) m *= 1.55;
  if(st.spirit2 && st.spirit2.known && NC.spirit2Of(st).energy.includes(id)) m *= 1.35;
  const P = NC.physOf(st);
  if(P.energy && P.energy.includes(id)) m *= P.tier === 'king' ? 1.8 : 1.45;
  if(P.allEnergy) m *= P.allEnergy;
  const opp = NC.ENERGIES[id].opp;
  if(opp && st.energies[opp] && st.energies[opp].stage >= 1) m *= 0.6;
  m *= NC.ENERGY_CAT_MULT[NC.ENERGIES[id].cat];
  const teach = NC.techList(st).filter(x => (x.t.energy||[]).includes(id));
  if(teach.length) m *= 1 + Math.min(0.6, teach.reduce((s,x) => s + (x.t.g+1)*0.05 + x.prof/400, 0));   // the manual explains the force
  return m;
};
NC.daoOpen = function(st){
  const o = new Set(st.seeds || []);
  NC.techList(st).forEach(x => (x.t.energy||[]).forEach(e => o.add(e)));
  NC.spiritOf(st).energy.forEach(e => o.add(e));
  if(st.spirit2 && st.spirit2.known) NC.spirit2Of(st).energy.forEach(e => o.add(e));
  if(st.physKnown) (NC.physOf(st).energy||[]).forEach(e => o.add(e));
  Object.keys(st.energies).forEach(e => o.add(e));
  return o;
};
NC.seed = (st, id) => { st.seeds = st.seeds || []; if(!st.seeds.includes(id)){ st.seeds.push(id); return true; } return false; };
NC.energyCapacity = st => NC.ENERGY_CAPACITY(st.hidden.potential) + (NC.physOf(st).tier === 'king' ? 1 : 0) + (st.spirit2 ? 1 : 0);
NC.energiesHeld = st => Object.keys(st.energies).filter(id => st.energies[id].pts > 0).length;
NC.canStudy = (st, id) => !!(st.energies[id] && st.energies[id].pts > 0) || (NC.daoOpen(st).has(id) && NC.energiesHeld(st) < NC.energyCapacity(st));
NC.maxIntent = st => st.realm < 2 ? 0 : st.realm === 2 ? (st.layer >= 5 ? 2 : 1) : st.realm === 3 ? 5 : st.realm === 4 ? 8 : 9;   // MECH, canon-shaped: intent 9 ↔ Zun Qi perception
NC.gainEnergy = function(st, id, n){
  if(!NC.canStudy(st, id)) return {blocked:true};
  const e = st.energies[id] = st.energies[id] || {pts:0, stage:0, intent:0, ip:0};
  const tal = 0.6 + st.hidden.potential/20*0.8, comp = 0.6 + st.attrs.comp/30;
  const gain = n * tal * comp * NC.energyAffinity(st, id);
  const out = {gain, stageUp:false, intentUp:false};
  if(e.stage < 3){
    e.pts += gain;
    while(e.stage < 3 && e.pts >= NC.FORCE_STAGES[e.stage+1].need){
      const ns = e.stage + 1;
      if(ns === 2 && NC.tier(st.realm, st.layer) < 5) { e.pts = Math.min(e.pts, NC.FORCE_STAGES[2].need - 1); break; }
      if(ns === 3 && NC.tier(st.realm, st.layer) < 8) { e.pts = Math.min(e.pts, NC.FORCE_STAGES[3].need - 1); break; }
      e.stage = ns; out.stageUp = true;
      if(ns === 3){ NC.deed(st,'force'); NC.note(st, 'Borrowed the force of ' + NC.ENERGIES[id].n.toLowerCase() + ' at ' + st.age + '.'); }
    }
  } else {
    // Intent: requires the force first (CANON), capped by realm
    if(e.intent >= NC.maxIntent(st)) { out.capped = true; return out; }
    e.ip += gain;
    while(e.intent < NC.maxIntent(st) && e.ip >= NC.INTENT_NEED(e.intent+1)){
      e.ip -= NC.INTENT_NEED(e.intent+1); e.intent++; out.intentUp = true;
      NC.deed(st,'intent');
      NC.note(st, NC.ENERGIES[id].n + ' Intent, level ' + e.intent + ', at ' + st.age + '.');
    }
  }
  const grasped = Object.values(st.energies).filter(x => x.stage >= 2).length;
  if(grasped >= 3) NC.deed(st,'three_energies');
  if(grasped >= 4) NC.deed(st,'four_energies');
  return out;
};
NC.energyLabel = function(e){
  if(!e || e.pts <= 0) return '—';
  if(e.stage < 3) return NC.FORCE_STAGES[e.stage].n === '—' ? 'Faint' : NC.FORCE_STAGES[e.stage].n;
  return e.intent ? 'Intent ' + e.intent : 'Force borrowed';
};
NC.energyProgress = function(e){
  if(!e) return 0;
  if(e.stage < 3){ const a = NC.FORCE_STAGES[e.stage].need, b = NC.FORCE_STAGES[e.stage+1].need; return (e.pts - a)/(b - a); }
  return e.ip / NC.INTENT_NEED(e.intent+1);
};

/* ---------------- spirit stage (CANON shape) ---------------- */
NC.spiritStage = st => !st.spirit.released ? 0 : Math.min(4, st.realm);
NC.gainMastery = (st, n) => { st.spiritMastery = Math.min(100, st.spiritMastery + n * (0.6 + NC.qualOf(st).mult*0.3) / (1 + st.spiritMastery/80)); };
NC.spiritAbilityReady = st => NC.spiritStage(st) >= 2 || (NC.spiritStage(st) === 1 && st.spiritMastery >= 40);

/* =====================================================================
   CULTIVATION (GDD Part V)
   ===================================================================== */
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
  if(m){ let mp = m.t.pow * (1 + m.prof/240); if(m.t.cap && st.realm > m.t.cap) mp = 1 + (mp-1)*0.4; if(st.synced && st.synced[m.id]) mp *= 1.08;
    if(m.t.fx === 'sea' && (st.sect || st.place === 'snowvillage')) mp *= 1.1; r *= mp; }
  if(NC.hasFx(st, 'purity')) r *= 1.1;
  if(st.blood) r *= 1.12 + 0.07*st.blood.strength;      // CANON: blood spirits "greatly enhance" cultivation
  const P = NC.physOf(st); if(P.tier) r *= P.tier === 'king' ? 1.25 : 1.1;
  if(st.sect) r *= {outer:1.15, inner:1.22, elite:1.3, core:1.4}[st.sect.rank];
  if(st.hidden.latent === 'wide_meridians') r *= 1.3;
  if(st.hidden.flaw === 'narrow_meridians') r *= 0.65;
  if(st.hidden.flaw === 'scattered') r *= opts.long ? 0.72 : 0.88;
  r *= 0.72 + (st.hidden.potential/20)*0.6;
  r *= 1 + 0.3*(st.realm-1);
  if(st.injury > 0) r *= Math.max(0.3, 1 - st.injury*0.1);
  return r;
};
NC.cultivate = function(st, months){
  const out = {months:0, pillsUsed:0, reached:false, gainPct:0};
  const startPct = st.prog / NC.need(st);
  for(let i=0;i<months;i++){
    let r = NC.cultRate(st, {long: months >= 3}) * (0.6 + NC.rnd()*0.8);
    if(st.usePills && st.items.qi_pill > 0){ st.items.qi_pill--; out.pillsUsed++; r *= 1.45; }
    st.prog += r; out.months++;
    NC.passMonths(st, 1);
    if(st.dead) return out;
    if(st.prog >= NC.need(st)){ st.prog = NC.need(st); out.reached = true; break; }
  }
  out.gainPct = Math.round((st.prog/NC.need(st) - startPct)*100);
  return out;
};
NC.canBreak = function(st){
  if(st.realm >= 5 && st.layer >= 9) return {ok:false, why:'There is nothing above this that the known world describes.'};
  if(st.realm === 2 && st.layer === 9){ const be = NC.bestEnergy(st); if(!be || be.e.stage < 3) return {ok:false, why:'Your Qi is ready but your understanding is not. Until you can truly borrow a force, the Xuan Qi wall will not even acknowledge you.'}; }
  if(st.realm === 3 && st.layer === 9){ const be = NC.bestEnergy(st); if(!be || be.e.intent < 3) return {ok:false, why:'The Tian Qi layer draws on heaven and earth. Without a Martial Intent of the third level, heaven and earth do not answer you.'}; }
  return {ok:true};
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
  // a realm wall (MECH): talent and spirit decide how wide the door is,
  // preparation multiplies it, every failure scars, age narrows it.
  let c = [0, 0.3, 0.018, 0.008, 0.005][st.realm] || 0.004;
  c *= NC.clamp(((st.hidden.potential - 5) / 10) * (0.55 + 0.45*q.mult), 0.08, 1.6);
  c *= 1 + (a.comp-12)*0.02 + (a.ctl-10)*0.015;
  if(st.flags.consolidated) c *= 1.3;
  if(o.pill) c *= 1.5;
  if(st.blood) c *= 1 + 0.12*st.blood.strength;
  const P = NC.physOf(st); if(P.tier) c *= P.tier === 'king' ? 1.5 : 1.2;
  const be = NC.bestEnergy(st); if(be) c *= 1 + 0.08*be.e.stage + 0.05*be.e.intent;
  if(st.flags.mentor) c *= 1.2;
  if(st.hidden.latent === 'wide_meridians') c *= 1.25;
  if(st.hidden.flaw === 'narrow_meridians') c *= 0.7;
  c *= Math.pow(st.realm >= 2 ? 0.6 : 0.78, st.scar[st.realm] || 0);
  const prime = st.realm >= 2 ? 60 : 35;       // canon lifespans are longer at higher realms, so the prime lasts longer
  if(st.age > prime) c *= Math.max(0.25, 1 - (st.age-prime)*0.02);
  c *= Math.max(0.3, 1 - st.injury*0.08);
  return NC.clamp(c, st.realm >= 2 ? 0.0005 : 0.005, 0.9);
};
NC.attemptBreak = function(st, o){
  o = o || {};
  if(o.pill) st.items.break_pill--;
  const wall = NC.isWall(st), c = NC.breakChance(st, o);
  st.flags.consolidated = false;
  if(NC.rnd() < c){
    st.prog = 0;
    const from = st.realm;
    st.layer++;
    if(st.layer > 9){ st.layer = 1; st.realm++; }
    st.peakRealm = Math.max(st.peakRealm, st.realm);
    const k = NC.pick(['str','spd','end','con','ctl','per']); st.attrs[k]++;
    if(st.realm > from){
      st.attrs.str++; st.attrs.end++; st.attrs.spd++;
      if(st.realm === 2){ NC.deed(st,'ling'); if(st.age < 20) NC.deed(st,'ling_before_20'); }
      if(st.realm === 3) NC.deed(st,'xuan');
      if(st.realm === 4) NC.deed(st,'tian');
      NC.note(st, 'Broke into the ' + NC.REALMS[st.realm].n + ' at ' + st.age + '.');
    }
    return {ok:true, realm: st.realm > from, attr:k, chance:c};
  }
  if(wall && !(NC.hasFx(st,'steady') && NC.chance(0.5))) st.scar[st.realm] = (st.scar[st.realm]||0) + 1;
  st.prog = Math.round(st.prog * (wall ? 0.45 : 0.65));
  let backlash = 0;
  if(NC.rnd() < (wall ? 0.45 : 0.2)){
    backlash = wall ? NC.ri(2, st.realm >= 2 ? 6 : 4) : NC.ri(1,3);
    if(st.hidden.latent === 'iron_marrow') backlash = Math.max(0, backlash-1);
    if(NC.hasFx(st, 'purity')) backlash = Math.floor(backlash/2);
    st.injury += backlash;
    if(st.injury >= 10) NC.kill(st, 'Your Qi turned inward during a breakthrough at the ' + NC.stRealm(st) + '.');
  }
  return {ok:false, backlash, chance:c};
};

/* =====================================================================
   TIME — the world moves without you
   ===================================================================== */
NC.passDays = function(st, d){
  st.days = (st.days||0) + d;
  while(st.days >= 30 && !st.dead){ st.days -= 30; NC.passMonths(st, 1); }
};
NC.passMonths = function(st, n){
  for(let i=0;i<n;i++){
    st.month++;
    if(st.month > 12){ st.month = 1; st.year++; }
    if(st.month === st.birthMonth){ st.age++; NC.onBirthday(st); if(st.dead) return; }
    NC.onMonth(st);
    if(st.dead) return;
  }
};
NC.onMonth = function(st){
  if(st.allowance && st.family.some(f => f.alive && /father|mother/.test(f.rel)) && !st.flags.disowned) st.silver += st.allowance;
  if(st.sect){
    if(st.sect.rank === 'outer'){ if(st.month % 2 === 0) st.items.qi_pill++; }
    else st.items.qi_pill += st.sect.rank === 'inner' ? 1 : 2;
  }
  if(st.injury > 0 && NC.chance((st.hidden.flaw === 'brittle' ? 0.35 : 0.55) + (NC.hasFx(st,'purity') ? 0.2 : 0))) st.injury--;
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
  if(NC.chance(0.3)) NC.rumor(st, NC.pick(NC.RUMORS));
  if(st.silver >= 1000) NC.deed(st,'rich');
  if(NC.worldMonth) NC.worldMonth(st);
};
NC.onBirthday = function(st){
  for(const p of st.people.concat(st.family)){
    if(!p.alive) continue;
    p.age++;
    const span = p.mortal ? 66 : p.realm >= 3 ? 190 : p.realm >= 2 ? 140 : 78;
    if(p.age > span - 12 && NC.chance((p.age - (span-12))*0.025)){
      p.alive = false;
      if(st.family.includes(p)) st.queue.push({at:NC.mIdx(st), ev:'family_death', id:p.id});
    }
  }
  if(st.age >= NC.lifespan(st)){
    NC.deed(st,'old_age');
    NC.kill(st, 'You died of old age at ' + st.age + ', at the ' + NC.stRealm(st) + '. Your lifespan was simply spent.');
  } else if(NC.lifespan(st) - st.age === 5) st.queue.push({at:NC.mIdx(st), ev:'lifespan_warning'});
};
NC.kill = function(st, cause){
  if(NC.preventDeath && NC.preventDeath(st, cause)) return;
  st.dead = true; st.cause = cause;
  if(st.realm <= 1 && st.layer <= 1) NC.deed(st,'never_broke');
};

/* =====================================================================
   PERSISTENCE
   ===================================================================== */
NC.SAVE_KEY = 'nine-clouds-v3-save';
NC.LIVES_KEY = 'nine-clouds-v2-lives';      // Book of Lives carries over from v2
NC.store = {
  get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
  set(k,v){ try { localStorage.setItem(k,v); return true; } catch(e){ return false; } },
  del(k){ try { localStorage.removeItem(k); } catch(e){} }
};
NC.saveGame = (st, scene) => NC.store.set(NC.SAVE_KEY, JSON.stringify({st, scene:scene||null}));
NC.loadGame = function(){
  const raw = NC.store.get(NC.SAVE_KEY); if(!raw) return null;
  try { const o = JSON.parse(raw); if(!o || !o.st || (o.st.v !== 3 && o.st.v !== 4)) return null; if(NC.worldInit) NC.worldInit(o.st); o.st.v = 4; return o; } catch(e){ return null; }
};
NC.clearSave = () => NC.store.del(NC.SAVE_KEY);
NC.exportCode = (st, scene) => 'NC3:' + btoa(unescape(encodeURIComponent(JSON.stringify({st, scene}))));
NC.importCode = function(code){
  try { code = code.trim(); if(!code.startsWith('NC3:')) return null;
    const o = JSON.parse(decodeURIComponent(escape(atob(code.slice(4))))); if(!o || !o.st || (o.st.v !== 3 && o.st.v !== 4)) return null; if(NC.worldInit) NC.worldInit(o.st); o.st.v = 4; return o;
  } catch(e){ return null; }
};
NC.lives = () => { try { return JSON.parse(NC.store.get(NC.LIVES_KEY) || '[]'); } catch(e){ return []; } };
NC.recordLife = function(st){
  if(st.recorded) return; st.recorded = true;
  const L = NC.lives();
  L.unshift({
    name:st.name, bg:st.famName + ', ' + NC.bpOf(st).name, age:st.age,
    spirit:NC.spiritOf(st).n + (st.spirit2 ? ' + ' + NC.spirit2Of(st).n : ''), q:NC.qualOf(st).name,
    peak:NC.realmName(st.realm, st.layer), cause:st.cause, deeds:st.deeds.slice(),
    latent:NC.latentOf(st).name, flaw:NC.flawOf(st).name, potential:st.hidden.potential,
    physique:NC.physOf(st).n, blood: st.blood ? NC.BLOOD_STRENGTH[st.blood.strength] + ' ' + NC.BLOOD_SPIRITS[st.blood.id].n : null,
    adopted: st.adopted ? st.adopted.line : null, karma: st.karma, kills: st.kills, title: NC.title ? NC.title(st) : null, reinc: st.reinc ? st.reinc.count : 0, diff: st.diff || 'mortal', traits:(st.traits||[]).slice(), when:new Date().toISOString().slice(0,10)
  });
  if(L.length > 60) L.length = 60;
  NC.store.set(NC.LIVES_KEY, JSON.stringify(L));
};
NC.talentLabel = st => st.talentKnown ? NC.talentTier(st.hidden.potential).n : 'Unmeasured';
