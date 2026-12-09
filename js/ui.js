/* =====================================================================
   Project Nine Clouds — ui.js
   Screens, transitions, the prologue, the menu, scene rendering,
   combat UI and the Path / Self / People / World panels.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};
const $ = id => document.getElementById(id);
const UI = NC.ui = {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------------- screens & transitions ---------------- */
const SCREENS = ['intro','menu','page','bg','game'];
UI.screen = 'intro';
UI.to = function(name, prep){
  const swap = () => {
    SCREENS.forEach(s => $('s-'+s).hidden = (s !== name));
    document.body.dataset.screen = name;
    UI.screen = name;
    if(prep) prep();
    window.scrollTo(0,0);
  };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce){ swap(); return; }
  $('veil').classList.add('on');
  setTimeout(() => { swap(); setTimeout(() => $('veil').classList.remove('on'), 60); }, 380);
};
UI.toast = function(msg){
  const t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('on'), 1700);
};

/* ---------------- intro ---------------- */
const INTRO = [
  ['In Xue Yue Country, every child is brought before a stone.'],
  ['The stone reads what the heavens put in them.'],
  ['A few are given blades. Fire. Wings.'],
  ['Most are given nothing at all.', 'strong'],
  ['And then they are told to live anyway.'],
];
UI.intro = function(){
  const seen = NC.store.get('nc-intro-seen');
  const box = $('intro-lines'); box.innerHTML = '';
  const els = INTRO.map(l => { const p = document.createElement('p'); p.textContent = l[0]; if(l[1]) p.className = l[1]; box.appendChild(p); return p; });
  let i = 0, done = false;
  const showTitle = () => {
    if(done) return; done = true;
    clearTimeout(UI._it);
    els.forEach(e => e.classList.add('on','dim'));
    box.style.transition = 'opacity .8s'; box.style.opacity = '0';
    $('intro-title').classList.add('on');
    NC.store.set('nc-intro-seen','1');
  };
  const step = () => {
    if(i > 0) els[i-1].classList.add('dim');
    if(i >= els.length){ UI._it = setTimeout(showTitle, 900); return; }
    els[i].classList.add('on'); i++;
    UI._it = setTimeout(step, i === 4 ? 2600 : 2100);
  };
  if(seen){ showTitle(); } else UI._it = setTimeout(step, 700);
  $('s-intro').onclick = () => { if(!done) showTitle(); else UI.toMenu(); };
  $('intro-skip').onclick = e => { e.stopPropagation(); UI.toMenu(); };
};

/* ---------------- main menu ---------------- */
UI.toMenu = function(){ UI.to('menu', UI.buildMenu); };
UI.buildMenu = function(){
  const save = NC.loadGame(), lives = NC.lives();
  const items = [];
  if(save) items.push({t:'Continue', s: save.st.name + ' · ' + (save.st.realm ? NC.realmName(save.st.realm, save.st.layer) : 'unawakened') + ' · age ' + save.st.age, fn:()=>UI.resume(save)});
  items.push({t:'New Life', s: save ? 'Abandons the current life' : '', fn:()=>{ if(save && !UI._confirmNew){ UI._confirmNew = true; UI.toast('Tap again — the current life will be lost'); setTimeout(()=>UI._confirmNew=false, 2500); return; } NC.clearSave(); UI.toBg(); }});
  items.push({t:'Book of Lives', s: lives.length ? lives.length + ' recorded' : 'Empty', fn:()=>UI.page('lives')});
  items.push({t:'How to Play', s:'', fn:()=>UI.page('howto')});
  items.push({t:'Save Codes', s:'Move a life between devices', fn:()=>UI.page('record')});
  items.push({t:'About', s:'Canon & sources', fn:()=>UI.page('about')});
  const m = $('menu'); m.innerHTML = '';
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'mi' + (i === 0 ? ' sel' : '');
    b.innerHTML = '<span class="mk">◆</span><span class="mt">' + it.t + '</span><span class="ms">' + esc(it.s) + '</span>';
    b.onmouseenter = () => { m.querySelectorAll('.mi').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); };
    b.onclick = it.fn;
    m.appendChild(b);
  });
};

