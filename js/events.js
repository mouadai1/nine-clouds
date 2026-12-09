/* =====================================================================
   Project Nine Clouds — events.js
   Scenes, actions, the event deck and milestones.
   Rule: effects happen inside choice handlers; scenes only display.
   That keeps saves safe — reloading a scene never re-applies anything.
   All prose original.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};
NC.SC = {};          // scene builders: (st, data) => {title, body, choices|tiles}
NC.AFTER = {};       // fight after-handlers

/* ---------------- helpers ---------------- */
const P = t => ['p', t], SAID = t => ['said', t], BEAT = ['beat'];
const SYS = (t, cls) => ['sys', t, cls || ''];
NC.show = (title, body, next) => NC.go('show', {title, body, next: next || null});
NC.SC.show = (st, d) => ({title:d.title, body:d.body, choices:[{t:'Continue', fn:() => d.next ? NC.go(d.next.id, d.next.data) : NC.proceed()}]});
const stName = st => st.name;
const ord = n => NC.ORD[n-1];
const he = (n, cap) => { const w = n.male ? 'he' : 'she'; return cap ? w[0].toUpperCase()+w.slice(1) : w; };
const his = n => n.male ? 'his' : 'her';
const him = n => n.male ? 'him' : 'her';
const oddsWord = c => c >= .8 ? 'good odds' : c >= .6 ? 'fair odds' : c >= .4 ? 'uncertain' : c >= .2 ? 'poor odds' : 'desperate';
const cityHere = st => !!NC.place(st).city;
const wildHere = st => !!NC.place(st).wild;

/* human / beast opponents */
NC.human = function(st, o){
  return Object.assign({name:'a stranger', male:NC.chance(.6), realm:st.realm||1, layer:Math.max(1,st.layer||1),
    lethal:false, style:{press:4,gather:2,guard:2}}, o);
};
NC.beast = function(st, tier){
  // CANON: ordinary ferocious beasts; Ling-level ferocious beasts, adults at least level five.
  const ordinary = [['a horned boar',{press:5,gather:2,guard:1}],['a grey wind-wolf',{press:6,gather:1,guard:1}],
                    ['a stone-backed bear',{press:3,gather:3,guard:3}],['a black-scaled python',{press:3,gather:2,guard:4}],
                    ['a Black Wind raptor',{press:6,gather:2,guard:0}],['a frost ape',{press:4,gather:3,guard:2}]];
  const b = NC.pick(ordinary);
  if(tier === 'ling') return {name:'a young Ling-level ferocious beast', beast:true, lethal:true, realm:2, layer:NC.ri(1,3),
    style:{press:4,gather:3,guard:2}, killText:'Killed by a Ling-level ferocious beast on Black Wind Mountain.'};
  if(tier === 'ling_adult') return {name:'an adult Ling-level ferocious beast', beast:true, lethal:true, realm:2, layer:NC.ri(5,7),
    style:{press:4,gather:3,guard:2}, killText:'Killed by an adult Ling-level ferocious beast. Nobody found enough to bury.'};
  const lay = NC.clamp((st.layer||1) + NC.ri(-2, 2), 1, 9);
  return {name:b[0], beast:true, lethal:true, realm:1, layer:lay, style:b[1], killText:'Killed by '+b[0]+' on the mountain.'};
};
NC.fight = function(st, foe, ctx){ NC.startFight(st, foe, ctx); NC.go('fight'); };

/* =====================================================================
   CREATION
   ===================================================================== */
NC.SC.childhood = st => {
  const bg = NC.bgOf(st);
  return {title:'Before the Stone', kind:'story', body:[P(bg.open), BEAT,
    P('Every child in Xue Yue is brought to an awakening at thirteen or fourteen. A spirit stone, an elder\'s hand on the back of your neck, and then the rest of your life.'),
    P('Before that day, you were already someone. What did you spend your childhood doing?')],
  choices:[
   {t:'In the yard, until my hands bled', hint:'Strength · Endurance', fn:()=>{st.attrs.str+=2; st.attrs.end+=1; NC.go('eve');}},
   {t:'With books, and anyone who would teach me', hint:'Comprehension', fn:()=>{st.attrs.comp+=3; NC.go('eve');}},
   {t:'Watching people, and learning what they wanted', hint:'Perception · Resilience', fn:()=>{st.attrs.per+=2; st.attrs.res+=1; NC.go('eve');}},
   {t:'Running — roofs, walls, anywhere I was not supposed to be', hint:'Speed · Control', fn:()=>{st.attrs.spd+=2; st.attrs.ctl+=1; NC.go('eve');}}
  ]};
};
NC.SC.eve = st => {
  const m = st.family.find(f => f.rel === 'mother');
  const body = [P('The night before the ceremony you do not sleep much.')];
  if(st.bg === 'hidden' && m) body.push(P(m.name + ' sits by your bed long after she thinks you are asleep. Near dawn she whispers something in a language you do not know.'), SAID('"Let it be nothing," she says. "Please. Let it be nothing."'));
  else if(m) body.push(P(m.name + ' fusses with your collar three times before you leave.'), SAID('"Whatever the stone says," she tells you, "you come home. People forget that part."'));
  else body.push(P('Old Gao gives you a boiled egg, which is more than the temple can spare. "Eat," he says. "Stones are heavy."'));
  body.push(P('The stone does not care what your family is worth. That is the only mercy in the whole arrangement, and most people find it is not enough.'));
  return {title:'The Eve', kind:'story', body, choices:[{t:'Walk to the ceremony', fn:()=>NC.go('awaken')}]};
};
NC.SC.awaken = st => ({title:'The Awakening', kind:'ceremony', body:[
  P('The hall smells of incense and nervous children. One by one the names are called, and one by one the stone answers — or does not.'),
  P('Then your name. The spirit stone is the size of a child\'s head and the colour of old milk. The elder\'s palm is dry and cold against the back of your neck.'),
  P('Something moves in you that you did not know was there — not pain, more the feeling of a door you had never noticed being opened from the other side.')],
  choices:[{t:'Open your eyes', fn:()=>{ NC.doAwaken(st); NC.go('reveal'); }}]});
NC.doAwaken = function(st){
  const sp = NC.spiritOf(st), q = NC.qualOf(st), bg = NC.bgOf(st);
  st.spirit.awakened = true;
  st.realm = 1; st.layer = bg.standing >= 7 ? NC.ri(1,3) : bg.standing >= 4 ? NC.ri(1,2) : 1;
  st.peakRealm = 1;
  for(const k in sp.b) st.attrs[k] = Math.max(3, st.attrs[k] + sp.b[k]);
  if(q.mult >= 1.75) NC.deed(st, 'rare_spirit');
  if(q.id === 'crippled') NC.deed(st, 'crippled');
  if(q.mult >= 1.4) st.rep += 2;
  NC.note(st, 'Awakened a ' + q.name + ' ' + sp.n + '.');
};
NC.SC.reveal = st => {
  const sp = NC.spiritOf(st), q = NC.qualOf(st);
  const crowd = q.mult >= 1.75 ? 'The hall goes silent in a way silence does not normally happen.'
    : q.mult >= 1.18 ? 'A murmur. Several people who had not been watching are watching now.'
    : q.mult <= 0.78 ? 'Somebody near the back laughs and is not shushed.'
    : 'The elder writes something down. Nobody reacts much at all.';
  const body = [['reveal', sp.n, q.name, q.cls, sp.k], P(crowd), SYS(sp.a)];
  if(sp.mystery) body.push(P('The elder frowns, takes his hand away, and puts it back. Three times. Then he asks your name again, and writes nothing at all.'));
  if(q.id === 'crippled') body.push(P('"It is there," the elder says — to your father, not to you. "It is simply not going to be worth very much." He says it the way a man prices grain.'));
  if(q.mult >= 1.75) body.push(P('A clan elder you have never been introduced to crosses the hall toward your family before you have left the platform. You have just become a thing with a market value.'));
  body.push(SYS('Cultivation: <b>' + NC.stRealm(st) + '</b>. The path from here branches seven ways — realm, force, talent, spirit, manuals, sect, and blood. See them on the <b>Path</b> tab.'));
  return {title:'The Stone Answers', kind:'ceremony', body, choices:[{t:'Walk home', fn:()=>{
    NC.rumor(st, 'A new cohort awakened in ' + NC.place(st).name + '. Most of them got nothing.');
    NC.go('show', {title:'Home', body:[P(q.mult >= 1.18 ? 'The walk home is strange. People nod at your family who never nodded before.' : q.mult <= 0.78 ? 'Nobody says anything on the walk home. That is its own kind of saying something.' : 'The walk home is ordinary, which is to say it is what most people in Xue Yue get.'), P('Tomorrow, the rest of your life begins. Nobody is going to hand it to you.')], next:{id:'tutorial'}}); }}]};
};
NC.SC.tutorial = st => ({title:'How a Life Is Spent', body:[
  P('Every choice costs time. Seasons pass, people around you grow stronger or die, and the world carries on whether you are watching or not.'),
  SYS('<b>Cultivate</b> to climb the realms. <b>Train</b> to master manuals and your body. <b>Go out</b> to earn, hunt, meet people, and find trouble. Events will interrupt you. Some will kill you.'),
  SYS('In a fight, read the stance your opponent shows. <b>Strike</b> breaks a gathering blow. <b>Guard</b> catches a quick one. A <b>heavy blow</b> into a guard gets you punished. Your Perception decides how often the stance you read is the real one.'),
  SYS('Your lifespan is the true clock. Only a higher realm buys more of it.', 'warn')],
  choices:[{t:'Begin', fn:()=>NC.go('hub')}]});

/* =====================================================================
   THE DIRECTOR — what happens after any action
   ===================================================================== */
NC.proceed = function(){
  const st = NC.cur;
  if(st.dead) return NC.go('death');
  if(st.fight) return NC.go('fight');
  const now = NC.mIdx(st);
  const dueI = st.queue.findIndex(q => q.at <= now);
  if(dueI >= 0){ const q = st.queue.splice(dueI,1)[0]; return NC.go(q.ev, q); }
  const ms = NC.milestone(st);
  if(ms) return NC.go(ms.id, ms.data || {});
  if(st.roll > 0){
    const months = st.roll; st.roll = 0;
    const p = NC.clamp(0.18 + months*0.1, 0, 0.65);
    if(NC.rnd() < p){
      const ev = NC.drawEvent(st);
      if(ev){ st.cool[ev.id] = now; if(ev.once) st.flags['once_'+ev.id] = true; return NC.go(ev.id, {}); }
    }
  }
  NC.go('hub');
};
NC.drawEvent = function(st){
  const now = NC.mIdx(st);
  const ok = NC.EVENTS.filter(e => {
    if(e.once && st.flags['once_'+e.id]) return false;
    if(st.cool[e.id] !== undefined && now - st.cool[e.id] < (e.cd || 18)) return false;
    try { return e.cond(st); } catch(err){ return false; }
  });
  if(!ok.length) return null;
  return NC.weighted(ok.map(e => [e, typeof e.w === 'function' ? e.w(st) : e.w]));
};
NC.milestone = function(st){
  const y = st.year;
  // clan annual meeting (CANON: clans hold an annual meeting where even sect members return)
  if(NC.bgOf(st).clan && st.month === 12 && st.age >= 14 && st.flags.meetingYear !== y && !st.flags.disowned && st.place !== 'snowvillage'){
    st.flags.meetingYear = y; return {id:'meeting'};
  }
  // Yun Hai recruitment, every spring
  if(!st.sect && st.month >= 3 && st.month <= 4 && st.age >= 14 && st.age <= 21 && st.flags.recruitYear !== y){
    st.flags.recruitYear = y; return {id:'recruit'};
  }
  // inner court examination
  if(st.sect && st.sect.rank === 'outer' && st.month === 9 && st.flags.innerYear !== y && st.age <= 30){
    const r = NC.SECT_RANKS.outer.req;
    if(st.realm >= r.realm && st.sect.contrib >= r.contrib){ st.flags.innerYear = y; return {id:'inner_exam'}; }
  }
  if(st.sect && st.sect.rank === 'inner' && !st.flags.coreOffered && st.age <= 34){
    const r = NC.SECT_RANKS.inner.req;
    if(NC.tier(st.realm,st.layer) >= NC.tier(r.realm,r.layer) && st.sect.contrib >= r.contrib && st.sect.rankNo && st.sect.rankNo <= 30){
      st.flags.coreOffered = true; return {id:'core_rite'};
    }
  }
  // Celestial Academy — the end of the known world (ch. 99)
  if(!st.flags.celestial && st.age <= 22 && st.realm >= 2 && st.layer >= 3 && (st.rep >= 25 || st.dao.tier >= 3 || (st.sect && st.sect.rankNo && st.sect.rankNo <= 5))){
    st.flags.celestial = true; return {id:'celestial'};
  }
  return null;
};

/* =====================================================================
   HUB — tile menu
   ===================================================================== */
