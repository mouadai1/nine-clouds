/* =====================================================================
   Nine Clouds World — fx.js
   Sound (synthesised live with Web Audio, no files), drifting Qi motes,
   and the small animations that make a choice feel like it landed:
   breakthrough bursts, hits that shake the screen, chimes for good
   fortune and a low bell for death. Sound starts only after you touch
   the screen, and both sound and music can be switched off.
   ===================================================================== */
'use strict';
(function(){
const $ = id => document.getElementById(id);
const store = {get:k => { try { return localStorage.getItem(k); } catch(e){ return null; } }, set:(k,v) => { try { localStorage.setItem(k, v); } catch(e){} }};
const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- sound ---------------- */
const S = NC.sfx = {ctx:null, master:null, musicGain:null, on: store.get('nc-sound') !== '0', music: store.get('nc-music') !== '0', musicTimer:null};
const PENTA = [0, 2, 4, 7, 9]; // gong, shang, jue, zhi, yu
const hz = (semi, base) => (base || 220) * Math.pow(2, semi/12);
S.init = function(){
  if(S.ctx) { if(S.ctx.state === 'suspended') S.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
  try {
    S.ctx = new AC();
    S.master = S.ctx.createGain(); S.master.gain.value = S.on ? 0.55 : 0; S.master.connect(S.ctx.destination);
    // a little hall
    const d = S.ctx.createDelay(); d.delayTime.value = 0.23; const fb = S.ctx.createGain(); fb.gain.value = 0.28; const wet = S.ctx.createGain(); wet.gain.value = 0.22;
    S.bus = S.ctx.createGain(); S.bus.connect(S.master); S.bus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(S.master);
    S.musicGain = S.ctx.createGain(); S.musicGain.gain.value = 0.0; S.musicGain.connect(S.bus);
    if(S.music) S.startMusic();
  } catch(e){ S.ctx = null; }
};
const tone = (f, t0, dur, type, vol, dest, attack) => {
  const c = S.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + (attack || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || S.bus); o.start(t0); o.stop(t0 + dur + 0.05); return o;
};
const noise = (t0, dur, vol, freq, q) => {
  const c = S.ctx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), data = buf.getChannelData(0);
  for(let i = 0; i < n; i++) data[i] = (Math.random()*2 - 1) * Math.pow(1 - i/n, 2);
  const src = c.createBufferSource(); src.buffer = buf; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = q || 0.8;
  const g = c.createGain(); g.gain.value = vol || 0.3; src.connect(f); f.connect(g); g.connect(S.bus); src.start(t0);
};
const pluck = (f, t0, vol) => { tone(f, t0, 1.6, 'triangle', vol || 0.12); tone(f*2, t0, 0.5, 'sine', (vol||0.12)*0.35); tone(f*3.01, t0, 0.22, 'sine', (vol||0.12)*0.15); };
S.play = function(name){
  if(!S.ctx || !S.on) return;
  const t = S.ctx.currentTime + 0.01;
  switch(name){
    case 'gong': tone(98, t, 4.2, 'sine', 0.35, null, 0.01); tone(147.5, t, 3.2, 'sine', 0.16); tone(233, t, 2.2, 'sine', 0.08); tone(311, t, 1.4, 'triangle', 0.05); noise(t, 0.25, 0.12, 300, 0.5); break;
    case 'tap': tone(hz(PENTA[Math.floor(Math.random()*5)] + 12, 330), t, 0.18, 'triangle', 0.05); break;
    case 'page': noise(t, 0.18, 0.05, 2400, 0.6); break;
    case 'boon': [0,2,4,7].forEach((s,i) => pluck(hz(PENTA[i % 5] + 12, 440), t + i*0.09, 0.07)); break;
    case 'warn': tone(73, t, 0.9, 'sine', 0.28); tone(110, t, 0.5, 'triangle', 0.06); break;
    case 'hit': noise(t, 0.16, 0.35, 900, 1.2); tone(90, t, 0.22, 'sine', 0.3); break;
    case 'strike': noise(t, 0.12, 0.22, 2600, 2); tone(520, t, 0.08, 'square', 0.03); break;
    case 'break': [0,4,7,12,16,19,24].forEach((s,i) => tone(hz(s, 262), t + i*0.07, 1.8, 'sine', 0.07)); tone(98, t + 0.5, 3.5, 'sine', 0.3); break;
    case 'reveal': tone(hz(0,196), t, 2.6, 'sine', 0.12, null, 0.6); tone(hz(7,196), t + 0.15, 2.4, 'sine', 0.08, null, 0.6); tone(hz(12,196), t + 0.3, 2.2, 'sine', 0.06, null, 0.6); break;
    case 'death': tone(65, t, 5, 'sine', 0.35, null, 0.02); tone(130.8, t, 3.6, 'sine', 0.1); tone(196.5, t + 0.02, 2.5, 'triangle', 0.04); break;
    case 'step': noise(t, 0.08, 0.05, 1200, 1); break;
  }
};
S.startMusic = function(){
  if(!S.ctx || S.musicTimer) return;
  S.musicGain.gain.cancelScheduledValues(S.ctx.currentTime); S.musicGain.gain.linearRampToValueAtTime(1, S.ctx.currentTime + 3);
  // a slow drone and a few guzheng-like plucks on the pentatonic scale
  const drone = () => { const t = S.ctx.currentTime; tone(55, t, 9, 'sine', 0.05, S.musicGain, 3); tone(82.4, t + 1, 8, 'sine', 0.03, S.musicGain, 3); };
  let bar = 0;
  const phrase = () => {
    if(!S.on || !S.music) return;
    const t = S.ctx.currentTime; if(bar % 2 === 0) drone();
    const n = 2 + Math.floor(Math.random()*4), root = [196, 220, 174.6][bar % 3];
    for(let i = 0; i < n; i++){ const deg = PENTA[Math.floor(Math.random()*5)] + (Math.random() < 0.3 ? 12 : 0); const at = t + 0.3 + i*(0.35 + Math.random()*0.5); tone(hz(deg, root), at, 2.4, 'triangle', 0.035, S.musicGain); tone(hz(deg, root)*2, at, 0.8, 'sine', 0.012, S.musicGain); }
    bar++;
  };
  phrase(); S.musicTimer = setInterval(phrase, 7000);
};
S.stopMusic = function(){ clearInterval(S.musicTimer); S.musicTimer = null; if(S.ctx) S.musicGain.gain.linearRampToValueAtTime(0, S.ctx.currentTime + 1); };
S.setOn = function(v){ S.on = v; store.set('nc-sound', v ? '1' : '0'); S.init(); if(S.master) S.master.gain.value = v ? 0.55 : 0; if(v && S.music) S.startMusic(); if(!v) S.stopMusic(); syncButtons(); };
S.setMusic = function(v){ S.music = v; store.set('nc-music', v ? '1' : '0'); S.init(); if(v && S.on) S.startMusic(); else S.stopMusic(); syncButtons(); };
const syncButtons = () => document.querySelectorAll('[data-sound]').forEach(b => { const k = b.dataset.sound; const on = k === 'music' ? S.music && S.on : S.on; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = (k === 'music' ? 'Music ' : 'Sound ') + (on ? 'on' : 'off'); });
// first touch anywhere unlocks audio (browsers require a gesture)
const unlock = () => { S.init(); document.removeEventListener('pointerdown', unlock); document.removeEventListener('keydown', unlock); };
document.addEventListener('pointerdown', unlock); document.addEventListener('keydown', unlock);

/* ---------------- Qi motes (background canvas) ---------------- */
const cv = document.createElement('canvas'); cv.id = 'qi-motes'; cv.setAttribute('aria-hidden','true'); document.body.prepend(cv);
const cx = cv.getContext('2d'); let W = 0, H = 0, motes = [];
const resize = () => { const r = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W*r; cv.height = H*r; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(r,0,0,r,0,0); };
resize(); addEventListener('resize', resize);
const spawn = () => ({x:Math.random()*W, y:H + 10 + Math.random()*H*0.3, r:0.6 + Math.random()*1.8, vy:0.12 + Math.random()*0.35, vx:(Math.random()-0.5)*0.15, ph:Math.random()*6.28, hue:Math.random() < 0.7 ? 'gold' : 'jade', a:0.2 + Math.random()*0.5});
for(let i = 0; i < 70; i++){ const m = spawn(); m.y = Math.random()*H; motes.push(m); }
let bursts = [];
const frame = () => {
  if(!reduce()){
    cx.clearRect(0,0,W,H);
    const scr = document.body.dataset.screen, dense = scr === 'game' ? 0.35 : 1;
    motes.forEach((m, i) => {
      m.y -= m.vy; m.x += m.vx + Math.sin(m.ph += 0.01) * 0.15;
      if(m.y < -10) motes[i] = spawn();
      if(i / motes.length > dense) return;
      const g = m.hue === 'gold' ? '208,170,82' : '120,170,150';
      cx.beginPath(); cx.fillStyle = 'rgba(' + g + ',' + (m.a * (0.6 + 0.4*Math.sin(m.ph*2))) + ')'; cx.arc(m.x, m.y, m.r, 0, 6.283); cx.fill();
    });
    bursts = bursts.filter(b => b.life > 0);
    bursts.forEach(b => { b.life--; b.parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy *= 0.97; p.vy += 0.02;
      cx.beginPath(); cx.fillStyle = 'rgba(' + b.rgb + ',' + Math.max(0, b.life/b.max) + ')'; cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); }); });
  } else cx.clearRect(0,0,W,H);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