/* ---------------- pages ---------------- */
UI.page = function(kind){
  UI.to('page', () => {
    const pb = $('page-body');
    $('page-back').onclick = UI.toMenu;
    if(kind === 'howto') pb.innerHTML = `
      <div class="kicker">How to play</div><h2 class="page-h">One life, spent well or badly</h2>
      <p>You are not Lin Feng. You are one more child in Xue Yue Country, and the world does not revolve around you. Every choice costs time. People around you grow stronger, age, and die whether you are watching or not.</p>
      <h3>The seven paths</h3>
      <div class="box"><b>Realm</b> — Qi layer → Ling Qi layer → Xuan Qi layer, nine layers each. Cultivate to fill a layer, then attempt a breakthrough. The wall between realms is where most people stop.</div>
      <div class="box"><b>Dao · Force</b> — contemplate, fight and watch masters to comprehend a force: Glimpse, Grasp, Mastery, Unity. At Grasp you can strike with it.</div>
      <div class="box"><b>Talent</b> — fixed at birth and hidden. It shapes everything. Someone qualified has to measure it before you know.</div>
      <div class="box"><b>Spirit</b> — commune with your martial spirit to raise its resonance. At Manifest it unlocks an ability you can use once per fight.</div>
      <div class="box"><b>Manuals</b> — buy, earn or find techniques. Drill them from Novice to Perfected. Techniques your spirit has affinity with grow faster and hit harder.</div>
      <div class="box"><b>Sect</b> — Yun Hai opens its gate each spring to ages 14–21. Inside: missions, contribution, the Scripture Pavilion, the ranking, the Life or Death Arena, and promotion to inner court and core.</div>
      <div class="box"><b>Blood</b> — most people have no hidden bloodline. Some do, and never learn it. If it wakes, it climbs as your realm does.</div>
      <h3>Fighting</h3>
      <p>Each round your opponent shows a stance. <b>Pressing in</b>: guard to catch and counter it. <b>Gathering Qi</b>: strike now to break it, or eat the release next round. <b>Guarding</b>: a heavy blow into it gets punished. Your Perception decides how often the stance you see is the true one. A large gap in cultivation cannot be out-played.</p>
      <h3>Death</h3>
      <p>Death is permanent. Your lifespan is the real clock — only a higher realm extends it. When a life ends, it goes into the Book of Lives with its secrets revealed.</p>`;
    if(kind === 'about') pb.innerHTML = `
      <div class="kicker">About</div><h2 class="page-h">Canon, interpretation, mechanics</h2>
      <p>A non-commercial fan work set in the world of <i>Peerless Martial God</i> by Jing Wu Hen. All prose in the game is original.</p>
      <div class="box"><b>Canon</b> (chapters 1–99): the Qi → Ling Qi → Xuan Qi → Sky Qi ladder; martial spirits of weapon, nature and beast kinds; forces including sword force, borrowing the elements' force, and unity force; ordinary and Ling-level ferocious beasts; silver coins; Xue Yue Country, Yangzhou City, the Imperial City, Duan Ren City, Black Wind Mountain, Snow Village, Xue Ying, Nine Frost; the Lin, Na Lan, Gu, Qiu, Wen and Duan clans; the Yun Hai, Hao Yue, Qing Yi and Mo Shou sects; Yun Hai's outer sect, inner court, core disciples, ranking and Life or Death Arena; clans' annual meetings; the Holy Courtyard and the Celestial Academy.</div>
      <div class="box"><b>Interpretation</b>: minor clans of Yangzhou besides the canon ones; "Wild Force" for beast spirits.</div>
      <div class="box"><b>Game mechanics</b>: every number — attributes, quality tiers, talent, lifespan, odds, contribution — plus the technique names, hidden traits, bloodlines and spirit abilities. None of these are presented as canon.</div>
      <p>The world stops at the Celestial Academy, where the source chapters end.</p>`;
    if(kind === 'lives'){
      const L = NC.lives();
      pb.innerHTML = '<div class="kicker">Book of Lives</div><h2 class="page-h">Those who came before</h2>' +
        (L.length ? '' : '<p class="lede">No lives yet. Begin one.</p>') +
        L.map(l => `<div class="life"><div class="ln">${esc(l.name)}</div>
          <div class="lm">${esc(l.bg)} · ${esc(l.q)} ${esc(l.spirit)} · ${esc(l.peak)} · age ${l.age} · ${esc(l.when)}</div>
          <div class="lc">${esc(l.cause)}</div>
          <div class="ld">${(l.deeds||[]).map(d => '<span class="pill q-jade">' + esc(NC.DEEDS[d]||d) + '</span>').join('')}</div>
          <div class="lm" style="margin-top:6px">Hidden: ${esc(l.latent || 'no latent gift')} · ${esc(l.flaw || 'no flaw')} · talent ${l.potential}/20</div></div>`).join('');
    }
    if(kind === 'record'){
      const save = NC.loadGame();
      pb.innerHTML = `<div class="kicker">Save codes</div><h2 class="page-h">Carry a life elsewhere</h2>
        <p class="lede">Progress lives in this browser only. To move a life to another device, copy its code here and paste it there.</p>
        <h3>This life's code</h3>
        ${save ? '<textarea id="code-out" readonly>' + NC.exportCode(save.st, save.st.scene) + '</textarea><button class="btn" id="code-copy">Copy code</button>' : '<p>No life in progress.</p>'}
        <h3>Load from a code</h3>
        <textarea id="code-in" placeholder="Paste a code beginning NC2:"></textarea><button class="btn prime" id="code-load">Load this life</button>`;
      if(save) $('code-copy').onclick = () => { const t = $('code-out'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => UI.toast('Copied'), () => UI.toast('Select the text and copy it')); };
      $('code-load').onclick = () => { const o = NC.importCode($('code-in').value); if(!o) return UI.toast('That code is not valid'); NC.saveGame(o.st, o.st.scene); UI.resume(o); };
    }
  });
};