NC.SC.hub = st => {
  const pl = NC.place(st);
  const lines = [
    'Nothing is happening in ' + pl.name + '. That is what most of a life is.',
    pl.desc + ' You are in it, and it has not noticed you.',
    'You have time, a body, and whatever the heavens gave you. The arrangement is not generous.',
    'The days in ' + pl.name + ' are indistinguishable until you make one of them matter.'
  ];
  const body = [P(NC.pick(lines))];
  if(st.prog >= NC.need(st)) body.push(SYS('<b>Bottleneck.</b> Your Qi presses against the ' + (NC.isWall(st) ? 'wall of the next realm' : 'next layer') + '. You cannot cultivate further until you break through.', 'boon'));
  if(st.injury >= 4) body.push(SYS('You are badly hurt. Everything goes worse like this.', 'warn'));
  if(NC.lifespan(st) - st.age <= 5) body.push(SYS('Your lifespan is nearly spent.', 'warn'));
  const tiles = [];
  if(st.prog >= NC.need(st)) tiles.push({icon:'破', t:'Break through', s:'The moment that decides a life', fn:()=>NC.go('breakthrough'), hot:true});
  tiles.push({icon:'修', t:'Cultivate', s:'Seclusion · force · spirit', fn:()=>NC.go('m_cult')});
  tiles.push({icon:'武', t:'Train', s:'Manuals · body', fn:()=>NC.go('m_train')});
  if(st.sect && st.place === 'yunhai') tiles.push({icon:'宗', t:'Sect', s:'Missions · pavilion · arena', fn:()=>NC.go('m_sect')});
  tiles.push({icon:'行', t:'Go out', s:pl.city ? 'Market · teahouse · work' : pl.wild ? 'Hunt · explore' : 'Around here', fn:()=>NC.go('m_out')});
  tiles.push({icon:'人', t:'People', s:'Family · friends · rivals', fn:()=>NC.go('m_people')});
  tiles.push({icon:'途', t:'Travel', s:'Days on the road', fn:()=>NC.go('m_travel')});
  tiles.push({icon:'息', t:'Rest', s: st.injury ? 'Heal your wounds' : 'Let a month pass', fn:()=>{ NC.act.rest(st); }});
  return {title:'What do you do?', body, tiles};
};
const back = {t:'Back', fn:()=>NC.go('hub'), back:true};

NC.SC.m_cult = st => {
  const atNeck = st.prog >= NC.need(st);
  const ch = [];
  if(!atNeck){
    ch.push({t:'Brief cultivation', cost:'1 month', fn:()=>NC.act.cultivate(st,1)});
    ch.push({t:'Seclusion', cost:'3 months', fn:()=>NC.act.cultivate(st,3)});
    ch.push({t:'Closed-door cultivation', cost:'6 months', hint: st.known.flaw && st.hidden.flaw==='scattered' ? 'Long sessions unravel on you' : '', fn:()=>NC.act.cultivate(st,6)});
  }
  ch.push({t:'Contemplate the ' + NC.force(st).n, cost:'1 month', hint:'Dao insight', fn:()=>NC.act.contemplate(st)});
  ch.push({t:'Commune with your spirit', cost:'1 month', hint:'Spirit resonance', fn:()=>NC.act.commune(st)});
  ch.push({t:(st.usePills ? '✓ ' : '✗ ') + 'Use Qi-gathering pills while cultivating (' + st.items.qi_pill + ')', fn:()=>{ st.usePills = !st.usePills; NC.go('m_cult'); }});
  ch.push(back);
  return {title:'Cultivate', body:[P(atNeck ? 'You are at a bottleneck. More sitting will not move it; only a breakthrough will.' : 'Rate this season: '+(NC.cultRate(st)>=8?'swift':NC.cultRate(st)>=4.5?'steady':NC.cultRate(st)>=2.5?'slow':'crawling')+'. Progress to the next layer: '+Math.round(st.prog/NC.need(st)*100)+'%.')], choices:ch};
};
NC.SC.m_train = st => {
  const ch = NC.techList(st).filter(x => x.t.kind !== 'method').map(x => ({
    t:'Drill the ' + x.t.n, cost:'1 month', hint: NC.masteryOf(x.prof).n + (NC.affinity(st,x.id) ? ' · spirit affinity' : ''),
    fn:()=>NC.act.drill(st, x.id)}));
  const meth = NC.techList(st).filter(x => x.t.kind === 'method');
  meth.forEach(x => ch.push({t:'Study the ' + x.t.n, cost:'1 month', hint:NC.masteryOf(x.prof).n + ' · faster cultivation', fn:()=>NC.act.drill(st, x.id)}));
  ch.push({t:'Temper your body', cost:'1 month', hint:'Strength, speed, endurance', fn:()=>NC.act.temper(st)});
  ch.push(back);
  return {title:'Train', body:[P(NC.techList(st).length ? 'Mastery comes from repetition — and from using a technique when it matters.' : 'You own no manuals. You can still temper the body, and the markets of the cities sell third-rate techniques.')], choices:ch};
};
NC.SC.m_out = st => {
  const pl = NC.place(st), ch = [];
  if(pl.city){
    ch.push({t:'The market', cost:'', hint:'Pills · salves · manuals', fn:()=>NC.go('market')});
    ch.push({t:'Sit in a teahouse', cost:'days', hint:'Rumours, and people', fn:()=>NC.act.teahouse(st)});
    ch.push({t:'Work for silver', cost:'2 months', fn:()=>NC.act.work(st)});
    if(!st.talentKnown) ch.push({t:'Pay a measurer to read your talent', cost:'20 silver', off: st.silver < 20, fn:()=>NC.act.measure(st, 20)});
  }
  if(pl.wild || st.place === 'yunhai'){
    ch.push({t:'Hunt ferocious beasts', cost:'weeks', risk:true, hint:'Lethal · materials sell well', fn:()=>NC.act.hunt(st, false)});
    if(st.place === 'blackwind') ch.push({t:'Go deep, toward the Ling-level beasts', cost:'weeks', risk:true, hint:'Canon: adults are fifth level or above', fn:()=>NC.act.hunt(st, true)});
  }
  if(st.place === 'xueying') ch.push({t:'Search for the rumoured ancient site', cost:'2 months', risk:true, fn:()=>NC.act.ruin(st)});
  if(pl.village){
    ch.push({t:'Hunt the lower slopes', cost:'weeks', fn:()=>NC.act.hunt(st, false, true)});
    ch.push({t:'Help the village through the season', cost:'2 months', fn:()=>NC.act.villageWork(st)});
  }
  ch.push({t:'Walk, and see what finds you', cost:'days', fn:()=>{ NC.passDays(st, NC.ri(4,9)); if(st.dead) return NC.proceed(); st.roll = 3; NC.proceed(); }});
  ch.push(back);
  return {title:'Go Out', body:[P(pl.desc)], choices:ch};
};
NC.SC.m_people = st => {
  const ch = [];
  st.family.filter(f => f.alive).forEach(f => ch.push({t:'Spend time with your ' + f.rel + ', ' + f.name, cost:'days', fn:()=>NC.act.visit(st, f.id)}));
  st.people.filter(p => p.alive && p.bond >= 20).slice(-4).forEach(p => ch.push({t:'Seek out ' + p.name, cost:'days', hint:p.tag, fn:()=>NC.act.visit(st, p.id)}));
  ch.push(back);
  return {title:'People', body:[P(ch.length > 1 ? 'People are the only thing in Xue Yue that remembers you.' : 'There is nobody to see.')], choices:ch};
};
NC.SC.m_travel = st => {
  const ch = Object.keys(NC.PLACES).filter(k => k !== st.place && !(NC.PLACES[k].gated && !st.sect)).map(k => ({
    t:NC.PLACES[k].name, cost:NC.travelDays(st.place,k) + ' days', fn:()=>NC.act.travel(st,k)}));
  ch.push(back);
  return {title:'Travel', body:[P('Distance in Xue Yue is measured in days and risk. There are no shortcuts at your cultivation.'), !st.sect ? SYS('The Yun Hai Sect does not admit visitors. Its gate opens to applicants each spring.') : null], choices:ch};
};
NC.SC.m_sect = st => {
  const s = st.sect, R = NC.SECT_RANKS[s.rank];
  const body = [P('Yun Hai sprawls across its mountain like something poured. Thousands of disciples, and every one of them is measuring every other.'),
    SYS('<b>' + R.n + '</b> · contribution ' + s.contrib + (s.rankNo ? ' · ranked <b>#' + s.rankNo + '</b>' : ' · unranked'))];
  if(R.next){ const q = R.req; body.push(SYS('Next rank needs: the ' + NC.realmName(q.realm,q.layer) + ', ' + q.contrib + ' contribution' + (s.rank==='inner'?', and a top-30 ranking':'') + '.')); }
  const ch = NC.MISSIONS.filter(m => !m.minRealm || NC.tier(st.realm,st.layer) >= NC.tier(m.minRealm,m.minLayer)).map(m => ({
    t:m.n, cost:m.months + (m.months>1?' months':' month'), risk: m.risk >= .3, hint:'+' + m.contrib[0] + '–' + m.contrib[1] + ' contribution', fn:()=>NC.act.mission(st, m.id)}));
  ch.push({t:'The Scripture Pavilion', hint:'Trade contribution for manuals', fn:()=>NC.go('pavilion')});
  const rkWait = st.flags.rankAt !== undefined && NC.mIdx(st) - st.flags.rankAt < 4;
  ch.push({t:'Challenge for the disciple ranking', risk:true, off: rkWait, hint: rkWait ? 'Challenges are spaced four months apart' : (s.rankNo ? 'Climb from #' + s.rankNo : 'Enter at #100'), fn:()=>NC.act.rankChallenge(st)});
  ch.push({t:'Ask an elder to measure your talent', off: st.talentKnown, hint: st.talentKnown ? 'Already measured' : '10 contribution', fn:()=>NC.act.measure(st, 0, 10)});
  ch.push(back);
  return {title:'Yun Hai Sect', body, choices:ch};
};
NC.SC.pavilion = st => {
  const ch = Object.keys(NC.TECHS).filter(id => NC.TECHS[id].sect === 'yunhai').map(id => {
    const T = NC.TECHS[id], have = st.techs[id] !== undefined;
    const locked = (T.minRealm && st.realm < T.minRealm) || (T.minRealm && st.sect.rank === 'outer');
    return {t:T.n + ' · ' + T.grade, hint: have ? 'Learned' : locked ? 'Inner court and Ling Qi layer only' : T.desc + ' · ' + T.price + ' contribution' + (NC.affinity(st,id)?' · affinity':''),
      off: have || locked || st.sect.contrib < T.price, fn:()=>{ st.sect.contrib -= T.price; NC.learnTech(st,id,2); NC.note(st,'Learned the '+T.n+'.'); NC.show('The Pavilion',[P('A steward checks your token, records the debit, and hands you a jade slip. The '+T.n+' is yours.'), SYS('Learned <b>'+T.n+'</b> ('+T.grade+').','boon')]); }};
  });
  ch.push({t:'Back', fn:()=>NC.go('m_sect'), back:true});
  return {title:'Scripture Pavilion', body:[P('Shelves of jade slips behind a counter, and a steward who has never once smiled. Everything here costs contribution.'), SYS('Contribution: <b>'+st.sect.contrib+'</b>')], choices:ch};
};
NC.SC.market = st => {
  const ch = [];
  const it = NC.ITEMS;
  ch.push({t:'Qi-gathering pill', cost:it.qi_pill.price+' silver', off: st.silver < it.qi_pill.price, hint:'You have '+st.items.qi_pill, fn:()=>{st.silver-=it.qi_pill.price; st.items.qi_pill++; NC.go('market');}});
  ch.push({t:'Bone-mending salve', cost:it.mend_salve.price+' silver', off: st.silver < it.mend_salve.price, hint:'You have '+st.items.mend_salve, fn:()=>{st.silver-=it.mend_salve.price; st.items.mend_salve++; NC.go('market');}});
  if(st.place !== 'duanren') ch.push({t:'Breakthrough pill', cost:it.break_pill.price+' silver', off: st.silver < it.break_pill.price, hint:'You have '+st.items.break_pill, fn:()=>{st.silver-=it.break_pill.price; st.items.break_pill++; NC.go('market');}});
  if(st.items.beast_core > 0) ch.push({t:'Sell beast materials (' + st.items.beast_core + ' silver worth)', fn:()=>{ st.silver += st.items.beast_core; st.items.beast_core = 0; NC.go('market'); }});
  if(st.items.mend_salve > 0 && st.injury > 0) ch.push({t:'Apply a bone-mending salve', hint:'Heals', fn:()=>{ st.items.mend_salve--; st.injury = Math.max(0, st.injury-3); NC.go('market'); }});
  NC.MARKET_TECHS.forEach(id => { const T = NC.TECHS[id], price = 70;
    if(st.techs[id] === undefined) ch.push({t:'Manual: ' + T.n, cost:price+' silver', off: st.silver < price, hint:T.desc + (NC.affinity(st,id)?' · affinity':''), fn:()=>{ st.silver -= price; NC.learnTech(st,id,1); NC.note(st,'Bought the '+T.n+'.'); NC.go('market'); }});
  });
  ch.push(back);
  return {title:'The Market', body:[P('Stalls, criers, and a great many people selling things that are slightly worse than they say.'), SYS('Silver coins: <b>'+st.silver+'</b>')], choices:ch};
};

