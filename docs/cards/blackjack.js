/* ---------- แบล็กแจ็ก ---------- */
function bjSum(h){let t=0,a=0;for(const c of h){t+=Math.min(10,c.r);if(c.r===1)a++}const soft=a>0&&t+10<=21;return{t:soft?t+10:t,soft}}
JUDGE.bj=h=>{const {t,soft}=bjSum(h),bj=h.length===2&&t===21;return{v:t>21?0:bj?22:t,t,bj,name:bj?'แบล็กแจ็ก':t>21?'แตก '+t:(soft&&t<21?'A นับ 11 = ':'')+t}};
/* ตารางเล่นมาตรฐาน (เจ้าหยุดที่ 17) up = ไพ่หงายเจ้ามือ */
function bjBasic(h,up,canD,canS){
  const {t,soft}=bjSum(h),u=up.r===1?11:Math.min(10,up.r),D=x=>canD?'double':x;
  if(canS){const v=h[0].r===1?11:Math.min(10,h[0].r);
    if(v===11||v===8||(v===9&&u<10&&u!==7)||((v===2||v===3||v===7)&&u<8)||(v===6&&u<7)||(v===4&&(u===5||u===6)))return'split'}
  if(soft){
    if(t>=19)return'stand';
    if(t===18)return u>=3&&u<=6?D('stand'):u<=8?'stand':'hit';
    if((t===17&&u>=3&&u<=6)||(t>=15&&t<17&&u>=4&&u<=6)||(t>=13&&t<15&&(u===5||u===6)))return D('hit');
    return'hit';
  }
  if(t>=17)return'stand';if(t>=13)return u<7?'stand':'hit';if(t===12)return u>=4&&u<=6?'stand':'hit';
  if((t===11&&u<11)||(t===10&&u<10)||(t===9&&u>=3&&u<=6))return D('hit');
  return'hit';
}
const BJN={hit:'จั่ว',stand:'อยู่',double:'ดับเบิล',split:'แยก'};
function coachBJ(up,canD,canS){
  const h=seats[0].cards,b=bjBasic(h,up,canD,canS),{t,soft}=bjSum(h);
  const seen=new Set();seats.forEach(s=>s.cards.forEach(c=>{if(c.up)seen.add(cid(c))}));
  const left=newDeck().filter(c=>!seen.has(cid(c))),bust=left.filter(c=>bjSum([...h,c]).t>21).length/left.length;
  const u=up.r===1||up.r>=7?'ไพ่หงายเจ้าแรง ต้องสู้':'ไพ่หงายเจ้าอ่อน มีโอกาสแตกสูง';
  const why={hit:`มี ${t}${soft?' และ A ยังกันแตกให้':''} จั่วแล้วแตกแค่ ${pct(bust)} ${u}`,stand:`มี ${t} ถ้าจั่วจะแตก ${pct(bust)} ${u}`,
    double:`มี ${t} กำลังได้เปรียบ ลงเพิ่มแล้วรับอีกใบเดียว`,split:'แยกคู่นี้แล้วเริ่มสองมือใหม่ดีกว่าถือรวมกัน'}[b];
  return{best:BJN[b],why,hint:`จั่วแล้วแตก ${pct(bust)} ${u}`,ok:v=>v===b,is:v=>v===b};
}
async function giveUp(i){await give(i);const s=seats[i],k=s.cards.length-1;s.cards[k].up=s.cards[k].pub=true;s.hc.children[k].replaceWith(i?miniCard(s.cards[k],true):bigCard(s.cards[k],true))}
/* ตาของคนจริง: เจ้าของห้องกดบนเครื่องตัวเอง เพื่อนกดผ่านเน็ต */
async function bjHuman(i,up){
  const s=seats[i],hands=s.hands;
  if(JUDGE.bj(s.cards).bj){say(N(i)+' ได้แบล็กแจ็ก!');banner('แบล็กแจ็ก!','gold');snd.wow();buzz([30,40,30]);await wait(800);return}
  const deal=async()=>{if(i)await giveUp(i);else{await give(0);await myCards(s.cards.length-1)}};
  for(let q=0;q<hands.length;q++){
    const h=hands[q];s.cards=h.c;paint(i);
    const lab=()=>tag(i,(hands.length>1?`มือ ${q+1}/2 · `:'')+JUDGE.bj(h.c).name);
    if(h.c.length<2)await deal();lab();
    for(;;){
      const t=bjSum(h.c).t;if(t>=21){if(t>21){say(N(i)+' แตก!');banner('แตก!');shake();snd.lose()}else{say('21!');banner('21!','gold');snd.wow()}await wait(700);break}
      const free=s.chips-hands.reduce((a,x)=>a+x.bet,0),canD=h.c.length===2&&free>=h.bet;
      const canS=canD&&hands.length===1&&Math.min(10,h.c[0].r)===Math.min(10,h.c[1].r);
      say(i?N(i)+' กำลังคิด':'เจ้าหงาย '+RANK[up.r]);if(!i){snd.turn();buzz(15)}
      const L=[{t:'จั่ว',v:'hit',c:'main half'},{t:'อยู่',v:'stand',c:'half'}];
      if(canD)L.push({t:'ดับเบิล +'+fmt(h.bet),v:'double',c:'half'});if(canS)L.push({t:'แยก +'+fmt(h.bet),v:'split',c:'half'});
      const m=i?await choose(i,L,()=>'stand'):await askC(L,()=>coachBJ(up,canD,canS));
      if(m==='stand')break;
      if(m==='split'){hands.push({c:[h.c.pop()],bet:h.bet,split:true});h.split=true;snd.chip();paint(i);await wait(300);await deal();lab();continue}
      if(m==='double'){h.bet*=2;snd.chip()}
      await deal();lab();
      if(m==='double'){if(bjSum(h.c).t>21){say(N(i)+' แตก!');snd.lose()}await wait(500);break}
    }
  }
}
async function playBJ(){
  const D=dealer,H=seats[D],me=seats[0],order=who(D+1).slice(0,-1);
  const theirs=remoteBets(order);
  await myBet();await theirs();clearTable();round++;refresh();
  for(const i of order){const s=seats[i];s.bet=i&&hum(i)?Math.min(s.nextBet||10,s.chips):i?Math.min(pick(s.p.aggr>.6?[20,50,100]:[10,20,20])*s.tilt,s.chips):Math.min(cfg.bet,s.chips);if(i&&s.tilt>1)voice(i,'tilt',.7);tag(i,'ลง '+fmt(s.bet));snd.chip();await wait(100)}
  say('แจกไพ่');snd.shuffle();await wait(450);
  for(let k=0;k<2;k++)for(const i of [...order,D])await(i===0||(i===D&&k)?give(i):giveUp(i));
  const up=H.cards[0];await myCards(1);
  await note('bj1',`เรารวมได้ ${bjSum(me.cards).t} (J Q K = 10, A = 1 หรือ 11) เจ้ามือหงาย ${RANK[up.r]} อีกใบคว่ำไว้`,seats[D].box);
  order.forEach(i=>{if(i)tag(i,JUDGE.bj(seats[i].cards).name)});
  const bets={};for(const i of order)if(!i||hum(i))seats[i].hands=[{c:seats[i].cards,bet:seats[i].bet,split:false}];
  let dealerBJ=false;
  if(up.r===1||up.r>=10){say('เจ้าแอบดูไพ่คว่ำ...');snd.drum();await wait(900);dealerBJ=JUDGE.bj(H.cards).bj;say(dealerBJ?'เจ้าได้แบล็กแจ็ก!':'เจ้าไม่มีแบล็กแจ็ก');await wait(600)}
  if(!dealerBJ)for(const i of order){
    const s=seats[i];turn(i);
    if(i&&!hum(i)){
      if(JUDGE.bj(s.cards).bj){talk(i,['แบล็กแจ็ก!','21 เป๊ะ!']);snd.wow();await wait(500);continue}
      for(;;){
        const {t}=bjSum(s.cards);if(t>=21)break;
        say(N(i)+' ดูไพ่...');await wait(500+rnd(500));
        let m=bjBasic(s.cards,up,s.cards.length===2&&s.chips>=s.bet*2,false);
        const g=s.p.loose+s.mood*.4;                       // นิสัยทำให้เบี่ยงจากตำรา
        if(m==='stand'&&t<18&&!bjSum(s.cards).soft&&t>11&&Math.random()<(g-.45)*.5)m='hit';
        else if(m==='hit'&&t>13&&Math.random()<(.55-g)*.7)m='stand';
        if(m==='stand'){voice(i,'stay',.7);break}
        if(m==='double'){s.bet*=2;talk(i,['ดับเบิล!','ลงเพิ่มเท่าตัว']);snd.chip()}else voice(i,'hit',.7);
        await giveUp(i);tag(i,JUDGE.bj(s.cards).name);await wait(350);
        if(bjSum(s.cards).t>21){voice(i,'bust');snd.lose();tag(i,JUDGE.bj(s.cards).name,'bad')}
        if(m==='double')break;
      }
      await wait(200);continue;
    }
    await bjHuman(i,up);
  }
  await note('bj2','ทุกคนเล่นจบแล้ว ถึงตาเจ้ามือเปิดใบคว่ำ กติกาคือต้องจั่วจนถึง 17',seats[D].box);
  turn(D);say('เจ้าเปิดไพ่คว่ำ');snd.drum();await wait(700);H.cards[1].up=true;paint(D);H.open=true;tag(D,JUDGE.bj(H.cards).name);await wait(600);
  const inPlay=order.some(i=>i&&!hum(i)?JUDGE.bj(seats[i].cards).v&&!JUDGE.bj(seats[i].cards).bj:seats[i].hands.some(h=>bjSum(h.c).t<=21&&!(JUDGE.bj(h.c).bj&&!h.split)));
  while(inPlay&&bjSum(H.cards).t<17){say('เจ้าต้องจั่ว');snd.drum();await wait(650);await giveUp(D);tag(D,JUDGE.bj(H.cards).name);await wait(550)}
  const d=JUDGE.bj(H.cards);say('เจ้าได้ '+d.name);if(d.t>21){banner('เจ้าแตก!','gold');shake()}await wait(600);
  await note('bj3',`เจ้าได้ ${d.name} เราได้ ${JUDGE.bj(me.cards).name} ใกล้ 21 กว่าโดยไม่แตกคือชนะ`,$('hand'));
  const settle=(c,bet,split)=>{const e=JUDGE.bj(c),v=e.bj&&split?21:e.v;return!v?-bet:v>d.v?(v===22?Math.floor(bet*1.5):bet):v<d.v?-bet:0};
  for(const i of order){
    const s=seats[i],hands=!i||hum(i)?s.hands:null,n=hands?hands.reduce((a,h)=>a+settle(h.c,h.bet,h.split),0):settle(s.cards,s.bet);turn(i);
    s.won=n;s.chips+=n;H.chips-=n;if(n)await money(spot(n>0?D:i),spot(n>0?i:D));
    const nm=!hands||hands.length<2?JUDGE.bj(s.cards).name:hands.map(h=>JUDGE.bj(h.c).name).join(' / ');
    tag(i,nm+' '+(n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'เสมอ'),n>0?'good':n<0?'bad':'');feel(i,n,-1);refresh();
    if(i&&!hum(i)){voice(i,n<0?'lose':'win',n?.45:0);s.tilt=n<0&&Math.random()<s.p.tilt?Math.min(4,s.tilt*2):1}
    await wait(260);
  }
  turn(-1);const m=me.won;finish(m,m>0?'คุณได้ '+fmt(m):m<0?'คุณเสีย '+fmt(-m):'คุณเสมอเจ้า');
}