/* ---------------- background selection ---------------- */
UI.toBg = function(){
  UI.to('bg', () => {
    const list = $('bg-list'); list.innerHTML = '';
    let sel = null;
    $('bg-go').disabled = true;
    NC.BACKGROUNDS.forEach(b => {
      const el = document.createElement('button');
      el.className = 'bg-card';
      el.innerHTML = '<h3>' + b.name + '</h3><p>' + b.desc + '</p><div class="tags">' + b.tags.map(t => '<span class="tag ' + t[1] + '">' + t[0] + '</span>').join('') + '</div><div class="more">' + b.open.split('. ').slice(0,2).join('. ') + '.</div>';
      el.onclick = () => { list.querySelectorAll('.bg-card').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); sel = b.id; $('bg-go').disabled = false; };
      list.appendChild(el);
    });
    $('bg-go').onclick = () => sel && UI.begin(sel);
    $('bg-random').onclick = () => UI.begin(NC.BACKGROUNDS[Math.floor(Math.random()*NC.BACKGROUNDS.length)].id);
    $('bg-back').onclick = UI.toMenu;
  });
};
UI.begin = function(bgId){
  const st = NC.newLife(bgId);
  st.scene = {id:'childhood', data:{}};
  UI.to('game', () => { UI.tab('story'); NC.go('childhood'); });
};
UI.resume = function(o){
  NC.cur = o.st;
  UI.to('game', () => { UI.tab('story'); const sc = o.st.scene || {id:'hub', data:{}}; NC.go(sc.id, sc.data); });
};

/* ---------------- navigation core ---------------- */
NC.go = function(id, data){
  const st = NC.cur;
  if(!NC.SC[id]){ id = 'hub'; data = {}; }
  st.scene = {id, data: data || {}};
  let sc;
  try { sc = NC.SC[id](st, data || {}); }
  catch(err){ console.error('scene', id, err); st.scene = {id:'hub', data:{}}; sc = NC.SC.hub(st); }
  UI.cur = sc;
  NC.saveGame(st, st.scene);
  UI.render(sc);
};