/* =====================================================================
   ACTIONS — effects live here
   ===================================================================== */
NC.act = {};
NC.act.cultivate = function(st, months){
  const r = NC.cultivate(st, months);
  if(st.dead) return NC.proceed();
  st.roll = r.months;
  NC.gainResonance(st, r.months*0.4);
  const body = [P(months >= 6 ? 'You seal the door. Dawn and dusk become administrative details. Your knees ache, then stop aching, then ache differently.'
    : months >= 3 ? 'Three months of sitting. Qi moves along paths that are getting marginally wider.' : 'A month of breathing, circulating, and not much else.')];
  if(r.pillsUsed) body.push(SYS('Consumed ' + r.pillsUsed + ' Qi-gathering pill' + (r.pillsUsed>1?'s':'') + '.'));
  if(r.reached) body.push(SYS('<b>Your Qi has reached a bottleneck.</b> A breakthrough is possible.', 'boon'));
  else body.push(SYS('Progress to the next layer: <b>' + Math.round(st.prog/NC.need(st)*100) + '%</b> (+' + r.gainPct + '%).'));
  if(!r.reached && months >= 3 && r.gainPct < 25) body.push(P('Some people in this city gained a layer in that time. You are not those people, and nobody has explained why.'));
  if(st.hidden.flaw === 'scattered' && months >= 6 && !st.known.flaw){ st.known.flaw = true; body.push(SYS('Halfway through, your focus came apart and would not come back together. <b>Flaw discovered: Scattered focus.</b>','warn')); }
  NC.show(months >= 6 ? 'Closed Doors' : 'Seclusion', body);
};
NC.SC.breakthrough = st => {
  const gate = NC.canBreak(st);
  if(!gate.ok) return {title:'The Wall', body:[P(gate.why)], choices:[{t:'Contemplate force instead', cost:'1 month', fn:()=>NC.act.contemplate(st)}, back]};
  const c = NC.breakChance(st), cp = NC.breakChance(st, {pill:true}), wall = NC.isWall(st);
  const next = st.layer === 9 ? NC.realmName(st.realm+1, 1) : NC.realmName(st.realm, st.layer+1);
  const body = [P(wall ? 'This is not a layer. It is a wall — the kind that most cultivators in Xue Yue spend their lives beneath.' : 'Your Qi is full and pressing. One more push.'),
    SYS('Toward the <b>' + next + '</b> · odds: <b>' + oddsWord(c) + '</b>' + (wall ? ' · failure here scars your foundation and makes every later attempt harder' : ''), wall ? 'warn' : '')];
  if(wall && st.scar && st.scar[st.realm]) body.push(P('You have failed at this wall ' + st.scar[st.realm] + ' time' + (st.scar[st.realm]>1?'s':'') + ' before. You can feel every one of them.'));
  const ch = [{t:'Attempt it now', hint:oddsWord(c), risk: c < .5, fn:()=>NC.act.breakNow(st, false)}];
  if(st.items.break_pill > 0) ch.push({t:'Swallow a breakthrough pill and attempt', hint:oddsWord(cp), fn:()=>NC.act.breakNow(st, true)});
  if(!st.flags.consolidated) ch.push({t:'Consolidate your foundation first', cost:'1 month', hint:'Better odds', fn:()=>{ NC.passMonths(st,1); st.flags.consolidated = true; st.roll = 1; NC.show('Consolidation',[P('You do not push. You sit with what you have and make it solid.'), SYS('Odds improved.')], {id:'breakthrough'}); }});
  ch.push(back);
  return {title:'Breakthrough', body, choices:ch};
};
NC.act.breakNow = function(st, pill){
  const wasWall = NC.isWall(st);
  const r = NC.attemptBreak(st, {pill});
  if(st.dead) return NC.proceed();
  const body = [];
  if(r.ok){
    body.push(P(r.realm ? 'The wall gives. Not gradually — all at once, like ice on a river in the third month. You are on the other side and you will never be on the first side again.' : 'Something opens. Qi floods into the new space and settles.'));
    body.push(SYS((r.realm ? '<b>REALM BREAKTHROUGH.</b> ' : 'Breakthrough. ') + 'You are at the <b>' + NC.stRealm(st) + '</b>. ' + ({str:'Strength',spd:'Speed',end:'Endurance',con:'Constitution',ctl:'Control',per:'Perception'}[r.attr]) + ' rises.', 'boon'));
    if(r.realm){ body.push(SYS('Your lifespan lengthens: years ahead are now <b>' + NC.lifespanWords(st) + '</b>.','boon')); st.rep += 2; }
    if(wasWall && st.realm === 2) NC.rumor(st, stName(st) + ' has reached the Ling Qi layer. Somebody, somewhere, wrote it down.');
    if(st.hidden.latent === 'wide_meridians' && !st.known.latent && NC.chance(0.4)){ st.known.latent = true; body.push(SYS('It was easier than it should have been. Qi poured through you like water through a wide channel. <b>Latent discovered: Broad meridians.</b>','boon')); }
  } else {
    body.push(P('You press against it and it does not move.'));
    if(r.backlash) body.push(SYS('The failed breakthrough turns on you. Qi scatters; something inside gives. Injury +' + r.backlash + '.', 'warn'));
    else body.push(SYS('Failed. Some of the gathered Qi is lost.','warn'));
    if(st.hidden.flaw === 'narrow_meridians' && !st.known.flaw && NC.chance(0.5)){ st.known.flaw = true; body.push(SYS('You can feel it now: the channels are too narrow for what you are pushing through them. <b>Flaw discovered: Narrow meridians.</b>','warn')); }
  }
  st.roll = 1;
  NC.show(r.ok ? 'Breakthrough' : 'The Wall Holds', body);
};
NC.act.contemplate = function(st){
  NC.passMonths(st,1); if(st.dead) return NC.proceed();
  const before = st.dao.tier;
  let n = NC.ri(3,7) + (st.place==='ninefrost'||st.place==='blackwind'?2:0);
  NC.gainInsight(st, n);
  st.roll = 1;
  const F = NC.force(st);
  const body = [P(NC.pick(['You watch water move over stone for a month and try to understand why the stone loses.',
    'You hold one stance for a month and try to find the intent beneath it.',
    'You sit where the wind is strongest and try to stop resisting it.']))];
  if(st.dao.tier > before) body.push(SYS('<b>' + F.n + ': ' + NC.FORCE_TIERS[st.dao.tier].n + '.</b> ' + NC.FORCE_TIERS[st.dao.tier].desc, 'boon'));
  else body.push(SYS(F.n + ' insight grows. ' + (st.dao.tier < 4 ? Math.round(st.dao.insight) + ' / ' + NC.FORCE_TIERS[st.dao.tier+1].need : '')));
  NC.show('Contemplation', body);
};
NC.act.commune = function(st){
  NC.passMonths(st,1); if(st.dead) return NC.proceed();
  const before = st.spiritStage;
  NC.gainResonance(st, NC.ri(4,8));
  st.roll = 1;
  const sp = NC.spiritOf(st);
  const body = [P('You call the ' + sp.n + ' and simply sit with it. It is strange company: there, and not there, and slightly more there every day.')];
  if(st.spiritStage > before){
    body.push(SYS('<b>Spirit: ' + NC.SPIRIT_STAGES[st.spiritStage].n + '.</b> ' + NC.SPIRIT_STAGES[st.spiritStage].desc, 'boon'));
    if(st.spiritStage === 2) body.push(SYS('Spirit ability unlocked: <b>' + NC.SPIRIT_ABILITY[sp.id].n + '</b> — ' + NC.SPIRIT_ABILITY[sp.id].d, 'boon'));
  } else body.push(SYS('Resonance grows.'));
  if(st.hidden.latent === 'spirit_echo' && !st.known.latent && NC.chance(0.35)){ st.known.latent = true; body.push(SYS('Once, the spirit moved before you called it. <b>Latent discovered: Spirit echo.</b>','boon')); }
  NC.show('Communion', body);
};
NC.act.drill = function(st, id){
  NC.passMonths(st,1); if(st.dead) return NC.proceed();
  const T = NC.TECHS[id], before = NC.masteryOf(st.techs[id]).n;
  let g = 3 + st.attrs.comp*0.25 + NC.rnd()*4;
  if(NC.affinity(st, id)) g *= 1.3;
  if(st.injury > 0) g *= 0.6;
  st.techs[id] = Math.min(100, st.techs[id] + g);
  if(T.kind !== 'method') NC.gainInsight(st, 1);
  if(T.fam === 'palm' && st.hidden.flaw === 'cold_qi' && st.spirit.id === 'fire' && !st.known.flaw){ st.known.flaw = true; }
  st.roll = 1;
  const after = NC.masteryOf(st.techs[id]).n;
  NC.show('Drill', [P(st.techs[id] > 60 ? 'You work the ' + T.n + ' until the movement stops being a sequence of decisions and becomes one decision.' : 'You work the ' + T.n + ' again, and again, and then again.'),
    after !== before ? SYS('<b>' + T.n + ': ' + after + '.</b>', 'boon') : SYS(T.n + ' mastery ' + Math.round(st.techs[id]) + '/100.')]);
};
NC.act.temper = function(st){
  NC.passMonths(st,1); if(st.dead) return NC.proceed();
  const k = NC.pick(['str','spd','end','con']);
  const gain = NC.chance(0.55) ? 1 : 0;
  st.attrs[k] += gain; st.roll = 1;
  if(NC.chance(0.12)) st.injury += 1;
  NC.show('Tempering', [P('Stone, water, weight, and repetition. The body changes slowly, and only when you are not looking.'),
    gain ? SYS(({str:'Strength',spd:'Speed',end:'Endurance',con:'Constitution'})[k] + ' +1.') : SYS('No change you can measure. This month.')]);
};
NC.act.rest = function(st){
  NC.passMonths(st,1); if(st.dead) return NC.proceed();
  let healed = 0;
  if(st.injury > 0){ healed = Math.min(st.injury, NC.ri(1,3)); st.injury -= healed; }
  if(st.items.mend_salve > 0 && st.injury >= 3){ st.items.mend_salve--; st.injury = Math.max(0, st.injury-3); healed += 3; }
  st.roll = 1;
  NC.show('Rest', [P(healed ? 'You do nothing, badly, for a month. It is harder than cultivating.' : 'A quiet month. Nothing gained but the month itself, which you will want back one day.'),
    healed ? SYS(st.injury ? 'Still hurt, but less.' : 'You are whole again.') : null]);
};
NC.act.work = function(st){
  NC.passMonths(st,2); if(st.dead) return NC.proceed();
  let earn = NC.ri(10,26) + NC.bgOf(st).schooling*2 + Math.round(st.attrs.str*0.8) + NC.tier(st.realm,st.layer)*2;
  if(st.bg === 'merchant') earn = Math.round(earn*1.6);
  st.silver += earn; st.roll = 2;
  NC.show('Two Months of Work', [P('You spend two months ' + NC.pick(['hauling sacks at the north granary','copying contracts for a grain broker','escorting a cart to the third milestone and back','sorting herbs in a drying shed','standing at a warehouse door looking like a problem']) + '. Nobody cultivates while doing this. That is the cost.'),
    SYS('Earned <b>' + earn + '</b> silver coins.')]);
};
NC.act.measure = function(st, silver, contrib){
  if(silver) st.silver -= silver;
  if(contrib) st.sect.contrib -= contrib;
  st.talentKnown = true;
  const T = NC.talentTier(st.hidden.potential);
  const reac = {Dull:'The measurer looks at the reading, then at you, with something that might be pity.',
    Mediocre:'"Ordinary," the measurer says, without unkindness. "Most people are."',
    Decent:'"Better than most," the measurer says. "Not enough to be noticed. Enough to be useful."',
    Gifted:'The measurer looks twice. "You should be in a sect," he says, more quietly than he needs to.',
    Prodigy:'The measurer stands up. He sits back down. He asks your name and writes it somewhere private.',
    'Heaven-touched':'The measuring stone cracks. The measurer does not say anything for a long time.'}[T.n];
  if(st.hidden.potential >= 15) st.rep += 2;
  NC.show('Measured', [P(reac), SYS('Talent: <b>' + T.n + '</b>. This shapes how quickly you comprehend, cultivate and grasp force.', T.cls === 'q-gold' ? 'boon' : T.cls === 'q-bad' ? 'warn' : '')]);
};
NC.act.teahouse = function(st){
  NC.passDays(st, NC.ri(3,6)); if(st.dead) return NC.proceed();
  st.roll = 5;
  NC.rumor(st, NC.pick(NC.RUMORS));
  if(NC.chance(0.45)){
    const n = NC.addPerson(st, NC.makeNpc(st, {bond:22, tag:'acquaintance', layer: NC.clamp((st.layer||1)+NC.ri(-2,2),1,9)}));
    NC.show('The Teahouse', [P('You end up sharing a table with ' + n.name + ', at the ' + NC.realmName(n.realm,n.layer) + ', who talks too much and knows a great deal.'), SYS('New acquaintance: <b>' + n.name + '</b>.')]);
  } else NC.show('The Teahouse', [P('You sit, drink something bitter, and listen. Which clans are recruiting. Which roads are bad. Who died last month, and whether it mattered.')]);
};
NC.act.hunt = function(st, deep, village){
  NC.passDays(st, NC.ri(8,18)); if(st.dead) return NC.proceed();
  let foe;
  if(deep) foe = NC.chance(0.25) ? NC.beast(st,'ling_adult') : NC.beast(st,'ling');
  else if(st.place === 'blackwind' && NC.chance(0.08)) foe = NC.beast(st,'ling');
  else foe = NC.beast(st);
  if(village) foe.layer = NC.clamp(foe.layer-1,1,9);
  NC.fight(st, foe, {type:'hunt', deep});
};
NC.AFTER.hunt = function(st, res){
  st.roll = 1;
  if(res.outcome === 'win'){
    const ling = res.foe.realm >= 2;
    const val = ling ? NC.ri(160, 380) : NC.ri(15, 45);
    st.items.beast_core += val;
    if(ling){ NC.deed(st,'ling_beast'); st.rep += 3; NC.note(st,'Killed a Ling-level ferocious beast at '+st.age+'.'); }
    NC.gainInsight(st, ling ? 8 : 2);
    return NC.show('The Kill', [P(ling ? 'It should have killed you. The difference was a decision you made in a quarter of a second and could not explain afterwards.' : 'You take what is worth taking — hide, claws, the core if it has one — and leave the rest for the crows.'),
      SYS('Materials worth <b>' + val + '</b> silver (sell at a market).', ling ? 'boon' : '')]);
  }
  if(res.outcome === 'fled') return NC.show('Escape', [P('You run, and the mountain lets you go. This time.')]);
  if(res.outcome === 'beast_fled') return NC.show('It Got Away', [P('It escapes, bleeding. You get nothing but the knowledge that you could have.')]);
  return NC.show('Mauled', [P(res.survivedBarely ? 'You should be dead. A woodcutter found you at the treeline and did not ask questions.' : 'You crawl back with less blood than you left with.'), SYS('Injury +' + res.injury + '.', 'warn')]);
};
NC.act.villageWork = function(st){
  NC.passMonths(st,2); if(st.dead) return NC.proceed();
  st.silver += NC.ri(5,15); st.attrs.end += NC.chance(.4)?1:0; st.roll = 2;
  NC.show('The Village', [P('Firewood, roofs, a well that freezes. Nobody in Snow Village has time to cultivate, which is exactly why so few do.')]);
};
NC.act.ruin = function(st){
  NC.passMonths(st,2); if(st.dead) return NC.proceed();
  st.roll = 1;
  const r = NC.rnd();
  if(r < 0.62) return NC.show('Nothing', [P('Two months of ravines and false trails. There is no ancient site. There was never going to be one. Forty other people are still out there looking.')]);
  if(r < 0.85){ const foe = NC.human(st,{name:'a thief working the same ravines', realm:1, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), lethal:true, killText:'Killed in a ravine past Xue Ying, over a ruin that did not exist.'}); return NC.fight(st, foe, {type:'generic', title:'The Ravine'}); }
  if(r < 0.97){ st.items.qi_pill += 3; st.silver += NC.ri(30,90); return NC.show('A Grave', [P('Not an ancient site. A cultivator\'s grave, perhaps fifty years old. Whoever buried him left a pouch beside him. You take it, and you bow first.'), SYS('Found silver and three Qi-gathering pills.','boon')]); }
  const id = NC.chance(.5) ? 'drift_steps' : 'cloud_sword';
  NC.learnTech(st, id, 4);
  return NC.show('A Cave', [P('A cave behind a frozen waterfall, a skeleton in a meditation posture, and a jade slip in its lap. It is real. It is actually real.'), SYS('Learned <b>' + NC.TECHS[id].n + '</b>.','boon')]);
};
NC.act.visit = function(st, id){
  NC.passDays(st, NC.ri(3,7)); if(st.dead) return NC.proceed(); st.roll = 2;
  const f = NC.person(st, id);
  f.bond = Math.min(100, f.bond + NC.ri(3,8));
  const lines = {
    father:['"You are at the ' + NC.stRealm(st) + '," he says, and then nothing else, for a long time.', 'He asks whether you have eaten. He does not ask about cultivation, which is itself a statement.'],
    mother:['She tells you about a neighbour\'s daughter, at length, and you understand this is how she says she is frightened for you.', '"Come back," she says. "That is all I want from you."'],
    brother:['He is ahead of you, or behind you, and either way he keeps count.', 'You spar. Neither of you admits who won.'],
    sister:['She has decided what your life should look like and is disappointed by the current draft.', 'She shows you a stance she invented. It is terrible. You tell her it is good.'],
    fed:['"You were always going to leave," Old Gao says. "I only wanted you to leave fed."']
  };
  const key = f.rel.includes('father')?'father':f.rel.includes('mother')?'mother':f.rel.includes('brother')?'brother':f.rel.includes('sister')?'sister':f.rel.includes('fed')?'fed':null;
  const body = [P(key ? NC.pick(lines[key]) : 'You spend a few days with ' + f.name + '. ' + (f.memory[0] ? he(f,true) + ' still remembers that ' + f.memory[0] + '.' : 'It is easy, which is rare.'))];
  if(f.bond >= 70 && !f.gift && !f.mortal && NC.tier(f.realm,f.layer) > NC.tier(st.realm,st.layer)){
    f.gift = true; st.items.qi_pill += 2;
    body.push(SYS(f.name + ' presses two Qi-gathering pills into your hand and will not discuss it.','boon'));
  }
  body.push(SYS('Bond with ' + f.name + ' deepens.'));
  NC.show(f.name, body);
};
NC.act.travel = function(st, dest){
  const days = NC.travelDays(st.place, dest);
  NC.passDays(st, days);
  if(st.dead) return NC.proceed();
  const from = st.place; st.place = dest; st.roll = 1;
  const danger = NC.PLACES[dest].wild || NC.PLACES[from].wild ? 0.2 : 0.1;
  if(NC.rnd() < danger){
    const foe = NC.human(st, {name:'a road thief', realm:1, layer:NC.clamp((st.layer||1)+NC.ri(-1,2),1,9), lethal:NC.chance(.5),
      killText:'Killed by thieves on the road to ' + NC.PLACES[dest].name + '.'});
    return NC.fight(st, foe, {type:'generic', title:'The Road'});
  }
  // promise chain: delivering the dying stranger's token
  if(st.flags.promiseTo === dest){ st.flags.promiseTo = null; return NC.go('promise_kept'); }
  NC.show('The Road', [P(days + ' days. ' + NC.PLACES[dest].name + ', when you arrive, is exactly as indifferent to you as the place you left.')]);
};
NC.AFTER.generic = function(st, res){
  const t = st._ctxTitle || 'Aftermath';
  if(res.outcome === 'win'){ st.silver += NC.ri(10,40); return NC.show(t, [P('It is over, and you are the one still standing. You take what they carried.'), SYS('Combat experience gained.')]); }
  if(res.outcome === 'fled') return NC.show(t, [P('You get away. Your pride does not come with you.')]);
  if(res.outcome === 'yield'){ st.silver = Math.floor(st.silver*0.5); return NC.show(t, [P('You yield. They take half your silver and let you walk.'), SYS('Lost half your silver.','warn')]); }
  return NC.show(t, [P('You lose, badly.'), SYS('Injury +' + res.injury + '.','warn')]);
};
NC.act.mission = function(st, mid){
  const m = NC.MISSIONS.find(x => x.id === mid);
  NC.passMonths(st, m.months); if(st.dead) return NC.proceed();
  const c = NC.ri(m.contrib[0], m.contrib[1]);
  if(m.fight && NC.rnd() < 0.75){
    st._mission = {c, n:m.n};
    const foe = mid === 'bandits'
      ? NC.human(st, {name:'the thieves\' leader', realm:1, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), lethal:true, killText:'Killed on a sect mission on the Xue Ying road.'})
      : NC.beast(st);
    return NC.fight(st, foe, {type:'mission'});
  }
  if(NC.rnd() < m.risk*0.4){ st.injury += 1; }
  st.sect.contrib += c; st.roll = m.months;
  NC.show('Mission', [P(m.n + '. It goes roughly as these things go.'), SYS('+' + c + ' contribution.')]);
};
NC.AFTER.mission = function(st, res){
  const m = st._mission || {c:10, n:'The mission'}; st._mission = null; st.roll = 1;
  if(res.outcome === 'win'){ st.sect.contrib += m.c; return NC.show('Mission Complete', [P(m.n + '. It came down to a fight, and you won it.'), SYS('+' + m.c + ' contribution.','boon')]); }
  if(res.outcome === 'fled'){ st.sect.contrib += Math.floor(m.c/3); return NC.show('Mission', [P('You retreat. The steward records partial credit with a face like a closed door.'), SYS('+' + Math.floor(m.c/3) + ' contribution.')]); }
  return NC.show('Mission Failed', [P('You are carried back through the gate. The steward records nothing.'), SYS('Injury +' + res.injury + '.','warn')]);
};
NC.act.rankChallenge = function(st){
  const s = st.sect; st.flags.rankAt = NC.mIdx(st);
  const target = s.rankNo ? Math.max(1, s.rankNo - NC.ri(3, 9)) : 100;
  const t = NC.clamp(Math.round(17 - target/8), 6, 18);           // rank 100 ≈ Qi 6; rank 30 ≈ Ling 4; rank 1 ≈ Ling 8
  const foe = NC.human(st, {name:'the disciple ranked #' + target, realm: t > 9 ? 2 : 1, layer: t > 9 ? t-9 : t, lethal:false, mult:1.05,
    style:{press:3,gather:3,guard:3}});
  st._rankTarget = target;
  NC.fight(st, foe, {type:'rank'});
};
NC.AFTER.rank = function(st, res){
  NC.passDays(st, 5); st.roll = 1;
  const tgt = st._rankTarget;
  if(res.outcome === 'win'){
    st.sect.rankNo = tgt; st.rep += tgt <= 10 ? 2 : tgt <= 30 ? 1 : 0; NC.deed(st,'ranked');
    if(tgt <= 10) NC.rumor(st, stName(st) + ' has entered Yun Hai\'s top ten.');
    return NC.show('The Ranking', [P('The disciples who came to watch have opinions now. Some of them are about you.'), SYS('You take rank <b>#' + tgt + '</b>.','boon')]);
  }
  return NC.show('The Ranking', [P('You lose in front of an audience, which is the only way anything happens in a sect.'), SYS(res.outcome === 'lose' ? 'Injury +' + res.injury + '.' : 'You yield.','warn')]);
};