NC.fx = {};
NC.fx.burst = function(x, y, rgb, n){
  if(reduce()) return;
  const parts = []; n = n || 60;
  for(let i = 0; i < n; i++){ const a = Math.random()*6.283, s = 1 + Math.random()*4.5; parts.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s - 1, r:0.8 + Math.random()*2.2}); }
  bursts.push({parts, life:90, max:90, rgb: rgb || '208,170,82'});
};
NC.fx.flash = function(cls){ const v = $('fx-flash'); if(!v || reduce()) return; v.className = ''; void v.offsetWidth; v.className = cls; };
NC.fx.shake = function(){ if(reduce()) return; const s = $('s-game'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); };
NC.fx.ring = function(){ if(reduce()) return; const r = document.createElement('div'); r.className = 'fx-ring'; document.body.appendChild(r); setTimeout(() => r.remove(), 1600); };
const fl = document.createElement('div'); fl.id = 'fx-flash'; document.body.appendChild(fl);

/* ---------------- hooks into the UI ---------------- */
const UI = NC.ui;
let lastTier = null, lastLife = null, lastFight = null;
const _render = UI.render;
UI.render = function(sc){
  _render(sc);
  const st = NC.cur; if(!st) return;
  const tier = NC.tier(st.realm, st.layer);
  if(lastLife !== st.seed){ lastLife = st.seed; lastTier = tier; }
  const body = (sc.body || []).filter(Boolean);
  if(st.dead || st.scene.id === 'death'){ S.play('death'); NC.fx.flash('fx-dark'); }
  else if(tier > lastTier){ S.play('break'); NC.fx.ring(); NC.fx.burst(innerWidth/2, innerHeight*0.35, '208,170,82', 110); NC.fx.flash('fx-gold'); }
  else if(sc.kind === 'ceremony'){ S.play('reveal'); }
  else if(body.some(b => b[0] === 'sys' && b[2] === 'boon')){ S.play('boon'); const el = document.querySelector('#scene .sys.boon'); if(el){ const r = el.getBoundingClientRect(); NC.fx.burst(r.left + 30, r.top + r.height/2, '208,170,82', 26); } }
  else if(body.some(b => b[0] === 'sys' && b[2] === 'warn')){ S.play('warn'); }
  else S.play('page');
  lastTier = tier; if(!st.fight) lastFight = null;
};
const _renderFight = UI.renderFight;
UI.renderFight = function(st){
  _renderFight(st);
  const f = st.fight; if(!f) return;
  if(lastFight && lastFight.round !== f.round){
    if(f.hp < lastFight.hp){ S.play('hit'); NC.fx.shake(); NC.fx.flash('fx-red'); }
    if(f.foe.hp < lastFight.foe){ S.play('strike'); const b = document.querySelector('#scene .hpF'); if(b){ b.classList.remove('hurt'); void b.offsetWidth; b.classList.add('hurt'); } }
  }
  lastFight = {round:f.round, hp:f.hp, foe:f.foe.hp};
};
const _choose = UI.choose;
UI.choose = function(fn){ S.play('tap'); _choose(fn); };

/* sound buttons: HUD and menu */
const mkBtn = (kind, label) => { const b = document.createElement('button'); b.className = 'snd'; b.dataset.sound = kind; b.innerHTML = label; b.onclick = e => { e.stopPropagation(); kind === 'music' ? S.setMusic(!S.music) : S.setOn(!S.on); }; return b; };
const hud = document.querySelector('.hud');
if(hud){ const w = document.createElement('div'); w.className = 'snd-wrap'; w.appendChild(mkBtn('sound', '<span>♪</span>')); hud.insertBefore(w, $('hud-realm')); }
const mh = document.querySelector('.menu-wrap');
if(mh){ const w = document.createElement('div'); w.className = 'snd-row'; w.appendChild(mkBtn('sound', 'Sound')); w.appendChild(mkBtn('music', 'Music')); mh.appendChild(w); }
syncButtons();

/* the splash enter rings the gong */
const enter = $('sp-enter');
if(enter) enter.addEventListener('click', () => { S.init(); setTimeout(() => S.play('gong'), 30); NC.fx.burst(innerWidth/2, innerHeight*0.32, '208,170,82', 90); }, true);
})();
