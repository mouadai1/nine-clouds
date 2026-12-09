// Force every scene with every choice from prepared states; report errors.
const fs=require('fs'), vm=require('vm'); const root=process.argv[2];
const ctx={console, Math, Date, JSON, Object, Array, String, Number, setTimeout:()=>{}, btoa:s=>Buffer.from(s,'binary').toString('base64'), atob:s=>Buffer.from(s,'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent};
ctx.window=ctx; ctx.localStorage={_:{},getItem(k){return this._[k]??null},setItem(k,v){this._[k]=String(v)},removeItem(k){delete this._[k]}};
vm.createContext(ctx); for(const f of ['data','engine','combat','events','world','structure','fates','story']) vm.runInContext(fs.readFileSync(root+'/js/'+f+'.js','utf8'), ctx, {filename:f+'.js'});
const NC=ctx.NC; let cur=null; const errors={}; let n=0;
NC.go=(id,data)=>{ const st=NC.cur; st.scene={id,data:data||{}}; try{ cur=NC.SC[id](st,data||{}); }catch(e){ errors['render '+id+': '+e.message]=1; cur=null; } };
NC.ui={toMenu(){}, copyEpitaph(){}, toBg(c){ NC.cur.scene={id:'death'}; if(c){ const st=NC.newLife({birth:'yangzhou',fam:'commoner',line:'main'}); (c.how==='heir'?NC.applyHeir:NC.applyCarry)(st,c); } }};
// build a rich state
const st0=NC.newLife({birth:'yangzhou',fam:'lin',line:'main'}); NC.cur=st0; NC.worldInit(st0);
Object.assign(st0,{age:24,realm:2,layer:5,silver:3000,purity:80,rep:25,standing:6,infamy:20,karma:-35,kills:6}); st0.status.wanted=true; st0.spirit.released=true;
st0.sect={id:'yunhai',rank:'core',contrib:300,rankNo:3}; st0.place='imperial'; st0.affil={academy:'assassin',courtyard:true,army:{rank:2,merit:30,fief:0}};
['life_jade','antidote','marrow_pill','xuan_pill','qi_pill'].forEach(k=>st0.items[k]=3); st0.techs.surplus_souls=20; st0.techs.new_body=10; st0.soul=40;
const f1=NC.addPerson(st0,NC.makeNpc(st0,{tag:'friend',bond:90,realm:2,layer:7})); const f2=NC.addPerson(st0,NC.makeNpc(st0,{tag:'disciple',bond:60,realm:1,layer:5,age:20}));
const f3=NC.addPerson(st0,NC.makeNpc(st0,{tag:'fellow slave',bond:50,realm:1,layer:5}));
NC.grudge(st0,'clan:Liu','the Liu clan',85,{realm:2,layer:6},'clan'); st0.clues={mount_sword:2,demon_tomb:1,cauldron:1};
st0.status.poison={sev:1,months:3,by:'x'}; st0.house={name:'the House of X',members:4,place:'imperial'};
const S=JSON.stringify(st0);
const variants={base:s=>s, crippled:s=>{NC.crippleMe(s,'t');}, slave:s=>{NC.enslave(s,'t');}, young:s=>{s.age=16;s.realm=1;s.layer=8;}, xuan:s=>{s.realm=3;s.layer=4;s.age=60;}, border:s=>{s.place='border';}, celriver:s=>{s.place='celriver';}, ninedragon:s=>{s.place='ninedragon';}, xueying:s=>{s.place='xueying';}};
const dataFor={trail:[{id:'mount_sword'},{id:'demon_tomb'},{id:'cauldron'}], feud:[{key:'clan:Liu'}], fate_family_hit:[{key:'clan:Liu', id:null}], fate_warned:[{id:null,threat:'th_poison',key:'clan:Liu'}], fate_ransom:[{id:null}], sky_higher:[{realm:3,how:'sect'},{realm:5,how:'memory'}], circle_open:[{id:'region'},{id:'country'},{id:'beyond'}], jade_saved:[{cause:'Killed by x.'}], th_assassin:[{key:'clan:Liu'}], th_poison:[{key:'clan:Liu'}], th_ambush:[{key:'clan:Liu'}], th_cripple:[{key:'clan:Liu'}], th_frame:[{key:'clan:Liu'}]};
const skip=new Set(['show','fight','death','mercy','birth','childhood','eve','testing','reveal','tutorial']);
for(const id of Object.keys(NC.SC)){ if(skip.has(id)) continue;
  for(const vn in variants){ const datas=dataFor[id]||[{}];
    for(const d0 of datas){
      const mk=()=>{ const st=JSON.parse(S); NC.cur=st; variants[vn](st); const d=Object.assign({},d0); if('id' in d && d.id===null) d.id = id==='fate_family_hit' ? st.family[0].id : st.people[0].id; return [st,d]; };
      let [st,d]=mk(); NC.go(id,d); if(!cur) continue;
      const ch=(cur.choices||cur.tiles||[]);
      for(let i=0;i<ch.length;i++){ [st,d]=mk(); NC.go(id,d); if(!cur) break; const c=(cur.choices||cur.tiles)[i]; if(!c||c.off) continue; n++;
        try{ c.fn(); if(st.fight){ for(let r=0;r<40&&st.fight;r++){ const mv=NC.movesFor(st).filter(m=>!m.off); NC.combatChoose(st, mv[Math.floor(Math.random()*mv.length)].id); } } }catch(e){ errors[id+'/'+vn+' ['+c.t+']: '+e.message]=1; } }
    } } }
console.log('forced choices',n,'errors',Object.keys(errors).length); Object.keys(errors).slice(0,30).forEach(k=>console.log(' !',k.slice(0,230)));