/* =====================================================================
   FIGHT SCENE (rendered specially by ui.js)
   ===================================================================== */
NC.SC.fight = st => ({title: st.fight ? (st.fight.foe.beast ? 'Hunt' : 'Fight') : 'Fight', fight:true, body:[], choices:[]});
NC.combatChoose = function(st, move){
  const lines = NC.combatTurn(st, move);
  st.fight.log = lines.concat(st.fight.log).slice(0, 14);
  if(st.fight.over){
    const ctx = st.fight.ctx;
    st._ctxTitle = ctx.title;
    const res = NC.settleFight(st);
    if(st.dead) return NC.go('death');
    const h = NC.AFTER[ctx.type] || NC.AFTER.generic;
    return h(st, res, ctx);
  }
  NC.go('fight');
};

/* =====================================================================
   EVENT DECK  (random; conditions make it react to who you are)
   ===================================================================== */
NC.EVENTS = [
 {id:'ev_bully', w:6, cd:14, cond:st => cityHere(st) && st.realm <= 2 && st.age < 30},
 {id:'ev_oldman', w:4, cd:30, cond:st => cityHere(st)},
 {id:'ev_stranger', w:3, cd:60, once:true, cond:st => wildHere(st) || st.place==='snowvillage'},
 {id:'ev_waterfall', w:3, cd:24, cond:st => wildHere(st) || st.place==='yunhai' || st.place==='snowvillage'},
 {id:'ev_master', w:3, cd:24, cond:st => cityHere(st) || st.place==='yunhai'},
 {id:'ev_fair_stone', w:3, cd:30, cond:st => cityHere(st) && !st.talentKnown},
 {id:'ev_spirit_dream', w:3, cd:20, cond:st => st.spiritStage < 4},
 {id:'ev_lost_child', w:2, cd:40, cond:st => cityHere(st)},
 {id:'ev_gamble', w:2, cd:30, cond:st => cityHere(st) && st.silver >= 30},
 {id:'ev_friend', w:3, cd:30, cond:st => st.people.filter(p=>p.tag==='friend').length < 2},
 {id:'ev_friend_help', w:4, cd:24, cond:st => st.people.some(p=>p.tag==='friend' && p.alive)},
 {id:'ev_sibling', w:3, cd:24, cond:st => st.family.some(f=>f.alive && !f.mortal && /brother|sister/.test(f.rel))},
 {id:'ev_debt', w:5, cd:30, cond:st => st.bg==='declining'},
 {id:'ev_match', w:4, cd:60, once:true, cond:st => (st.bg==='ancient'||st.bg==='royal') && st.age >= 18},
 {id:'ev_caravan', w:5, cd:36, cond:st => st.bg==='merchant'},
 {id:'ev_form', w:5, cd:60, once:true, cond:st => st.bg==='martial' && st.age >= 15},
 {id:'ev_famine', w:5, cd:36, cond:st => st.bg==='village' && st.place==='snowvillage'},
 {id:'ev_watcher', w:8, cd:20, once:true, cond:st => st.bg==='hidden' && st.age >= 15},
 {id:'ev_court', w:5, cd:30, cond:st => st.bg==='royal' && st.place==='imperial'},
 {id:'ev_frost', w:6, cd:60, once:true, cond:st => st.hidden.latent==='frost_body' && !st.known.latent && (st.month>=11||st.month<=2||st.place==='ninefrost'||st.place==='snowvillage')},
 {id:'ev_quiet', w:5, cd:60, once:true, cond:st => (st.hidden.latent==='quiet_soul' && !st.known.latent) || (st.hidden.flaw==='scattered' && !st.known.flaw)},
 {id:'ev_coldqi', w:5, cd:60, once:true, cond:st => st.hidden.flaw==='cold_qi' && !st.known.flaw},
 {id:'ev_blood_stir', w:6, cd:30, cond:st => st.blood && st.known.latent && st.blood.stage < 3 && st.realm >= st.blood.stage+1},
 {id:'ev_outer_bully', w:6, cd:12, cond:st => st.sect && st.sect.rank==='outer' && st.place==='yunhai'},
 {id:'ev_arena', w:3, cd:36, cond:st => st.sect && st.place==='yunhai' && (st.people.some(p=>p.hostility>=50 && p.alive) || st.rep >= 10)},
 {id:'ev_elder', w:3, cd:48, once:true, cond:st => st.sect && st.talentKnown && st.hidden.potential >= 14},
 {id:'ev_widow', w:2, cd:50, cond:st => st.realm>=1 && st.age >= 20}
];