/* ---------------- scene rendering ---------------- */
UI.render = function(sc){
  const st = NC.cur;
  UI.hud(st);
  const sv = $('scene'), cv = $('choices');
  sv.className = 'scene' + (sc.kind ? ' kind-' + sc.kind : '');
  cv.innerHTML = ''; cv.className = 'choices';
  if(sc.fight){ UI.renderFight(st); UI.panel(); window.scrollTo({top:0}); return; }

  sv.innerHTML = '<h2>' + sc.title + '</h2>' + sc.body.filter(Boolean).map(b => {
    if(b[0] === 'beat') return '<p class="beat">· · ·</p>';
    if(b[0] === 'sys') return '<div class="sys ' + (b[2]||'') + '">' + b[1] + '</div>';
    if(b[0] === 'said') return '<p class="said">' + b[1] + '</p>';
    if(b[0] === 'reveal') return '<div class="rv ' + b[3] + '"><div class="rk">' + b[4] + ' spirit</div><div class="rn">' + b[1] + '</div><div class="rq"><span class="pill ' + b[3] + '">' + b[2] + ' quality</span></div></div>';
    return '<p>' + b[1] + '</p>';
  }).join('');

  if(sc.tiles){
    const g = document.createElement('div'); g.className = 'tiles';
    sc.tiles.forEach((t, i) => {
      const b = document.createElement('button');
      b.className = 'tile' + (t.hot ? ' hot' : '');
      b.innerHTML = '<span class="ti">' + t.icon + '</span><span class="tt">' + t.t + '</span><span class="ts">' + t.s + '</span>';
      b.onclick = () => UI.choose(t.fn);
      g.appendChild(b);
    });
    cv.appendChild(g);
  } else {
    let n = 0;
    sc.choices.filter(c => !c.cond || c.cond()).forEach(c => {
      const b = document.createElement('button');
      b.className = 'ch' + (c.risk ? ' risk' : '') + (c.back ? ' back' : '');
      if(c.off) b.disabled = true;
      const num = c.back ? '‹' : (++n);
      b.innerHTML = '<span class="n">' + num + '</span><span class="ct">' + c.t + (c.hint ? '<span class="ch-h">' + c.hint + '</span>' : '') + '</span>' + (c.cost ? '<span class="cost">' + c.cost + '</span>' : '');
      b.onclick = () => UI.choose(c.fn);
      cv.appendChild(b);
    });
  }
  UI.panel();
  window.scrollTo({top:0});
  if(sc.kind) UI.unfold(sc.kind);
};
/* progressive reveal for story beats; tap to complete */
UI.unfold = function(kind){
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce) return;
  const els = Array.from($('scene').querySelectorAll('p, .sys, .rv, .beat'));
  const cv = $('choices');
  els.forEach(e => e.classList.add('pend')); cv.classList.add('pend');
  let i = 0; const gap = kind === 'ceremony' ? 1250 : kind === 'epilogue' ? 1000 : 850;
  const finish = () => { clearTimeout(UI._uf); els.forEach(e => e.classList.remove('pend')); cv.classList.remove('pend'); $('scene').onclick = null; };
  const step = () => { if(i >= els.length) return finish(); els[i++].classList.remove('pend'); UI._uf = setTimeout(step, els[i-1].classList.contains('rv') ? 2600 : gap); };
  $('scene').onclick = finish;
  UI._uf = setTimeout(step, 250);
};
UI.choose = function(fn){
  if(UI._busy) return;
  UI._busy = true; setTimeout(() => UI._busy = false, 180);
  try { fn(); } catch(err){ console.error(err); NC.go('hub'); }
};

/* ---------------- HUD ---------------- */
UI.hud = function(st){
  $('hud-where').textContent = NC.place(st).name;
  $('hud-when').innerHTML = NC.MONTHS[st.month-1] + ' month · year ' + st.year + ' · age ' + st.age;
  const r = $('hud-realm');
  r.textContent = st.dead ? 'Deceased' : (st.realm ? NC.stRealm(st) : 'Unawakened');
  r.className = 'hud-realm' + (st.dead ? ' dead' : '');
};

