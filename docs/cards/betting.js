/* ---------- ลงเงิน ใช้ร่วมกันทั้งเก้าเกและโป๊กเกอร์ ---------- */
JUDGE.pk=h=>pkHand(h.concat(board));
function put(i,n){const s=seats[i];n=Math.min(n,s.chips);s.chips-=n;s.bet+=n;pot+=n;return n}
const alive=()=>seats.map((_,i)=>i).filter(i=>!seats[i].fold);
let B={};
const richLive=()=>alive().filter(i=>seats[i].chips>0);
function raiseOptions(need,can){
  if(cfg.game==='kk')return[2,5,10].map(k=>k*+cfg.ante).filter(v=>v>=B.last&&v<can).map(v=>({t:'เก '+v,v:{raise:v}}));
  const p=pot+need,o=[['ขั้นต่ำ',B.last],['ครึ่งกอง',Math.round(p/2)],['เต็มกอง',p]],seen=new Set();
  return o.filter(([,v])=>v>=B.last&&v<can&&!seen.has(v)&&seen.add(v)).map(([t,v])=>({t:t+' '+fmt(v),v:{raise:v}}));
}
function betList(i,need,rivals){
  const s=seats[i],can=s.chips-need;
  const L=need?[{t:'หมอบ',v:{fold:true},c:'warn half'},{t:(need===s.chips?'หมดตัก ':'ตาม ')+fmt(need),v:{call:true},c:'main half'}]:[{t:'ผ่าน',v:{call:true},c:'main wide'}];
  if(can>0&&rivals)L.push(...raiseOptions(need,can),{t:'เทหมด',v:{raise:can},c:'warn'});
  return L;
}
async function betting(lead,floor=0){
  let high=Math.max(floor,...seats.map(s=>s.bet)),todo=who(lead).filter(i=>!seats[i].fold&&seats[i].chips>0);
  B.checks=0;
  if(todo.length<2&&(!todo.length||seats[todo[0]].bet>=high))return;
  while(todo.length&&alive().length>1){
    const i=todo.shift(),s=seats[i],need=Math.min(Math.max(0,high-s.bet),s.chips),rivals=alive().some(k=>k!==i&&seats[k].chips>0);
    if(!need&&!rivals)continue;
    turn(i);let mv;
    if(i&&!hum(i)){say(N(i)+' คิดอยู่...');await wait(450+rnd(900)+(need>s.chips*.3?600:0));mv=botMove(i,need)}
    else if(i){
      say(N(i)+' กำลังคิด');
      mv=await choose(i,betList(i,need,rivals),()=>need?{fold:true}:{call:true});
    }else{
      say(need?'ต้องตามอีก '+fmt(need):'ถึงตาคุณ');snd.turn();buzz(15);
      await note(need?'bneed':'bfree',need?`มีคนลงมากกว่าเรา จะอยู่ต่อต้องจ่ายตาม ${need} หรือหมอบทิ้งไพ่ หรือเกทับกลับ`:'ยังไม่มีใครเก จะผ่านฟรีก็ได้ หรือเกเพื่อให้คนอื่นต้องจ่าย',$('acts'));
      mv=await askC(betList(i,need,rivals),()=>coachBet(need));
    }
    const st=s.st;st.n++;if(need)st.face++;
    if(mv.fold){
      st.f++;s.fold=true;s.box.classList.add(i?'out':'fold');tag(i,'หมอบ','bad');voice(i,'fold',.8);snd.card();
      if(!i&&!practice&&!online)fast=true;
    }else if(mv.raise){
      st.r++;s.hraise=mv.raise;put(i,need+mv.raise);high=Math.max(high,s.bet);B.last=Math.max(B.last,mv.raise);B.raiser=i;B.raises++;
      const all=s.chips===0;tag(i,(all?'เทหมด ':'เก ')+fmt(s.bet),'good');voice(i,all?'allin':mv.say);
      await money(spot(i),$('pot'));if(all){snd.drum();buzz(60);banner('เทหมดตัก!');shake()}
      todo=who(i).slice(1).filter(k=>!seats[k].fold&&seats[k].chips>0);
      const o=todo.filter(k=>k&&!hum(k));if(i&&all&&o.length&&Math.random()<.4)talk(pick(o),['โห เอาจริงดิ','ใจเย็นนะ','มีจริงหรือลมเนี่ย']);
    }else if(need){put(i,need);tag(i,(s.chips?'ตาม ':'หมดตัก ')+fmt(s.bet));voice(i,mv.say,.6);await money(spot(i),$('pot'))}
    else{B.checks++;tag(i,'ผ่าน');voice(i,mv.say,.45)}
    refresh();if(i&&mv.raise)await note('braise',`${s.name} เก ลงเพิ่ม ${mv.raise} คนที่เหลือต้องตามถ้ายังอยากอยู่`,$('pot'));
    if(i&&mv.fold)await note('bfold',`${s.name} หมอบ เสียชิปที่ลงไปแล้ว แต่ไม่ต้องเสียเพิ่ม`,s.box);
    await wait(330);
  }
  turn(-1);
}
function startPot(){pot=0;fast=false;B={last:+cfg.ante*(cfg.game==='pk'?2:1),raises:0,raiser:-1,final:false,checks:0};return seats.map(s=>s.chips)}
const weakHand=h=>{const e=judge(h);return cfg.game==='pk'?e.cat===0:e.v<2e6&&points(h)<6};
async function showdown(){
  let live=alive(),champ=live[0];
  if(live.length>1){
    say('เปิดไพ่วัดกัน');await wait(600);await note('bshow','ลงเงินครบแล้ว คนที่ไม่หมอบเปิดไพ่วัดกัน',$('pot'));
    let top=-1;const start=live.includes(B.raiser)?B.raiser:live[0];
    for(const i of who(start).filter(i=>live.includes(i))){
      const s=seats[i];turn(i);say(N(i)+' เปิด...');await reveal(i,true);
      const e=judge(s.cards);tag(i,e.name);s.st.sd++;
      if(s.hraise&&weakHand(s.cards)){
        s.st.bl++;if(i)voice(i,'bluffed',.8);
        const o=live.filter(k=>k&&k!==i&&!hum(k));if(o.length)voice(pick(o),'caught',.8);
      }else if(e.v>=top){if(i)talk(i,['นี่ไง!','เจอนี่','สู้ได้ไหม'],.5)}else voice(i,'lose',.6);
      if(e.v>top){top=e.v;champ=i;snd.wow()}
      await wait(550);
    }
  }else if(champ&&!hum(champ)&&Math.random()<.35){ // ชนะโดยไม่มีใครตาม บางทีก็โชว์เยาะ
    const s=seats[champ],lie=s.plan==='bluff';if(lie)s.st.bl++;
    await reveal(champ);tag(champ,judge(s.cards).name);if(lie)voice(champ,'bluffed');else talk(champ,['ดีแล้วที่หมอบ','ของจริงจ้า']);await wait(700);
  }
  return champ;
}
/* แบ่งกอง คนเทหมดได้เฉพาะส่วนที่ลงถึง เสมอก็หารกัน */
async function payPot(total,champ){
  const live=alive(),got=seats.map(()=>0);let prev=0;
  for(const L of [...new Set(seats.map(s=>s.bet))].sort((a,b)=>a-b)){
    const amt=seats.reduce((t,s)=>t+Math.max(0,Math.min(s.bet,L)-prev),0);prev=L;
    let el=live.filter(i=>seats[i].bet>=L);
    if(el.length>1){const v=el.map(i=>judge(seats[i].cards).v),m=Math.max(...v);el=el.filter((_,k)=>v[k]===m)}
    if(!el.length)el=[champ];
    el.forEach((i,k)=>got[i]+=Math.floor(amt/el.length)+(k<amt%el.length?1:0));
  }
  await note('bpay',`${champ?seats[champ].name:'เรา'}ชนะ`+(live.length>1?`ด้วย ${judge(seats[champ].cards).name}`:' เพราะทุกคนหมอบหมด')+` ได้กองกลาง ${pot}`,$('pot'));
  for(const i of live)if(got[i]){await money($('pot'),spot(i));seats[i].chips+=got[i]}
  pot=0;turn(champ);
  seats.forEach((s,i)=>{
    s.won=s.chips-total[i];const nm=s.open||(!i&&!s.fold)?judge(s.cards).name+' ':'';
    if(!s.fold)tag(i,nm+(s.won>0?'+'+fmt(s.won):s.won<0?'−'+fmt(-s.won):'เท่าทุน'),s.won>0?'good':s.won<0?'bad':'');
    feel(i,s.won,champ);
  });
  fast=false;refresh();voice(champ,'win');
  const m=seats[0].won;
  finish(m,champ?N(champ)+' กินกอง'+(m>0?' คุณได้คืน '+fmt(m):''):m>0?'คุณกินกอง +'+fmt(m):'คุณกินกอง');
}
const go1=(t)=>ask([{t,v:1,c:'main wide'}]);

