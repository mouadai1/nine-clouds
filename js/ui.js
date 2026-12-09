/* =====================================================================
   Nine Clouds World — ui.js
   Screens, transitions, the prologue, the menu, scene rendering,
   combat UI and the Path / Self / People / World panels.
   ===================================================================== */
'use strict';
window.NC = window.NC || {};
const $ = id => document.getElementById(id);
const UI = NC.ui = {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------------- screens & transitions ---------------- */
const SCREENS = ['splash','intro','menu','page','bg','game'];
UI.screen = 'splash';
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

/* ---------------- splash: logo, loading, credits ---------------- */
UI.splash = function(){
  const g = document.querySelector('.sp-clouds');
  // nine cloud curls around the ring
  for(let i = 0; i < 9; i++){
    const a = (i / 9) * Math.PI * 2 - Math.PI/2, r = 92, x = 120 + Math.cos(a)*r, y = 120 + Math.sin(a)*r;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M' + (x-9) + ' ' + (y+2) + ' q4 -9 9 -4 q5 -7 10 0 q6 -1 4 6');
    p.setAttribute('transform', 'rotate(' + (i*40) + ' ' + x + ' ' + y + ')');
    p.style.animationDelay = (0.5 + i*0.12) + 's';
    g.appendChild(p);
  }
  const msgs = ['Gathering Qi…', 'Carving the measuring stone…', 'Waking the sects of Xue Yue…', 'Counting the clans of Yangzhou…', 'Writing the names of the dead…', 'The stone is ready.'];
  const fill = $('sp-fill'), msg = $('sp-msg'), enter = $('sp-enter');
  let p = 0, k = 0, ready = false;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = () => {
    p = Math.min(100, p + (reduce ? 34 : 3 + Math.random()*5));
    fill.style.width = p + '%';
    const want = Math.min(msgs.length - 1, Math.floor(p / (100 / (msgs.length - 1))));
    if(want !== k){ k = want; msg.textContent = msgs[k]; }
    if(p < 100) UI._st = setTimeout(tick, reduce ? 120 : 90);
    else { ready = true; msg.textContent = msgs[msgs.length-1]; enter.hidden = false; enter.focus({preventScroll:true}); }
  };
  UI._st = setTimeout(tick, reduce ? 50 : 900);
  const go = () => {
    if(!ready){ p = 99; return; } // a tap hurries the loading
    clearTimeout(UI._st);
    if(NC.store.get('nc-intro-seen')) UI.toMenu();
    else UI.to('intro', UI.intro);
  };
  $('s-splash').onclick = go;
  enter.onclick = e => { e.stopPropagation(); ready = true; go(); };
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
  items.push({t:'Save & Load', s:'Download, upload or copy a life', fn:()=>UI.page('record')});
  items.push({t:'About', s:'Canon & sources', fn:()=>UI.page('about')});
  items.push({t:'Credits', s:'', fn:()=>UI.page('credits')});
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
      <h3>Your birth</h3>
      <p>You choose where you are born and into which family — a commoner house, or a minor member of a canon clan, main line or side branch. Then the dice roll everything else: your spirit, its quality, your talent, a possible physique, the strength of your blood, sometimes even who your parents really are. Your choices tilt the dice; they decide nothing. The omen of your birth is read from what the dice produced.</p>
      <h3>The paths</h3>
      <div class="box"><b>Realm</b> — Qi → Ling Qi → Xuan Qi → Tian Qi, nine layers each. Realm walls are rare to cross, and every failure scars your foundation.</div>
      <div class="box"><b>Manuals</b> — each is its own thing: forms you unlock as you master it, a unique power, a grade from Yellow to Profound. A manual that does not suit your spirit gives under a quarter of its power. Master one and its successor syncs. Outgrow one and you need a higher manual. You get them by birth, by choice, by finding them, or by being taught.</div>
      <div class="box"><b>Dao</b> — everything has a force. Your manuals, your spirit and what you live through open roads into it; your talent limits how many you can hold. Each grows Glimpse → Grasp → Borrowed, then Martial Intent, levels 1–9.</div>
      <div class="box"><b>Talent & physique</b> — hidden at birth. A measurer reads your talent; a physique shows itself only when something forces it.</div>
      <div class="box"><b>Spirit</b> — released in the Qi layers, it truly awakens at the Ling Qi layer. Blood spirits pass down through clans and can thin or deepen. Some people carry two.</div>
      <div class="box"><b>Sect</b> — Yun Hai opens its gate each spring to ages 14–21: outer → inner → elite → core, the Star Pavilion, the ranking, and the Life or Death Arena.</div>
      <h3>Fighting</h3>
      <p>Each round your opponent shows a stance. <b>Pressing in</b>: guard to catch and counter it. <b>Gathering Qi</b>: strike now to break it, or eat the release next round. <b>Guarding</b>: a heavy blow into it gets punished. Your Perception decides how often the stance you see is the true one. A large gap in cultivation cannot be out-played.</p>
      <h3>Death</h3>
      <p>Death is permanent. Your lifespan is the real clock — only a higher realm extends it. When a life ends, it goes into the Book of Lives with its secrets revealed.</p>`;
    if(kind === 'about') pb.innerHTML = `
      <div class="kicker">About</div><h2 class="page-h">Canon, interpretation, mechanics</h2>
      <p>A non-commercial fan work set in the world of <i>Peerless Martial God</i> by Jing Wu Hen. All prose in the game is original.</p>
      <div class="box"><b>Canon</b> (chapters 1–99 and the Peerless Martial God fan wiki): blood spirits of the Duan, Yue and Na Lan; physiques including Fire, Phoenix, Celestial, Celestial Dragon, Brutal Dragon and the King bodies; Martial Intent levels 1–9 and the common / uncommon / rare energies; technique tiers Yellow → Profound with the 25% rule for unsuited techniques; the Star Pavilion; Ling Qi lifespan 150 and Xuan Qi 200; the Qi → Ling Qi → Xuan Qi → Sky Qi ladder; martial spirits of weapon, nature and beast kinds; forces including sword force, borrowing the elements' force, and unity force; ordinary and Ling-level ferocious beasts; silver coins; Xue Yue Country, Yangzhou City, the Imperial City, Duan Ren City, Black Wind Mountain, Snow Village, Xue Ying, Nine Frost; the Lin, Na Lan, Gu, Qiu, Wen and Duan clans; the Yun Hai, Hao Yue, Qing Yi and Mo Shou sects; Yun Hai's outer sect, inner court, core disciples, ranking and Life or Death Arena; clans' annual meetings; the Holy Courtyard and the Celestial Academy.</div>
      <div class="box"><b>Voice, checks and traits</b>: some choices speak in a voice — proud, humble, warm or cold — and who you become decides which words are open to you later. Choices that test you show the attribute, the difficulty and your odds. Live a certain way long enough and you earn a legendary trait. Three people — a rival, a mentor and a healer — have stories that run beside yours and remember what you did. Pick Story, Mortal or Heaven-Defying difficulty when you choose your family.</div>
      <div class="box"><b>Bonds and consequence</b>: friends warn you of plots, fight beside you, ask for help, and can buy you out of slavery; acquaintances with little loyalty can sell you out. Bitter rivals become enemies, and enemies go after your family. End feuds with silver, stones, a powerful mediator or a champion's duel (People → Feuds). Renown brings challengers, banquets, marriage offers and disciples; infamy brings the righteous and closed doors; good deeds come back to you. Clear your name, found a house, become an elder, travel beyond Xue Yue, and at death continue as your heir.</div>
      <div class="box"><b>Age and the power structure</b>: the world opens in circles (town, sects, Xue Yue, beyond). Higher realms are known by name; what they mean stays hidden until you witness one. The Power tab shows the map, who rules whom, your rank in each circle, and how you compare with your generation. Doors meant for the young (sect entrance at 21, the Academy at 24, the Death Game at 30, the ranking at 35) close for good.</div>
      <div class="box"><b>Chapters 99–500</b>: the Celestial Academy's three categories, the Holy Courtyard, the eight high officials, the Prisoner Arena and slave marks, purity stones and the Auction Square, Mo Yue at the Duan Ren Border and the Chi Xie troops, marquises with fiefs, the Death Game and the Great Competition, the Wan Shou, Hao Yue, Luo Xia sects and the Ice and Snow Mountain Village, Surplus Souls, New Body Reincarnation, crippled cultivation, poison, and the fall of Yun Hai.</div>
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
          <div class="lm" style="margin-top:6px">Hidden: ${esc(l.physique || 'ordinary body')}${l.blood ? ' · ' + esc(l.blood) : ''}${l.adopted ? ' · adopted' : ''} · ${esc(l.latent || 'no latent gift')} · ${esc(l.flaw || 'no flaw')} · talent ${l.potential}/20</div></div>`).join('');
    }
    if(kind === 'credits'){
      pb.innerHTML = `<div class="kicker">Credits</div><h2 class="page-h">Nine Clouds World</h2>
        <p class="lede">A text cultivation RPG set in Xue Yue Country.</p>
        <div class="box"><b>Game design and direction</b><br>Mouad EL QITANI</div>
        <div class="box"><b>Source world</b><br><i>Peerless Martial God</i> (Jue Shi Wu Shen) by Jing Wu Hen. Canon here is drawn from chapters 1–500 and the fan wiki, and labelled CANON, INTERP or MECH wherever it appears.</div>
        <div class="box"><b>Built with</b><br>Claude, by Anthropic — writing, systems and code. Plain HTML, CSS and JavaScript; no trackers; your lives stay in your browser.</div>
        <div class="box"><b>Fonts</b><br>Cormorant Garamond and EB Garamond.</div>
        <div class="box"><b>Sound</b><br>Every sound is synthesised live in your browser on a pentatonic scale: the gong, the chimes, the guzheng-like music and the bell. No recordings.</div>
        <p style="color:var(--ink3);font-size:13px">An unofficial, non-commercial fan work. Not affiliated with the author, translators or publishers. All rights to <i>Peerless Martial God</i> remain with their owners.</p>`;
    }
    if(kind === 'record'){
      const save = NC.loadGame();
      pb.innerHTML = `<div class="kicker">Save &amp; load</div><h2 class="page-h">Carry a life elsewhere</h2>
        <p class="lede">Your life is kept in this browser. Download it as a file to back it up or move it to another device, then load that file there.</p>
        <h3>Save file</h3>
        <div class="save-row">
          <button class="btn prime" id="file-down"${save ? '' : ' disabled'}>Download save file</button>
          <button class="btn" id="file-up">Load a save file</button>
          <input type="file" id="file-in" accept=".json,.txt,application/json,text/plain" hidden>
        </div>
        <p style="color:var(--ink3);font-size:13px;margin-top:0">${save ? 'Saves <b>' + esc(save.st.name) + '</b>, age ' + save.st.age + ', and your Book of Lives.' : 'No life in progress — you can still load one.'}</p>
        <h3>Save code</h3>
        <p style="color:var(--ink3);font-size:13px;margin-top:0">If downloads are blocked where you are playing, copy this code instead and paste it on the other device.</p>
        ${save ? '<textarea id="code-out" readonly>' + NC.exportCode(save.st, save.st.scene) + '</textarea><button class="btn" id="code-copy">Copy code</button>' : '<p>No life in progress.</p>'}
        <h3>Load from a code</h3>
        <textarea id="code-in" placeholder="Paste a code beginning NC3:"></textarea><button class="btn prime" id="code-load">Load this life</button>`;
      if(save) $('code-copy').onclick = () => { const t = $('code-out'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => UI.toast('Copied'), () => UI.toast('Select the text and copy it')); };
      if(save) $('file-down').onclick = () => UI.downloadSave(save);
      $('file-up').onclick = () => $('file-in').click();
      $('file-in').onchange = e => { const f = e.target.files && e.target.files[0]; if(f) UI.uploadSave(f); e.target.value = ''; };
      $('code-load').onclick = () => { const o = NC.importCode($('code-in').value); if(!o) return UI.toast('That code is not valid'); NC.saveGame(o.st, o.st.scene); UI.resume(o); };
    }
  });
};

/* ---------------- background selection ---------------- */
UI.toBg = function(carry){ UI.cr = {step:1, birth:null, fam:null, line:'main', carry: carry || null, diff:(UI.cr && UI.cr.diff) || 'mortal'}; UI.to('bg', UI.drawCreator); };
UI.drawCreator = function(){
  const cr = UI.cr, list = $('bg-list'); list.innerHTML = '';
  const steps = '<div class="steps"><i class="on"></i><i class="' + (cr.step >= 2 ? 'on' : '') + '"></i></div>';
  $('bg-back').onclick = () => { if(cr.step === 2){ cr.step = 1; cr.fam = null; UI.drawCreator(); } else UI.toMenu(); };
  $('bg-back').textContent = cr.step === 2 ? '‹ Birthplace' : '‹ Menu';
  if(cr.step === 1){
    $('cr-kicker').innerHTML = steps + 'A new life · where';
    $('cr-title').textContent = cr.carry ? (cr.carry.how === 'heir' ? 'Where does your heir grow up?' : 'Where is your soul reborn?') : 'Where are you born?';
    $('cr-lede').textContent = 'Where you are born changes which spirits and families are possible. It shifts the odds; it decides nothing.';
    NC.BIRTHPLACES.forEach(b => {
      const el = document.createElement('button'); el.className = 'bg-card' + (cr.birth === b.id ? ' sel' : '');
      el.innerHTML = '<h3>' + b.name + '</h3><p>' + b.desc + '</p><div class="tags"><span class="tag good">' + b.note + '</span></div>';
      el.onclick = () => { cr.birth = b.id; list.querySelectorAll('.bg-card').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); $('bg-go').disabled = false; };
      list.appendChild(el);
    });
    $('bg-go').textContent = 'Next'; $('bg-go').disabled = !cr.birth;
    $('bg-go').onclick = () => { if(!cr.birth) return; cr.step = 2; UI.drawCreator(); window.scrollTo(0,0); };
    $('bg-random').onclick = () => { cr.birth = NC.BIRTHPLACES[Math.floor(Math.random()*NC.BIRTHPLACES.length)].id; const opts = NC.optionsFor(cr.birth); cr.fam = opts[Math.floor(Math.random()*opts.length)].id; cr.line = Math.random() < 0.5 ? 'main' : 'branch'; UI.begin(); };
    return;
  }
  const bp = NC.BIRTHPLACES.find(b => b.id === cr.birth);
  $('cr-kicker').innerHTML = steps + 'A new life · ' + bp.name;
  $('cr-title').textContent = 'Into which family?';
  $('cr-lede').textContent = 'Choose your circumstances. Your spirit, talent, physique and blood are rolled after this — your family only tilts the dice. Even who your parents really are is left to luck.';
  NC.optionsFor(cr.birth).forEach(f => {
    const el = document.createElement('button'); el.className = 'bg-card' + (cr.fam === f.id ? ' sel' : '');
    el.innerHTML = '<h3>' + f.name + (f.canon ? '<span class="canon-mark">canon clan</span>' : '') + '</h3><p>' + f.desc + '</p><div class="tags">' + f.tags.map(t => '<span class="tag ' + t[1] + '">' + t[0] + '</span>').join('') + '</div>' +
      (f.clan ? '<div class="line-pick"><span data-l="main" class="' + (cr.line==='main'?'on':'') + '">Main line<small>More blood, more expectation</small></span><span data-l="branch" class="' + (cr.line==='branch'?'on':'') + '">Side branch<small>Thinner blood, less scrutiny</small></span></div>' : '');
    el.onclick = e => {
      const l = e.target.closest('[data-l]'); if(l){ cr.line = l.dataset.l; el.querySelectorAll('[data-l]').forEach(x => x.classList.toggle('on', x === l)); }
      cr.fam = f.id; list.querySelectorAll('.bg-card').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); $('bg-go').disabled = false;
    };
    list.appendChild(el);
  });
  if(NC.DIFFS){
    cr.diff = cr.diff || 'mortal';
    const dv = document.createElement('div'); dv.className = 'diff-pick';
    dv.innerHTML = '<div class="dp-h">Difficulty</div>' + NC.DIFFS.map(d => '<button data-d="' + d.id + '" class="' + (cr.diff === d.id ? 'on' : '') + '"><b>' + d.n + '</b><small>' + d.d + '</small></button>').join('');
    dv.querySelectorAll('button').forEach(b => b.onclick = () => { cr.diff = b.dataset.d; dv.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
    list.appendChild(dv);
  }
  $('bg-go').textContent = 'Roll the dice'; $('bg-go').disabled = !cr.fam;
  $('bg-go').onclick = () => cr.fam && UI.begin();
  $('bg-random').onclick = () => { const opts = NC.optionsFor(cr.birth); cr.fam = opts[Math.floor(Math.random()*opts.length)].id; cr.line = Math.random() < 0.5 ? 'main' : 'branch'; UI.begin(); };
};
UI.begin = function(){
  const cr = UI.cr;
  const st = NC.newLife({birth:cr.birth, fam:cr.fam, line:cr.line});
  if(cr.carry && cr.carry.how === 'heir' && NC.applyHeir) NC.applyHeir(st, cr.carry);
  else if(cr.carry && NC.applyCarry){ NC.applyCarry(st, cr.carry); if(cr.carry.how === 'demonic'){ /* the price of the demonic road */ st.hidden.luck = Math.max(1, st.hidden.luck - 4); } }
  st.diff = cr.diff || 'mortal'; if(st.diff === 'story') st.items.life_jade = (st.items.life_jade||0) + 1;
  st.temper = st.temper || {pride:0, warmth:0}; st.visited = [st.birth];
  st.scene = {id:'birth', data:{}};
  UI.to('game', () => { UI.tab('story'); NC.go('birth'); });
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
    if(b[0] === 'tell') return '<p class="tell">' + b[1] + '</p>';
    if(b[0] === 'chap') return '<div class="chap"><div class="chap-n">Chapter ' + b[1] + '</div><div class="chap-t">' + b[2] + '</div></div>';
    if(b[0] === 'chron') return '<div class="chron">' + b[1].map(x => '<div><small>age ' + x[0] + '</small>' + x[1] + '</div>').join('') + '</div>';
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
      const locked = c.need && NC.needMet && !NC.needMet(NC.cur, c.need);
      if(locked) b.disabled = true;
      const badges = (c.voice ? '<span class="vb v-' + c.voice + '">' + c.voice + '</span>' : '') +
        (c.check && NC.checkOdds ? '<span class="cb">' + NC.ATTR_N[c.check.a] + ' ' + c.check.dc + ' · ' + Math.round(NC.checkOdds(NC.cur, c.check.a, c.check.dc)*100) + '%</span>' : '') +
        (c.need ? '<span class="cb' + (locked ? ' lk' : '') + '">' + (locked ? 'Needs ' : '') + NC.needText(c.need) + '</span>' : '');
      b.innerHTML = '<span class="n">' + num + '</span><span class="ct">' + c.t + (badges ? '<span class="badges">' + badges + '</span>' : '') + (c.hint ? '<span class="ch-h">' + c.hint + '</span>' : '') + '</span>' + (c.cost ? '<span class="cost">' + c.cost + '</span>' : '');
      b.onclick = () => UI.choose(() => { if(c.voice && NC.voice) NC.voice(NC.cur, c.voice); c.fn(); });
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
  const els = Array.from($('scene').querySelectorAll('p, .sys, .rv, .beat, .chap, .chron'));
  const cv = $('choices');
  els.forEach(e => e.classList.add('pend')); cv.classList.add('pend');
  let i = 0; const gap = kind === 'ceremony' ? 1250 : kind === 'chapter' ? 1400 : kind === 'epilogue' ? 1000 : 850;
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
  const S = st.status || {};
  const flags = [S.poison ? 'Poisoned' : null, S.crippled ? 'Crippled' : null, S.slave ? 'Slave' : null, S.wanted ? 'Wanted' : null].filter(Boolean);
  if(flags.length){ r.textContent = flags[0]; r.className = 'hud-realm dead'; }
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
  const sp = NC.shownSpirit(st), q = st.spirit.shownAs ? NC.QUALITIES[1] : NC.qualOf(st);
  const out = ['<div class="ps"><div class="who">' + esc(st.name) + '</div><div class="who-s">' + st.famName + ' · age ' + st.age + ' · years ahead: ' + NC.lifespanWords(st) + '</div></div>'];
  const box = (name, val, desc, prog, extra) => '<div class="path ' + (extra||'') + '"><div class="ph"><span class="pn">' + name + '</span><span class="pv">' + val + '</span></div>' + (desc ? '<div class="pd">' + desc + '</div>' : '') + (prog !== null && prog !== undefined ? bar(prog) : '') + '</div>';
  // realm
  out.push(box('Realm', st.realm ? NC.stRealm(st) : 'Unawakened',
    st.realm ? (st.prog >= NC.need(st) ? 'At a bottleneck — break through.' : NC.isWall(st) ? 'The wall of the ' + NC.REALMS[Math.min(st.realm+1, NC.REALMS.length-1)].n + ' lies ahead.' : 'Toward the ' + ord2(st.layer+1) + ' layer.') + (st.scar[st.realm] ? ' Foundation scarred ×' + st.scar[st.realm] + '.' : '') : 'The stone comes first.',
    st.realm ? st.prog/NC.need(st) : 0));
  // dao
  const ids = Object.keys(st.energies).filter(id => st.energies[id].pts > 0);
  out.push('<div class="path"><div class="ph"><span class="pn">Dao</span><span class="pv">' + ids.length + ' / ' + NC.energyCapacity(st) + '</span></div>' +
    (ids.length ? ids.map(id => { const e = st.energies[id]; return '<div class="erow"><b>' + NC.ENERGIES[id].n + '</b><small>' + NC.energyLabel(e) + (id === st.focus ? ' · focus' : '') + '</small>' + bar(NC.energyProgress(e)) + '</div>'; }).join('')
      : '<div class="pd">No energies yet. Your manuals, your spirit and what you live through open roads into the Dao.</div>') +
    '<div class="pd" style="margin-top:8px;font-size:13px;color:var(--ink3)">The road: Glimpse → Grasp → Borrowed force → Martial Intent 1–9 → <i>beyond Xue Yue: Abstruse, Cosmic, Dao, Celestial Dao.</i> Techniques shape the power; your Dao is your control of it.</div></div>');
  // talent & physique
  const Ph = NC.physOf(st);
  out.push(box('Talent', st.talentKnown ? '<span class="pill ' + NC.talentTier(st.hidden.potential).cls + '">' + NC.talentLabel(st) + '</span>' : 'Unmeasured',
    'Physique: <b>' + (st.physKnown ? Ph.n + '</b> — ' + Ph.d : 'unknown</b>') + '<br>' + (st.talentKnown ? 'You can hold up to ' + NC.energyCapacity(st) + ' energies.' : 'A sect examiner, a fair stone, or a paid measurer can read your talent. A physique shows itself only when something forces it.'),
    null, st.talentKnown || st.physKnown ? (Ph.tier === 'king' && st.physKnown ? 'gold' : '') : 'locked'));
  // spirit
  const stage = NC.SPIRIT_STAGES[NC.spiritStage(st)], ab = NC.SPIRIT_ABILITY[st.spirit.shownAs || st.spirit.id];
  let sd = '<span class="pill ' + q.cls + '">' + q.name + '</span><span class="pill">' + (sp.k === 'Blood' ? 'Blood spirit' : sp.k) + '</span>';
  if(st.spirit.blood && !st.spirit.shownAs) sd += '<span class="pill q-gold">Blood ' + NC.BLOOD_STRENGTH[st.blood.strength] + '</span>';
  sd += '<br>' + (stage.d || '') + '<br>Ability: <b>' + ab.n + '</b> — ' + NC.FX_DESC[ab.fx] + (NC.spiritAbilityReady(st) ? '' : ' <i>(at mastery 40, or on awakening)</i>');
  if(st.spirit2 && st.spirit2.known){ const S2 = NC.spirit2Of(st); sd += '<br><br>Twin spirit: <b>' + S2.n + '</b> — ' + NC.SPIRIT_ABILITY[S2.id].n; }
  sd += '<br>Mastery ' + Math.round(st.spiritMastery) + ' / 100';
  out.push(box('Spirit · ' + (st.spirit.released ? sp.n : 'not yet shown'), st.spirit.released ? stage.n : '—', st.spirit.released ? sd : 'The stone comes first.', st.spiritMastery/100, NC.spiritStage(st) >= 2 ? 'gold' : ''));
  // manuals
  const T = NC.techList(st);
  out.push('<div class="path"><div class="ph"><span class="pn">Manuals</span><span class="pv">' + T.length + '</span></div>' +
    (T.length ? T.map(x => '<div class="erow"><b>' + x.t.n + '</b><small>' + (NC.daoShape(st,x.id) < 1 ? '<span class="hostile">no Dao yet</span> · ' : NC.daoShape(st,x.id) > 1.05 ? '<span class="warm">Dao +' + Math.round((NC.daoShape(st,x.id)-1)*100) + '%</span> · ' : '') + NC.gradeName(x.t.g) + ' · ' + x.t.formName + ' ' + NC.formsReached(st,x.id) + '/' + x.t.forms + ' · ' + NC.masteryOf(x.prof) + (NC.compat(st,x.id) < 1 ? ' · <span class="hostile">unsuited 25%</span>' : '') + (st.synced && st.synced[x.id] ? ' · <span class="warm">synced</span>' : '') + (x.t.cap && st.realm > x.t.cap ? ' · <span class="hostile">outgrown</span>' : '') + '</small>' + bar(x.prof/100) + '<div class="pd" style="flex-basis:100%;font-size:13px;margin-top:3px">' + (NC.TECH_FX[x.t.fx] || x.t.desc) + (x.t.energy ? ' <span style="color:var(--ink3)">Opens: ' + x.t.energy.map(en => NC.ENERGIES[en].n).join(', ') + '.</span>' : '') + (x.t.next && NC.TECHS[x.t.next] ? ' <span style="color:var(--ink3)">Leads to: ' + NC.TECHS[x.t.next].n + '.</span>' : '') + '</div></div>').join('')
      : '<div class="pd">None. Markets sell Yellow-tier manuals; sects keep better ones. A manual must suit your spirit.</div>') + '</div>');
  // sect
  if(st.sect){ const R = NC.SECT_RANKS[st.sect.rank], q2 = R.req;
    out.push(box('Sect · ' + (NC.SECTS[st.sect.id] || {n:'Yun Hai'}).n.replace(/ Sect$/,''), R.n, 'Contribution ' + st.sect.contrib + (st.sect.rankNo ? ' · ranked #' + st.sect.rankNo : ' · unranked') + (R.next ? '<br>Next: ' + NC.SECT_RANKS[R.next].n + ' — the ' + NC.realmName(q2.realm,q2.layer) + ', ' + q2.contrib + ' contribution' + (q2.rank ? ', top-' + q2.rank + ' ranking' : '') + '.' : ''), R.next ? Math.min(1, st.sect.contrib/q2.contrib) : 1, st.sect.rank === 'core' ? 'gold' : ''));
  } else out.push(box('Sect', 'Unaffiliated', 'The Yun Hai gate opens each spring, to ages 14–21.' + (st.age > 21 ? ' You are past that age.' : ''), null, 'locked'));
  // origins
  const O = NC.omenOf(st);
  out.push(box('Origins', st.adopted && st.adopted.known ? 'Adopted' : NC.bpOf(st).name, NC.famOf(st).name + (st.line ? ' · ' + st.line + (st.line==='main'?' line':'') : '') + '<br>Born under: ' + O.name + (st.flags.disowned ? '<br><span class="hostile">Expelled from the imperial clan</span>' : ''), null, ''));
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
      '<div class="row' + (st.physKnown ? '' : ' unk') + '"><span>Physique</span><b>' + (st.physKnown ? (NC.physOf(st).n || 'ordinary') : 'unknown') + '</b></div>' +
      '<div class="row unk"><span>Fortune</span><b>unknown</b></div></div>' +
    ((st.traits||[]).length ? '<div class="ps"><h4>Traits</h4>' + st.traits.map(id => { const T = NC.TRAITS[id]; return '<div class="rumor"><small>' + Object.keys(T.bonus).map(a => NC.ATTR_N[a] + ' +' + T.bonus[a]).join(' · ') + '</small><b>' + T.n + '</b> — ' + T.d + '</div>'; }).join('') + '</div>' : '') +
    (NC.ARC_INFO && st.arcs ? '<div class="ps"><h4>Threads</h4>' + Object.keys(NC.ARC_INFO).filter(k => st.arcs[k] && st.arcs[k].stage > 0).map(k => { const I = NC.ARC_INFO[k], A = st.arcs[k], n = A.id ? NC.person(st, A.id) : null;
      return '<div class="rumor"><small>' + I.n + ' · ' + Math.min(A.stage, I.steps.length) + ' / ' + I.steps.length + (n && !n.alive ? ' · dead' : '') + '</small><b>' + (n ? esc(n.name) : I.who) + '</b> — ' + I.steps.slice(0, A.stage).join(' → ') + (A.stage < I.steps.length && (!n || n.alive) ? ' → …' : '') + '</div>'; }).join('') + '</div>' : '') +
    '<div class="ps"><h4>Who you have become</h4>' +
      (st.ambition && NC.AMBITIONS ? '<div class="row"><span>What you swore</span><b>' + NC.AMBITIONS[st.ambition].n + (NC.ambitionLine(st).ok ? ' · done' : '') + '</b></div>' : '') +
      (NC.voiceWords ? '<div class="row"><span>Your voice</span><b>' + NC.voiceWords(st) + '</b></div>' : '') +
      '<div class="row"><span>Difficulty</span><b>' + ((NC.DIFFS||[]).find(d => d.id === (st.diff||'mortal')) || {n:'Mortal'}).n + '</b></div>' +
      (NC.title(st) ? '<div class="row"><span>Known as</span><b>' + NC.title(st) + '</b></div>' : '') +
      '<div class="row"><span>Alignment</span><b>' + NC.KARMA_WORDS(st.karma) + '</b></div>' +
      '<div class="row"><span>Renown</span><b>' + st.rep + '</b></div>' +
      '<div class="row"><span>Infamy</span><b' + (st.infamy >= 8 ? ' class="hostile"' : '') + '>' + st.infamy + (st.status.wanted ? ' · wanted' : '') + '</b></div>' +
      '<div class="row"><span>Lives taken · crippled · spared</span><b>' + st.kills + ' · ' + st.cripples + ' · ' + st.spared + '</b></div>' +
      '<div class="row"><span>Soul</span><b>' + NC.soulWords(st.soul) + '</b></div>' +
      (st.reinc && st.reinc.count ? '<div class="row"><span>Past lives</span><b>' + st.reinc.count + ' (last: ' + esc(st.reinc.prev) + ')</b></div>' : '') + '</div>' +
    '<div class="ps"><h4>Condition</h4>' +
      (st.status.poison ? '<div class="row"><span>Poison</span><b class="hostile">' + st.status.poison.months + ' months left</b></div>' : '') +
      (st.status.crippled ? '<div class="row"><span>Dantian</span><b class="hostile">shattered</b></div>' : '') +
      (st.status.slave ? '<div class="row"><span>Slave mark</span><b class="hostile">' + st.status.slave.wins + '/5 wins</b></div>' : '') +
      '<div class="row"><span>Injury</span><b' + (st.injury >= 4 ? ' class="hostile"' : '') + '>' + (st.injury === 0 ? 'none' : st.injury < 3 ? 'minor' : st.injury < 6 ? 'serious' : 'grave') + '</b></div>' +
      '<div class="row"><span>Years ahead</span><b>' + NC.lifespanWords(st) + '</b></div>' +
      '<div class="row"><span>Reputation</span><b>' + (st.rep >= 12 ? 'renowned' : st.rep >= 6 ? 'known' : st.rep > 0 ? 'slight' : st.rep < 0 ? 'poor' : 'none') + '</b></div>' +
      '<div class="row"><span>Family standing</span><b>' + st.standing + '</b></div></div>' +
    '<div class="ps"><h4>Belongings</h4>' +
      '<div class="row"><span>Silver coins</span><b>' + st.silver + '</b></div>' +
      '<div class="row"><span>Purity stones</span><b>' + st.purity + '</b></div>' +
      (st.items.life_jade ? '<div class="row"><span>Life-preserving jade</span><b>' + st.items.life_jade + '</b></div>' : '') +
      (st.items.antidote ? '<div class="row"><span>Antidote pills</span><b>' + st.items.antidote + '</b></div>' : '') +
      (st.items.marrow_pill ? '<div class="row"><span>Marrow-reforging pills</span><b>' + st.items.marrow_pill + '</b></div>' : '') +
      (st.items.xuan_pill ? '<div class="row"><span>Xuan Qi layer pills</span><b>' + st.items.xuan_pill + '</b></div>' : '') +
      '<div class="row"><span>Qi-gathering pills</span><b>' + st.items.qi_pill + '</b></div>' +
      '<div class="row"><span>Breakthrough pills</span><b>' + st.items.break_pill + '</b></div>' +
      '<div class="row"><span>Bone-mending salves</span><b>' + st.items.mend_salve + '</b></div>' +
      ((st.items.comp_tablet||0) ? '<div class="row"><span>Comprehension tablets</span><b>' + st.items.comp_tablet + '</b></div>' : '') +
      (st.items.beast_core ? '<div class="row"><span>Beast materials</span><b>' + st.items.beast_core + ' silver</b></div>' : '') +
      (st.flags.tokenHeld ? '<div class="row"><span>A stranger\'s jade token</span><b>for Snow Village</b></div>' : '') + '</div>';
};
UI.p_people = function(st){
  const card = (p, rel) => {
    const real = p.mortal ? 'mortal' : NC.realmName(p.realm, p.layer);
    const mood = !p.alive ? '<span style="color:var(--ink3)">dead</span>' : p.hostility >= 40 ? '<span class="hostile">hostile</span>' : p.bond >= 60 ? '<span class="warm">close</span>' : p.bond >= 25 ? 'friendly' : 'distant';
    return '<div class="person"><div class="pn2"><span>' + esc(p.name) + '</span><span class="pr">' + mood + '</span></div><div class="pr">' + esc(rel || p.tag || '') + ' · ' + real + ' · age ' + p.age + '</div>' + (p.memory[0] ? '<div class="pm">Remembers: ' + esc(p.memory[0]) + '</div>' : '') + '</div>';
  };
  const en = (st.enemies||[]).filter(e => e.grudge > 0).sort((a,b) => b.grudge - a.grudge);
  return (en.length ? '<div class="ps"><h4>Those who want you dead</h4>' + en.map(e => '<div class="person"><div class="pn2"><span>' + esc(e.name) + '</span><span class="pr ' + (e.grudge >= 40 ? 'hostile' : '') + '">' + (e.grudge >= 80 ? 'blood feud' : e.grudge >= 40 ? 'hunting you' : 'resentful') + '</span></div><div class="pr">' + NC.realmName(e.realm, e.layer) + ' and above</div></div>').join('') + '</div>' : '') +
    '<div class="ps"><h4>Family</h4>' + (st.family.map(f => card(f, f.rel)).join('') || '<div class="rumor">No one.</div>') + '</div>' +
    '<div class="ps"><h4>Others</h4>' + (st.people.slice().reverse().slice(0,14).map(p => card(p)).join('') || '<div class="rumor">Nobody knows you yet.</div>') + '</div>';
};
UI.p_power = st => NC.powerPanel(st);
UI.p_world = function(st){
  const tr = Object.keys(st.clues||{});
  const chs = (st.chapters||[]), cdx = (st.codex||[]);
  return (chs.length && NC.CHAPTERS ? '<div class="ps"><h4>Chronicle</h4>' + chs.map((c, i) => { const C = NC.CHAPTERS.find(x => x.id === c.id); return C ? '<div class="rumor"><small>Chapter ' + (i+1) + ' · age ' + c.age + '</small><b>' + C.t + '</b></div>' : ''; }).join('') + '</div>' : '') +
    (cdx.length && NC.CODEX ? '<div class="ps"><h4>Codex</h4>' + cdx.map(id => NC.CODEX[id] ? '<details class="cdx"><summary>' + NC.CODEX[id].n + '</summary><p>' + NC.CODEX[id].long + '</p></details>' : '').join('') + '</div>' : '') +
    (tr.length ? '<div class="ps"><h4>Trails</h4>' + tr.map(id => '<div class="rumor"><small>' + (st.clues[id] >= 9 ? 'claimed' : 'open') + '</small><b>' + NC.TRAILS[id].n + '</b> — ' + NC.TRAILS[id].clue + '</div>').join('') + '</div>' : '') +
    '<div class="ps"><h4>The world moves</h4>' + (st.rumors.slice(0,10).map(r => '<div class="rumor"><small>' + r.when + '</small>' + r.t + '</div>').join('') || '<div class="rumor">You have heard nothing yet.</div>') + '</div>' +
    '<div class="ps"><h4>Your life so far</h4>' + st.journal.slice().reverse().map(j => '<div class="rumor"><small>age ' + j.age + '</small>' + (j.text || j.t || '') + '</div>').join('') + '</div>';
};

/* ---------------- save files ---------------- */
NC.saveFileFor = save => JSON.stringify({game:'project-nine-clouds', format:1, saved:new Date().toISOString(), name:save.st.name, age:save.st.age,
  realm: save.st.realm ? NC.realmName(save.st.realm, save.st.layer) : 'unawakened', code:NC.exportCode(save.st, save.st.scene), lives:NC.lives()}, null, 1);
NC.readSaveFile = function(text){
  text = String(text || '').trim();
  if(text.startsWith('NC3:')) return {o:NC.importCode(text), lives:null};
  try { const j = JSON.parse(text); if(j && j.code) return {o:NC.importCode(j.code), lives:Array.isArray(j.lives) ? j.lives : null}; } catch(e){}
  return {o:null, lives:null};
};
UI.downloadSave = function(save){
  const safe = String(save.st.name).normalize('NFKD').replace(/[^A-Za-z0-9 _-]/g,'').trim().replace(/\s+/g,'-') || 'life';
  const name = 'NineClouds-' + safe + '-age' + save.st.age + '-' + new Date().toISOString().slice(0,10) + '.json';
  try {
    const blob = new Blob([NC.saveFileFor(save)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    UI.toast('Save file downloaded');
  } catch(e){ UI.toast('Download blocked here — use the save code below'); }
};
UI.uploadSave = function(file){
  const r = new FileReader();
  r.onload = () => {
    const {o, lives} = NC.readSaveFile(r.result);
    if(!o) return UI.toast('That file is not a Nine Clouds save');
    if(lives){ const have = NC.lives(), keys = new Set(have.map(l => l.name + '|' + l.when + '|' + l.age)); lives.forEach(l => { if(!keys.has(l.name + '|' + l.when + '|' + l.age)) have.push(l); }); NC.store.set(NC.LIVES_KEY, JSON.stringify(have)); }
    NC.saveGame(o.st, o.st.scene); UI.toast('Loaded ' + o.st.name); UI.resume(o);
  };
  r.onerror = () => UI.toast('Could not read that file');
  r.readAsText(file);
};

/* ---------------- epitaph ---------------- */
UI.copyEpitaph = function(st){
  const text = st.name + ' — ' + st.famName + ', ' + NC.qualOf(st).name + ' ' + NC.spiritOf(st).n + '. ' + st.cause + ' Deeds: ' + (st.deeds.map(d => NC.DEEDS[d]).join('; ') || 'none') + '. (Nine Clouds World)';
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
  if(UI.screen === 'splash' && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); $('s-splash').click(); }
  if(UI.screen !== 'game' || !$('sheet').hidden) return;
  if(e.key === 'Escape'){ $('sheet').hidden = false; return; }
  const n = parseInt(e.key, 10);
  if(n >= 1 && n <= 9){
    const sel = $('choices').querySelectorAll('.tile, .mv, .ch:not(.back)');
    const b = sel[n-1]; if(b && !b.disabled) b.click();
  }
});

UI.splash();
