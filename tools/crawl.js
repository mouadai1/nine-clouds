// Exhaustive-ish crawler: snapshots many states, tries every choice from each, and
// runs scenario lives (crippled, slave, wanted, late game...) to find dead ends.
const fs=require('fs'), vm=require('vm');
const root=process.argv[2]||'/home/claude/nine-clouds', LIVES=+process.argv[3]||60;
const ctx={console, Math, Date, JSON, Object, Array, String, Number, setTimeout:()=>{}, btoa:s=>Buffer.from(s,'binary').toString('base64'), atob:s=>Buffer.from(s,'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent};
ctx.window=ctx; ctx.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=String(v)},removeItem(k){delete this._[k]}};
vm.createContext(ctx);
const files=['data','engine','combat','events','world','structure','fates','story'];
for(const f of files) vm.runInContext(fs.readFileSync(root+'/js/'+f+'.js','utf8'), ctx, {filename:f+'.js'});
const NC=ctx.NC;
let cur=null; const errors={}, seen={}, zero={}, noop={}, trans={};
const err=(k)=>{errors[k]=(errors[k]||0)+1;};
NC.go=(id,data)=>{ const st=NC.cur; st.scene={id,data:data||{}}; seen[id]=(seen[id]||0)+1; try{ cur=NC.SC[id](st,data||{}); }catch(e){ err(id+': '+e.message); cur=NC.SC.hub(st);} };
NC.ui={toMenu(){}, copyEpitaph(){}, toBg(){ NC.cur.scene={id:'death',data:{}}; }};
const R=a=>a[Math.floor(Math.random()*a.length)];
function options(st){
  if(st.fight){ return NC.movesFor(st).filter(m=>!m.off).map(m=>({label:'move:'+m.id, fn:()=>NC.combatChoose(st,m.id)})); }
  if(!cur) return [];
  if(cur.tiles) return cur.tiles.map(t=>({label:'tile:'+t.t, fn:t.fn}));
  return (cur.choices||[]).filter(c=>!c.off && (!c.need||NC.needMet(NC.cur,c.need))).map(c=>({label:c.t, fn:c.fn, risk:c.risk, back:c.back}));
}
function allChoices(){ return cur && cur.choices ? cur.choices : []; }
const snap=st=>JSON.stringify(st);
function restore(s){ const st=JSON.parse(s); NC.cur=st; NC.go(st.scene.id, st.scene.data); return st; }
function step(st, careful){
  const o=options(st); if(!o.length){ zero[st.scene.id]=(zero[st.scene.id]||0)+1; NC.go('hub'); return; }
  let c;
  if(st.fight){ c=R(o); }
  else if(careful){ const safe=o.filter(x=>!x.risk); c=R(safe.length?safe:o); } else c=R(o);
  try{ c.fn(); }catch(e){ err('choice@'+st.scene.id+' ['+c.label+']: '+e.message); NC.go('hub'); }
}
// 1) harvest snapshots from many lives
const snaps=[];
for(let i=0;i<LIVES;i++){
  const bp=NC.BIRTHPLACES[i%NC.BIRTHPLACES.length].id; const opts=NC.optionsFor(bp); const fam=R(opts);
  const st=NC.newLife({birth:bp, fam:fam.id, line:Math.random()<.5?'main':'branch'}); NC.cur=st; NC.go('birth');
  const careful=i%3!==0;
  for(let k=0;k<6000;k++){ if(NC.cur.scene.id==='death') break; if(k%60===0 && !NC.cur.fight) snaps.push(snap(NC.cur)); step(NC.cur, careful); }
}
// 2) from every snapshot, try every enabled choice once, then wander 3 steps
let tried=0;
for(const s of snaps){
  const st0=restore(s); const id=st0.scene.id; const n=options(st0).length;
  if(!n && !st0.fight) zero[id]=(zero[id]||0)+1;
  for(let i=0;i<n;i++){
    const st=restore(s); st.seed=(Math.random()*1e9)|0; const o=options(st)[i]; if(!o) continue; tried++;
    const before=snap(st);
    try{ o.fn(); }catch(e){ err('choice@'+id+' ['+o.label+']: '+e.message); continue; }
    const to=NC.cur.scene.id; (trans[id]=trans[id]||{})[to]=1;
    if(to===id && snap(NC.cur)===before && !/Back|back/.test(o.label)) noop[id+' ['+o.label+']']=1;
    for(let k=0;k<3;k++){ if(NC.cur.scene.id==='death') break; step(NC.cur, false); }
  }
}
// 3) scenario lives: are there ways forward?
const base=snaps.filter(s=>{ const o=JSON.parse(s); return o.realm>=1 && o.scene.id==='hub' && o.age>=16; });
const SCEN={
  crippled:st=>{ NC.crippleMe(st,'test'); st.items.marrow_pill=0; st.sect=null; st.place='yangzhou'; },
  slave:st=>{ NC.enslave(st,'test'); },
  crippled_slave:st=>{ NC.crippleMe(st,'test'); NC.enslave(st,'test'); },
  wanted:st=>{ st.infamy=30; st.status.wanted=true; },
  poisoned:st=>{ st.status.poison={sev:2,months:4,by:'test'}; },
  late_bloomer:st=>{ st.age=40; st.realm=1; st.layer=9; st.sect=null; },
  yunhai_fallen:st=>{ st.flags.yunhaiFallen=true; st.sect=null; st.age=26; st.realm=2; st.layer=3; },
  late_game_xuan:st=>{ st.age=70; st.realm=3; st.layer=6; },
  tian_qi:st=>{ st.age=120; st.realm=4; st.layer=2; },
  demonic:st=>{ st.karma=-85; st.kills=30; },
  saint:st=>{ st.karma=85; st.spared=15; st.rep=30; },
  famous:st=>{ st.rep=40; st.standing=8; },
  marquis:st=>{ st.affil.army={rank:3,merit:50,fief:1}; st.place='border'; },
  official:st=>{ NC.deed(st,'high_official'); st.place='imperial'; },
  orphan_alone:st=>{ st.family.forEach(f=>f.alive=false); st.people.forEach(p=>p.alive=false); },
  haoyue:st=>{ st.sect={id:'haoyue',rank:'outer',contrib:0,rankNo:null}; st.place='haoyue'; },
  wanshou:st=>{ st.sect={id:'wanshou',rank:'outer',contrib:0,rankNo:null}; st.place='wanshou'; },
  icesnow:st=>{ st.sect={id:'icesnow',rank:'outer',contrib:0,rankNo:null}; st.place='icesnow'; },
  luoxia:st=>{ st.sect={id:'luoxia',rank:'outer',contrib:0,rankNo:null}; st.place='luoxia'; },
  assassin:st=>{ st.affil.academy='assassin'; st.place='imperial'; },
  courtyard:st=>{ st.affil.courtyard=true; st.place='imperial'; },
  broke:st=>{ st.silver=0; st.purity=0; Object.keys(st.items).forEach(k=>st.items[k]=0); },
};
const scen={};
for(const name in SCEN){
  const r={runs:0, statusCleared:0, scenes:{}, hubTiles:0, hubSamples:0, menuOpts:{}, realmUp:0, died:0};
  for(let k=0;k<12 && base.length;k++){
    const st=restore(R(base)); NC.worldInit(st); SCEN[name](st); NC.go('hub'); r.runs++;
    const r0=NC.tier(st.realm,st.layer);
    for(let s=0;s<700;s++){
      if(NC.cur.scene.id==='death'){ r.died++; break; }
      const id=NC.cur.scene.id; r.scenes[id]=1;
      if(id==='hub'||id==='slave_hub'){ r.hubTiles+=options(NC.cur).length; r.hubSamples++; }
      if(/^m_/.test(id)) r.menuOpts[id]=Math.max(r.menuOpts[id]||0, options(NC.cur).filter(o=>!o.back).length);
      step(NC.cur, true);
    }
    const S=NC.cur.status||{};
    if(name.includes('crippled') && !S.crippled) r.statusCleared++;
    if(name.includes('slave') && !S.slave) r.statusCleared++;
    if(name==='wanted' && !S.wanted) r.statusCleared++;
    if(name==='poisoned' && !S.poison) r.statusCleared++;
    if(NC.tier(NC.cur.realm,NC.cur.layer)>r0) r.realmUp++;
  }
  scen[name]={runs:r.runs, died:r.died, cleared:r.statusCleared, realmUp:r.realmUp, avgHub:(r.hubTiles/Math.max(1,r.hubSamples)).toFixed(1), scenes:Object.keys(r.scenes).length, menus:r.menuOpts};
}
// report
const all=Object.keys(NC.SC);
console.log('snapshots',snaps.length,'choices tried',tried);
console.log('NEVER REACHED:', all.filter(id=>!seen[id]).join(', ')||'none');
console.log('ZERO-OPTION SCENES:', JSON.stringify(zero));
console.log('NO-OP CHOICES:', Object.keys(noop).slice(0,40).join(' | ')||'none');
console.log('ERRORS:', Object.keys(errors).length); for(const k in errors) console.log('  !',errors[k],k.slice(0,220));
console.log('SCENARIOS:'); for(const n in scen) console.log(' ',n.padEnd(15), JSON.stringify(scen[n]));
const evs=NC.EVENTS.map(e=>e.id); console.log('EVENTS NEVER FIRED:', evs.filter(e=>!seen[e]).join(', ')||'none');