/* ---------------- the events ---------------- */
NC.SC.ev_bully = st => {
  const n = NC.makeNpc(st, {sur:NC.pick(NC.CANON_CLANS.concat(NC.SUR)), male:NC.chance(.7), tag:'clan heir', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), talent:NC.ri(1,3)});
  st._pending = n;
  return {title:'In the Street', body:[P('You are in the way of someone who has never been in anyone\'s way. ' + n.name + ', in good cloth, with two others behind ' + him(n) + ' enjoying this more than ' + he(n) + ' is.'),
    SAID('"You were standing there," ' + he(n) + ' says, as if reading a charge sheet.')],
  choices:[
   {t:'Apologise and step aside', fn:()=>{ st.rep -= 1; NC.addPerson(st, Object.assign(n,{hostility:5})); NC.remember(n,'you stepped aside for '+him(n)); st._pending=null;
     NC.show('Aside',[P('You step aside. ' + n.name + ' walks through the space you made and does not look at you again, which is the point of the exercise.'), SYS('Reputation falls slightly.','warn')]); }},
   {t:'Hold your ground', risk:true, fn:()=>{ NC.addPerson(st,n); st._pending=null; NC.fight(st, Object.assign(NC.human(st,{name:n.name, male:n.male, realm:n.realm, layer:n.layer}),{npcId:n.id}), {type:'bully'}); }},
   {t:'Strike first', risk:true, hint:'An opening — and a grudge', fn:()=>{ NC.addPerson(st,n); st._pending=null; const f = NC.human(st,{name:n.name, male:n.male, realm:n.realm, layer:n.layer}); f.npcId=n.id; NC.startFight(st,f,{type:'bully'}); st.fight.foe.hp = Math.round(st.fight.foe.hp*0.8); NC.go('fight'); }}
  ]};
};
NC.AFTER.bully = function(st, res){
  const n = NC.person(st, res.foe.npcId) || st.people[st.people.length-1];
  st.roll = 0;
  if(res.outcome === 'win'){
    st.rep += 2; n.hostility = 55; NC.remember(n, 'you humiliated '+him(n)+' in the street');
    st.queue.push({at: NC.mIdx(st) + NC.ri(8,16), ev:'ev_rival_return', id:n.id});
    return NC.show('The Street', [P('It is over. ' + n.name + ' is on the ground and the two behind ' + him(n) + ' have stopped being behind ' + him(n) + '.'), P(n.name + ' is somebody\'s child. That fact has not gone anywhere.'), SYS('Reputation rises. <b>' + n.name + '</b> will remember this.','boon')]);
  }
  n.hostility = 15; NC.remember(n, 'you lost to '+him(n));
  return NC.show('The Street', [P('The gap in cultivation is not a number on a page. It is the speed at which ' + his(n) + ' hand arrives.'), SYS(res.outcome==='yield'?'You yield, and it is noticed.':'Injury +' + res.injury + '.','warn')]);
};
NC.SC.ev_rival_return = (st, d) => {
  const n = NC.person(st, d.id);
  if(!n || !n.alive) return {title:'News', body:[P('You hear that someone who once had reason to hate you is dead. You feel less than you expected.')], choices:[{t:'Continue', fn:()=>NC.proceed()}]};
  return {title:'An Old Grudge', body:[P(n.name + ' finds you. ' + he(n,true) + ' is at the ' + NC.realmName(n.realm,n.layer) + ' now. ' + he(n,true) + ' has been training with you in mind.'),
    SAID('"I have not forgotten the street," ' + he(n) + ' says. "Have you?"')],
  choices:[
   {t:'Accept the duel', risk:true, fn:()=>{ const f = NC.human(st,{name:n.name, male:n.male, realm:n.realm, layer:n.layer, lethal: n.hostility >= 75, mult:1.05}); f.npcId = n.id; NC.fight(st, f, {type:'rival'}); }},
   {t:'Refuse', fn:()=>{ st.rep -= 2; n.hostility += 10; st.queue.push({at:NC.mIdx(st)+NC.ri(10,20), ev:'ev_rival_return', id:n.id}); NC.show('Refused',[P('You walk away. People saw. ' + n.name + ' laughs, and the laugh follows you for a season.'), SYS('Reputation falls. This is not over.','warn')]); }},
   {t:'Apologise, properly', hint: st.attrs.res >= 13 ? 'You might mean it' : '', fn:()=>{ if(NC.chance(st.attrs.res/30)){ n.hostility = 0; n.bond = 15; NC.deed(st,'avenged'); NC.show('Settled',[P('You bow, and say it, and mean it. Something in ' + his(n) + ' face changes. "Fine," ' + he(n) + ' says. That is all. It is enough.')]); } else { n.hostility += 5; NC.show('Rejected',[P(he(n,true) + ' does not believe you. Why would ' + he(n) + '?')]); } }}
  ]};
};
NC.AFTER.rival = function(st, res){
  const n = NC.person(st, res.foe.npcId); st.roll = 0;
  if(res.outcome === 'win'){
    if(res.foe.lethal){ n.alive = false; NC.note(st,'Killed ' + n.name + ' in a duel at ' + st.age + '.'); }
    else { n.hostility = 20; n.bond = 5; }
    NC.deed(st,'avenged'); st.rep += 3;
    return NC.show('Settled', [P(res.foe.lethal ? 'It was always going to end like this, once the word "duel" was spoken. ' + n.name + ' does not get up.' : n.name + ' stays down this time. When ' + he(n) + ' finally rises, the look on ' + his(n) + ' face is not hatred. It is something closer to respect.'), SYS('The grudge is settled.','boon')]);
  }
  st.rep -= 2;
  return NC.show('Beaten', [P(n.name + ' has grown faster than you. That is the whole lesson.'), SYS(res.outcome==='lose'?'Injury +'+res.injury+'.':'You get away.','warn')]);
};
NC.SC.ev_oldman = st => ({title:'The Old Man', body:[P('An old man at the next table has a manual wrapped in oilcloth. He saw you looking.'),
  SAID('"Eighty silver," he says. "It belonged to a man who reached the Ling Qi layer. I am not saying it will do the same for you. I am saying it is not nothing."')],
 choices:[
  {t:'Buy it', cost:'80 silver', off: st.silver < 80, fn:()=>{ st.silver -= 80; st.roll = 0;
    const real = NC.rnd() < 0.5 + (st.hidden.luck-10)*0.02;
    if(!real) return NC.show('The Manual',[P('The first three pages are a real cultivation method. The rest are a cookbook. The old man is, naturally, gone.'), SYS('You were cheated.','warn')]);
    const opts = ['nine_step','ash_sabre','heron_steps','iron_root','low_river'].filter(id=>st.techs[id]===undefined);
    if(!opts.length || NC.chance(0.15)){ NC.learnTech(st,'drift_steps',2); return NC.show('The Manual',[P('It is real, and it is better than he knew: Yun Hai\'s own agility art, copied by someone who should not have.'), SYS('Learned <b>Drifting Cloud Steps</b> (Ling level).','boon')]); }
    const id = NC.pick(opts); NC.learnTech(st,id,2); NC.show('The Manual',[P('It is real. Worn, annotated in two hands, and real.'), SYS('Learned <b>' + NC.TECHS[id].n + '</b>.','boon')]); }},
  {t:'Ask to see a page first', hint:'Perception', fn:()=>{ st.roll = 0; if(st.attrs.per >= 13){ NC.show('A Look',[P('He shows you a page. You read it twice and see what he hoped you would not: the circulation route on page three loops back on itself. It is a forgery — a good one.'), SYS('Your eyes saved you eighty silver.','boon')]); } else NC.show('A Look',[P('He shows you a page. It looks like a manual. You cannot tell more than that.')], {id:'ev_oldman'}); }},
  {t:'Decline', fn:()=>{ st.roll = 0; NC.proceed(); }}
 ]});
NC.SC.ev_stranger = st => ({title:'A Dying Man', body:[P('Off the path, against a tree: a cultivator in grey, his robe black with blood from the ribs down. Whatever did this to him is not here now. He is not going to live, and he knows it.'),
  SAID('"Snow Village," he says. "A woman named Bai Rou. Give her this." A jade token, warm from his hand. "Tell her I came back. Tell her I tried."')],
 choices:[
  {t:'Promise him', hint:'Carry it to Snow Village', fn:()=>{ st.flags.promiseTo = 'snowvillage'; st.flags.tokenHeld = true; st.roll = 0; NC.note(st,'Promised a dying stranger to carry his token to Snow Village.');
    NC.show('A Promise',[P('He closes his hand over yours for a moment, and then it is not a hand that is holding anything anymore.'), SYS('Travel to Snow Village to keep the promise.')]); }},
  {t:'Take his pouch and the token, and go', fn:()=>{ st.silver += NC.ri(40,90); st.items.qi_pill += 2; st.hidden.luck = Math.max(1, st.hidden.luck-3); st.roll = 0;
    NC.show('Taken',[P('He watches you do it. He does not have the strength to say anything. You have the strength not to look back, which you find you are not proud of.'), SYS('Silver and two pills gained.')]); }},
  {t:'Stay with him until it ends', fn:()=>{ NC.passDays(st,1); NC.gainInsight(st, 6); st.roll = 0;
    NC.show('Vigil',[P('You stay. You do not know his name and he does not ask yours. Near the end he tells you how the thing that killed him moved — which way it turned, how it gathered — and you listen like it matters.'), SYS('Dao insight gained.')]); }}
 ]});
NC.SC.promise_kept = st => ({title:'Snow Village', body:[P('Bai Rou is grey-haired and very still when you give her the token. She does not cry. She goes inside and comes back with a slip of jade wrapped in cloth that has not been unwrapped in thirty years.'),
  SAID('"He left this with me before he went," she says. "He said if he did not come back, it should go to whoever brought me word. I thought it would be nobody."')],
 choices:[{t:'Accept it', fn:()=>{ st.flags.tokenHeld = false; NC.deed(st,'kept_promise'); st.hidden.luck = Math.min(20, st.hidden.luck+3);
   const id = NC.spiritOf(st).aff.includes('sword') || st.dao.path==='sword' ? 'cloud_sword' : 'tide_guard'; NC.learnTech(st, id, 5); NC.gainInsight(st, 10);
   NC.show('A Promise Kept',[P('It is a manual, and margins full of a dead man\'s notes on force.'), SYS('Learned <b>' + NC.TECHS[id].n + '</b>. Dao insight gained.','boon')]); }}]});
NC.SC.ev_waterfall = st => ({title:'Falling Water', body:[P('You find a place where water has been falling onto the same stone for longer than Xue Yue has existed. The stone is losing. Slowly, but it is losing.')],
 choices:[
  {t:'Sit and watch until you understand', cost:'1 month', fn:()=>{ NC.passMonths(st,1); const up = NC.gainInsight(st, NC.ri(10,18)); st.roll = 0;
    NC.show('Understanding',[P('Somewhere in the third week, you stop seeing water and stone and start seeing pressure.'), SYS(up ? '<b>' + NC.force(st).n + ': ' + NC.FORCE_TIERS[st.dao.tier].n + '.</b>' : 'Large Dao insight gained.','boon')]); }},
  {t:'Move on', fn:()=>{ st.roll = 0; NC.proceed(); }}
 ]});
