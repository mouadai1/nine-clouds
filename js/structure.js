/* =====================================================================
   Project Nine Clouds — structure.js  (v5: age, advancement, power structure)
   The world opens in circles: your town, the sects, the country, and what
   lies beyond. Higher realms are known by name long before you know what
   they mean. Your generation is measured against you, and the doors meant
   for young geniuses close for good.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};

/* ---------------- realms: names are common knowledge, details are not ---------------- */
NC.REALM_LORE = [
  null,
  {power:'Strength measured in jin. A seventh-layer warrior strikes with about 7,000.', life:'Roughly a mortal lifespan.', canon:'CANON (ch. 1–99): strength in jin; 7,000 jin ≈ the seventh Qi layer.'},
  {power:'The spirit awakens. Qi leaves the body and can strike at range.', life:'About 150 years.', canon:'CANON: spirits awaken at the Ling Qi layer.'},
  {power:'In Xue Yue and Mo Yue, the Xuan Qi layer already makes you a very strong cultivator. Below it, people struggle to borrow the strength of the soul.', life:'About 200 years.', canon:'CANON (ch. 99–500): Xuan Qi cultivators are already very strong in Xue Yue and Mo Yue.'},
  {power:'Nobody in Xue Yue seems to know whether anyone here has reached it.', life:'Unknown. (MECH: 300 years.)', canon:'CANON: even Lin Feng had never heard whether Xue Yue or Mo Yue had Tian Qi cultivators.'},
  {power:'One fist can crush a mountain. One sword can carve out a river. To them, a Ling Qi cultivator dies from a breath.', life:'Unknown. (MECH: 450 years.)', canon:'CANON (ch. 236): the Zun Qi layer, above the Tian Qi layer.'}
];
NC.seenRealm = st => Math.max(st.seen || 2, st.realm);
NC.witness = function(st, realm, how){
  realm = Math.min(realm, NC.REALMS.length - 1);
  if(realm <= NC.seenRealm(st)) return false;
  st.seen = realm;
  st.queue.push({at:NC.mIdx(st), ev:'sky_higher', realm, how:how || 'fight'});
  return true;
};
NC.SC.sky_higher = (st, d) => {
  const R = NC.REALMS[d.realm], L = NC.REALM_LORE[d.realm];
  const open = d.how === 'memory'
    ? 'Memories that are not yours unfold behind your eyes: a cultivator so far above you that the word "strong" stops meaning anything.'
    : d.how === 'sect' ? 'On the high terrace an elder turns and looks at the crowd of new disciples. The air gets heavier. Nobody tells you to kneel. Half of you do anyway.'
    : 'You felt it in the fight: a pressure that had nothing to do with skill, the way deep water presses on a diver.';
  return {title:'The Sky Is Higher', kind:'ceremony', body:[P(open),
    P('You had heard the name all your life. The <b>' + R.n + '</b>. Now you know what it means.'),
    SYS(L.power + ' ' + L.life, 'boon')],
   choices:[{t:'Remember it', fn:()=>NC.proceed()}]};
};

/* ---------------- your generation ---------------- */
// CANON anchor: in Yun Hai, 15–16-year-olds at the sixth or seventh Qi layer were notable.
// CANON anchor: Nan Gong Ling, the sect's strongest in a century, was Patriarch at forty.
// The curve is INTERP: a typical cultivator of your age.
NC.GEN_CURVE = [[8,0],[12,2],[16,5],[20,8],[25,10.5],[30,12.5],[40,15],[55,17],[80,18.5]];
NC.genExpected = function(age){
  const C = NC.GEN_CURVE;
  if(age <= C[0][0]) return C[0][1];
  for(let i = 1; i < C.length; i++) if(age <= C[i][0]){ const [a0,v0] = C[i-1], [a1,v1] = C[i]; return v0 + (v1-v0)*(age-a0)/(a1-a0); }
  return C[C.length-1][1];
};
NC.genStanding = function(st){
  const d = NC.tier(st.realm, st.layer) - NC.genExpected(st.age);
  if(d >= 6) return {n:'A monster of your generation', d, cls:'gold'};
  if(d >= 2.5) return {n:'Ahead of your generation', d, cls:'warm'};
  if(d > -2) return {n:'With your generation', d, cls:''};
  if(d > -6) return {n:'Behind your generation', d, cls:'hostile'};
  return {n:'Left behind by your generation', d, cls:'hostile'};
};

