// Play every branch of every arc: all choices, fights forced to win and to lose.
const fs=require('fs'), vm=require('vm'); const root=process.argv[2];
const ctx={console, Math, Date, JSON, Object, Array, String, Number, setTimeout:()=>{}, btoa:s=>Buffer.from(s,'binary').toString('base64'), atob:s=>Buffer.from(s,'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent};
ctx.window=ctx; ctx.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=String(v)},removeItem(k){delete this._[k]}};
vm.createContext(ctx); for(const f of ['data','engine','combat','events','world','structure','fates','story']) vm.runInContext(fs.readFileSync(root+'/js/'+f+'.js','utf8'), ctx, {filename:f+'.js'});
const NC=ctx.NC; let cur=null; const errors={}; let paths=0; const ends={};
NC.go=(id,data)=>{ const st=NC.cur; st.scene={id,data:data||{}}; try{ cur=NC.SC[id](st,data||{}); }catch(e){ errors['render '+id+': '+e.message]=1; cur=null; } };
NC.ui={toMenu(){}, copyEpitaph(){}, toBg(){}};
const base=NC.newLife({birth:'yangzhou',fam:'lin',line:'main'}); NC.cur=base; NC.worldInit(base);
Object.assign(base,{age:18,realm:2,layer:4,silver:800,purity:20}); base.injury=5; base.place='yangzhou';
const ARCS={rival:['arc_rival_1','arc_rival_2','arc_rival_3','arc_rival_4'], mentor:['arc_mentor_1','arc_mentor_2','arc_mentor_3','arc_mentor_4'], healer:['arc_healer_1','arc_healer_2','arc_healer_3']};
function explore(S, arc, i, trail){
  const seq=ARCS[arc]; if(i>=seq.length){ paths++; ends[arc]=(ends[arc]||0)+1; return; }
  let st=JSON.parse(S); NC.cur=st; st.temper={pride:60,warmth:-60}; // unlock cold/proud gated options too
  const A=NC.arc(st,arc); if(A.stage!==i){ paths++; ends[arc]=(ends[arc]||0)+1; return; } A.at=-999;
  NC.go(seq[i],{}); if(!cur) return;
  const n=(cur.choices||[]).length;
  for(let k=0;k<n;k++){
    for(const outcome of ['win','loss']){
      st=JSON.parse(S); NC.cur=st; st.temper={pride:60,warmth:-60}; NC.arc(st,arc).at=-999; NC.go(seq[i],{}); if(!cur) return;
      const c=cur.choices[k]; if(!c||c.off) continue;
      try{ if(c.voice) NC.voice(st,c.voice); c.fn();
        // follow sub-scenes inside the same stage (e.g. 1b / 2b) by taking their first choice
        for(let g=0; g<3; g++){
          if(st.fight){ const ctxF=st.fight.ctx; st.fight=null; const h=NC.AFTER[ctxF.type]||NC.AFTER.generic; h(st,{outcome,injury:1,foe:{}},ctxF); }
          const id=st.scene.id; if(/^arc_.*b$/.test(id) && cur && cur.choices){ cur.choices[0].fn(); } else break;
        }
      }catch(e){ errors[seq[i]+' ['+c.t+'] '+outcome+': '+e.message]=1; continue; }
      if(st.dead) { paths++; continue; }
      explore(JSON.stringify(st), arc, i+1, trail+'>'+k+outcome[0]);
      if(!/fight|risk/.test(JSON.stringify(c.check||''))&&outcome==='win'&&!c.risk) break; // non-fight choices need not run twice
    }
  }
}
for(const arc in ARCS) explore(JSON.stringify(base), arc, 0, arc);
console.log('paths',paths,JSON.stringify(ends),'errors',Object.keys(errors).length); Object.keys(errors).slice(0,20).forEach(k=>console.log(' !',k.slice(0,220)));