NC.SC.ev_master = st => ({title:'A Master Passes', body:[P('A cultivator far beyond you settles a dispute in the street without touching anyone. Just a look, and a pressure in the air that makes the people nearest step back without deciding to.'),
  P('For a moment you could almost see it — the shape of what he did.')],
 choices:[{t:'Hold on to it', fn:()=>{ const n = NC.ri(4,8) + (st.attrs.per >= 14 ? 6 : 0); NC.gainInsight(st, n); st.roll = 0;
   NC.show('The Shape of It',[P(st.attrs.per >= 14 ? 'You saw it clearly. Not how to do it — but that it can be done, and roughly where it lives.' : 'It slips away almost at once. Almost.'), SYS('Dao insight gained.')]); }}]});
NC.SC.ev_fair_stone = st => ({title:'The Fair', body:[P('A sect examiner has set up a measuring stone at the spring fair. Twenty silver coins a touch, and a crowd that comes mostly to laugh at the readings.')],
 choices:[{t:'Touch the stone', cost:'20 silver', off: st.silver < 20, fn:()=>NC.act.measure(st,20)}, {t:'Walk past', fn:()=>{ st.roll=0; NC.proceed(); }}]});
NC.SC.ev_spirit_dream = st => { const sp = NC.spiritOf(st); return {title:'A Dream', body:[P('You dream of your ' + sp.n + '. Not as a power, but as a presence, standing at the edge of a field. Watching you.')],
 choices:[
  {t:'Walk toward it', risk:true, fn:()=>{ const up = NC.gainResonance(st, NC.ri(12,22)); st.roll = 0; let hurt = NC.chance(0.25); if(hurt) st.injury += 1;
    NC.show('Waking',[P('You reach it, and for an instant you are not sure which of you is dreaming.'), SYS(up ? '<b>Spirit: ' + NC.SPIRIT_STAGES[st.spiritStage].n + '.</b>' : 'Spirit resonance surges.','boon'), hurt ? SYS('You wake with a nosebleed that will not stop for an hour.','warn') : null]); }},
  {t:'Wake yourself', fn:()=>{ st.roll=0; NC.proceed(); }}]}; };
NC.SC.ev_lost_child = st => ({title:'A Lost Child', body:[P('A small child is crying at a crossroads in the lower city, and three hundred people are walking past.')],
 choices:[
  {t:'Help find the family', cost:'days', fn:()=>{ NC.passDays(st,2); st.rep += 1; st.hidden.luck = Math.min(20, st.hidden.luck+1); st.roll=0;
    const rich = NC.chance(0.2); if(rich) st.silver += 60;
    NC.show('Found',[P(rich ? 'The family turns out to be wealthy and embarrassed, and they press sixty silver on you to make the embarrassment go away.' : 'It takes two days. The mother hits the child and then holds her and does not let go. Nobody thanks you. That is fine.')]); }},
  {t:'Keep walking', fn:()=>{ st.roll=0; NC.proceed(); }}]});
NC.SC.ev_gamble = st => ({title:'A Gambling Den', body:[P('Dice, lamplight, and men who have lost more than they can afford and are about to lose more.')],
 choices:[
  {t:'Bet 30 silver', fn:()=>{ st.roll=0; if(NC.rnd() < 0.42 + (st.hidden.luck-10)*0.015){ st.silver += 30; NC.show('Won',[P('The dice like you tonight.'), SYS('+30 silver.')]); } else { st.silver -= 30; NC.show('Lost',[P('The dice do not like you tonight.'), SYS('−30 silver.','warn')]); } }},
  {t:'Leave', fn:()=>{ st.roll=0; NC.proceed(); }}]});
NC.SC.ev_friend = st => { const n = NC.makeNpc(st, {tag:'friend', layer:NC.clamp((st.layer||1)+NC.ri(-1,1),1,9), bond:30}); st._pending = n;
 return {title:'Someone Like You', body:[P(n.name + ' is at the same layer as you, give or take, and in the same position: nobody, going somewhere, maybe. You keep running into each other.')],
 choices:[{t:'Make a friend of ' + him(n), fn:()=>{ NC.addPerson(st, n); st._pending=null; st.roll=0; NC.note(st,'Befriended '+n.name+'.'); NC.show('A Friend',[P('It happens the way it usually does — over food, and a disagreement about technique that neither of you wins.'), SYS('<b>' + n.name + '</b> is now a friend.','boon')]); }},
  {t:'Keep your distance', fn:()=>{ st._pending=null; st.roll=0; NC.proceed(); }}]}; };
NC.SC.ev_friend_help = st => { const n = st.people.filter(p=>p.tag==='friend' && p.alive).pop();
 return {title:n.name + ' Needs Help', body:[P(n.name + ' finds you, out of breath. A beast has been taking animals from ' + his(n) + ' family\'s land, and ' + he(n) + ' cannot face it alone.')],
 choices:[
  {t:'Go together', risk:true, fn:()=>{ n.bond += 10; const f = NC.beast(st); f.power = NC.tierPower(NC.tier(f.realm,f.layer),f.realm)*0.8; NC.fight(st, f, {type:'friend', npcId:n.id}); }},
  {t:'Refuse', fn:()=>{ n.bond -= 15; NC.remember(n,'you would not help '+him(n)); st.roll=0; NC.show('Refused',[P(n.name + ' nods, and goes alone.'), SYS(n.name + ' will remember this.','warn')]); }}]}; };
NC.AFTER.friend = function(st, res, ctx){
  const n = NC.person(st, ctx.npcId); st.roll = 0;
  if(res.outcome === 'win'){ n.bond += 15; NC.remember(n,'you came when '+he(n)+' needed you'); st.items.beast_core += NC.ri(15,40);
    return NC.show('Together', [P('You and ' + n.name + ' kill it between you. Afterwards you sit on the ground laughing for no reason at all.'), SYS('Bond with ' + n.name + ' deepens.','boon')]); }
  if(NC.chance(0.3)){ n.alive = false; NC.note(st, n.name + ' died beside you at ' + st.age + '.');
    return NC.show('Loss', [P('It goes wrong. When you get up, ' + n.name + ' does not.'), SYS(n.name + ' is dead.','warn')]); }
  return NC.show('Beaten', [P('You both get away, barely, and do not speak of it.'), SYS('Injury +' + res.injury + '.','warn')]);
};
NC.SC.ev_sibling = st => { const s = NC.pick(st.family.filter(f=>f.alive && !f.mortal && /brother|sister/.test(f.rel)));
 const ahead = NC.tier(s.realm,s.layer) > NC.tier(st.realm,st.layer);
 return {title:'Your ' + s.rel[0].toUpperCase()+s.rel.slice(1), body:[P(s.name + ' has broken through to the ' + NC.realmName(s.realm,s.layer) + '. The family holds a dinner.'),
   P(ahead ? 'Your name comes up at the dinner, briefly, in a comparison.' : 'You are still ahead. Nobody says it. Everybody knows.')],
 choices:[
  {t:'Congratulate ' + him(s) + ' and mean it', fn:()=>{ s.bond += 10; st.roll=0; NC.show('Dinner',[P('It costs you something and you pay it. ' + s.name + ' looks at you like ' + he(s) + ' had not expected that.')]); }},
  {t:'Use it. Train harder.', cost:'1 month', fn:()=>{ NC.passMonths(st,1); st.prog += NC.need(st)*0.15; st.roll=0; NC.show('Spite',[P('Envy is fuel. It burns dirty, but it burns.'), SYS('Cultivation progress +15%.')]); }}]}; };
NC.SC.ev_debt = st => ({title:'Collectors', body:[P('Two men from the Wen clan\'s counting-house are in your father\'s receiving room, sitting where guests sit, not drinking the tea.'),
  SAID('"Three hundred silver," one says pleasantly. "Or the east wing, which nobody uses."')],
 choices:[
  {t:'Pay what you can', off: st.silver < 100, cost:'100 silver', fn:()=>{ st.silver -= 100; st.standing += 1; st.roll=0; NC.show('Paid',[P('It buys a season. Your father does not thank you; he cannot. He looks at you differently afterwards.')]); }},
  {t:'Stand between them and your father', risk:true, fn:()=>{ NC.fight(st, NC.human(st,{name:'the Wen collector', realm:1, layer:NC.clamp(st.layer+2,1,9), lethal:false}), {type:'debt'}); }},
  {t:'Stay out of it', fn:()=>{ st.standing -= 1; st.allowance = Math.max(0, st.allowance-1); st.roll=0; NC.show('The East Wing',[P('The east wing is sold. Your allowance shrinks with it.'), SYS('Family standing falls.','warn')]); }}]});
NC.AFTER.debt = function(st, res){ st.roll=0;
  if(res.outcome==='win'){ st.standing += 1; st.rep += 1; return NC.show('Sent Away',[P('The collectors leave. They will come back with more men; but your father saw what you did.'), SYS('Family standing rises.','boon')]); }
  st.standing -= 1; return NC.show('Humiliated',[P('They put you down in front of your father, politely, and then they take the east wing anyway.'), SYS('Injury +' + res.injury + '.','warn')]); };
NC.SC.ev_match = st => ({title:'An Alliance', body:[P('Your family has been approached about a marriage alliance with a clan of equal standing. Nobody asked you first. Nobody ever does.'),
  P('The other heir is said to be serious, capable, and exactly as unconsulted as you.')],
 choices:[
  {t:'Agree to meet them', fn:()=>{ const n = NC.addPerson(st, NC.makeNpc(st,{male:!st.male, tag:'betrothed', age:st.age+NC.ri(-1,2), realm:1, layer:NC.ri(4,8), bond:20}));
    st.standing += 2; st.allowance += 4; st.flags.betrothed = n.id; st.roll=0; NC.note(st,'Betrothed to '+n.name+'.');
    NC.show('A Meeting',[P(n.name + ' is quiet, watchful, and stronger than you were told. You talk about cultivation for an hour and nothing else. It is the best conversation you have had in a year.'), SYS('Family standing and allowance rise. ' + n.name + ' is now in your life.','boon')]); }},
  {t:'Refuse', fn:()=>{ st.standing -= 2; st.allowance = Math.max(0, st.allowance-4); st.roll=0;
    NC.show('Refused',[P('Your refusal goes through three relatives before it reaches the other clan, and arrives as an insult regardless.'), SYS('Family standing falls. Your allowance is cut.','warn')]); }}]});
NC.SC.ev_caravan = st => ({title:'A Seized Shipment', body:[P('Word reaches the house: a Tang caravan has been taken outside Duan Ren City. Not by bandits. By a clan, who will say it was bandits.'),
  P('Your father is already smiling, which means he is already deciding to write it off.')],
 choices:[
  {t:'Go and get it back', risk:true, fn:()=>{ NC.fight(st, NC.human(st,{name:'the clan\'s guard captain', realm:1, layer:NC.clamp(st.layer+NC.ri(1,3),1,9), lethal:NC.chance(.4), killText:'Killed trying to reclaim a caravan outside Duan Ren City.'}), {type:'caravan'}); }},
  {t:'Use the family\'s contacts instead', hint:'Comprehension', fn:()=>{ st.roll=0; if(NC.chance(st.attrs.comp/28)){ st.silver += 120; NC.show('Leverage',[P('You find the clan\'s own debts and remind them of them. Half the shipment comes back with an apology nobody believes.'), SYS('+120 silver.','boon')]); } else NC.show('Nothing',[P('The contacts do not want to know. The shipment is gone.')]); }},
  {t:'Let it go', fn:()=>{ st.roll=0; NC.show('Written Off',[P('Your father does not sleep for a week. Neither do you.')]); }}]});
NC.AFTER.caravan = function(st, res){ st.roll=0;
  if(res.outcome==='win'){ st.silver += 200; st.rep += 2; return NC.show('Reclaimed',[P('You bring the carts home. Your father does not smile at all. He just holds your shoulder for a while.'), SYS('+200 silver. Reputation rises.','boon')]); }
  return NC.show('Failed',[P('You come home without the carts and with fewer working ribs.'), SYS('Injury +' + res.injury + '.','warn')]); };
NC.SC.ev_form = st => ({title:'An Offer for the Form', body:[P('An elder of the Gu clan has come to the Shen yard in person. He wants the family sabre form taught to his grandsons. He is offering eight hundred silver, which is more than the family has seen in a decade.')],
 choices:[
  {t:'Urge your family to refuse', fn:()=>{ st.standing += 2; st.techs.shen_sabre = Math.min(100,(st.techs.shen_sabre||0)+6); st.roll=0;
    NC.show('Refused',[P('Your grandmother refuses before you finish speaking. Afterwards she makes you do the opening movement two hundred times, which you understand is her saying thank you.'), SYS('Family standing rises. Sabre mastery improves.','boon')]); }},
  {t:'Urge them to sell', fn:()=>{ st.silver += 250; st.standing -= 2; st.roll=0;
    NC.show('Sold',[P('The family takes the money. Your share is two hundred and fifty silver. The yard is very quiet at dawn now.'), SYS('+250 silver. Something is gone.','warn')]); }}]});