/* ---------------- doors that close (hard caps; ages are INTERP — the novel gives none) ---------------- */
NC.AGE_GATES = [
  {id:'sect',     n:'Sect entrance examinations', max:21, d:'The sects take the young. After this, no gate opens for you as a new disciple.'},
  {id:'academy',  n:'Celestial Academy invitation', max:24, d:'The Academy recruits geniuses, not veterans.'},
  {id:'deathgame',n:'Death Game and Great Competition', max:30, d:'The era of the geniuses belongs to the young generation.'},
  {id:'ranking',  n:'Challenging the sect ranking', max:35, d:'The ranking is for disciples. Elders do not climb it.'}
];
NC.gateOpen = (st, id) => st.age <= NC.AGE_GATES.find(g => g.id === id).max;

/* ---------------- the circles of the world ---------------- */
const townOf = st => (NC.bpOf(st) || {name:'your town'}).name;
NC.CIRCLES = [
  {id:'town', n:'Your town', open:() => true,
   d: st => townOf(st) + ': your family, the clans, the city lord. As a child, this was the whole world.',
   ladder:[['Mortals and children',0],['Young clan disciples',4],['Adult cultivators',8],['Clan elders',11],['Clan heads',14],['The city lord',16]],
   tree: st => ({n:'The city lord of ' + townOf(st), r:'Ling Qi, high', tag:'INTERP', kids:[
     {n:'The great clans', r:'heads at Ling Qi', tag: st.birth === 'yangzhou' ? 'CANON: Lin, Wen, Gu, Na Lan' : 'INTERP', kids:[
       {n:'Clan elders', r:'Ling Qi'}, {n:'Main-line and branch disciples', r:'Qi layer'}]},
     {n:'The lesser clans', r:'Qi layer, a few Ling Qi'},
     {n:'Merchants, hunters, commoners', r:'mostly mortal'}]})},
  {id:'region', n:'The sects', open: st => st.realm >= 2 || !!st.sect || st.deeds.includes('yunhai'),
   d: () => 'The sects stand above the cities. A city lord bows to a sect elder.',
   ladder:[['Outer disciples',8],['Inner disciples',11],['Elite disciples',14],['Core disciples',17],['Elders',20],['A sect patriarch',23]],
   tree: st => ({n:'A sect patriarch', r:'Xuan Qi', tag:'CANON: Nan Gong Ling became Yun Hai Patriarch at forty', kids:[
     {n:'Elders', r:'Xuan Qi and high Ling Qi', tag:'INTERP'},
     {n:'Core disciples', r:'Ling Qi, high', kids:[{n:'Elite disciples'},{n:'Inner disciples'},{n:'Outer disciples', r:'Qi layer, high'}]}]})},
  {id:'country', n:'Xue Yue', open: st => (st.realm >= 2 && st.layer >= 5) || st.realm >= 3 || ['imperial','celriver','border'].includes(st.place) || !!st.affil.academy || st.affil.courtyard,
   d: () => 'A country of eight great powers, held together by the royal Duan clan and by the war with Mo Yue.',
   ladder:[['Soldiers and city cultivators',10],['Academy students',13],['Marquises and generals',18],['The eight high officials',20],['Great power patriarchs',23],['The strongest in Xue Yue',26]],
   tree: st => ({n:'The royal Duan clan of Xue Yue', r:'Xuan Qi', tag:'CANON', kids:[
     {n:'The eight high officials', r:'chosen at the Great Competition', tag:'CANON: Duan Wu Dao is first'},
     {n:'The Holy Courtyard', r:'founded to balance the sects', tag:'CANON' + (st.flags.yunhaiFallen ? ' · destroyed Yun Hai' : '')},
     {n:'The Celestial Academy', r:'military, political, and the third category', tag:'CANON'},
     {n:'The army', r:'the Chi Xie troops at the Duan Ren Border', tag:'CANON', kids:[{n:'Marquises with fiefs'},{n:'Generals and officers'},{n:'Soldiers'}]},
     {n:'The eight great powers', r:'patriarchs at Xuan Qi', tag:'CANON', kids:[
       {n:'Hao Yue Sect', r:'the strongest'}, {n:'Yun Hai Sect', r: st.flags.yunhaiFallen ? 'fallen' : ''}, {n:'Wan Shou Sect', r:'beast spirits only'},
       {n:'Ice and Snow Mountain Village', r:'ice and snow spirits'}, {n:'Luo Xia Sect'}, {n:'…three more you have not learned of'}]},
     {n:'The cities and their clans'}]})},
  {id:'beyond', n:'Beyond Xue Yue', open: st => st.realm >= 3 || st.place === 'border' || NC.seenRealm(st) >= 4 || !!st.affil.army,
   d: () => 'Mo Yue across the border, and further out, places where Xuan Qi cultivators are nothing special.',
   ladder:[['Strong in Xue Yue',22],['Tian Qi cultivators',28],['Zun Qi cultivators',37],['???',46]],
   tree: st => ({n:'The wider world', r:'Tian Qi, Zun Qi and above', tag:'CANON: names known, places not yet', kids:[
     {n:'Mo Yue', r:'no sects, one will', tag:'CANON'},
     {n:'Xue Yue', r:'where you are'},
     {n:'…', r:'the rest of the chapters will tell'}]})}
];
NC.circlesOpen = st => NC.CIRCLES.filter(c => c.open(st));
NC.rankIn = function(st, C){
  const t = NC.tier(st.realm, st.layer); let i = -1;
  C.ladder.forEach((s, k) => { if(t >= s[1]) i = k; });
  if(i < 0) return {n:'Below notice', pos:0, of:C.ladder.length, top:false};
  return {n:C.ladder[i][0], pos:i+1, of:C.ladder.length, top:i === C.ladder.length-1};
};
NC.reachCircle = function(st){
  const t = NC.tier(st.realm, st.layer);
  return t >= 22 ? 'beyond' : t >= 14 ? 'country' : t >= 9 ? 'region' : 'town';
};
NC.hereCircle = function(st){
  const P = NC.PLACES[st.place] || {};
  if(st.place === 'border') return 'beyond';
  if(['imperial','celriver'].includes(st.place)) return 'country';
  if(P.sect || P.wild) return 'region';
  return 'town';
};
NC.structCheck = function(st){
  st.circles = st.circles || ['town'];
  NC.circlesOpen(st).forEach(C => { if(!st.circles.includes(C.id)){ st.circles.push(C.id); if(C.id !== 'town') st.queue.push({at:NC.mIdx(st), ev:'circle_open', id:C.id}); } });
};
NC.SC.circle_open = (st, d) => {
  const C = NC.CIRCLES.find(c => c.id === d.id), r = NC.rankIn(st, C);
  const lines = {
    region:'Until now the city was the world, and the clans in it were the mountains. Then you see a sect elder walk through the gate, and the city lord himself steps aside for him.',
    country:'The country comes into focus: a royal clan, eight great powers, a courtyard built to cage the sects, an academy that makes generals and killers, and a war that never quite ends.',
    beyond:'Past the border there is Mo Yue, and past Mo Yue there are places where the strongest people in Xue Yue would be ordinary. You hear the names Tian Qi and Zun Qi said by people who are not joking.'
  };
  return {title:'The World Grows', kind:'story', body:[P(lines[d.id] || C.d(st)), P(C.d(st)),
    SYS('A new circle opens in the <b>Power</b> tab: <b>' + C.n + '</b>. Here, you are: <b>' + r.n + '</b> (' + r.pos + ' of ' + r.of + ').')],
   choices:[{t:'Take it in', fn:()=>NC.proceed()}]};
};

