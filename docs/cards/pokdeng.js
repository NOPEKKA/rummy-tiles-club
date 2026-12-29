/* ---------- ป็อกเด้ง ---------- */
async function myBet(){
  const s=seats[0];
  if(dealer===0)return void await ask([{t:round>1?'สับไพ่ แจกตาต่อไป':'สับไพ่ แจกเลย',v:1,c:'main wide'}]);
  cfg.bet=Math.min(cfg.bet,s.chips);
  for(;;){
    const opts=[5,10,20,50,100].filter(v=>v<=s.chips);
    const v=await ask([...opts.map(v=>({t:v,v,c:v===cfg.bet?'on':''})),{t:'หมด',v:s.chips,c:cfg.bet===s.chips?'on':''},{t:'ลง '+fmt(cfg.bet)+' แจกไพ่',v:0,c:'main wide'}]);
    if(!v)return;cfg.bet=v;snd.chip();
  }
}
// บอทตัดสินใจจากไพ่ตัวเองกับนิสัยเท่านั้น
const pdDraw=(h,p={loose:.5},mood=0)=>{const x=points(h),d=pdHand(h).deng,g=p.loose+mood*.4;return x<=3||(x===4&&(d===1||Math.random()<g))||(x===5&&d===1&&Math.random()<g*.6)||(x===6&&d===1&&Math.random()<(g-.7)*.5)};
async function playPD(){
  const D=dealer,order=who(D+1).slice(0,-1);
  const theirs=remoteBets(order);
  await myBet();await theirs();clearTable();round++;refresh();say(N(D)+' เป็นเจ้ามือ');
  for(const i of order){
    const s=seats[i];
    if(hum(i)&&i)s.bet=Math.min(s.nextBet||10,s.chips);
    else if(i){const base=pick(s.p.aggr>.6?[20,50,50,100]:s.p.loose>.5?[10,20,50]:[10,10,20]);s.bet=Math.min(base*s.tilt,s.chips);if(s.tilt>1)voice(i,'tilt',.8)}
    else s.bet=Math.min(cfg.bet,s.chips);
    tag(i,'ลง '+fmt(s.bet));snd.chip();await wait(130);
  }
  await note('pd1','ทุกคนลงชิปก่อน แล้วเจ้ามือแจกคนละ 2 ใบ เราวัดกับเจ้ามือคนเดียว ไม่ได้แข่งกับคนอื่น',$('metag'));
  snd.shuffle();await wait(450);await dealRound(D+1,2);
  await myCards(1);
  {const e=pdHand(seats[0].cards);await note('pd2',`${seats[0].cards.map(c=>RANK[c.r]).join(' กับ ')} รวมเป็น ${points(seats[0].cards)} แต้ม นับแค่หลักหน่วย (10 J Q K = 0)`+(e.deng>1?` และได้ ${e.deng} เด้ง`:''),$('hand'))}
  // เปิดป๊อก
  const poks=order.filter(i=>pdHand(seats[i].cards).pok);
  for(const i of poks){
    if(i){talk(i,['ป๊อกจ้า!','มาแล้ว ป๊อก!','จั่วไม่ต้อง!']);await reveal(i)}else say('คุณได้ป๊อก!');
    tag(i,pdName(pdHand(seats[i].cards)),'good');snd.wow();banner(pdName(pdHand(seats[i].cards)),'gold');await wait(650);await note('pd3','ได้ 8 หรือ 9 ตั้งแต่สองใบแรก คือป๊อก เปิดเลย ไม่ต้องจั่ว',seats[i].box);
  }
  const dPok=pdHand(seats[D].cards).pok;
  if(!dPok){
    for(const i of [...order.filter(i=>!poks.includes(i)),D]){
      turn(i);
      if(!i){
        say(D?'จั่วหรืออยู่':'ตาเจ้ามือ จั่วหรืออยู่');buzz(15);
        if(await askC([{t:'อยู่',v:0},{t:'จั่ว',v:1,c:'main'}],coachPD)){await give(0);await myCards(2)}
        continue;
      }
      const s=seats[i];say(N(i)+(i===D?' (เจ้า)':'')+' กำลังลุ้น');
      if(hum(i)){
        if(await choose(i,[{t:'อยู่',v:0},{t:'จั่ว',v:1,c:'main'}],()=>pdDraw(s.cards)?1:0))await give(i);
        await wait(380);continue;
      }
      await wait(500+rnd(600));
      if(pdDraw(s.cards,s.p,s.mood)){voice(i,'hit');await give(i);await wait(380);talk(i,['โอ๊ย','เฮ้ย!','พอได้','อืม...','เจ๊งละ'],.45)}
      else voice(i,s.p.act<0?(points(s.cards)<6?'strong':'weak'):s.p.act>0?(points(s.cards)<6?'weak':'strong'):'stay');
      await wait(380);
    }
  }else{say('เจ้ามือป๊อก!');banner('เจ้ามือป๊อก!');snd.wow();buzz([30,40,30]);await wait(500)}
  turn(D);
  if(D){say('เจ้าเปิดไพ่...');await wait(400);await reveal(D,true)}
  const de=pdHand(seats[D].cards);tag(D,pdName(de));if(D)say('เจ้าได้ '+pdName(de));await wait(700);
  await note('pd4',`เจ้ามือได้ ${pdName(de)} ส่วนเราได้ ${pdName(pdHand(seats[0].cards))} ใครสูงกว่าชนะ จ่ายตามเด้งของคนชนะ`,D?seats[D].box:$('hand'));
  // คิดเงินก่อน เจ้าจ่ายไม่เกินที่มี
  const net={};let purse=seats[D].chips;
  for(const i of order){const e=pdHand(seats[i].cards);net[i]=e.v>de.v?seats[i].bet*e.deng:e.v<de.v?-Math.min(seats[i].bet*de.deng,seats[i].chips):0;if(net[i]<0)purse-=net[i]}
  let broke=false,dn=0;
  for(const i of order)if(net[i]>0){if(net[i]>purse){net[i]=purse;broke=true}purse-=net[i]}
  for(const i of order){
    const s=seats[i],e=pdHand(s.cards),n=net[i];turn(i);
    await reveal(i,!D);
    if(!i)tag(0,pdName(e));
    await wait(200);
    s.chips+=n;seats[D].chips-=n;dn-=n;s.won=n;
    if(n)await money(spot(n>0?D:i),spot(n>0?i:D));
    tag(i,(i?e.name+' ':pdName(e)+' ')+(n>0?'+'+fmt(n):n<0?'−'+fmt(-n):e.v>de.v?'เจ้าหมด':'เจ๊า'),n>0?'good':n<0?'bad':'');
    refresh();
    feel(i,n,D);if(n<0)voice(i,'lose',.5);else if(n>0)voice(i,'win',.5);
    s.tilt=i&&n<0&&s.p.tilt>.4&&Math.random()<s.p.tilt?Math.min(4,s.tilt*2):1;
    await wait(300);
  }
  turn(-1);seats[D].won=dn;tag(D,pdName(de)+' '+(dn>0?'+'+fmt(dn):dn<0?'−'+fmt(-dn):''),dn>0?'good':dn<0?'bad':'');
  const m=seats[0].won;if(demo)await note('pd5',m>0?`เราลง ${seats[0].bet} ได้ ${pdHand(seats[0].cards).deng} เด้ง เลยได้ ${m}`:'เท่านี้ก็จบหนึ่งตา',$('mechips'));finish(m,(broke?'เจ้าแตก! ':'')+(m>0?'คุณได้ '+fmt(m):m<0?'คุณเสีย '+fmt(-m):'คุณเจ๊า'));
  if(+cfg.rot&&round%+cfg.rot===0){dealer=(D+1)%seats.length;await wait(900);refresh();say(N(dealer)+' ขึ้นเป็นเจ้า')}
}