NC.SC.ev_famine = st => ({title:'A Hard Winter', body:[P('The frost came early and the snow hares did not come at all. By the eleventh month, three households are already eating seed grain.')],
 choices:[
  {t:'Go up toward Nine Frost and hunt something big', risk:true, fn:()=>{ const f = NC.beast(st); f.name = 'a frost ape'; f.layer = NC.clamp(st.layer+1,1,9); NC.fight(st, f, {type:'famine'}); }},
  {t:'Share what your family has', fn:()=>{ st.silver = Math.max(0, st.silver-10); st.rep += 2; st.attrs.end = Math.max(5, st.attrs.end-1); st.roll=0;
    NC.show('Shared',[P('It is a thin winter for your family. It is a winter, which is more than it would have been for the others.'), SYS('The village will remember.')]); }},
  {t:'Leave for Yangzhou City', fn:()=>{ st.place = 'yangzhou'; NC.passMonths(st,1); st.roll=0;
    NC.show('Leaving',[P('You walk out of Snow Village with what you can carry. Sixteen days later, you see a city for the first time. It is louder than anything you imagined, and it does not look at you once.')]); }}]});
NC.AFTER.famine = function(st, res){ st.roll=0;
  if(res.outcome==='win'){ st.rep += 3; NC.gainInsight(st,4); return NC.show('Meat',[P('You drag it down the mountain over two days. Snow Village eats.'), SYS('The village will remember. Reputation rises.','boon')]); }
  return NC.show('Empty-handed',[P('You come back with nothing but wounds.'), SYS('Injury +' + res.injury + '.','warn')]); };
NC.SC.ev_court = st => ({title:'The Audience', body:[P('A spring audience. A minister\'s son makes a joke at your branch\'s expense, and the room waits to see whether you have noticed.')],
 choices:[
  {t:'Answer with wit', hint:'Comprehension', fn:()=>{ st.roll=0; if(NC.chance(st.attrs.comp/26)){ st.standing += 1; st.rep += 1; NC.show('Laughter',[P('Your answer is better than his joke, and the room laughs at him instead. You have made an enemy and a reputation in the same breath.')]); } else { st.standing -= 1; NC.show('Silence',[P('Your answer lands badly. The silence afterwards is worse than the joke.')]); } }},
  {t:'Let it pass', fn:()=>{ st.roll=0; NC.show('Patience',[P('You let it pass. Two older courtiers notice that you let it pass, and file that away. In the Imperial City, restraint is also a currency.')]); }}]});

/* ---------- discovery chains for hidden nature (GDD 4.7) ---------- */
NC.SC.ev_watcher = st => ({title:'A Man Asking Questions', body:[P('A man in travelling clothes has been asking about your mother in the lower city. Where she came from. When. Whether she has a child.'),
  P('He has not found your house yet.')],
 choices:[
  {t:'Find him first', risk:true, fn:()=>{ NC.fight(st, NC.human(st,{name:'the man asking questions', realm:1, layer:9, lethal:false, mult:1.1}), {type:'watcher'}); }},
  {t:'Warn your mother', fn:()=>{ st.roll=0; st.queue.push({at:NC.mIdx(st)+NC.ri(1,3), ev:'ev_truth'}); NC.show('Warning',[P('Your mother listens without interrupting. Then she starts packing, quickly, like someone who has done it before.'), SAID('"Not yet," she says, when you ask. "Soon. I promise you soon."')]); }},
  {t:'Ignore it', fn:()=>{ st.roll=0; NC.proceed(); }}]});
NC.AFTER.watcher = function(st, res){ st.roll=0; st.queue.push({at:NC.mIdx(st)+1, ev:'ev_truth'});
  if(res.outcome==='win') return NC.show('His Token',[P('He is far stronger than he looked, but he lets you win the last exchange — you are almost sure of it. He leaves a token on the ground before he goes. Your mother goes white when she sees it.')]);
  return NC.show('A Warning',[P('He puts you down without effort and without malice. "Tell your mother," he says, "that the family has not forgotten her." Then he is gone.'), SYS('Injury +' + res.injury + '.','warn')]); };
NC.SC.ev_truth = st => { const b = NC.bloodline(st);
 return {title:'What She Would Not Say', body:[P('Your mother tells you, finally, in the dark, without lighting a lamp.'),
  b ? P('Your father\'s family carries ' + b.n.toLowerCase() + '. It sleeps in most of them. When it wakes, people come looking — some to use it, some to end it. She ran so that it would sleep in you too.')
    : P('Your father was a cultivator of a family that did not approve of her. They took him back. She ran before they could take you. That is all it is. There is no secret power in it. Just a woman who ran, and kept running.'),
  SAID(b ? '"If it wakes," she says, "do not let them measure you."' : '"I am sorry it is not more," she says. "I wanted you to have something."')],
 choices:[{t:'Hold her hand', fn:()=>{ st.roll=0; if(b){ st.known.latent = true; NC.note(st,'Learned of a dormant bloodline.'); }
   NC.show('Truth', [b ? SYS('<b>Latent discovered: Dormant bloodline</b> — ' + b.n + '. It will stir as your realm rises.','boon') : SYS('No bloodline. The truth is smaller, and it is yours.')]); }}]}; };
NC.SC.ev_blood_stir = st => { const b = NC.bloodline(st); const nx = NC.BLOOD_STAGES[st.blood.stage+1];
 return {title:'The Blood Stirs', body:[P('It starts as heat behind the eyes during cultivation and does not stop. Something old is waking up and finding there is more room in you than there used to be.')],
 choices:[
  {t:'Let it rise', risk:true, fn:()=>{ st.roll=0; NC.raiseBlood(st); if(st.blood.stage===1) NC.deed(st,'bloodline'); let hurt = NC.chance(0.3); if(hurt) st.injury += 2;
    NC.note(st,'Bloodline reached '+nx+'.');
    NC.show('Blood',[P('You stop fighting it. For three days you burn. On the fourth you get up, and you are more than you were.'), SYS('<b>Bloodline: ' + nx + '.</b> ' + b.boon,'boon'), hurt ? SYS('It cost you. Injury +2.','warn') : null]); }},
  {t:'Suppress it', fn:()=>{ st.roll=0; st.cool.ev_blood_stir = NC.mIdx(st); NC.show('Held',[P('You hold it down. It goes, for now. It will come back.')]); }}]}; };
NC.SC.ev_frost = st => ({title:'Through the Ice', body:[P('The river ice gives way under you without warning, and the water is so cold it does not feel like water.'),
  P('You should be dead in minutes. Instead you are — not comfortable. But clear. The cold is pressing on you and you are pressing back, and you are winning.')],
 choices:[{t:'Climb out', fn:()=>{ st.known.latent = true; st.roll=0; st.attrs.con += 1; NC.show('Frost-touched',[P('You walk home soaked through. You do not shiver once.'), SYS('<b>Latent discovered: Frost-touched physique.</b> Cultivating in Nine Frost will be swift for you.','boon')]); }}]});
NC.SC.ev_quiet = st => { const quiet = st.hidden.latent==='quiet_soul' && !st.known.latent;
 return {title:'An Illusion Formation', body:[P('A travelling formation master has set up an illusion array in the square: walk through it without flinching and win a silver coin. Most people make it four steps.')],
 choices:[{t:'Walk through', fn:()=>{ st.roll=0;
   if(quiet){ st.known.latent = true; st.silver += 1; st.attrs.res += 2; return NC.show('Through',[P('The illusions come — fire, falling, faces you know — and they slide off you like rain off oiled cloth. You walk out the far side. The formation master stares at you.'), SYS('<b>Latent discovered: Quiet soul.</b> Illusions and pressure find no grip on you.','boon')]); }
   st.known.flaw = true; return NC.show('Four Steps',[P('You make it three. Your mind goes everywhere at once, and the illusion has an easy time of it.'), SYS('<b>Flaw discovered: Scattered focus.</b> Long seclusion will cost you.','warn')]); }},
  {t:'Watch others try', fn:()=>{ st.roll=0; NC.proceed(); }}]}; };
NC.SC.ev_coldqi = st => ({title:'A Chill', body:[P('A sect disciple, seeing you train, offers a correction to your Qi circulation. His hand on your back recoils.'), SAID('"Your Qi is cold," he says. "Not ice-spirit cold. Wrong cold. Fire arts will fight you your whole life."')],
 choices:[{t:'Ask what it means', fn:()=>{ st.known.flaw = true; st.roll=0; NC.show('Cold Qi',[SYS('<b>Flaw discovered: Cold Qi.</b> Fire-aligned paths will be harder for you.','warn')]); }}]});

/* ---------- sect events ---------- */
NC.SC.ev_outer_bully = st => { const n = NC.makeNpc(st, {tag:'senior disciple', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(1,3),1,9), talent:2});
 st._pending = n;
 return {title:'A Senior Disciple', body:[P('In the outer sect, the pill stipend is distributed by the stewards and then redistributed by everyone else. ' + n.name + ', two layers above you, holds out ' + his(n) + ' hand.'),
  SAID('"Your pills. All of them. It is a tradition."')],
 choices:[
  {t:'Hand them over', fn:()=>{ st.items.qi_pill = 0; NC.addPerson(st,n); st._pending=null; st.roll=0; NC.show('Tradition',[P('You hand them over. ' + n.name + ' pats your cheek. Some traditions are older than the sect.'), SYS('Lost all your Qi-gathering pills.','warn')]); }},
  {t:'Refuse', risk:true, fn:()=>{ NC.addPerson(st,n); st._pending=null; const f = NC.human(st,{name:n.name, male:n.male, realm:n.realm, layer:n.layer}); f.npcId = n.id; NC.fight(st,f,{type:'bully'}); }},
  {t:'Report it to a steward', fn:()=>{ NC.addPerson(st,n); n.hostility = 45; st._pending=null; st.roll=0; st.queue.push({at:NC.mIdx(st)+NC.ri(4,9), ev:'ev_rival_return', id:n.id});
    NC.show('Reported',[P('The steward writes it down, which is the last anyone hears of it. ' + n.name + ' hears about it within the hour.'), SYS('You have made an enemy.','warn')]); }}]}; };
NC.SC.ev_arena = st => { let n = st.people.filter(p=>p.hostility>=40 && p.alive).pop();
 if(!n){ n = NC.addPerson(st, NC.makeNpc(st,{tag:'challenger', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(0,2),1,9), talent:2, hostility:40})); }
 return {title:'The Life or Death Arena', body:[P('A challenge is posted on the board outside the arena, and your name is on it. ' + n.name + ' has invoked the Life or Death Arena.'),
  P('In the arena, the sect\'s protection does not apply. Whoever walks in may not walk out. Refusing is allowed. Everyone will know that you refused.')],
 choices:[
  {t:'Accept', risk:true, hint:'Lethal', fn:()=>{ const f = NC.human(st,{name:n.name, male:n.male, realm:n.realm, layer:n.layer, lethal:true, mult:1.05, killText:'Killed in the Life or Death Arena of the Yun Hai Sect by ' + n.name + '.'}); f.npcId = n.id; NC.fight(st,f,{type:'arena'}); }},
  {t:'Refuse', fn:()=>{ st.rep -= 3; st.roll=0; NC.show('Refused',[P('Your name stays on the board, with a line through it. For a season people stop talking when you walk past.'), SYS('Reputation falls.','warn')]); }}]}; };
NC.AFTER.arena = function(st, res){ const n = NC.person(st, res.foe.npcId); st.roll=0;
  if(res.outcome==='win'){ if(n){ n.alive = false; } NC.deed(st,'arena_win'); st.rep += 3; NC.note(st,'Walked out of the Life or Death Arena at '+st.age+'.');
    return NC.show('The Arena',[P('The crowd is louder than you expected, and you hear almost none of it. ' + (n?n.name:'Your opponent') + ' does not get up. The sect records it as a fair death.'), SYS('Reputation rises sharply.','boon')]); }
  if(res.outcome==='fled'){ st.rep -= 4; return NC.show('Fled',[P('You leave the arena on your own feet, the wrong way. That will follow you longer than any wound.'), SYS('Reputation falls badly.','warn')]); }
  return NC.show('Survived',[P('You lose, and somehow you live. The sect healers do not hide their surprise.'), SYS('Injury +' + res.injury + '.','warn')]); };
NC.SC.ev_elder = st => ({title:'An Elder\'s Attention', body:[P('An inner court elder stops you on the stairs. He has seen your measurement. He asks three questions about your cultivation and listens to all three answers.'),
  SAID('"Come to my courtyard on the first of each month," he says. "Do not mistake this for kindness."')],
 choices:[{t:'Bow', fn:()=>{ st.flags.mentor = true; st.items.break_pill += 1; NC.gainInsight(st,12); st.roll=0; NC.note(st,'Taken under an elder\'s guidance.');
   NC.show('Guidance',[P('He is not kind. He is precise, which is better.'), SYS('An elder now guides you. A breakthrough pill and Dao insight gained.','boon')]); }}]});
