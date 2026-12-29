/* ---------- ผสมสิบ ---------- */
let joker=null,heap=[];
const trashOf=j=>j&&j<10&&j!==5?10-j:0;
function canPair(a,b,j){
  const t=trashOf(j);if(a.r===t||b.r===t)return false;
  if(a.r===j||b.r===j)return true;
  return a.r<10&&b.r<10?a.r+b.r===10:a.r===b.r;
}
function matching(h,j){ // คู่ที่จัดได้มากที่สุด คืนเป็นดัชนี
  let best=[];
  const go=(left,acc)=>{
    if(acc.length>best.length)best=acc;
    if(left.length<2||acc.length+(left.length>>1)<=best.length)return;
    const [a,...rest]=left;
    for(const b of rest)if(canPair(h[a],h[b],j))go(rest.filter(x=>x!==b),[...acc,[a,b]]);
    go(rest,acc);
  };
  go(h.map((_,i)=>i),[]);return best;
}
JUDGE.mx=h=>{const n=matching(h,joker&&joker.r).length;return{v:n,name:n===3?'ผสมสิบ!':n===2&&h.length<6?'2 คู่ รออีกใบ':n+' คู่'}};
/* ให้คะแนนไพ่ 5 ใบ จากไพ่ในมือกับกองทิ้งที่ทุกคนเห็น */
function mxScore(h,j,seen){
  const m=matching(h,j).length,known=new Set([...h.map(cid),...seen]);let outs=0;
  for(let r=1;r<14;r++){let left=0;for(let s=0;s<4;s++)if(!known.has(r*4+s))left++;if(left&&matching([...h,{r,s:9}],j).length>m)outs+=left}
  return{m,outs,v:m*100+outs};
}
function mxBest(h,j,seen,avoid=[]){ // ทิ้งใบไหนดี
  let b=null;
  h.forEach((c,k)=>{const sc=mxScore(h.filter((_,q)=>q!==k),j,seen);sc.k=k;sc.v-=avoid.some(r=>canPair({r},c,j))?4:0;if(c.r===j)sc.v-=2;if(!b||sc.v>b.v)b=sc});
  return b;
}
const seenIds=()=>[joker,...heap].map(cid);
function showHeap(){
  const s=(c,t)=>{const d=el('div','slot');d.append(c?miniCard(c,true):el('div','m back'),el('span','',t));return d};
  const top=heap[heap.length-1];$('board').replaceChildren(s(joker,'โจ๊ก'),...(top?[s(top,'ใบที่ทิ้ง')]:[]));
}
function arrange(){ // เรียงมือเราให้คู่ติดกัน
  const s=seats[0],p=matching(s.cards,joker.r),used=p.flat();
  const old=s.cards,ord=[...used,...old.map((_,i)=>i).filter(i=>!used.includes(i)).sort((a,b)=>old[a].r-old[b].r)];
  s.cards=ord.map(i=>old[i]);paint(0);
  s.cards.forEach((c,k)=>{const e=s.hc.children[k];if(k<used.length)e.classList.add('pair'+((k>>1)+1));const t=c.r===joker.r?'โจ๊ก':c.r===trashOf(joker.r)?'ขี้':'';if(t)e.append(el('div','mk',t))});
  tag(0,JUDGE.mx(s.cards).name);
}
function askDiscard(){
  return new Promise(res=>{
    const s=seats[0];let sel=-1;
    const btn=()=>{const b=el('button',sel<0?'wide':'main wide',sel<0?'แตะไพ่ที่จะทิ้ง':'ทิ้ง '+RANK[s.cards[sel].r]);b.disabled=sel<0;b.onclick=()=>{$('acts').replaceChildren();res(sel)};$('acts').replaceChildren(b)};
    [...s.hc.children].forEach((e,k)=>{e.classList.add('pickme');e.onclick=()=>{sel=k;[...s.hc.children].forEach((x,q)=>x.classList.toggle('sel',q===k));snd.card();btn()}});btn();
  });
}
async function toHeap(i,k){
  const s=seats[i],c=s.cards.splice(k,1)[0];c.up=true;snd.card();
  const from=s.hc.children[k];const f=fly(from,$('board'),'m back','',230);from.remove();await f;heap.push(c);showHeap();
  i?paint(i):arrange();return c;
}
/* บอทเลือกจาก: ไพ่ตัวเอง, ใบบนกองทิ้ง, กองทิ้ง, และใบที่คนถัดไปเคยเก็บ */
function mxTake(h,top,j,seen,p){
  if(!top)return false;const six=[...h,top];if(matching(six,j).length===3)return true;
  const now=mxScore(h,j,seen),b=mxBest(six,j,seen);return b.k!==5&&(b.m>now.m||(b.m===now.m&&b.outs>now.outs+3-p.loose*2));
}
async function playMX(){
  const A=+cfg.ante,n=seats.length;dealer%=n;
  await go1('ลงกองคนละ '+A+' แจกไพ่');
  clearTable();heap=[];joker=null;round++;const total=startPot(),me=seats[0];
  for(const i of who(dealer)){put(i,A);tag(i,'ลง '+seats[i].bet);snd.chip();refresh();await wait(90)}
  snd.shuffle();await wait(450);fast=true;await dealRound(dealer,5);fast=false;
  say('เปิดโจ๊ก...');snd.drum();await wait(500);joker=deck.pop();showHeap();snd.wow();
  const t=trashOf(joker.r);say('โจ๊กคือ '+RANK[joker.r]+(t?' ไพ่ขี้คือ '+t:''));
  me.cards.forEach(c=>c.up=true);arrange();await wait(1100);
  await note('mx1','จับคู่ให้รวมกันได้ 10 ส่วน 5 10 J Q K คู่กับหน้าเดียวกัน ครบ 3 คู่ก่อนชนะ',$('hand'));
  await note('mx2',`ใบหงายคือโจ๊ก ไพ่ ${RANK[joker.r]} ทุกใบจับคู่กับอะไรก็ได้`+(t?` ส่วน ${t} กลายเป็นไพ่ขี้ จับคู่ไม่ได้ ต้องทิ้ง`:''),$('board'));
  let champ=-1;
  for(let i=dealer;champ<0;i=(i+1)%n){
    const s=seats[i],top=heap[heap.length-1];turn(i);let take;
    if(i&&hum(i)){
      say(N(i)+' กำลังคิด');
      take=!!top&&await choose(i,[{t:'จั่วจากกอง',v:false,c:'main half'},{t:'เก็บ '+(top?RANK[top.r]:''),v:true,c:'half'}],()=>false);
    }else if(!i){
      say('ตาคุณ');snd.turn();buzz(15);
      take=top&&await askC([{t:'จั่วจากกอง',v:false,c:'main half'},{t:'เก็บ '+RANK[top.r],v:true,c:'half'}],()=>{
        const y=mxTake(me.cards,top,joker.r,seenIds(),{loose:.5}),now=mxScore(me.cards,joker.r,seenIds());
        return{is:v=>v===y,best:y?'เก็บ '+RANK[top.r]:'จั่วจากกอง',ok:v=>v===y,why:y?`${RANK[top.r]} เข้าคู่กับไพ่ในมือ`:`${RANK[top.r]} ไม่ช่วยให้ดีขึ้น จั่วมี ${now.outs} ใบที่ทำให้ได้คู่เพิ่ม`,hint:'ใบที่ทิ้งเข้าคู่กับใบไหนที่ยังไม่มีคู่ไหม'};
      });
      if(!top)await go1('จั่วจากกอง');
    }else{say(N(i)+' คิดอยู่...');await wait(450+rnd(600));take=mxTake(s.cards.slice(),top,joker.r,seenIds(),s.p)}
    if(take){heap.pop();showHeap();snd.card();s.cards.push(top);s.took.push(top.r);top.up=!i;paint(i);if(i)talk(i,['ขอบใจนะ','ใบนี้แหละ','ขอเก็บ'],.7)}
    else{
      if(!deck.length){const k=heap.pop();deck=heap.sort(()=>Math.random()-.5);deck.forEach(c=>c.up=false);heap=k?[k]:[];say('สับกองใหม่')}
      const wait3=!i&&matching(me.cards,joker.r).length===2;
      await give(i);
      if(!i){if(wait3){say('รอใบเดียว บี้เลย!');await peek(5)}else{me.cards[5].up=true;paint(0);await wait(250)}}
    }
    if(!i)arrange();
    if(matching(s.cards,joker.r).length===3){champ=i;break}
    let k;
    if(i&&hum(i)){
      say(N(i)+' กำลังเลือกใบทิ้ง');
      k=await askCard(i,'discard',a=>s.cards.findIndex(c=>c.r===a.r&&c.s===a.s),()=>mxBest(s.cards,joker.r,seenIds()).k);
    }else if(!i){
      say('ทิ้งหนึ่งใบ');
      k=await askC(null,()=>{
        const b=mxBest(me.cards,joker.r,seenIds()),c=me.cards[b.k];
        return{drive:async()=>{await press(me.hc.children[b.k]);await press($('acts').firstChild)},best:'ทิ้ง '+RANK[c.r],why:`เหลือ ${b.m} คู่ และมี ${b.outs} ใบที่ช่วยได้`,hint:'เก็บคู่ไว้ก่อน แล้วดูว่าใบเดี่ยวใบไหนหาคู่ยากสุด',
          ok:v=>{const x=mxScore(me.cards.filter((_,q)=>q!==v),joker.r,seenIds());return x.m===b.m&&x.outs>=b.outs-1}};
      },askDiscard);
    }else{
      await wait(300);k=mxBest(s.cards,joker.r,seenIds(),Math.random()<.3+s.p.read*.7?seats[(i+1)%n].took:[]).k;
    }
    await toHeap(i,k);tag(i,i?'ทิ้ง '+RANK[heap[heap.length-1].r]:JUDGE.mx(me.cards).name);
    if(i){const near=matching(s.cards,joker.r).length===2,a=s.p.act;if(a&&Math.random()<.4)talk(i,(a>0)===near?['รอใบเดียวแล้วนะ','ใกล้แล้ว ๆ']:['ไพ่ไม่เข้าเลย','อีกไกล']);}
    await wait(260);
  }
  const w=seats[champ];turn(champ);
  if(champ){talk(champ,['ผสมสิบ!','ครบสามคู่!']);const p=matching(w.cards,joker.r).flat();w.cards=p.map(k=>w.cards[k]);paint(champ);await reveal(champ)}
  say(champ?N(champ)+' ผสมสิบ!':'ผสมสิบ!');banner('ผสมสิบ!','gold');shake();snd.wow();buzz([30,40,30]);await wait(900);await note('mx3',`${champ?w.name:'เรา'}ครบ 3 คู่ กินกองกลางทั้งหมด`,champ?w.box:$('hand'));
  seats[0].open=true;for(let i=1;i<n;i++)if(i!==champ){seats[i].open=true;paint(i)}
  await money($('pot'),spot(champ));w.chips+=pot;pot=0;
  seats.forEach((s,i)=>{s.won=s.chips-total[i];tag(i,JUDGE.mx(s.cards).name+' '+(s.won>0?'+'+fmt(s.won):'−'+fmt(-s.won)),s.won>0?'good':'bad');feel(i,s.won,champ)});
  dealer=champ;refresh();voice(champ,'win');
  const m=me.won;finish(m,champ?N(champ)+' ครบสามคู่ก่อน':'คุณกินกอง +'+fmt(m));
}