/* ---------- เก้าเก ---------- */
async function playKK(){
  const A=+cfg.ante,two=cfg.deal==='2';
  await go1('ลงค่าต๋ง '+Math.min(A,seats[0].chips)+' แจกไพ่');
  dealer%=seats.length;clearTable();round++;const total=startPot();
  say('ลงค่าต๋งคนละ '+A);
  for(const i of who(dealer)){put(i,A);tag(i,'ลง '+seats[i].bet);snd.chip();refresh();await wait(100)}
  await note('kk1','ทุกคนลงค่าต๋งเท่ากันเป็นกองกลาง แล้วแจกคนละ 3 ใบ',$('pot'));
  snd.shuffle();await wait(450);await dealRound(dealer,two?2:3);await myCards(two?1:2);
  await note('kk2',`เราได้ ${judge(seats[0].cards).name} ไพ่ใหญ่ไปเล็ก: ตอง สเตรทฟลัช เรียง เซียน สี แต้ม`,$('hand'));
  B.final=!two;await betting(dealer);
  if(two&&alive().length>1){
    say('แจกใบที่สาม');await wait(400);
    for(const i of who(dealer))if(!seats[i].fold)await give(i);
    if(!seats[0].fold)await myCards(2);
    B.final=true;B.raises=0;await betting(dealer);
  }
  const champ=await showdown();await payPot(total,champ);dealer=champ;
}