/* ---------------- combat ---------------- */
const ICON = {press:'⚔', gather:'◎', guard:'▣', release:'‼', unknown:'?', reeling:'≈'};
const KIND = {press:'Pressing in', gather:'Gathering', guard:'Guarding', release:'Releasing', unknown:'Unreadable', reeling:'Reeling'};
UI.renderFight = function(st){
  const f = st.fight, foe = f.foe;
  const pct = (a,b) => Math.max(0, Math.round(a/b*100));
  $('scene').innerHTML =
    '<div class="foe"><div class="fn">' + esc(foe.name[0].toUpperCase() + foe.name.slice(1)) + '</div><div class="fr">' + (foe.beast ? (foe.realm >= 2 ? 'Ling-level beast' : 'Ferocious beast') : NC.realmName(foe.realm, foe.layer)) + (foe.lethal ? ' · lethal' : '') + '</div></div>' +
    '<div class="bar hpF"><i style="width:' + pct(foe.hp, foe.maxHp) + '%"></i></div>' +
    '<div class="tell ' + f.shown + '"><div class="ic">' + ICON[f.shown] + '</div><div><div class="tk">Round ' + f.round + ' · ' + KIND[f.shown] + '</div><div class="tx">' + NC.tellText(st) + '</div></div></div>' +
    '<div class="barl"><span>You · ' + Math.max(0,f.hp) + ' / ' + f.maxHp + '</span><span>Qi · ' + f.qi + '</span></div>' +
    '<div class="bar hpY"><i style="width:' + pct(f.hp, f.maxHp) + '%"></i></div>' +
    '<div class="bar qi" style="height:3px"><i style="width:' + pct(f.qi, f.qiMax) + '%"></i></div>';
  const cv = $('choices');
  const g = document.createElement('div'); g.className = 'moves';
  NC.movesFor(st).forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'mv' + (m.risky ? ' risk' : '') + (m.id === 'spirit' || m.id === 'force' ? ' sp' : '');
    if(m.off) b.disabled = true;
    b.innerHTML = '<b>' + (i+1) + ' · ' + m.t + '</b><small>' + m.d + '</small>';
    b.onclick = () => UI.choose(() => NC.combatChoose(st, m.id));
    g.appendChild(b);
  });
  cv.appendChild(g);
  if(f.log.length){
    const lg = document.createElement('div'); lg.className = 'flog';
    lg.innerHTML = f.log.slice(0,6).map(l => '<div' + (l[0] === '[' ? ' class="disc"' : '') + '>' + l + '</div>').join('');
    cv.appendChild(lg);
  }
};

