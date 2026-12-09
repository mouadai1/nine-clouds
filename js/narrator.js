/* =====================================================================
   Nine Clouds World — narrator.js  (v8: the storyteller)
   A voice that holds the life together. It describes where you are and
   what the season is doing to it, tells you what is weighing on you,
   narrates the work of cultivation and the roads between places, opens
   chapters at the turning points of a life with a storyteller's summary
   of what came before, keeps a codex of the world as you learn it, and
   reminds you where you left off when you come back.
   Perspective: you live it in the second person; the storyteller, who
   knows how it ends, speaks in italics.
   ===================================================================== */
'use strict';
(function(){
const P = t => ['p', t], SYS = (t, c) => ['sys', t, c || ''], TELL = t => ['tell', t], SAID = t => ['said', t];
const pick = a => a[Math.floor(NC.rnd() * a.length)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const the = name => /^The /.test(name) ? 'the' + name.slice(3) : /(Sect|Village|Border|Chain|River)$/.test(name) ? 'the ' + name : name;
NC.placeRef = the;

/* ---------------- seasons & weather ---------------- */
NC.season = st => ['spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter','winter','winter'][st.month-1];
NC.seasonPart = st => ['Early','Mid','Late'][(st.month-1) % 3];
const WEATHER = {
  spring:['A thin rain has been falling since dawn, the kind that soaks you without seeming to.', 'Wind off the hills carries the smell of wet earth and plum blossom.', 'The mornings are cold and the afternoons are almost warm, as if the year cannot decide.', 'Mist lies in the low places until noon and then lifts all at once, like a curtain.'],
  summer:['The heat sits on the roofs like a lid.', 'Cicadas have taken over the afternoons. Thunder walks along the horizon most evenings and almost never arrives.', 'Dust hangs in the air long after every cart has passed.', 'The nights are short and loud with frogs.'],
  autumn:['The light has gone gold and slanting, and the shadows are longer than they were.', 'Leaves turn the colour of old bronze and come down in the wind in handfuls.', 'The air smells of smoke and harvested fields.', 'There is frost in the mornings now, white on the roof tiles until the sun finds it.'],
  winter:['Snow has softened every edge of the world.', 'The cold gets into your bones and stays there. Breath hangs in the air like a second, paler you.', 'A hard wind comes down from the north and finds every gap in every wall.', 'The days are short and grey; lamps are lit by mid-afternoon.']
};

/* ---------------- places: arrival, sights, sounds, people ---------------- */
NC.LORE = {
 yangzhou:{arrive:['Yangzhou rises out of the plain as grey walls and green roof-tiles. Inside, four great clan compounds stand above the rest of the city like old men above a crowd — the Lin, the Wen, the Gu and the Na Lan — and a dozen lesser clans cling on in their shadows, marrying up when they can and fighting when they must.', 'The city lord keeps the peace, mostly by making sure the four great clans never all want the same thing at once.'],
  sights:['Clan banners hang over the main street, each one a little higher than the last.', 'A Lin clan carriage pushes through the market and everyone steps aside without being asked.', 'Young cultivators spar on the training ground by the east gate while their elders pretend not to watch.', 'The measuring stone stands in the city square under a little roof of its own, like a shrine.'],
  sounds:['Merchants shout prices over each other.', 'Somewhere a teacher is counting strikes: one, two, three, again.', 'The temple bell marks the hours, slightly out of tune.'],
  people:['A noble girl buys silk without looking at the price.', 'Two clan elders bow to each other with exactly the same depth, which is to say, with enormous care.', 'A beggar watches the clan carriages with an expression you cannot read.']},
 imperial:{arrive:['The Imperial City of Xue Yue does not have walls so much as it has layers. Outer markets, then noble districts, then the palace of the royal Duan clan at the centre, and every ring is richer and quieter and more dangerous than the one outside it.', 'Here silver is for commoners. The currency of anyone who matters is purity stones, and the people who matter are counted in them.'],
  sights:['A procession of the royal guard passes in silence, armour polished to mirrors.', 'Students of the Celestial Academy walk in pairs, their white jade tokens worn where everyone can see them.', 'A slave with a mark burned into one cheek carries a palanquin through the crowd.', 'The Auction Square\'s banners promise a pill that will \'make a genius of a stone\'.'],
  sounds:['A crier announces the names of the eight high officials, as if anyone could forget them.', 'From the Prisoner Arena, a roar, and then another.', 'Musicians on a pleasure boat play something sad and expensive.'],
  people:['A prince of the Duan clan laughs at something in a teahouse and the whole room laughs a moment later.', 'An envoy in Mo Yue colours is followed, not subtly, by two men who are not merchants.', 'A girl of the Yue clan studies you for a moment too long.']},
 duanren:{arrive:['Duan Ren City sits on the southern trade road and lives on it. Caravans come in dusty and leave heavier; nobody asks too closely what is in the crates.', 'The law here is a little thinner than in Yangzhou, and a little more for sale.'],
  sights:['Camel-strings from the south kneel in the caravan yard.', 'A notice board is thick with bounties, some of them years old.', 'Moneychangers sit under striped awnings with scales and suspicious eyes.'],
  sounds:['Bells on harness, bargaining in three accents, a dog that never stops barking.', 'The forge street rings all day.'],
  people:['A mercenary with a missing ear is recruiting guards for the road east.', 'A woman sells fortunes and, if you ask quietly, poisons.']},
 yunhai:{arrive:['The Yun Hai Sect does not sit on its mountain so much as pour down it: halls and terraces and stairways, thousands of disciples, and clouds that really do pool in the valleys like a sea, which is where the sect took its name.', 'Outer disciples sweep the lower courts and watch the inner disciples\' terraces the way people at the bottom of a well watch the sky.'],
  sights:['The Star Pavilion stands on its own terrace, every window lit at night.', 'Disciples practise forms on the stone courts in rows of a hundred, moving like one animal.', 'A core disciple walks past and the outer disciples on the path go quiet until they are sure he is gone.', 'The ranking board outside the arena changes every month, and every month someone weeps in front of it.'],
  sounds:['The wind in the pines, and under it, always, the sound of someone training.', 'A gong from the elders\' hall.', 'Clashing steel from the Life and Death Arena.'],
  people:['An elder with a face like a closed door watches the training from the high terrace.', 'Two outer disciples are arguing over a mission token in fierce whispers.', 'Someone has been crying behind the pill hall.']},
 zhangu:{arrive:['The Precipice of Zhangu is a cliff in the Yun Hai mountains where the wind never stops. It howls up the stone face, through the cracks, into your teeth.', 'Disciples come here to train their footing and their nerve. Some of them do not come back up.'],
  sights:['Old rope anchors, rusted and torn, hang from the cliff edge.', 'Far below, clouds move like a slow river.'],
  sounds:['The wind, and nothing but the wind.'], people:['A disciple stands at the edge with his eyes closed, swaying.']},
 blackwind:{arrive:['Black Wind Mountain is dark pine and darker gullies, and it is full of ferocious beasts. Hunters come here because the beast cores sell; their bones stay here because the beasts do not care why you came.'],
  sights:['Claw marks on a tree, higher than your head.', 'A hunter\'s camp, abandoned in a hurry, the pot still on the cold fire.', 'Bones in a stream bed, cleaned white.'],
  sounds:['Something large moving downhill through the undergrowth, unhurried.', 'Wolves, far off, answering each other.'], people:['A pair of hunters with a cart of pelts, eyes everywhere.']},
 snowvillage:{arrive:['Snow Village is sixty-one households under the frost line, wood smoke and stubbornness. People here know each other\'s grandparents and each other\'s debts.'],
  sights:['Children slide on a frozen pond, shrieking.', 'An old man mends a net he has been mending for thirty years.'], sounds:['Axes in the woodlot.', 'A dog barking at nothing, then thinking better of it.'], people:['The headman nods to you as if you are expected.']},
 xueying:{arrive:['Past Xue Ying the roads get thin and the law gets thinner. Ruins older than Xue Yue lie half-swallowed in the hills, and people go looking in them and are not always seen again.'],
  sights:['A broken stele with writing nobody can read.', 'A watchtower with no watchman.'], sounds:['The wind through broken stone, almost like voices.'], people:['A scavenger with an armful of rusted blades won\'t meet your eye.']},
 ninefrost:{arrive:['Nine Frost is where the cold comes from. The snowfields shine so brightly they hurt, and the silence is so complete you can hear your own blood.'],
  sights:['Ice formations like frozen waves.', 'A cave mouth breathing white mist.'], sounds:['Ice cracking somewhere, deep and slow.'], people:['A lone cultivator meditating in the snow, frost in his eyebrows.']},
 border:{arrive:['The Duan Ren Border is the edge of Xue Yue. On the other side is Mo Yue, a country with no sects at all — only one will, one army, one throne — and that is why it is stronger.', 'The Chi Xie troops hold this line with cavalry and stubbornness. Graves outnumber tents.'],
  sights:['Signal fires on the ridges, waiting.', 'A burned watch-post nobody has rebuilt.', 'Riders coming in with empty saddles beside them.'],
  sounds:['Horses, always horses.', 'A war drum practising, which is somehow worse than a real one.'], people:['A sergeant with three fingers teaches recruits to hold a spear.', 'A Mo Yue prisoner sits tied to a post and smiles at you.']},
 haoyue:{arrive:['The Hao Yue Sect is the strongest of the eight great powers of Xue Yue, and every stone of it knows it. Its halls are newer than Yun Hai\'s, colder, and a great deal more confident.'],
  sights:['Disciples in silver-trimmed robes walk as if the paths were built for them.'], sounds:['Measured, perfect drilling.'], people:['A Hao Yue elder looks at you as if pricing you.']},
 wanshou:{arrive:['In the Wan Shou Sect every disciple carries a beast spirit. Tame beasts drowse in the courtyards; wild ones pace the cages. The sect tames what other people kill.'],
  sights:['A disciple sleeps against the flank of a great grey wolf.'], sounds:['Roars from the beast pens at feeding time.'], people:['A beast-keeper with scarred forearms laughs at something a tiger did.']},
 icesnow:{arrive:['The Ice and Snow Mountain Village takes only those with ice or snow spirits. It sits so high up that summer is a rumour, and its disciples move with the slow, exact grace of people who never sweat.'],
  sights:['Ice sculptures stand in the courtyard, made by disciples as exercises and left as art.'], sounds:['Wind chimes of ice.'], people:['A girl breathes frost onto a cup of tea to cool it.']},
 luoxia:{arrive:['The Luo Xia Sect is one of the eight great powers of Xue Yue: older than it looks, quieter than it should be, and patient in a way that worries the other seven.'],
  sights:['Sunset light pours through the halls, which is how the sect got its name.'], sounds:['A zither from somewhere above.'], people:['An elder feeds koi without looking at them.']},
 celriver:{arrive:['Celestial River is a town of geniuses and of people who want to be near them: duelling grounds on every corner, blades for sale, and the Dream Pavilion, where anyone who knows anything eventually goes to drink.'],
  sights:['Boats lantern-lit on the river at dusk.', 'A crowd around a duel that ended before you got there.'], sounds:['Laughter from the Dream Pavilion.', 'Water against the piers.'], people:['A young swordsman is boasting about a duel he has not fought yet.']},
 ninedragon:{arrive:['The Nine Dragon Mountain Chain is old the way bones are old. Ancient ferocious beasts live in its high valleys; veins of earth-Qi run under the stone; and somewhere in it stands Mount Sword, a peak shaped like a blade driven into the world.'],
  sights:['A ridge that really does look like a dragon\'s spine, if you squint.', 'A peak shaped like a sword, far off, catching the light.'], sounds:['Something enormous breathing in a valley below.'], people:['An old hermit\'s hut, smoke still rising, nobody home.']}
};
const typeOf = st => { const P0 = NC.place(st); return P0.city ? 'city' : P0.sect ? 'sect' : P0.village ? 'village' : 'wild'; };
const L = st => NC.LORE[st.place] || {arrive:[NC.place(st).desc], sights:[NC.place(st).desc], sounds:[''], people:['']};

/* ---------------- the hub, narrated ---------------- */
NC.weighing = function(st){
  const out = [];
  if(st.status.poison) out.push('The poison is a cold weight under your ribs. You count the months without meaning to.');
  if(st.status.crippled) out.push('Where your Qi used to be there is only an ache, like a missing tooth you keep touching with your tongue.');
  if(st.prog >= NC.need(st)) out.push('Your Qi presses against the next layer like water against a dam. It will not wait for ever.');
  const hunting = (st.enemies||[]).filter(e => e.grudge >= 60);
  if(hunting.length) out.push('Somewhere, ' + hunting[0].name + ' is making plans about you. You sleep lightly.');
  if(!st.sect && st.age >= 13 && st.age <= 21 && st.month <= 2 && NC.gateOpen && NC.gateOpen(st,'sect')) out.push(pick(['In a few weeks the sects will open their gates to new disciples.', 'Talk in the streets has turned to the spring examinations. Everyone your age is pretending not to care.']));
  const fam = (st.family||[]).filter(f => f.alive && f.bond >= 60);
  if(fam.length && NC.chance(0.4)){ const f = pick(fam); out.push('You think of your ' + f.rel + ' more often than you would admit.'); }

  const am = NC.ambitionLine && NC.ambitionLine(st);
  if(am && !am.ok && NC.chance(0.25)) out.push(pick(['You promised yourself, once, that you would ' + am.A.v2 + '.', 'Some nights you lie awake and count how far you still are from what you swore.']));
  if(am && am.ok && !st.flags.ambitionDone){ st.flags.ambitionDone = true; NC.note(st, 'Fulfilled what you swore: to ' + am.A.v2 + '.'); out.unshift('It comes to you quietly, on an ordinary day: you have done what you swore you would do. ' + cap(am.A.d.toLowerCase())); }
  if(NC.lifespan(st) - st.age <= 10 && st.age > 40) out.push('You feel your years now. The body keeps an honest ledger.');
  return out;
};
const _hub = NC.SC.hub;
NC.SC.hub = st => {
  const sc = _hub(st);
  if(st.status.slave || !sc.body) return sc;
  const Lo = L(st), s = NC.season(st);
  const pool = Lo.sights.concat(Lo.people || [], Lo.sounds || []).filter(Boolean);
  const open = NC.seasonPart(st) + ' ' + s + ' in ' + the(NC.place(st).name) + '. ' + pick(WEATHER[s]) + ' ' + pick(pool);
  const la = st.lastAct; let lead = '';
  if(la && NC.mIdx(st) - la.at <= 7 && st.lastShowK === la.k){
    lead = {cultivate: la.months >= 6 ? 'You open the door of your seclusion and the light hurts. ' : 'You come out of seclusion stiff and clear-headed. ',
      work:'Silver in your pocket and an ache in your shoulders. ', rest:'Rested, more or less. ', drill:'Your forearms still burn from the drills. ', temper:'Every muscle you own is complaining. ',
      contemplate:'Your head is full of something you cannot yet say. ', commune:'Your spirit settles back inside you, reluctantly. ', teahouse:'The tea is still bitter on your tongue. ',
      hunt:'The smell of the hunt has not quite washed off. ', visit:'You carry home with you for days afterwards. ', mission:'Mission done, token returned. '}[la.k] || '';
    st.lastAct = null;
  }
  sc.body[0] = P(lead + open);
  const w = NC.weighing(st);
  if(w.length) sc.body.splice(1, 0, P(w.slice(0, 2).join(' ')));
  if(st.flags.codexNew){ const C = NC.CODEX[st.flags.codexNew]; st.flags.codexNew = null; if(C) sc.body.push(TELL('<b>' + C.n + '.</b> ' + C.short + ' <span style="opacity:.6">(Codex, under World.)</span>')); }
  return sc;
};

/* ---------------- actions, narrated ---------------- */
const SPOT = {city:['in the small courtyard behind your lodging','on a rooftop where nobody comes','in a rented room with the shutters closed'], sect:['on a ledge above the outer courts','in a meditation cell that smells of a thousand other people\'s incense','beneath the old pines on the training terrace'], village:['by the hearth after everyone is asleep','in the woodshed, on a bed of shavings'], wild:['in a cave mouth out of the wind','on a flat stone above the treeline','beside a stream that has been running since before Xue Yue had a name']};
const QI_FEEL = {spring:'The Qi of spring is young and restless; it comes easily and leaves easily.', summer:'Summer Qi is thick and hot and wants to scatter. Holding it is like holding water in your hands.', autumn:'In autumn the world\'s Qi settles, heavier, slower, easier to gather.', winter:'Winter Qi is thin and clear and cold as well-water, and you have to work for every breath of it.'};
NC.NARR = {
  cultivate: (st, a) => { const months = a[0] || 1; const sp = NC.spiritOf(st), pct = st.prog / Math.max(1, NC.need(st));
    const open = pick([cap(pick(SPOT[typeOf(st)])) + ', you cross your legs and let the world go quiet.', 'You settle into stillness ' + pick(SPOT[typeOf(st)]) + '.', 'Breath in, breath out. ' + cap(pick(SPOT[typeOf(st)])) + ', the hours begin to blur.', 'You bar the door, light no lamp, and sit ' + pick(SPOT[typeOf(st)]).replace(/^(in|on|by|beneath|beside) /, '$1 ') + '.']);
    const feel = QI_FEEL[NC.season(st)];
    const spirit = st.spirit.released ? pick(['Your ' + sp.n.toLowerCase().replace(/ spirit$/,'') + ' spirit stirs whenever the Qi brushes past it, ' + pick(['curious','restless','approving','like a cat in a sunbeam']) + '.', 'Somewhere under your breastbone your spirit turns over, half-awake.', 'You can feel your spirit\'s outline now, the way you feel a hand in a dark room.']) : '';
    const stage = st.realm === 0 ? '' : pct >= 0.85 ? pick(['The next layer is so close you can feel its edge, like a step in the dark.', 'Your meridians are full to aching. Something is about to give.']) : pct < 0.15 ? pick(['The new layer is still strange to you, a house you have not learned to walk through in the dark.', 'Everything feels slightly too big, as it does after every breakthrough.']) : pick(['The Qi moves along paths you have worn smooth, a little wider each day.', 'It is slow work, and it is the only work there is.', 'Drop by drop. Nobody ever filled a lake faster by shouting at the rain.']);
    let mind = '';
    const lf = st.lastFoe; if(lf && NC.mIdx(st) - lf.at <= 12 && NC.chance(0.6)) mind = lf.won ? 'Your mind keeps going back to the fight with ' + lf.name + '. You find three places you were lucky, and fix them one by one.' : 'You replay the fight with ' + lf.name + ' a hundred times, looking for the exact moment it was lost. On the eighty-third time, you find it.';
    else { const am = NC.ambitionLine && NC.ambitionLine(st); if(am && !am.ok && NC.chance(0.3)) mind = 'When your focus slips, it slips toward the same place: what you swore, that night after the stone.'; }
    const close = months >= 6 ? pick(['Outside, a whole season turns without you.', 'When you finally open the door, you have to remember how to speak.']) : months >= 3 ? pick(['The weeks run together.', 'Days pass. You stop counting them.']) : '';
    return [open, feel, spirit, stage, mind, close].filter(Boolean).join(' '); },
  commune: st => 'You let your spirit out. ' + pick(['It circles you slowly, then less slowly.', 'It is stronger than it was. So, you notice, are you.', 'For a long time the two of you simply look at each other, which is its own kind of training.']),
  contemplate: st => pick(['You sit with one idea for a month, turning it like a stone in your hand.', 'You watch ' + ({spring:'the rain', summer:'the heat-shimmer', autumn:'the falling leaves', winter:'the snow'})[NC.season(st)] + ' and try to see the force inside it.', 'You go over every fight you have ever lost, slowly, and look for the moment it was decided.']),
  drill: st => cap(pick(SPOT[typeOf(st)])) + ', you drill the same forms until your body knows them better than your mind does. ' + pick(['By the end your hands do it in your sleep.', 'Blisters, then calluses, then something that might be grace.', 'Somebody watching would see the same movement a thousand times. You see a thousand different movements.']),
  temper: st => pick(['You carry stones up the hillside at dawn and down again at dusk.', 'You stand under freezing water until your skin stops feeling like yours.', 'You strike a wooden post until the post gives up before you do.']),
  rest: st => pick(['You sleep, eat, and sit in the sun like an old cat.', 'You walk with no purpose, which turns out to be a purpose of its own.', 'You do nothing, carefully.']) + ' ' + pick(WEATHER[NC.season(st)]),
  work: st => pick(['The work is dull and honest and pays in coin.', 'Two months of sore shoulders and other people\'s orders.', 'Nobody you work beside knows what you are. You like that more than you expected.']),
  teahouse: st => pick(['The teahouse is warm and loud and smells of jasmine and wet coats.', 'You take a table by the window, where you can see the street and the door.', 'The storyteller in the corner is telling the tale of a genius from Yangzhou, badly.']),
  hunt: st => 'You go out into ' + NC.place(st).name + ' with a knife, a coil of rope and your nerves. ' + pick(L(st).sights),
  visit: st => pick(['Home smells the same as it always did, which is the first thing that gets you.', 'The door is exactly as heavy as you remember.', 'You arrive with a gift you are embarrassed by. It is accepted with too much fuss.']),
  mission: st => pick(['You take the token from the mission hall, sign the book, and go.', 'The mission scroll is short and vague, which means it will be long and specific.'])
};
['cultivate','commune','contemplate','drill','temper','rest','work','teahouse','hunt','visit','mission'].forEach(k => {
  const orig = NC.act[k]; if(!orig) return;
  NC.act[k] = function(st, ...args){
    let text = null; try { text = NC.NARR[k](st, args); } catch(e){}
    NC._narr = {k, args, text}; st.lastAct = {k, months:(k === 'cultivate' ? args[0] : k === 'work' ? 2 : 1), at:NC.mIdx(st)};
    try { return orig.apply(this, [st].concat(args)); } finally { NC._narr = null; } };
});
const _show = NC.show;
NC.show = function(title, body, next){
  const n = NC._narr; NC._narr = null; if(NC.cur) NC.cur.lastShowK = n ? n.k : null;
  if(n && n.text && Array.isArray(body)){ if(n.k === 'cultivate' && body[0] && body[0][0] === 'p') body = [P(n.text)].concat(body.slice(1)); else body = [P(n.text)].concat(body); }
  return _show(title, body, next);
};

/* ---------------- breakthroughs, narrated ---------------- */
const _bn = NC.act.breakNow;
if(_bn) NC.act.breakNow = function(st, pill){ NC._brk = {tier:NC.tier(st.realm, st.layer), realm:st.realm, pill}; try { return _bn(st, pill); } finally { NC._brk = null; } };
const _show3 = NC.show;
NC.show = function(title, body, next){
  const b = NC._brk; NC._brk = null; const st = NC.cur;
  if(b && st && Array.isArray(body)){
    const up = NC.tier(st.realm, st.layer) > b.tier, newRealm = st.realm > b.realm;
    const t = newRealm ? pick(['The wall does not break so much as it was never there. You step through it and the whole world changes pitch: sounds are sharper, colours deeper, and the Qi in the air is suddenly a second sky.', 'For a moment you are nowhere at all. Then you are back, and everything you were is the floor of what you are now.'])
      : up ? pick(['You gather everything you have and push. For a long breath nothing happens. Then something inside you gives, like ice on a river in spring, and the Qi rushes into the space beyond.', 'It is not a door. It is a held breath you finally let go of. Qi floods into the new space and settles, warm, as if it had always been there.', 'Pain first — a seam splitting somewhere behind your navel — then a widening, then quiet. You sit very still in the new, larger silence.'])
      : pick(['You push. The layer pushes back. For a moment you hold, and then everything you gathered recoils into you at once.', 'You reach for the next layer and close your hand on nothing. The Qi you gathered for months scatters like startled birds.', 'It almost works. That is the worst part. You were a hair from it, and then you were not.']);
    body = (b.pill ? [P('The pill goes down like a coal and spreads through you like a tide.')] : []).concat([P(t)], body.slice(body[0] && body[0][0] === 'p' && /Something opens|floods|settles|press against it/.test(body[0][1]) ? 1 : 0));
  }
  return _show3(title, body, next);
};

/* ---------------- recurring scenes remember they have happened before ---------------- */
const again = (id, variants) => { const base = NC.SC[id]; if(!base) return; NC.SC[id] = (st, d) => { const sc = base(st, d); st.seenCount = st.seenCount || {}; const k = st.seenCount[id] = (st.seenCount[id] || 0) + 1;
  if(k > 1 && sc.body && sc.body[0] && sc.body[0][0] === 'p'){ const v = variants(st, k); if(v) sc.body[0] = P(v); } return sc; }; };
again('recruit', (st, k) => k === 2 ? 'Spring again, and the sects open their gates again. You know the road to the examination ground now, and some of the faces in the queue know yours.' : k === 3 ? 'A third spring. The examiners have started to recognise you. One of them nods, which is either encouragement or pity.' : 'Spring, and the gates, and the queue. Some of the hopefuls are younger than you were the first time. You try not to count.');
again('meeting', (st, k) => pick(['The annual meeting again. The same high platform, the same elders, a year older; the same low platform, and new faces on it.', 'Another year, another meeting. The clan has been talking about you since the last one — ' + (st.deeds.includes('meeting_win') ? 'about the win.' : 'not kindly.'), 'The clan gathers. You notice who is missing this year, and who is suddenly sitting higher.']));

/* ---------------- remember who you last fought ---------------- */
const _settle = NC.settleFight;
NC.settleFight = function(st){ const f = st.fight, foe = f && f.foe; const r = _settle(st);
  if(foe && !foe.beast && foe.name && !/^(a|an|the) /i.test(foe.name)) st.lastFoe = {name:foe.name, won:r && r.outcome === 'win', at:NC.mIdx(st)};
  return r; };

/* ---------------- the road ---------------- */
const ROADS = {
  plain:['The road runs flat between fields of millet, and for long stretches you are the only thing moving on it.', 'You share a stretch of road with a family going to a wedding, who insist on feeding you.', 'Way-stations every twenty li, each one dirtier than the last.'],
  hills:['The road climbs, switches back, climbs again. On the third day you can see the whole plain behind you, small as a map.', 'You cross a rope bridge over a gorge and do not look down until the middle, when you do.', 'Mountain villages where they have never heard of you and see no reason to start.'],
  wild:['You leave the road and follow game trails, sleeping with your back to rock.', 'Two nights you hear something circling your fire. The third night it stops, which is worse.', 'A ruined shrine gives you a dry night and a strange dream.'],
  river:['You take passage on a river barge, and the days are the colour of water.', 'Fishermen on the bank call out the river\'s news as you pass: floods upriver, a drowned merchant, a dragon nobody believes in.']
};
const roadKind = (from, to) => { const A = NC.PLACES[from] || {}, B = NC.PLACES[to] || {}; if(to === 'celriver' || from === 'celriver') return 'river'; if(A.wild || B.wild) return 'wild'; if(A.sect || B.sect) return 'hills'; return 'plain'; };
const _travel = NC.act.travel;
NC.act.travel = function(st, dest){
  const from = st.place, first = !(st.seenPlaces||[]).includes(dest);
  NC._road = {from, dest, first, days:NC.travelDays(from, dest)};
  const r = _travel(st, dest);
  st.seenPlaces = st.seenPlaces || [st.birth]; if(!st.dead && !st.seenPlaces.includes(dest) && st.place === dest) st.seenPlaces.push(dest);
  return r;
};
const _show2 = NC.show;
NC.show = function(title, body, next){
  const r = NC._road; NC._road = null;
  if(r && title === 'The Road'){
    const st = NC.cur; st.seenPlaces = st.seenPlaces || [st.birth]; if(!st.seenPlaces.includes(r.dest)) st.seenPlaces.push(r.dest);
    const Lo = NC.LORE[r.dest] || {arrive:[NC.PLACES[r.dest].desc]};
    const b = [P(r.days + ' days on the road. ' + pick(ROADS[roadKind(r.from, r.dest)]) + ' ' + pick(WEATHER[NC.season(st)]))];
    if(r.first){ Lo.arrive.forEach(t => b.push(P(t))); b.push(TELL('It was ' + st.name + '\'s first sight of ' + the(NC.PLACES[r.dest].name) + '. It would not be the last.')); }
    else b.push(P('You come back to ' + NC.PLACES[r.dest].name + ' and it is ' + pick(['exactly as you left it, which is somehow an insult.','busier than you remember.','quieter than you remember.','the same; you are the one who changed.']) + ' ' + pick((Lo.sights || [''])) ));
    return _show2(r.first ? NC.PLACES[r.dest].name : 'The Road', b, next);
  }
  return _show2(title, body, next);
};

/* ---------------- people have faces ---------------- */
const LOOK = {build:['tall and spare','short and broad-shouldered','slight, almost delicate','heavy-set, slow-moving','wiry, never quite still'], face:['a face that smiles before the rest of them decides to','sharp eyes that miss nothing','a scar through one eyebrow','a long, solemn face','a crooked nose, broken at least once','eyes that are older than the rest of them'], detail:['ink-stained fingers','a jade pin worn crooked on purpose','a sword wrapped in old cloth','a habit of standing with their back to walls','a laugh you can hear across a market','clothes too fine for where they are']};
const _mk = NC.makeNpc;
NC.makeNpc = function(st, o){ const n = _mk(st, o); if(!n.look) n.look = pick(LOOK.build) + ', with ' + pick(LOOK.face) + ' and ' + pick(LOOK.detail); return n; };

/* =====================================================================
   CHAPTERS — the turning points, with a storyteller's summary
   ===================================================================== */
const ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];
const fam = st => st.famName || 'a family nobody remembers';
NC.CHAPTERS = [
  {id:'stone', t:'The Stone', test:() => false, tell:st => 'Every life in Xue Yue begins the same way: a child, and a stone, and the question of what the heavens put inside them. This is the story of ' + st.name + ', born into the ' + fam(st).replace(/^the /i,'') + ' in ' + NC.bpOf(st).name + '. Most stories like it are short. Some are not.'},
  {id:'awakened', t:'What the Stone Said', test:st => st.spirit.released, tell:st => 'The stone had spoken, and ' + st.name + ' had heard it. ' + (['crippled','common','low','average'].includes(NC.qualOf(st).id) ? 'It had not said anything kind. The question now was whether that would be the end of the story or the beginning of a better one.' : 'People in ' + NC.bpOf(st).name + ' began to say the name in a different tone.')},
  {id:'road', t:'The Road Out', test:st => (st.seenPlaces||[]).some(p => p !== st.birth), tell:st => 'Sooner or later everyone in Xue Yue learns that their home town is not the world. ' + st.name + ' learned it on the road to ' + the(NC.place(st).name) + '.'},
  {id:'gate', t:'The Gate', test:st => !!st.sect, tell:st => 'The sects stand above the cities the way mountains stand above the plain. On the day ' + st.name + ' walked through the gate of the ' + (NC.SECTS[st.sect.id]||{n:'sect'}).n + ', the city became a place they had come from.'},
  {id:'blood', t:'Blood on the Hands', test:st => st.kills >= 1, tell:st => 'The first life is the one that is remembered. Later, ' + st.name + ' would ' + (st.karma < -20 ? 'stop counting.' : 'count every one.')},
  {id:'ling', t:'The Ling Qi Layer', test:st => st.realm >= 2, tell:st => 'There is a wall that most cultivators in Xue Yue live and die beneath. At ' + st.age + ', ' + st.name + ' climbed over it, and the spirit inside them opened its eyes.'},
  {id:'fall', t:'The Fall', test:st => !!(st.status.crippled || st.status.slave), tell:st => 'Every story about a cultivator has a chapter where everything is taken away. ' + st.name + '\'s came at ' + st.age + '. What matters in such chapters is never the fall. It is the getting up.'},
  {id:'wider', t:'The Wider World', test:st => (st.circles||[]).includes('country'), tell:st => 'Xue Yue is a country of eight great powers, a royal clan, a courtyard built to cage the sects, and a war that never quite ends. ' + st.name + ' had begun, at last, to matter to some of it.'},
  {id:'xuan', t:'The Xuan Qi Layer', test:st => st.realm >= 3, tell:st => 'In Xue Yue, the Xuan Qi layer makes you one of the strong. ' + st.name + ' reached it at ' + st.age + '. From here on, the people they met would be measuring them against countries, not cities.'},
  {id:'house', t:'Roots', test:st => !!(st.house || st.deeds.includes('married') || st.companion), tell:st => 'A cultivator alone is a sword. A cultivator with people is a wall. ' + st.name + ' had started building one.'},
  {id:'yunhai', t:'The Fall of Yun Hai', test:st => !!st.flags.yunhaiFallen, tell:st => 'Sects are older than people and they are supposed to outlive them. Yun Hai did not. ' + st.name + ' was there when it ended.'},
  {id:'middle', t:'The Middle of the Road', test:st => st.age >= 35, tell:st => 'By thirty-five, most cultivators know what they will be. ' + st.name + ' was ' + (NC.genStanding ? NC.genStanding(st).n.toLowerCase() : 'still walking') + ', and still had a great deal of road ahead.'},
  {id:'beyond', t:'Beyond the Border', test:st => st.deeds.includes('beyond'), tell:st => 'Past Mo Yue the maps stop. ' + st.name + ' went anyway.'},
  {id:'late', t:'The Long Evening', test:st => NC.lifespan(st) - st.age <= 15 && st.age >= 50, tell:st => 'Lifespans in Xue Yue are measured in realms. ' + st.name + ' had begun to feel the end of theirs, and to wonder what would be left.'}
];
NC.chapterCheck = function(st){
  st.chapters = st.chapters || [];
  for(const C of NC.CHAPTERS){
    if(st.chapters.find(c => c.id === C.id)) continue;
    let ok = false; try { ok = C.test(st); } catch(e){}
    if(ok){ st.chapters.push({id:C.id, age:st.age, at:NC.mIdx(st), j:st.journal.length}); st.queue.push({at:NC.mIdx(st), ev:'chapter', id:C.id}); return; }
  }
};
NC.SC.chapter = (st, d) => {
  const C = NC.CHAPTERS.find(c => c.id === d.id) || NC.CHAPTERS[0];
  st.chapters = st.chapters || [];
  if(!st.chapters.find(c => c.id === C.id)) st.chapters.push({id:C.id, age:st.age, at:NC.mIdx(st), j:st.journal.length});
  const idx = st.chapters.findIndex(c => c.id === C.id), prev = st.chapters[idx - 1];
  const body = [['chap', ROMAN[idx] || String(idx+1), C.t], TELL(C.tell(st))];
  const am = NC.ambitionLine(st); if(am && idx > 1 && NC.chance(0.5)) body.push(TELL(am.ok ? 'And what ' + (st.male ? 'he' : 'she') + ' had sworn to do was already done. The question had become what came after.' : 'And all this time, ' + (st.male ? 'he' : 'she') + ' had not forgotten what ' + (st.male ? 'he' : 'she') + ' had sworn: to ' + am.A.v3 + '.'));
  if(prev){ const since = st.journal.slice(prev.j || 0).slice(-4);
    if(since.length) body.push(['chron', since.map(j => [j.age, j.text || j.t || ''])]); }
  return {title:'Chapter ' + (ROMAN[idx] || idx+1), kind:'chapter', body, choices:[{t: idx === 0 ? 'Begin' : 'Turn the page', fn:()=>{ if(d.next) NC.go(d.next); else { st.roll = 0; NC.proceed(); } }}]};
};
const _month = NC.worldMonth;
NC.worldMonth = function(st){ _month(st); if(st.dead) return; NC.chapterCheck(st); NC.codexCheck(st); };

/* =====================================================================
   CODEX — the world, as you learn it
   ===================================================================== */
NC.CODEX = {
  xueyue:{n:'Xue Yue Country', short:'A country of cities ruled by clans, clans overshadowed by sects, and sects watched by a royal family that would like them weaker.', long:'Xue Yue is one country among many, and not the strongest. Its cities are ruled by great clans; above them stand the sects; above everyone stands the royal Duan clan in the Imperial City. To the east, across the Duan Ren Border, lies Mo Yue.', test:() => true},
  spirits:{n:'Spirits', short:'Every child is tested by a stone that reads the spirit the heavens gave them. Weapons, beasts, elements — or nothing.', long:'A spirit is born in you and decides much of what your cultivation can become. They are released in the Qi layers and awaken at the Ling Qi layer. Some families carry blood spirits passed down their lines; most people are given a common spirit, or no useful one at all.', test:st => st.spirit.released},
  realms:{n:'Realms', short:'Qi, Ling Qi, Xuan Qi, Tian Qi, Zun Qi — each divided into nine layers, each a wall most people never climb.', long:'The Qi layer strengthens the body. At the Ling Qi layer the spirit awakens and Qi leaves the body. In Xue Yue and Mo Yue, the Xuan Qi layer already makes you very strong. Of Tian Qi, almost nothing is known here; a Zun Qi cultivator can crush a mountain with a fist.', test:st => st.realm >= 1},
  sects:{n:'The Sects', short:'Sects stand above cities. A city lord bows to a sect elder.', long:'Sects take the talented young, feed them pills and manuals, and rank them without mercy: outer, inner, elite, core. Yun Hai and Hao Yue are among the eight great powers of Xue Yue; Wan Shou and the Ice and Snow Mountain Village take only those with the right spirits.', test:st => (st.circles||[]).includes('region') || !!st.sect},
  purity:{n:'Purity Stones', short:'In the Imperial City, silver is for commoners. The currency of anyone who matters is purity stones.', long:'Purity stones are used to buy techniques, pills and people at the Auction Square, and are won in the Prisoner Arena. A cultivator\'s wealth is counted in them, not in silver.', test:st => st.place === 'imperial' || st.purity > 0},
  intent:{n:'Dao and Intent', short:'Techniques shape power. The Dao is the power itself — and intent is the first time it answers you.', long:'Every energy in the world can be glimpsed, grasped, borrowed — and then, rarely, made into intent, which has nine levels. Beyond intent lie things nobody in Xue Yue speaks about with confidence.', test:st => Object.values(st.energies||{}).some(e => e.stage >= 1)},
  courtyard:{n:'The Holy Courtyard', short:'Founded by the crown to counterbalance the sects. The sects are not fond of it.', long:'The Holy Courtyard of Xue Yue gathers young talents under royal patronage. It exists to make the sects less necessary, and the sects know it.', test:st => (st.circles||[]).includes('country')},
  moyue:{n:'Mo Yue', short:'A country with no sects — one will, one army — and stronger for it.', long:'Mo Yue lies beyond the Duan Ren Border. It has no sects to divide it; its strength belongs to its throne. The Chi Xie troops of Xue Yue hold the border against it.', test:st => (st.circles||[]).includes('beyond') || st.place === 'border'},
  beasts:{n:'Ferocious Beasts', short:'Beasts with Qi of their own. Their cores sell; their teeth are honest.', long:'Ferocious beasts are ranked like cultivators. Adult Ling-level beasts are at least level five. Hunters bring back cores and pelts, and sometimes do not come back.', test:st => st.place === 'blackwind' || st.place === 'ninedragon'}
};
NC.codexCheck = function(st){
  st.codex = st.codex || [];
  for(const id in NC.CODEX){ if(st.codex.includes(id)) continue; let ok = false; try { ok = NC.CODEX[id].test(st); } catch(e){}
    if(ok){ st.codex.push(id); if(id !== 'xueyue') st.flags.codexNew = id; return; } }
};

/* =====================================================================
   AMBITION — what this life is for
   ===================================================================== */
NC.AMBITIONS = {
  name:   {v2:'raise your family\'s name', v3:'raise the family\'s name', n:'Raise my family\'s name', d:'Make them remember who your family are.', done:st => st.standing >= 8 || st.rep >= 30 || st.deeds.includes('high_official') || st.deeds.includes('marquis') || !!st.house},
  power:  {v2:'become the strongest', v3:'become the strongest', n:'Become the strongest', d:'Climb until nobody you know is above you.', done:st => st.realm >= 3},
  free:   {v2:'answer to no one', v3:'answer to no one', n:'Answer to no one', d:'No master, no clan, no chains.', done:st => !st.sect && !st.status.slave && st.realm >= 2 && st.age >= 25},
  protect:{v2:'keep your people safe', v3:'keep their people safe', n:'Keep my people safe', d:'Everyone you love, alive and well.', done:st => st.family.filter(f => f.alive).length + st.people.filter(p => p.alive && p.bond >= 70).length >= 3 && !st.deeds.includes('family_lost')},
  truth:  {v2:'find out what you really are', v3:'find out what they really were', n:'Find out what I really am', d:'Your blood, your body, your parents — the secrets the stone did not say.', done:st => st.physKnown || (st.adopted && st.adopted.known) || (st.spirit2 && st.spirit2.known) || (st.blood && st.spirit.released && !st.spirit.shownAs && st.realm >= 2)}
};
NC.SC.ambition = (st, d) => ({title:'That Night', kind:'story', body:[P('That night you lie awake and look at the ceiling for a long time. The stone has said what it had to say. The rest is up to you.'), P('Somewhere in the dark you decide what your life is for.')],
  choices:Object.keys(NC.AMBITIONS).map(id => ({t:NC.AMBITIONS[id].n, hint:NC.AMBITIONS[id].d, fn:()=>{ st.ambition = id; NC.note(st, 'Swore to ' + NC.AMBITIONS[id].v2 + '.'); NC.go(d.next || 'tutorial'); }}))});
const _tut = NC.SC.tutorial;
if(_tut) NC.SC.tutorial = (st, d) => st.ambition ? _tut(st, d) : NC.SC.ambition(st, {next:'tutorial'});
NC.ambitionLine = st => { const A = NC.AMBITIONS[st.ambition]; if(!A) return null; let ok = false; try { ok = A.done(st); } catch(e){}
  return {A, ok}; };
const _death = NC.SC.death;
NC.SC.death = st => {
  const sc = _death(st);
  const a = NC.ambitionLine(st), n = (st.chapters||[]).length;
  const close = (a ? (a.ok ? st.name + ' had sworn, at thirteen, to ' + a.A.v3 + ' — and, against the odds that govern most lives in Xue Yue, did. ' : st.name + ' had sworn, at thirteen, to ' + a.A.v3 + '. The world did not allow it. Few lives are allowed what they swear. ') : '') +
    'Their story ran to ' + n + ' chapter' + (n === 1 ? '' : 's') + '. ' + (st.house ? st.house.name + ' outlived them.' : st.people.some(p => p.alive && p.tag === 'disciple') ? 'A disciple carried the name on.' : st.kills > 15 ? 'The people they killed outnumbered the people who mourned them.' : 'Somebody, somewhere, remembered them.');
  sc.body.splice(2, 0, TELL(close));
  return sc;
};

/* =====================================================================
   PREVIOUSLY — when you come back
   ===================================================================== */
NC.SC.previously = (st, d) => {
  const j = st.journal.slice(-4);
  const ch = (st.chapters||[]).slice(-1)[0], C = ch && NC.CHAPTERS.find(c => c.id === ch.id);
  const body = [TELL('When we last saw ' + st.name + ', it was ' + NC.seasonPart(st).toLowerCase() + ' ' + NC.season(st) + ' in ' + NC.place(st).name + ', in their ' + st.age + (st.age % 10 === 1 && st.age !== 11 ? 'st' : st.age % 10 === 2 && st.age !== 12 ? 'nd' : st.age % 10 === 3 && st.age !== 13 ? 'rd' : 'th') + ' year' + (st.realm ? ', at the ' + NC.stRealm(st) : '') + '.' + (C ? ' The chapter was called <i>' + C.t + '</i>.' : ''))];
  if(j.length) body.push(['chron', j.map(x => [x.age, x.text || x.t || ''])]);
  const w = NC.weighing(st); if(w.length) body.push(P(w[0]));
  return {title:'Previously', kind:'chapter', body, choices:[{t:'Go on', fn:()=>NC.go(d.id || 'hub', d.data || {})}]};
};

/* ---------------- hooks into the UI ---------------- */
const _birth = NC.SC.birth;
NC.SC.birth = (st, d) => { if(!(st.chapters||[]).length){ st.seenPlaces = st.seenPlaces || [st.birth]; return NC.SC.chapter(st, {id:'stone', next:'birth'}); } return _birth(st, d); };
const UI = NC.ui;
if(UI){
  const _resume = UI.resume;
  UI.resume = function(o){
    const sc = o.st.scene || {id:'hub', data:{}};
    if(o.st.fight || o.st.dead || ['death','chapter','previously','birth'].includes(sc.id) || !(o.st.journal||[]).length) return _resume(o);
    NC.cur = o.st;
    UI.to('game', () => { UI.tab('story'); NC.go('previously', {id:sc.id, data:sc.data}); });
  };
}
})();