/* ---------- โป๊กเกอร์ เท็กซัสโฮลเอ็ม ---------- */
async function openBoard(n,slow){
  for(let k=0;k<n;k++){
    const c=deck.pop(),e=miniCard(c,false);snd.card();$('board').append(e);
    if(slow){snd.drum();await wait(450);snd.drum();await wait(450)}else await wait(230);
    e.replaceWith(miniCard(c,true));board.push(c);snd.card();await wait(180);
  }
  if(!seats[0].fold)tag(0,judge(seats[0].cards).name);
}
async function playPK(){
  const n=seats.length;dealer%=n;
  const sb=n===2?dealer:(dealer+1)%n,bb=(sb+1)%n,S=+cfg.ante,BB=S*2;
  await go1('แจกไพ่ (บลายด์ '+S+'/'+BB+')');
  clearTable();round++;const total=startPot();refresh();
  for(const [i,v] of [[sb,S],[bb,BB]]){put(i,v);tag(i,'บลายด์ '+seats[i].bet);snd.chip();refresh();await wait(260)}
  await note('pk1',`สองคนหลังปุ่ม D ต้องลงก่อนได้ไพ่ เรียกว่าบลายด์ ${S} กับ ${BB} เพื่อให้มีกองให้แย่ง`,$('pot'));
  snd.shuffle();await wait(450);await dealRound((dealer+1)%n,2);await myCards(1);
  await note('pk2','ไพ่สองใบนี้เห็นคนเดียว จะรวมกับไพ่กลางที่เปิดทีหลัง เลือก 5 ใบที่ดีที่สุด',$('hand'));
  await betting((bb+1)%n,BB);
  for(const [k,nm] of [[3,'ฟลอป'],[1,'เทิร์น'],[1,'ริเวอร์']]){
    if(alive().length<2)break;
    const run=richLive().length<2; // เทหมดกันแล้ว หงายไพ่ลุ้น
    if(run)for(const i of alive())if(i&&!seats[i].open){await reveal(i);tag(i,judge(seats[i].cards).name)}
    say(nm);await wait(350);await openBoard(k,run||nm==='ริเวอร์');
    if(!seats[0].fold)await note(nm,`${nm} เปิดไพ่กลาง ${k} ใบ ตอนนี้มือเราคือ ${judge(seats[0].cards).name}`+(nm==='ริเวอร์'?' ใบสุดท้ายแล้ว':''),$('board'));
    B.final=nm==='ริเวอร์';B.last=BB;B.raises=0;
    if(!run)await betting((dealer+1)%n);
    else for(const i of alive())if(i)tag(i,judge(seats[i].cards).name);
  }
  const champ=await showdown();await payPot(total,champ);dealer=(dealer+1)%n;
}