/* ---------------- panels ---------------- */
UI.ptab = 'path';
UI.tab = function(t){
  document.body.dataset.tab = t;
  document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  if(t !== 'story'){ UI.ptab = t; }
  document.querySelectorAll('#ptabs button').forEach(b => b.classList.toggle('on', b.dataset.p === UI.ptab));
  UI.panel();
  window.scrollTo({top:0});
};
UI.panel = function(){
  const st = NC.cur; if(!st) return;
  $('pbody').innerHTML = (UI['p_' + UI.ptab] || UI.p_path)(st);
};
const bar = (p, cls) => '<div class="bar ' + (cls||'') + '"><i style="width:' + NC.clamp(Math.round(p*100),0,100) + '%"></i></div>';
UI.p_path = function(st){
  const sp = NC.spiritOf(st), q = NC.qualOf(st);
  const out = ['<div class="ps"><div class="who">' + esc(st.name) + '</div><div class="who-s">' + st.bgName + ' · age ' + st.age + ' · years ahead: ' + NC.lifespanWords(st) + '</div></div>'];
  const pathBox = (name, val, desc, prog, extra) => '<div class="path ' + (extra||'') + '"><div class="ph"><span class="pn">' + name + '</span><span class="pv">' + val + '</span></div>' + (desc ? '<div class="pd">' + desc + '</div>' : '') + (prog !== null && prog !== undefined ? bar(prog) : '') + '</div>';
  // 1 realm
  out.push(pathBox('Realm', st.realm ? NC.stRealm(st) : 'Unawakened',
    st.realm ? (st.prog >= NC.need(st) ? 'At a bottleneck — break through.' : (NC.isWall(st) ? 'The wall of the ' + NC.REALMS[st.realm+1].n + ' lies ahead.' : 'Toward the ' + ord2(st.layer+1) + ' layer.')) : 'The awakening comes first.',
    st.realm ? st.prog/NC.need(st) : 0));
  // 2 dao
  const F = NC.force(st), ft = NC.FORCE_TIERS[st.dao.tier], nt = NC.FORCE_TIERS[st.dao.tier+1];
  out.push(pathBox('Dao · ' + F.n, ft.n, st.dao.tier ? ft.desc : F.desc + ' Contemplate, fight, and watch masters.',
    nt ? (st.dao.insight - ft.need)/(nt.need - ft.need) : 1, st.dao.tier >= 3 ? 'gold' : ''));
  // 3 talent
  out.push(pathBox('Talent', st.talentKnown ? '<span class="pill ' + NC.talentTier(st.hidden.potential).cls + '">' + NC.talentLabel(st) + '</span>' : 'Unmeasured',
    st.talentKnown ? 'Fixed at birth. It shapes cultivation, comprehension and force.' : 'Someone qualified must measure it: a sect examiner, a fair stone, a paid measurer.', null, st.talentKnown ? '' : 'locked'));
  // 4 spirit
  const ss = NC.SPIRIT_STAGES[st.spiritStage], sn = NC.SPIRIT_STAGES[st.spiritStage+1], ab = NC.SPIRIT_ABILITY[sp.id];
  out.push(pathBox('Spirit · ' + (st.spirit.awakened ? sp.n : 'unawakened'), st.spirit.awakened ? ss.n : '—',
    st.spirit.awakened ? '<span class="pill ' + q.cls + '">' + q.name + '</span><span class="pill">' + sp.k + '</span><br>' + (st.spiritStage >= 2 ? 'Ability: <b>' + ab.n + '</b> — ' + ab.d : 'Ability unlocks at Manifest: ' + (ab.n === '—' ? 'unknown' : ab.n) + '.') : 'Not yet awakened.',
    st.spirit.awakened ? (sn ? (st.spiritRes - ss.need)/(sn.need - ss.need) : 1) : null, st.spiritStage >= 3 ? 'gold' : ''));
  // 5 manuals
  const T = NC.techList(st);
  out.push('<div class="path"><div class="ph"><span class="pn">Manuals</span><span class="pv">' + T.length + '</span></div>' +
    (T.length ? T.map(x => '<div class="pd" style="margin-top:9px"><b>' + x.t.n + '</b> · ' + x.t.grade + ' · ' + NC.masteryOf(x.prof).n + (NC.affinity(st,x.id) ? ' · <span class="warm">affinity</span>' : '') + '<br><span style="color:var(--ink3);font-size:13px">' + ({strike:'Attack',move:'Movement',guard:'Defence',method:'Cultivation method'}[x.t.kind]) + '</span>' + bar(x.prof/100) + '</div>').join('') : '<div class="pd">None. Markets sell third-rate manuals; sects keep the good ones.</div>') + '</div>');
  // 6 sect
  if(st.sect){ const R = NC.SECT_RANKS[st.sect.rank];
    out.push(pathBox('Sect · Yun Hai', R.n.replace(' disciple',''), 'Contribution ' + st.sect.contrib + (st.sect.rankNo ? ' · ranked #' + st.sect.rankNo : ' · unranked') + (R.next ? '<br>Next: ' + NC.SECT_RANKS[R.next].n + ' — the ' + NC.realmName(R.req.realm, R.req.layer) + ', ' + R.req.contrib + ' contribution' + (st.sect.rank==='inner'?', top-30 ranking':'') + '.' : ''), R.next ? Math.min(1, st.sect.contrib/R.req.contrib) : 1, st.sect.rank === 'core' ? 'gold' : ''));
  } else out.push(pathBox('Sect', 'Unaffiliated', 'The Yun Hai gate opens each spring, to ages 14–21.' + (st.age > 21 ? ' You are past that age.' : ''), null, 'locked'));
  // 7 blood
  if(st.blood && st.known.latent){ const b = NC.bloodline(st);
    out.push(pathBox('Bloodline', NC.BLOOD_STAGES[st.blood.stage], '<b>' + b.n + '</b><br>' + b.boon + (st.blood.stage < 3 ? '<br>Stirs again as your realm rises.' : ''), st.blood.stage/3, 'gold'));
  } else out.push(pathBox('Bloodline', 'Unknown', 'Most people carry nothing in their blood. Some carry something and never learn it.', null, 'locked'));
  return out.join('');
};
const ord2 = n => NC.ORD[(n-1) % 9] || 'next';
UI.p_self = function(st){
  const A = [['Strength','str'],['Speed','spd'],['Endurance','end'],['Constitution','con'],['Perception','per'],['Resilience','res'],['Comprehension','comp'],['Control','ctl']];
  const L = NC.latentOf(st), F = NC.flawOf(st);
  return '<div class="ps"><h4>Attributes</h4>' + A.map(([n,k]) => '<div class="attr"><span class="an">' + n + '</span><span class="ab"><i style="width:' + Math.min(100, st.attrs[k]*4) + '%"></i></span><span class="av">' + st.attrs[k] + '</span></div>').join('') +
    '<div class="attr"><span class="an">Combat experience</span><span class="ab"><i style="width:' + Math.min(100, st.combatExp*4) + '%"></i></span><span class="av">' + st.combatExp + '</span></div></div>' +
    '<div class="ps"><h4>Nature</h4>' +
      '<div class="row' + (st.known.latent ? '' : ' unk') + '"><span>Latent gift</span><b>' + (st.known.latent ? (L.name || 'none') : 'unknown') + '</b></div>' +
      '<div class="row' + (st.known.flaw ? '' : ' unk') + '"><span>Flaw</span><b>' + (st.known.flaw ? (F.name || 'none') : 'unknown') + '</b></div>' +
      '<div class="row' + (st.talentKnown ? '' : ' unk') + '"><span>Talent</span><b>' + NC.talentLabel(st) + '</b></div>' +
      '<div class="row unk"><span>Fortune</span><b>unknown</b></div></div>' +
    '<div class="ps"><h4>Condition</h4>' +
      '<div class="row"><span>Injury</span><b' + (st.injury >= 4 ? ' class="hostile"' : '') + '>' + (st.injury === 0 ? 'none' : st.injury < 3 ? 'minor' : st.injury < 6 ? 'serious' : 'grave') + '</b></div>' +
      '<div class="row"><span>Years ahead</span><b>' + NC.lifespanWords(st) + '</b></div>' +
      '<div class="row"><span>Reputation</span><b>' + (st.rep >= 12 ? 'renowned' : st.rep >= 6 ? 'known' : st.rep > 0 ? 'slight' : st.rep < 0 ? 'poor' : 'none') + '</b></div>' +
      '<div class="row"><span>Family standing</span><b>' + st.standing + '</b></div></div>' +
    '<div class="ps"><h4>Belongings</h4>' +
      '<div class="row"><span>Silver coins</span><b>' + st.silver + '</b></div>' +
      '<div class="row"><span>Qi-gathering pills</span><b>' + st.items.qi_pill + '</b></div>' +
      '<div class="row"><span>Breakthrough pills</span><b>' + st.items.break_pill + '</b></div>' +
      '<div class="row"><span>Bone-mending salves</span><b>' + st.items.mend_salve + '</b></div>' +
      (st.items.beast_core ? '<div class="row"><span>Beast materials</span><b>' + st.items.beast_core + ' silver</b></div>' : '') +
      (st.flags.tokenHeld ? '<div class="row"><span>A stranger\'s jade token</span><b>for Snow Village</b></div>' : '') + '</div>';
};
UI.p_people = function(st){
  const card = (p, rel) => {
    const real = p.mortal ? 'mortal' : NC.realmName(p.realm, p.layer);
    const mood = !p.alive ? '<span style="color:var(--ink3)">dead</span>' : p.hostility >= 40 ? '<span class="hostile">hostile</span>' : p.bond >= 60 ? '<span class="warm">close</span>' : p.bond >= 25 ? 'friendly' : 'distant';
    return '<div class="person"><div class="pn2"><span>' + esc(p.name) + '</span><span class="pr">' + mood + '</span></div><div class="pr">' + esc(rel || p.tag || '') + ' · ' + real + ' · age ' + p.age + '</div>' + (p.memory[0] ? '<div class="pm">Remembers: ' + esc(p.memory[0]) + '</div>' : '') + '</div>';
  };
  return '<div class="ps"><h4>Family</h4>' + (st.family.map(f => card(f, f.rel)).join('') || '<div class="rumor">No one.</div>') + '</div>' +
    '<div class="ps"><h4>Others</h4>' + (st.people.slice().reverse().slice(0,14).map(p => card(p)).join('') || '<div class="rumor">Nobody knows you yet.</div>') + '</div>';
};
UI.p_world = function(st){
  return '<div class="ps"><h4>The world moves</h4>' + (st.rumors.slice(0,10).map(r => '<div class="rumor"><small>' + r.when + '</small>' + r.t + '</div>').join('') || '<div class="rumor">You have heard nothing yet.</div>') + '</div>' +
    '<div class="ps"><h4>Your life so far</h4>' + st.journal.slice().reverse().map(j => '<div class="rumor"><small>age ' + j.age + '</small>' + j.t + '</div>').join('') + '</div>';
};