/* ---------------- the Power panel: map, tree, rank ---------------- */
const escS = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
NC.circleMapSvg = function(st){
  const open = st.circles || ['town'], here = NC.hereCircle(st), reach = NC.reachCircle(st);
  const R = {beyond:118, country:88, region:58, town:30}, order = ['beyond','country','region','town'];
  let g = '';
  order.forEach(id => {
    const C = NC.CIRCLES.find(c => c.id === id), on = open.includes(id);
    g += '<circle cx="130" cy="130" r="' + R[id] + '" fill="' + (on ? 'var(--paper2, rgba(255,255,255,.04))' : 'none') + '" stroke="' + (id === reach ? 'var(--gold, #c9a227)' : 'currentColor') + '" stroke-opacity="' + (on ? (id === reach ? 1 : .45) : .15) + '" stroke-width="' + (id === reach ? 2.2 : 1) + '"' + (on ? '' : ' stroke-dasharray="3 4"') + '/>';
    g += '<text x="130" y="' + (130 - R[id] + (id === 'town' ? 34 : 16)) + '" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="' + (on ? .85 : .3) + '">' + (on ? escS(C.n) : '?') + '</text>';
  });
  const hy = {town:130, region:130 - 44, country:130 - 74, beyond:130 - 104}[here];
  g += '<circle cx="' + (here === 'town' ? 130 : 150) + '" cy="' + (here === 'town' ? 144 : hy + 6) + '" r="4.5" fill="var(--red, #c0392b)"/>';
  return '<svg viewBox="0 0 260 260" width="100%" style="max-width:300px;display:block;margin:6px auto;color:var(--ink, #ddd)" role="img" aria-label="Circles of the world">' + g + '</svg>' +
    '<div class="pd" style="text-align:center;font-size:12px;color:var(--ink3)"><span style="color:var(--red, #c0392b)">●</span> where you are · <span style="color:var(--gold, #c9a227)">bold ring</span>: how far your name and strength reach · dashed: not yet known</div>';
};
NC.treeHtml = function(node, depth){
  depth = depth || 0;
  return '<div style="margin-left:' + (depth ? 14 : 0) + 'px;border-left:' + (depth ? '1px solid var(--line, rgba(128,128,128,.3))' : 'none') + ';padding-left:' + (depth ? 8 : 0) + 'px;margin-top:4px">' +
    '<div style="font-size:14px;line-height:1.45"><span style="font-weight:600">' + escS(node.n) + '</span>' + (node.r ? ' <small style="color:var(--ink3)">— ' + escS(node.r) + '</small>' : '') + (node.tag ? ' <span class="canon-mark" style="font-size:10px">' + escS(node.tag) + '</span>' : '') + '</div>' +
    (node.kids || []).map(k => NC.treeHtml(k, depth + 1)).join('') + '</div>';
};
NC.powerPanel = function(st){
  NC.structCheck(st);
  const gen = NC.genStanding(st), seen = NC.seenRealm(st);
  let h = '<div class="ps"><h4>Map of the world you know</h4>' + NC.circleMapSvg(st) + '</div>';
  h += '<div class="ps"><h4>Where you stand</h4>' +
    '<div class="row"><span>Your generation (age ' + st.age + ')</span><b class="' + gen.cls + '">' + gen.n + '</b></div>' +
    NC.CIRCLES.map(C => { const on = (st.circles||[]).includes(C.id); if(!on) return '<div class="row"><span>' + C.n + '</span><b style="opacity:.4">unknown to you</b></div>';
      const r = NC.rankIn(st, C); return '<div class="row"><span>' + C.n + '</span><b>' + r.n + ' · ' + r.pos + '/' + r.of + '</b></div>'; }).join('') + '</div>';
  h += '<div class="ps"><h4>The realms</h4>' + NC.REALMS.slice(1).map((R, i) => { const k = i + 1, L = NC.REALM_LORE[k];
    return '<div class="rumor"><small>' + (k === st.realm ? 'you are here' : k <= seen ? 'witnessed' : 'only a name') + '</small><b>' + R.n + '</b> — ' + (k <= seen ? L.power + ' ' + L.life : '???') + '</div>'; }).join('') + '</div>';
  h += '<div class="ps"><h4>Who rules whom</h4>' + NC.CIRCLES.filter(C => (st.circles||[]).includes(C.id)).map(C => '<div style="margin-bottom:10px"><div class="pd" style="font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink3)">' + C.n + '</div>' + NC.treeHtml(C.tree(st)) + '</div>').join('') + '</div>';
  h += '<div class="ps"><h4>Doors of your youth</h4>' + NC.AGE_GATES.map(g => '<div class="row"><span>' + g.n + '</span><b' + (st.age > g.max ? ' class="hostile"' : '') + '>' + (st.age > g.max ? 'closed' : 'open') + '</b></div>').join('') +
    '<div class="pd" style="font-size:12px;color:var(--ink3);margin-top:4px">INTERP: the novel gives no exact ages, so these limits are the game\'s.</div></div>';
  return h;
};
