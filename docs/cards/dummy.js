/* ---------- ดัมมี่ ----------
   แจก 11/9/7 ใบ (2/3/4 คน) เก็บจากกองทิ้งมาลงชุดแรก = เกิด แล้วจึงลงชุดในมือและฝากได้ */
let pile=[],melds=[],head=null,sortBy='s';
const SPETO=c=>(c.r===2&&c.s===3)||(c.r===12&&c.s===0);
const dpt=c=>SPETO(c)?50:c.r===1?15:c.r>9?10:5;
const sum=(h,f=dpt)=>h.reduce((a,c)=>a+f(c),0);
const cn=c=>RANK[c.r]+'♠♥♦♣'[c.s]+'\uFE0E',cns=h=>h.map(cn).join(' ');
const minus=(h,x)=>h.filter(c=>!x.includes(c));
JUDGE.dm=h=>({v:0,name:h.length+' ใบ'});
function isMeld(h){
  if(h.length<3)return false;
  if(h.every(c=>c.r===h[0].r))return h.length<5;
  if(!h.every(c=>c.s===h[0].s))return false;
  const v=h.map(VAL).sort((a,b)=>a-b);return v.every((x,i)=>!i||x===v[i-1]+1);
}
const mkMeld=(h,owner)=>{const run=h[0].r!==h[1].r;return{cards:run?h.slice().sort((a,b)=>VAL(a)-VAL(b)):h.slice(),run,owner}};
function fits(m,c){
  if(!m.run)return m.cards.length<4&&c.r===m.cards[0].r;
  return c.s===m.cards[0].s&&(VAL(c)===VAL(m.cards[0])-1||VAL(c)===VAL(m.cards[m.cards.length-1])+1);
}
const attach=(m,c)=>{if(m.run&&VAL(c)<VAL(m.cards[0]))m.cards.unshift(c);else m.cards.push(c)};
function meldsIn(h){
  const o=[];
  for(let r=1;r<14;r++){const g=h.filter(c=>c.r===r);if(g.length>2){if(g.length===4){o.push(g);g.forEach(x=>o.push(minus(g,[x])))}else o.push(g)}}
  for(let s=0;s<4;s++){
    const g=h.filter(c=>c.s===s).sort((a,b)=>VAL(a)-VAL(b));
    for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length&&VAL(g[j])===VAL(g[j-1])+1;j++)if(j-i>1)o.push(g.slice(i,j+1));
  }
  return o;
}
function bestMelds(h){ // จัดชุดในมือให้ได้แต้มมากสุด
  const L=meldsIn(h);let b={v:0,m:[]},n=0;
  const go=(k,rem,m,v)=>{if(v>b.v)b={v,m};if(n++>3000)return;for(let i=k;i<L.length;i++)if(L[i].every(c=>rem.includes(c)))go(i+1,minus(rem,L[i]),[...m,L[i]],v+sum(L[i]))};
  go(0,h,[],0);return b;
}
function canKnock(h,table){ // ลงและฝากได้หมดจนเหลือใบเดียวไหม
  const L=meldsIn(h);let res=null,n=0;
  const go=(rem,plan,k)=>{
    if(res||n++>2500)return;
    const tb=[...table,...plan.map(m=>mkMeld(m))].map(m=>({run:m.run,cards:m.cards.slice()})),lays=[];let r=rem.slice(),mv=true;
    while(mv&&r.length>1){mv=false;for(const c of r){const t=tb.findIndex(m=>fits(m,c));if(t>=0){attach(tb[t],c);lays.push({c,t});r=minus(r,[c]);mv=true;break}}}
    if(r.length===1){res={melds:plan,lays,last:r[0]};return}
    for(let j=k;j<L.length;j++)if(rem.length>L[j].length&&L[j].every(c=>rem.includes(c)))go(minus(rem,L[j]),[...plan,L[j]],j+1);
  };
  go(h,[],0);return res;
}
function takesOf(h,pl){ // เก็บใบไหนจากกองทิ้งได้บ้าง ต้องใช้ใบนั้นกับไพ่ในมือ
  const o=[];
  pl.forEach((x,p)=>{const pool=[...h,...pl.slice(p)];for(const m of meldsIn(pool))if(m.includes(x)&&m.some(c=>h.includes(c))&&pool.length>m.length)o.push({p,m,n:pl.length-p,rest:minus(pool,m)})});
  return o;
}
/* ---------- สมอง: รับไพ่ตัวเองกับของที่หงายบนโต๊ะเท่านั้น ---------- */
function dmVal(h){
  const b=bestMelds(h),used=b.m.flat(),r=minus(h,used);let v=b.v;
  r.forEach(c=>{const pals=r.filter(x=>x!==c&&(x.r===c.r||(x.s===c.s&&Math.abs(VAL(x)-VAL(c))<3))).length;v+=Math.min(2,pals)*3-dpt(c)*.45});
  return v;
}
function dmTake(h,pub,p={aggr:.5,trap:.3,loose:.5}){
  let b=null;const base=dmVal(h)+3;
  for(const o of takesOf(h,pub.pile)){
    o.v=sum(o.m)+(o.m.includes(pub.head)?50:0)+dmVal(o.rest)-Math.max(0,o.n-3)*(1.6-p.loose*1.4)+(pub.born?0:20*(1-p.trap*.5)+p.aggr*8);
    if(canKnock(o.rest,[...pub.melds,mkMeld(o.m)]))o.v+=80;
    if(!b||o.v>b.v)b=o;
  }
  return b&&b.v>base?b:null;
}
function dropCost(c,h,pub,read=.6){
  let k=-dpt(c)*.55;const o=minus(h,[c]);
  if(bestMelds(h).v>bestMelds(o).v)k+=45;
  k+=6*Math.min(2,o.filter(x=>x.r===c.r).length)+5*Math.min(2,o.filter(x=>x.s===c.s&&Math.abs(VAL(x)-VAL(c))<3).length);
  if(pub.melds.some(m=>fits(m,c)))k+=60;
  if(SPETO(c))k+=70;
  k+=read*5*pub.pile.filter(x=>x.r===c.r||(x.s===c.s&&Math.abs(VAL(x)-VAL(c))<3)).length;
  return k;
}
const dmDrop=(h,pub,read=.6,noise=0)=>h.map(c=>({c,k:dropCost(c,h,pub,read)+Math.random()*noise})).sort((a,b)=>a.k-b.k)[0].c;
const bestFit=(c,me)=>{const o=melds.map((m,t)=>({m,t})).filter(x=>fits(x.m,c));o.sort((a,b)=>SPETO(c)?(a.m.owner===me)-(b.m.owner===me):0);return o.length?o[0].t:-1};
function dmNext(h,pub){ // ก้าวต่อไปที่ดีที่สุดของตานี้
  const k=canKnock(h,pub.melds);
  if(!pub.born)return k&&h.length>1?{dark:k}:{drop:k&&h.length===1?h[0]:dmDrop(h,pub)};
  if(k){if(k.melds.length)return{meld:k.melds[0],win:true};if(k.lays.length)return{lay:k.lays[0].c,win:true};return{drop:k.last,win:true}}
  const m=bestMelds(h).m.filter(x=>x.length<h.length).sort((a,b)=>sum(b)-sum(a))[0];if(m)return{meld:m};
  const c=h.length>1&&h.filter(c=>pub.melds.some(x=>fits(x,c))).sort((a,b)=>dpt(b)-dpt(a))[0];if(c)return{lay:c};
  return{drop:dmDrop(h,pub)};
}
/* ---------- วาดโต๊ะ ---------- */
function showFelt(pickable=[],onPick){
  const b=$('board'),row=el('div','pile');
  pile.forEach((c,k)=>{const e=miniCard(c,true);e.classList.remove('flip');if(c===head)e.classList.add('headc');if(SPETO(c))e.classList.add('sp');if(pickable.includes(k)){e.classList.add('can');e.onclick=()=>onPick(k)}row.append(e)});
  if(pile.length)row.lastChild.classList.add('last');else row.append(el('span','none','กองทิ้งว่าง'));
  const w=el('div','melds');
  melds.forEach(m=>{const d=el('div','meld'+(m.owner?'':' mine'));d.append(el('i','',m.owner?seats[m.owner].face:'เรา'),...m.cards.map(c=>{const e=miniCard(c,true);e.classList.remove('flip');if(SPETO(c))e.classList.add('sp');if(m.fresh===c)e.classList.add('flip');return e}));m.fresh=null;w.append(d)});
  b.replaceChildren(row,w);w.scrollTop=9999;
}
function dmHand(){
  const s=seats[0];
  s.cards.sort((a,b)=>sortBy==='s'?a.s-b.s||VAL(a)-VAL(b):VAL(a)-VAL(b)||a.s-b.s);
  s.cards.forEach(c=>c.up=true);paint(0);
  bestMelds(s.cards).m.forEach((m,q)=>m.forEach(c=>s.hc.children[s.cards.indexOf(c)].classList.add('pair'+(q%3+1))));
  dmTag(0);
}
const sg=n=>(n<0?'−':'')+Math.abs(n);
const dmTag=i=>{const s=seats[i];tag(i,s.cards.length+' ใบ · '+sg(s.sc)+' แต้ม',s.born?'good':'')};
function dmPts(i,n,why){
  const s=seats[i];s.sc+=n;s.log.push([why,n]);dmTag(i);
  if(Math.abs(n)>=50){floatNum(spot(i),(n>0?'+':'−')+Math.abs(n)+' '+why,n>0);n>0?snd.wow():snd.bad()}
}
const dmPub=i=>({pile,melds,head,born:seats[i].born});
const cardAt=(i,c)=>i?seats[i].av:seats[0].hc.children[seats[0].cards.indexOf(c)]||$('hand');
async function dmLayMeld(i,m){
  const s=seats[i];snd.card();await fly(cardAt(i,m[0]),$('board'),i?'m back':'m','',240);
  s.cards=minus(s.cards,m);const x=mkMeld(m,i);melds.push(x);snd.pile();
  i?paint(i):dmHand();showFelt();dmPts(i,sum(m),'ลงชุด');if(m.includes(head))dmPts(i,50,'ได้หัว');
}
async function dmLayoff(i,c,t=bestFit(c,i)){
  const s=seats[i],m=melds[t];snd.card();await fly(cardAt(i,c),$('board'),'m back','',220);
  s.cards=minus(s.cards,[c]);attach(m,c);m.fresh=c;i?paint(i):dmHand();showFelt();dmPts(i,dpt(c)+(c===head?50:0),'ฝาก');
  if(SPETO(c)&&m.owner!==i)dmPts(m.owner,-50,'โดนฝากสเปโต');
}
/* ---------- ตาเรา ---------- */
function dmAskTake(){
  return new Promise(res=>{
    const h=seats[0].cards,all=takesOf(h,pile).sort((a,b)=>sum(b.m)+(b.m.includes(head)?50:0)-b.n*4-(sum(a.m)+(a.m.includes(head)?50:0)-a.n*4));
    const draw=k=>{
      const L=(k==null?all:all.filter(o=>o.p===k)).slice(0,3);
      $('acts').replaceChildren(...[{t:'จั่วกอง',v:null,c:'main half'},...L.map(o=>({t:'เก็บ '+o.n+' ใบ ลง '+cns(mkMeld(o.m).cards),v:o,c:'half long'}))].map(o=>{const b=el('button',o.c,o.t);b.onclick=()=>{$('acts').replaceChildren();showFelt();res(o.v)};return b}));
    };
    showFelt([...new Set(all.map(o=>o.p))],draw);draw();
  });
}
function dmAskMove(){
  return new Promise(res=>{
    const s=seats[0],sel=new Set();
    const end=v=>{$('acts').replaceChildren();res(v)};
    const bar=()=>{
      const h=[...sel],one=h.length===1&&h[0],n=s.cards.length,dark=!s.born&&n>1&&canKnock(s.cards,melds);
      const B=[['ลงไพ่',s.born&&isMeld(h)&&h.length<n,()=>end({meld:h}),'half'],['ฝาก',s.born&&one&&n>1&&bestFit(one,0)>=0,()=>end({lay:one}),'half'],
        [n===1?'น็อก!':one?'ทิ้ง '+cn(one):'ทิ้ง',one||n===1,()=>end({drop:one||s.cards[0]}),'main half'],
        dark?['น็อกมืด!',true,()=>end({dark}),'warn half']:['เรียงตาม'+(sortBy==='s'?'เลข':'ดอก'),true,()=>{sortBy=sortBy==='s'?'r':'s';dmHand();wire()},'half']];
      $('acts').replaceChildren(...B.map(([t,ok,f,c])=>{const b=el('button',c,t);b.disabled=!ok;b.onclick=f;return b}));
    };
    const wire=()=>{
      sel.clear();[...s.hc.children].forEach((e,k)=>{const c=s.cards[k];e.classList.add('pickme');
        e.onclick=()=>{sel.has(c)?sel.delete(c):sel.add(c);e.classList.toggle('sel');snd.card();bar()}});bar();
    };
    wire();
  });
}
function coachDmTake(){
  const h=seats[0].cards,o=dmTake(h,dmPub(0)),any=takesOf(h,pile).length;
  return{best:o?'เก็บมาลง '+cns(mkMeld(o.m).cards):'จั่วกอง',is:v=>o?!!v&&v.p===o.p&&v.m.length===o.m.length:!v,ok:v=>!!v===!!o,
    why:o?`ได้ ${sum(o.m)+(o.m.includes(head)?50:0)} แต้ม`+(seats[0].born?'':' และได้เกิด ทีนี้จะลงชุดในมือกับฝากไพ่ได้'):any?'เก็บได้ แต่ต้องแบกไพ่เยอะเกินคุ้ม':'ยังไม่มีใบไหนในกองทิ้งที่เข้าชุดกับมือ',
    hint:'มองหาใบในกองทิ้งที่เข้าชุดกับไพ่สองใบในมือ',
    drive:async()=>{const bs=[...$('acts').children];let t=bs[0];if(o){const w=cns(mkMeld(o.m).cards);t=bs.find(b=>b.textContent.endsWith(w));if(!t){$('board').querySelector('.pile').children[o.p].click();t=[...$('acts').children].find(b=>b.textContent.endsWith(w))||$('acts').children[1]}}await press(t)}};
}
function coachDmMove(){
  const s=seats[0],h=s.cards,pub=dmPub(0),a=dmNext(h,pub),k=a.drop&&dropCost(a.drop,h,pub);
  const best=a.dark?'น็อกมืด':a.meld?'ลง '+cns(a.meld):a.lay?'ฝาก '+cn(a.lay):h.length===1?'น็อก':'ทิ้ง '+cn(a.drop);
  const why=a.dark?'ลงและฝากได้หมดทั้งมือ แต้มคูณสอง':a.win?'ลงได้หมด เหลือใบสุดท้ายไว้น็อก':a.meld?`เป็นชุดแล้ว ลงเก็บ ${sum(a.meld)} แต้ม ไม่ต้องถือให้ติดลบ`:a.lay?'ต่อกับชุดบนโต๊ะได้ ฝากแล้วได้แต้มเข้าเรา':
    `ใบนี้ช่วยมือเราน้อยสุด และฝากบนโต๊ะไม่ได้ เลยไม่โดนทิ้งเต็ม`;
  return{best,why,hint:'ลงชุดก่อน ฝากต่อ แล้วค่อยทิ้งใบที่ไม่มีเพื่อน',
    ok:v=>a.dark?!!v.dark:a.meld?!!v.meld:a.lay?!!v.lay:!!v.drop&&(v.drop===a.drop||dropCost(v.drop,h,pub)<k+5),
    drive:async()=>{for(const c of a.meld||[a.lay||(h.length>1&&a.drop)])if(c)await press(s.hc.children[s.cards.indexOf(c)]);
      const b=[...$('acts').children];await press(a.dark?b[3]:a.meld?b[0]:a.lay?b[1]:b[2])}};
}
let dmScore=null;
function showScore(){
  const tb=el('div','score');
  dmScore.forEach(r=>{const l=el('div','ln'+(r.top?' top':''));l.append(el('span','',r.i?seats[r.i].name:'คุณ'),el('span','',r.mid),el('b','',r.pts));tb.append(l)});
  $('board').replaceChildren(tb);
}
/* ตรวจท่าที่เพื่อนส่งมา ผิดกติกาคืน null */
function dmCheck(i,x){
  const s=seats[i],h=s.cards,cs=(x.ids||[]).map(id=>h.find(c=>cid(c)===id)).filter(Boolean),one=cs.length===1&&cs[0];
  if(x.m==='meld'&&s.born&&isMeld(cs)&&cs.length<h.length)return{meld:cs};
  if(x.m==='lay'&&s.born&&one&&h.length>1&&bestFit(one,i)>=0)return{lay:one};
  if(x.m==='drop'&&one)return{drop:one};
  if(x.m==='dark'&&!s.born&&h.length>1){const d=canKnock(h,melds);if(d)return{dark:d}}
  return null;
}
/* ---------- หนึ่งตา ---------- */
async function playDM(){
  const A=+cfg.ante,n=seats.length,me=seats[0];dealer%=n;
  await go1('แจกไพ่');clearTable();round++;refresh();pile=[];melds=[];head=null;dmScore=null;
  const total=seats.map(s=>s.chips);seats.forEach(s=>{s.sc=0;s.born=false;s.log=[];s.box.classList.remove('show')});
  $('board').replaceChildren();snd.shuffle();await wait(500);
  fast=true;await dealRound(dealer,[0,0,11,9,7][n]);fast=false;dmHand();seats.forEach((_,i)=>dmTag(i));
  head=deck.pop();pile.push(head);snd.card();showFelt();say('ไพ่หัวคือ '+cn(head));await wait(700);
  await note('dm0',`ได้คนละ ${me.cards.length} ใบ ใบที่หงายคือไพ่หัว ใครเอาไปลงชุดได้ ได้เพิ่ม 50 แต้ม`,$('board'));
  await note('dm1','เป้าหมายคือลงไพ่เป็นชุด: ตอง (เลขเดียวกัน 3–4 ใบ) หรือเรียงดอกเดียวกัน 3 ใบขึ้นไป',$('hand'));
  let done=-1,dark=false,why='',last=-1;
  for(let i=dealer;done<0;i=(i+1)%n){
    const s=seats[i];
    if(!deck.length){why='กองหมด';break}
    turn(i);const was=s.born;let o;
    if(!i){say('จั่ว หรือเก็บจากกองทิ้ง');snd.turn();buzz(15);o=await askC(null,coachDmTake,dmAskTake)}
    else if(hum(i)){
      say(N(i)+' กำลังคิด');
      o=takesOf(s.cards,pile).length?await askCard(i,'dmtake',a=>{
        if(!a.ids)return null;const k=a.ids.join();
        return takesOf(s.cards,pile).find(x=>x.p===a.p&&x.m.map(cid).sort((p,q)=>p-q).join()===k)||null},()=>null):null;
    }
    else{say(N(i)+' คิดอยู่...');await wait(450+rnd(600));o=dmTake(s.cards,dmPub(i),s.p)}
    const fromTop=o&&o.n===1;
    if(o){
      const got=pile.splice(o.p);snd.card();await fly($('board'),i?s.av:$('hand'),'m back','',240);
      s.cards.push(...got);if(!i)dmHand();
      if(!was){s.born=true;banner(i?s.name+' เกิด!':'เกิด!');if(i)talk(i,['เกิดแล้วจ้า','ลงก่อนนะ','มาแล้ว'],.8)}
      await dmLayMeld(i,o.m);await note('dmborn','เก็บจากกองทิ้งมาลงชุดแรก เรียกว่าเกิด ใบที่อยู่ทับข้างบนต้องเก็บขึ้นมือมาด้วยทั้งหมด',$('board'));
    }else{await give(i);if(i){paint(i);dmTag(i)}else{const c=s.cards[s.cards.length-1];dmHand();const e=s.hc.children[s.cards.indexOf(c)];e.classList.add('flip','new');say('จั่วได้ '+cn(c))}}
    await wait(300);
    for(let go=true;go;){
      let a;
      if(!i)a=await askC(null,coachDmMove,dmAskMove);
      else if(hum(i))a=await askCard(i,'dmmove',x=>dmCheck(i,x),()=>({drop:dmDrop(s.cards,dmPub(i))}));
      else{
        a=dmNext(s.cards,dmPub(i));
        if((a.meld||a.lay)&&!a.win&&s.cards.length>4&&deck.length>12&&Math.random()<s.p.trap*.3)a={drop:dmDrop(s.cards,dmPub(i),s.p.read,8)}; // อุบไว้ก่อน
        if(a.drop&&s.cards.length>1&&!a.win)a.drop=dmDrop(s.cards,dmPub(i),s.p.read,8*(1-s.p.read));
        await wait(350);
      }
      if(!a||(a.drop&&!s.cards.includes(a.drop)))a={drop:dmDrop(s.cards,dmPub(i))};
      if(a.dark){s.born=true;for(const m of a.dark.melds)await dmLayMeld(i,m);for(const l of a.dark.lays){await dmLayoff(i,l.c,l.t);await wait(150)}a={drop:a.dark.last}}
      if(a.meld){await dmLayMeld(i,a.meld);await wait(250);continue}
      if(a.lay){const t=bestFit(a.lay,i);await dmLayoff(i,a.lay,t);if(i)talk(i,['ฝากหน่อย','ขอต่อใบนึง'],.5);await note('dmlay','ฝากคือเอาไพ่ไปต่อชุดบนโต๊ะ ของใครก็ได้ แต้มเป็นของคนฝาก',$('board'));await wait(250);continue}
      const c=a.drop;go=false;
      if(s.cards.length===1){ // ใบสุดท้ายคว่ำน็อก
        done=i;dark=!was;s.cards=[];i?paint(i):dmHand();snd.knock();shake();banner(dark?'น็อกมืด!':'น็อก!','gold');buzz([40,40,80]);
        dmPts(i,50,'น็อก');if(SPETO(c))dmPts(i,50,'น็อกด้วยสเปโต');pile.push(c);showFelt();
        if(fromTop&&last>=0&&last!==i)dmPts(last,-50,'ทิ้งโง่');
        if(dark)dmPts(i,s.sc,'น็อกมืดคูณสอง');
        why=N(i)+(dark?' น็อกมืด':' น็อก');await wait(900);break;
      }
      const full=melds.some(m=>fits(m,c));snd.card();await fly(cardAt(i,c),$('board'),i?'m back':'m','',220);
      s.cards=minus(s.cards,[c]);pile.push(c);i?paint(i):dmHand();showFelt();dmTag(i);last=i;
      if(full){dmPts(i,-50,'ทิ้งเต็ม');if(hum(i))say('ทิ้งเต็ม! ใบนั้นฝากบนโต๊ะได้ โดนหัก 50');await wait(500)}
      if(i&&s.cards.length<4)talk(i,['ใกล้แล้วนะ','ระวังน็อก'],.4);
      await note('dmdrop','จบตาด้วยการทิ้งหนึ่งใบ ใบที่ทิ้งยังอยู่ให้ทุกคนมองหาจังหวะเก็บ',$('board'));
    }
    await wait(220);
  }
  /* นับแต้ม */
  turn(-1);say(why+' นับแต้ม');
  for(let i=0;i<n;i++){const s=seats[i],p=sum(s.cards);if(p)dmPts(i,-p,'ค้างมือ');if(!i)s.open=true;if(i&&s.cards.length){s.open=true;paint(i);s.box.classList.add('show')}}
  await note('dmsum','ไพ่ที่ลงและฝากเป็นแต้มบวก ไพ่ค้างมือติดลบ: 2–9 ใบละ 5, 10–K ใบละ 10, A 15 ส่วน 2♣ กับ Q♠ คือสเปโต ใบละ 50',$('mechips'));
  await wait(900);
  const top=Math.max(...seats.map(s=>s.sc)),W=done>=0&&seats[done].sc===top?done:seats.findIndex(s=>s.sc===top);
  let win=0;for(let i=0;i<n;i++)if(i!==W){const s=seats[i],f=Math.min(s.chips,Math.max(1,Math.round((top-s.sc)/50))*A);s.chips-=f;win+=f;if(f)await money(spot(i),spot(W))}
  seats[W].chips+=win;
  dmScore=who(W).map(i=>[i,seats[i]]).sort((a,b)=>b[1].sc-a[1].sc).map(([i,s])=>{s.won=s.chips-total[i];
    const lo=s.log.filter(x=>x[1]<0).reduce((a,x)=>a+x[1],0);return{i,top:i===W,mid:'ได้ '+(s.sc-lo)+(lo?' หัก '+-lo:''),pts:sg(s.sc)}});
  showScore();
  seats.forEach((s,i)=>{s.box.classList.remove('show');tag(i,sg(s.sc)+' แต้ม '+(s.won>0?'+':s.won<0?'−':'')+(s.won?fmt(Math.abs(s.won)):''),s.won>0?'good':'bad');feel(i,s.won,W)});
  turn(W);dealer=W;refresh();voice(W,'win');
  finish(me.won,N(W)+' ชนะ '+top+' แต้ม'+(W&&W!==done&&done>=0?' ทั้งที่ไม่ได้น็อก':''));
  await note('dmend','คนแต้มสูงสุดชนะ ไม่จำเป็นต้องเป็นคนน็อก แล้วเก็บชิปจากทุกคนตามแต้มที่ห่างกัน',$('board'));
}