NC.SC.ev_widow = st => ({title:'A Request', body:[P('A widow stops you on the road. Her son went up the mountain to hunt three days ago and has not come back. She has no silver. She has a jade hairpin that was her mother\'s.')],
 choices:[
  {t:'Go look for him', risk:true, cost:'weeks', fn:()=>{ NC.fight(st, NC.beast(st), {type:'widow'}); }},
  {t:'Refuse', fn:()=>{ st.roll=0; NC.show('Refused',[P('She thanks you anyway, which is worse.')]); }}]});
NC.AFTER.widow = function(st, res){ st.roll=0;
  if(res.outcome==='win'){ st.rep += 2; st.hidden.luck = Math.min(20, st.hidden.luck+2);
    return NC.show('Found',[P(NC.chance(.6) ? 'You find him alive in a cleft, with a broken leg and the beast between him and the world. You carry him home. She will not take the hairpin back.' : 'You find what is left of him. You kill the thing that did it and bring him home so she has something to bury.'), SYS('Reputation rises.','boon')]); }
  return NC.show('Too Late',[P('You come back alone and hurt.'), SYS('Injury +' + res.injury + '.','warn')]); };

/* ---------------- queued: family death, lifespan ---------------- */
NC.SC.family_death = (st, d) => { const f = NC.person(st, d.id);
 return {title:'Mourning', body:[P('Your ' + f.rel + ', ' + f.name + ', has died.'),
  P(f.mortal ? 'Mortals do not last. You knew this the way everyone knows it, which is not at all, until it happens.' : 'Even cultivators come to the end of their years. ' + he(f,true) + ' got further than most.'),
  f.bond >= 60 ? P('You find that you are still waiting for ' + him(f) + ' to say something about your cultivation.') : P('You had less time with ' + him(f) + ' than you thought you would. Everyone does.')],
 choices:[{t:'Observe the mourning', cost:'1 month', fn:()=>{ NC.passMonths(st,1); NC.note(st, 'Lost ' + his({male:st.male}) + ' ' + f.rel + ', ' + f.name + ', at ' + st.age + '.'); st.roll=0; NC.proceed(); }}]}; };
NC.SC.lifespan_warning = st => ({title:'The Years', body:[P('You notice it while drying your hands: the skin on the backs of them has changed, and it is not going to change back.'),
  SYS('Your lifespan is nearly spent — perhaps five years remain. Only a realm breakthrough will buy more.','warn')],
 choices:[{t:'Continue', fn:()=>NC.proceed()}]});

/* =====================================================================
   MILESTONES
   ===================================================================== */
NC.SC.meeting = st => ({title:'The Annual Meeting', kind:'story', body:[P('Once a year the whole clan gathers — even those training in the sects come home. The elders sit on the high platform. The young ones fight on the low one, and every result is remembered.'),
  P('There will be two bouts. Win both, and the clan treasury opens a little for you.')],
 choices:[
  {t:'Enter the bouts', risk:true, fn:()=>{ st._meetRound = 1; const c = NC.makeNpc(st,{sur:st.sur, tag:'cousin', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(-1,1),1,9)});
    NC.fight(st, NC.human(st,{name:'your cousin ' + c.name, male:c.male, realm:c.realm, layer:c.layer}), {type:'meeting'}); }},
  {t:'Sit it out', fn:()=>{ st.standing -= 1; st.roll=0; NC.show('Absent',[P('You watch from the crowd. Your absence from the platform is noted by everyone whose opinion decides your allowance.'), SYS('Family standing falls.','warn')]); }}]});
NC.AFTER.meeting = function(st, res){
  if(res.outcome !== 'win'){ st.roll=0; st.standing -= 1;
    return NC.show('Defeated',[P('You lose on the low platform, in front of the elders, in front of everyone. Next year there will be another meeting. That is the only mercy.'), res.outcome==='lose'?SYS('Injury +'+res.injury+'.','warn'):null]); }
  if(st._meetRound === 1){ st._meetRound = 2;
    const top = NC.makeNpc(st,{sur:st.sur, tag:'cousin', realm:st.realm, layer:NC.clamp(st.layer+NC.ri(1,3),1,9), talent:3});
    if(top.layer > 9){ top.layer = 9; }
    return NC.show('First Bout',[P('You win the first bout. Then the clan\'s brightest young cultivator stands up on the other side of the platform: ' + top.name + ', at the ' + NC.realmName(top.realm,top.layer) + '.')],
      {id:'meeting_final', data:{name:top.name, male:top.male, realm:top.realm, layer:top.layer}});
  }
  st.roll=0; NC.deed(st,'meeting_win'); st.standing += 2; st.rep += 3; st.items.break_pill += 1; st.items.qi_pill += 4; st.allowance += 3;
  NC.note(st,'Won the clan annual meeting at '+st.age+'.');
  return NC.show('Victory',[P('The elders on the high platform stand up. All of them. You did not know they did that.'), SYS('You won the annual meeting. Pills, a breakthrough pill, a larger allowance, and standing.','boon')]);
};
NC.SC.meeting_final = (st, d) => ({title:'Final Bout', body:[P(d.name + ' bows to you, correctly, and does not take you seriously at all.')],
 choices:[{t:'Fight', risk:true, fn:()=>NC.fight(st, NC.human(st,{name:d.name, male:d.male, realm:d.realm, layer:d.layer, style:{press:3,gather:3,guard:3}}), {type:'meeting'})},
  {t:'Concede', fn:()=>{ st.roll=0; st.standing += 1; NC.show('Conceded',[P('You bow out. Second place, and nobody remembers second place — but you did win a bout, and the elders saw it.')]); }}]});

NC.SC.recruit = st => ({title:'The Yun Hai Gate', kind:'story', body:[P('Spring. The Yun Hai Sect has opened its outer gate, and the queue of hopefuls winds down the mountain road out of sight.'),
  P('The examination is two things: a measuring stone, and a disciple who will fight you to see whether you are worth feeding.')],
 choices:[
  {t:'Join the queue', cost:'1 month', fn:()=>{ if(st.place !== 'yunhai' && st.place !== 'yangzhou' && st.place !== 'blackwind'){ NC.passMonths(st, 1); }
    NC.passMonths(st,1); if(st.dead) return NC.proceed(); st.talentKnown = true;
    const ex = NC.human(st,{name:'the examining disciple', realm:1, layer:6, lethal:false, style:{press:3,gather:2,guard:3}});
    NC.fight(st, ex, {type:'recruit'}); }},
  {t:'Not this year', fn:()=>{ st.roll=0; NC.proceed(); }}]});
NC.AFTER.recruit = function(st, res){
  st.roll = 0;
  const T = NC.talentTier(st.hidden.potential);
  let score = NC.tier(st.realm,st.layer)*6 + st.hidden.potential*2.4 + NC.qualOf(st).mult*16 + (res.outcome==='win'?24:res.outcome==='yield'?2:0) - Math.max(0, st.age-15)*5 + Math.min(6, st.rep);
  const ok = score >= 92;
  const body = [P('The stone reads you: <b>' + T.n + '</b> talent.'), P(res.outcome==='win' ? 'You beat the examining disciple, which happens less than the crowd expects.' : 'You do not beat the examining disciple. Most people do not.')];
  if(ok){
    st.sect = {id:'yunhai', rank:'outer', contrib:0, rankNo:null}; st.place = 'yunhai'; st.rep += 2; NC.deed(st,'yunhai');
    st.items.qi_pill += 2; NC.note(st, 'Entered the Yun Hai Sect outer court at ' + st.age + '.');
    body.push(P('An examiner writes your name on a different list from the others. A steward hands you grey robes and a token.'), SYS('<b>Accepted into the Yun Hai Sect, outer court.</b> Faster cultivation, a pill stipend, missions, the Scripture Pavilion, and the ranking.','boon'));
  } else {
    body.push(P('"Next year, perhaps," the examiner says, already looking at the next child.'), SYS('Rejected. The gate opens again next spring' + (st.age >= 20 ? ', though you are nearly too old' : '') + '.','warn'));
  }
  return NC.show('The Examination', body);
};
NC.SC.inner_exam = st => ({title:'The Inner Court Examination', kind:'story', body:[P('You meet the requirements. The inner court will test you itself: one inner-court disciple, one bout, the elders watching.')],
 choices:[{t:'Take the examination', risk:true, fn:()=>NC.fight(st, NC.human(st,{name:'an inner court disciple', realm:2, layer:NC.ri(1,3), lethal:false, style:{press:3,gather:3,guard:3}}), {type:'inner'})},
  {t:'Wait another year', fn:()=>{ st.roll=0; NC.proceed(); }}]});
NC.AFTER.inner = function(st, res){ st.roll=0;
  if(res.outcome === 'win' || (res.outcome !== 'fled' && NC.chance(0.08))){
    st.sect.rank = 'inner'; NC.deed(st,'inner'); st.rep += 3; NC.note(st,'Promoted to the inner court at '+st.age+'.');
    return NC.show('Inner Court',[P(res.outcome==='win' ? 'You win. The elders confer for less than a minute.' : 'You lose — but an elder raises a hand, and says something about your foundation that you do not quite hear.'), SYS('<b>Promoted to the inner court.</b> Two pills a month; the inner pavilion opens to you.','boon')]); }
  return NC.show('Not Yet',[P('Not this year.'), res.outcome==='lose'?SYS('Injury +'+res.injury+'.','warn'):null]); };
NC.SC.core_rite = st => ({title:'Core Disciple', kind:'story', body:[P('An elder\'s messenger finds you at dawn. The sect is prepared to name you a core disciple: one of the few whose cultivation Yun Hai considers its own future.')],
 choices:[{t:'Accept', fn:()=>{ st.sect.rank = 'core'; NC.deed(st,'core'); st.rep += 5; st.items.break_pill += 2; NC.note(st,'Named a core disciple at '+st.age+'.'); st.roll=0;
   NC.show('Core',[P('There is a ceremony. You will not remember most of it. You will remember that the elders bowed slightly — not to you, exactly, but to what you might become.'), SYS('<b>Core disciple of the Yun Hai Sect.</b>','boon')]); }}]});
NC.SC.celestial = st => ({title:'The Celestial Academy', kind:'ceremony', body:[P('A stranger in plain robes is waiting at your door. He is not from Xue Yue — nothing about him is.'),
  SAID('"The Celestial Academy does not take from cities, or from sects," he says. "It takes from the whole country, and it takes very few. Your name reached us."'),
  P('Beyond this, the known chapters of the world end. Whatever lies past the Academy\'s gate, no record you hold describes.')],
 choices:[
  {t:'Go with him', hint:'End this life\'s story here, at its height', fn:()=>{ NC.deed(st,'celestial'); st.ended = true; st.cause = 'Left Xue Yue for the Celestial Academy at ' + st.age + ', at the ' + NC.stRealm(st) + '. What came after is beyond the known world.'; NC.go('death'); }},
  {t:'Stay in Xue Yue', fn:()=>{ st.roll=0; NC.show('Staying',[P('He looks at you for a long moment and leaves without arguing. The offer does not come twice.')]); }}]});

/* =====================================================================
   DEATH / EPILOGUE
   ===================================================================== */
NC.SC.death = st => {
  NC.recordLife(st);
  const L = NC.latentOf(st), F = NC.flawOf(st), T = NC.talentTier(st.hidden.potential);
  const secrets = [];
  secrets.push(L.name ? (st.known.latent ? 'You knew you carried ' + L.name.toLowerCase() + '.' : 'You carried ' + L.name.toLowerCase() + ', and never found out.') : 'You carried nothing hidden. What you saw was what there was.');
  if(F.name) secrets.push(st.known.flaw ? 'You had learned the shape of your ' + F.name.toLowerCase() + '.' : 'You had ' + F.name.toLowerCase() + ', which explains a great deal that was never explained to you.');
  secrets.push('Your talent, on the scale the heavens use and nobody can read, was ' + T.n.toLowerCase() + ' (' + st.hidden.potential + '/20).');
  const deeds = st.deeds.map(d => '· ' + NC.DEEDS[d]).join('<br>') || '· Nothing anyone wrote down';
  return {title: st.ended ? 'Beyond the Known World' : 'The End of It', kind:'epilogue', body:[
    P(st.cause), BEAT,
    P(st.name + ' · ' + st.bgName + ' · ' + NC.qualOf(st).name + ' ' + NC.spiritOf(st).n + ' · reached the ' + NC.stRealm(st) + ' · age ' + st.age + '.'),
    P(secrets.join(' ')),
    SYS('<b>Deeds</b><br>' + deeds),
    P(st.ended ? 'Xue Yue will hear your name once more, as a rumour, and then not again.' : 'Yangzhou City will not notice. The Yun Hai gate will open again next spring. The world was never arranged around you, and it does not rearrange itself now.')],
  choices:[{t:'Begin another life', fn:()=>{ NC.clearSave(); NC.ui.toMenu(); }}, {t:'Copy this epitaph', fn:()=>NC.ui.copyEpitaph(st)}]};
};
