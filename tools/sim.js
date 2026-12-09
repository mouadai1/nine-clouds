// Headless life simulator: plays whole lives through the real scene graph.
const fs=require('fs'), vm=require('vm');
const root=process.argv[2], N=+process.argv[3]||200, strat=process.argv[4]||'careful';
const ctx={console, Math, Date, JSON, Object, Array, String, Number, setTimeout:()=>{}, btoa:s=>Buffer.from(s,'binary').toString('base64'), atob:s=>Buffer.from(s,'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent};
ctx.window=ctx; ctx.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=String(v)},removeItem(k){delete this._[k]}};
vm.createContext(ctx);
for(const f of ['data','engine','combat','events','world','structure','fates','story']) vm.runInContext(fs.readFileSync(root+'/js/'+f+'.js','utf8'), ctx, {filename:f+'.js'});
const NC=ctx.NC;
let cur=null, errors={};
NC.go=(id,data)=>{ const st=NC.cur; st.scene={id,data:data||{}}; try{ cur=NC.SC[id](st,data||{}); }catch(e){ errors[id+': '+e.message]=(errors[id+': '+e.message]||0)+1; cur=NC.SC.hub(st);} };
NC.ui={toMenu(){}, copyEpitaph(){}, toBg(){ NC.cur.scene={id:'death',data:{}}; }};
const pickChoice=(sc,st)=>{
  if(sc.fight||st.fight){
    const f=st.fight; const mv=NC.movesFor(st).filter(m=>!m.off);
    const has=id=>mv.find(m=>m.id===id);
    if(strat==='random') return ()=>NC.combatChoose(st, mv[Math.floor(Math.random()*mv.length)].id);
    // careful fighter: read the stance
    if(f.hp < f.maxHp*0.3 && has('flee') && f.foe.hp > f.foe.maxHp*0.4) return ()=>NC.combatChoose(st,'flee');
    if(has('spirit') && f.round>=2) return ()=>NC.combatChoose(st,'spirit');
    const tech=(mv.find(x=>x.id.startsWith('tech:'))||{}).id;
    const s=f.shown; let m='strike';
    if(s==='press') m='guard'; else if(s==='gather') m=has('force')?'force':(tech||'strike');
    else if(s==='guard') m=has('force')?'force':(tech||'strike'); else if(s==='release') m='guard';
    else if(s==='reeling') m=tech||'heavy'; else m='guard';
    return ()=>NC.combatChoose(st,m);
  }
  if(sc.tiles){
    if(strat==='random') { const t=sc.tiles[Math.floor(Math.random()*sc.tiles.length)]; return t.fn; }
    const T=n=>sc.tiles.find(t=>t.t===n)||sc.tiles.find(t=>t.hot)||sc.tiles[0];
    if(T('Break through')) return T('Break through').fn;
    if(st.injury>=4) return T('Rest').fn;
    const r=Math.random();
    if(st.sect && st.place==='yunhai' && r<0.25) return T('Sect').fn;
    if(r<0.6) return T('Cultivate').fn;
    if(r<0.75) return T('Train').fn;
    if(r<0.92) return T('Go out').fn;
    if(r<0.96 && !st.sect && st.place!=='yangzhou') return T('Travel').fn;
    return T('People').fn;
  }
  let ch=sc.choices.filter(c=>!c.off && (!c.cond||c.cond()) && (!c.need||NC.needMet(st,c.need)));
  if(strat!=='random'){
    const id=st.scene.id;
    if(id==='breakthrough'){ const pill=ch.find(c=>/pill/.test(c.t)); const cons=ch.find(c=>/Consolidate/.test(c.t)); return (cons||pill||ch[0]).fn; }
    if(id==='m_cult'){ const s=ch.filter(c=>/Seclusion|Brief|Closed|Contemplate|Commune/.test(c.t)); const w=Math.random(); const s2=ch.filter(c=>/Seclusion|Brief|Closed|Contemplate|spirit/.test(c.t)); const pick= w<0.55? s2.find(c=>/Seclusion/.test(c.t)) : w<0.75? s2.find(c=>/Contemplate/.test(c.t)) : w<0.88? s2.find(c=>/spirit/.test(c.t)) : s2[0]; return (pick||ch[0]).fn; }
    if(id==='m_out'){ const safe=ch.filter(c=>!c.risk && !c.back && !/market/i.test(c.t)); if(st.silver>150 && Math.random()<0.4) return ch.find(c=>/market/i.test(c.t))?.fn || safe[0].fn; if(Math.random()<0.3){ const h=ch.find(c=>/^Hunt ferocious|Hunt the lower/.test(c.t)); if(h&&st.injury<2) return h.fn;} return (safe[Math.floor(Math.random()*safe.length)]||ch[0]).fn; }
    if(id==='market'){ const b=ch.find(c=>/Sell/.test(c.t))||ch.find(c=>/Qi-gathering/.test(c.t)&&st.silver>100)||ch.find(c=>/Manual/.test(c.t)&&st.silver>120)||ch.find(c=>c.back); return b.fn; }
    if(id==='m_travel'){ const y=ch.find(c=>/Yangzhou|Yun Hai/.test(c.t)); return (y||ch[ch.length-1]).fn; }
    if(id==='m_sect'){ const opts=ch.filter(c=>!c.back && !c.off); const m=opts.find(c=>/Pavilion/.test(c.t)) ; if(m && st.sect.contrib>80 && Math.random()<0.3) return m.fn; const rk=opts.find(c=>/ranking/.test(c.t)); if(rk && Math.random()<0.2 && st.injury<2) return rk.fn; const safe=opts.filter(c=>/herbs|escort|Cull/.test(c.t)); return (safe[Math.floor(Math.random()*safe.length)]||ch[0]).fn; }
    if(id==='pavilion'){ const b=ch.find(c=>!c.off && !c.back && !/unsuited|does not suit/.test(c.hint||'')); return (b||ch[ch.length-1]).fn; }
    if(id==='m_train'){ const d=ch.filter(c=>!c.back&&!/unsuited/.test(c.hint||'')); return (d[Math.floor(Math.random()*d.length)]||ch[0]).fn; }
    if(id==='dao_pick'){ const ok=ch.filter(c=>!c.off&&!c.back); const f=ok.find(c=>/current focus/.test(c.hint||''))||ok.find(c=>/swift|good/.test(c.hint||''))||ok[0]; return (f||ch[ch.length-1]).fn; }
    if(id==='recruit'||id==='promo_exam'||id==='inner_exam'||id==='meeting'||id==='meeting_final'||id==='core_rite') return ch[0].fn;
    if(id==='celestial') return ch[0].fn;
    if(id==='ev_arena') return (st.injury<2 && Math.random()<0.4 ? ch[0] : ch[1]).fn;
    const safe=ch.filter(c=>!c.risk); if(safe.length) ch=safe;
  }
  return ch[Math.floor(Math.random()*ch.length)].fn;
};
const res=[];
for(let i=0;i<N;i++){
  const bp=NC.BIRTHPLACES[i%NC.BIRTHPLACES.length].id; const opts=NC.optionsFor(bp); const fam=opts[Math.floor(Math.random()*opts.length)];
  const st=NC.newLife({birth:bp, fam:fam.id, line:Math.random()<0.5?'main':'branch'}); NC.go('birth');
  let steps=0;
  while(steps++<12000){
    if(st.scene.id==='death') break;
    const fn=pickChoice(cur,st); try{ fn(); }catch(e){ errors['choice@'+st.scene.id+': '+e.message]=(errors['choice@'+st.scene.id+': '+e.message]||0)+1; NC.go('hub'); }
  }
  res.push({bg:fam.id, age:st.age, phys:st.physique, physK:st.physKnown, blood:st.blood?st.blood.strength:-1, twin:!!st.spirit2, twinK:!!(st.spirit2&&st.spirit2.known), adopted:!!st.adopted, adoptK:!!(st.adopted&&st.adopted.known), en:Object.values(st.energies).filter(e=>e.stage>=2).length, intent:Math.max(0,...Object.values(st.energies).map(e=>e.intent)), omen:st.omen, realm:st.realm, layer:st.layer, dead:st.dead, ended:st.ended, cause:st.cause, deeds:st.deeds.slice(), sect:st.sect&&st.sect.rank, force:0, spirit:NC.spiritStage(st), steps, knownL:st.known.latent, knownF:st.known.flaw, hasL:st.hidden.latent!=='none', hasF:st.hidden.flaw!=='none', ling20:st.deeds.includes('ling_before_20')});
}
const pct=f=>Math.round(res.filter(f).length/res.length*100)+'%';
const avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);
console.log(`== ${strat} · ${N} lives ==`);
console.log('avg age at end', avg(res.map(r=>r.age)), '| avg steps', avg(res.map(r=>r.steps)), '| stuck(no death)', pct(r=>r.steps>=12000));
const cause=k=>pct(r=>r.cause.includes(k));
console.log('ends: old age',cause('old age'),'| beast',pct(r=>/beast|mountain|Black Wind/.test(r.cause)),'| breakthrough',cause('breakthrough'),'| duel/arena',pct(r=>/Arena|duel|Killed by|thieves|road|ravine/.test(r.cause)),'| celestial',pct(r=>r.ended));
console.log('peak: Ling Qi+',pct(r=>r.realm>=2),'| Xuan Qi+',pct(r=>r.realm>=3),'| Ling before 20',pct(r=>r.ling20));
console.log('sect: any',pct(r=>r.sect),'| inner+',pct(r=>['inner','elite','core'].includes(r.sect)),'| elite+',pct(r=>['elite','core'].includes(r.sect)),'| core',pct(r=>r.sect==='core'));
console.log('energies grasped avg',avg(res.map(r=>r.en)),'| any intent',pct(r=>r.intent>=1),'| intent3+',pct(r=>r.intent>=3),'| awakened spirit',pct(r=>r.spirit>=2));
console.log('physique',pct(r=>r.phys!=='none'),'(found',Math.round(res.filter(r=>r.physK).length/Math.max(1,res.filter(r=>r.phys!=='none').length)*100)+'%) | king',pct(r=>/king|monarch/.test(r.phys)),'| twin',pct(r=>r.twin),'(woke',res.filter(r=>r.twinK).length+') | adopted',pct(r=>r.adopted),'(learned',res.filter(r=>r.adoptK).length+') | blood spirit',pct(r=>r.blood>=0));
const om={}; res.forEach(r=>om[r.omen]=(om[r.omen]||0)+1); console.log('omens', JSON.stringify(om));
console.log('latent discovered (of those who have one)', Math.round(res.filter(r=>r.hasL&&r.knownL).length/Math.max(1,res.filter(r=>r.hasL).length)*100)+'%', '| flaw discovered', Math.round(res.filter(r=>r.hasF&&r.knownF).length/Math.max(1,res.filter(r=>r.hasF).length)*100)+'%');
const dc={}; res.forEach(r=>r.deeds.forEach(d=>dc[d]=(dc[d]||0)+1));
console.log('deeds:', Object.entries(dc).sort((a,b)=>b[1]-a[1]).map(([d,c])=>d+' '+Math.round(c/N*100)+'%').join(', '));
console.log('ERRORS', Object.keys(errors).length); for(const [k,v] of Object.entries(errors).slice(0,15)) console.log('  !',v,k);