/* ---------------- epitaph ---------------- */
UI.copyEpitaph = function(st){
  const text = st.name + ' — ' + st.bgName + ', ' + NC.qualOf(st).name + ' ' + NC.spiritOf(st).n + '. ' + st.cause + ' Deeds: ' + (st.deeds.map(d => NC.DEEDS[d]).join('; ') || 'none') + '. (Project Nine Clouds)';
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => UI.toast('Epitaph copied'), () => UI.toast('Copy is not allowed here'));
};

/* ---------------- wiring ---------------- */
document.querySelectorAll('#tabbar button').forEach(b => b.onclick = () => UI.tab(b.dataset.t));
document.querySelectorAll('#ptabs button').forEach(b => b.onclick = () => { UI.ptab = b.dataset.p; document.querySelectorAll('#ptabs button').forEach(x => x.classList.toggle('on', x === b)); UI.panel(); });
$('hud-menu').onclick = () => $('sheet').hidden = false;
$('sh-resume').onclick = () => $('sheet').hidden = true;
$('sh-menu').onclick = () => { $('sheet').hidden = true; UI.toMenu(); };
$('sh-record').onclick = () => { $('sheet').hidden = true; UI.page('record'); };
$('sh-abandon').onclick = () => {
  if(!UI._confirmAb){ UI._confirmAb = true; UI.toast('Tap again to abandon this life'); setTimeout(() => UI._confirmAb = false, 2500); return; }
  const st = NC.cur; NC.kill(st, 'You walked away from this life at ' + st.age + '.'); $('sheet').hidden = true; NC.go('death');
};
$('sheet').onclick = e => { if(e.target.id === 'sheet') $('sheet').hidden = true; };

document.addEventListener('keydown', e => {
  if(UI.screen === 'menu'){
    const items = Array.from(document.querySelectorAll('#menu .mi:not([disabled])'));
    let i = items.findIndex(x => x.classList.contains('sel'));
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){
      e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items.forEach(x => x.classList.remove('sel')); items[i].classList.add('sel');
    }
    if(e.key === 'Enter' && items[i]) items[i].click();
    return;
  }
  if(UI.screen === 'intro' && (e.key === 'Enter' || e.key === ' ')) $('s-intro').click();
  if(UI.screen !== 'game' || !$('sheet').hidden) return;
  if(e.key === 'Escape'){ $('sheet').hidden = false; return; }
  const n = parseInt(e.key, 10);
  if(n >= 1 && n <= 9){
    const sel = $('choices').querySelectorAll('.tile, .mv, .ch:not(.back)');
    const b = sel[n-1]; if(b && !b.disabled) b.click();
  }
});

UI.intro();
