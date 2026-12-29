/* ---------- เล่นออนไลน์ ----------
   ใช้ระบบห้องเดียวกับเกมกระเบื้อง (net.js + netfb.js)
   เครื่องคนเปิดห้องเป็นตัวตัดสิน รันเกมตัวเดิมทั้งหมด แล้วส่ง "ภาพโต๊ะ" ให้เพื่อนแต่ละคน
   ภาพของใครมีแค่ไพ่ที่คนนั้นมีสิทธิ์เห็น และเข้ารหัสด้วยกุญแจของคนนั้น */
const Net=window.RK&&window.RK.Net;
const CARD_GAMES=Object.keys(GAMES);
const CODE_ABC='abcdefghjkmnpqrstuvwxyz23456789';
const nameStore={get(){try{return(localStorage.getItem('rk.name')||'').slice(0,16)}catch(e){return''}},set(v){try{localStorage.setItem('rk.name',v)}catch(e){}}};
const myName=()=>nameStore.get().trim()||'ผู้เล่น';
const FACES=['🙂','😺','🦊','🐼','🐸','🐯','🐵','🐧'];
const faceOf=id=>FACES[[...String(id)].reduce((a,c)=>a+c.charCodeAt(0),0)%FACES.length];
const b4=c=>[c.r,c.s];
const card4=x=>x?{r:x[0],s:x[1],up:true}:{r:0,s:0,up:false};
function note2(text){
  let t=$('toast');if(!t){t=el('div');t.id='toast';document.body.append(t)}
  t.textContent=text;t.hidden=false;clearTimeout(note2.t);note2.t=setTimeout(()=>t.hidden=true,3000);
}

/* ---------- ฝั่งคนเปิดห้อง ---------- */
let askN=0;
function askRemote(i,req,parse){
  const s=seats[i];
  return new Promise(res=>{
    if(!s.online||!online)return res(undefined);
    const done=v=>{clearTimeout(t);s.ask=null;s.cancel=null;sync();res(v)};
    const t=setTimeout(()=>done(undefined),45000);
    s.cancel=()=>done(undefined);
    s.ask={id:++askN,...req,reply(a){const r=parse(a);if(r)done(r);else{s.ask.id=++askN;sync()}}};
    sync();
  });
}
/* ปุ่มเลือก: เพื่อนส่งแค่ลำดับปุ่ม จึงเลือกได้เฉพาะที่เสนอให้ หมดเวลาใช้ค่า fallback */
async function choose(i,list,fallback){
  const r=await askRemote(i,{k:'btn',list:list.map(o=>({t:o.t,c:o.c||''}))},a=>Number.isInteger(a)&&list[a]?{v:list[a].v}:null);
  return r?r.v:fallback();
}
async function askCard(i,kind,parse,fallback){
  const r=await askRemote(i,{k:kind},a=>{
    if(!a||typeof a!=='object')return null;
    if(a.draw)return{v:null};
    const v=parse(a);return v==null||v===-1?null:{v};
  });
  return r?r.v:fallback();
}
function remoteBets(order){
  if(!online)return()=>Promise.resolve();
  const all=order.filter(i=>i&&hum(i)).map(async i=>{
    const s=seats[i],opts=[5,10,20,50,100].filter(v=>v<=s.chips);
    const L=[...opts.map(v=>({t:'ลง '+v,v,c:v===s.nextBet?'on':''})),{t:'หมด '+fmt(s.chips),v:s.chips,c:'warn'}];
    s.nextBet=await choose(i,L,()=>Math.min(s.nextBet||10,s.chips));
    tag(i,'ลง '+fmt(s.nextBet));
  });
  return()=>{if(all.length&&order.some(i=>i&&hum(i)&&seats[i].ask))say('รอเพื่อนลงชิป');return Promise.all(all)};
}

const Host={
  host:true,code:'',uid:'',started:false,guests:new Map(),ver:0,timer:0,busy:false,again:false,beat:0,done:0,fxq:[],fxn:0,mute:0,
  dirty(){if(!this.timer)this.timer=setTimeout(()=>{this.timer=0;this.send()},120)},
  fx(ev){if(this.mute||!this.started)return;this.fxq.push([++this.fxn,...ev]);if(this.fxq.length>12)this.fxq.shift();this.dirty()},
  settle(){this.done++;this.dirty()},
  maxGuests(){return GAMES[cfg.game].max-(cfg.game==='bj'?1:0)},
  present(){return[...this.guests.values()].filter(g=>g.online)},
  async open(){
    this.started=false;this.guests=new Map();this.done=0;this.fxq=[];
    for(let tries=0;;tries++){
      this.code=Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>CODE_ABC[b%CODE_ABC.length]).join('');
      try{
        await Net.joinTable(this.code,{
          hello:m=>this.hello(m),act:m=>this.act(m),
          peers:ch=>this.peers(new Set(ch.peers.map(p=>Net.senderId(p))))
        });break;
      }catch(e){if(tries>3||e.code!=='taken')throw e}
    }
    clearInterval(this.beat);this.beat=setInterval(()=>this.dirty(),4000);
    this.room();this.dirty();
  },
  hello(m){
    if(online!==this||m.sameTab)return;
    const id=Net.senderId(m),d=m.data&&typeof m.data==='object'?m.data:{};
    if(typeof d.pk!=='string'||d.pk.length>200)return;
    let g=this.guests.get(id);
    if(!g){
      if(this.present().length>=this.maxGuests()){Net.send('err',{to:id,r:'full'}).catch(()=>{});return}
      const chips=Math.floor(Number(d.chips));
      g={id,chips:chips>0&&chips<1e9?chips:1000,fresh:true};this.guests.set(id,g);
      if(this.started)note2((String(d.nm||'เพื่อน').slice(0,16))+' จะเข้าวงตาหน้า');
    }
    g.name=String(d.nm||'เพื่อน').slice(0,16);g.pk=d.pk;g.online=true;
    const s=seats.find(x=>x.pid===id);if(s){s.online=true;if(s.ask)s.ask.id=++askN}
    this.room();this.dirty();
  },
  act(m){
    if(online!==this||m.sameTab)return;
    const id=Net.senderId(m),d=m.data&&typeof m.data==='object'?m.data:{};
    if(d.t==='leave'){const g=this.guests.get(id);if(g){g.online=false;this.drop(id);this.guests.delete(id)}this.room();this.dirty();return}
    if(d.t==='ans'){const s=seats.find(x=>x.pid===id);if(s&&s.ask&&s.ask.id===d.id)s.ask.reply(d.a)}
  },
  peers(ids){
    if(online!==this)return;
    for(const g of this.guests.values()){const on=ids.has(g.id);if(g.online&&!on)this.drop(g.id);g.online=on}
    this.room();this.dirty();
  },
  drop(id){const s=seats.find(x=>x.pid===id);if(s){s.online=false;if(s.cancel)s.cancel()}},
  humanSeat(g){
    return{name:g.name,face:faceOf(g.id),p:makeStyle({}),human:true,pid:g.id,online:true,chips:g.chips,cards:[],bet:0,tilt:1,mood:0,grudge:-1,st:freshStats(),took:[]};
  },
  /* คนในวงตามที่ควรเป็นตอนนี้: เจ้าของห้อง เพื่อนที่อยู่ แล้วบอทเติมที่ว่าง */
  lineup(){
    const bj=cfg.game==='bj',others=GAMES[cfg.game].max;
    const hs=this.present().slice(0,this.maxGuests()).map(g=>{const s=seats.find(x=>x.pid===g.id);if(s)return s;return this.humanSeat(g)});
    let bots=Math.max(0,Math.min(cfg.netbots,others-hs.length-(bj?1:0)));
    if(!hs.length&&!bots&&!bj)bots=1;
    const old=seats.filter((s,i)=>i&&!s.human&&!s.house).slice(0,bots);
    const list=[seats[0],...hs,...old];
    while(list.length<1+hs.length+bots){const keep=seats;seats=list;const f=newFolk();seats=keep;list.push(f)}
    if(bj){
      const house=seats.find(s=>s.house)||{name:'ดีลเลอร์',face:'🎩',house:true,p:null,chips:100000,cards:[],bet:0,tilt:1,mood:0,grudge:-1,st:freshStats(),took:[]};
      list.splice(Math.ceil(list.length/2),0,house);
    }
    return list;
  },
  apply(){
    const next=this.lineup();
    if(next.length===seats.length&&next.every((s,i)=>s===seats[i]))return false;
    const d=seats[dealer];seats=next;
    dealer=cfg.game==='bj'?seats.findIndex(s=>s.house):Math.max(0,seats.indexOf(d));
    buildTable();clearTable();return true;
  },
  between(){
    for(const g of this.guests.values())g.fresh=false;
    for(const s of seats)if(s.pid){const g=this.guests.get(s.pid);if(g)g.chips=s.chips}
    if(this.apply())this.dirty();
    this.announce();
  },
  start(){
    wake();gen++;practice=false;speed=+cfg.spd;round=0;pot=0;fast=false;best=null;wins=0;score={ok:0,all:0};
    if(cfg.chips<=0)cfg.chips=1000;
    this.started=true;
    seats=[{name:myName(),human:true,online:true,chips:cfg.chips,cards:[],bet:0,tilt:1,mood:0,st:freshStats(),took:[]}];
    dealer=0;$('game').className=cfg.game+' net';$('coach').hidden=true;
    for(const id of ['lobby','end','room','info'])$(id).hidden=true;$('acts').replaceChildren();
    const bj=cfg.game==='bj';
    seats=this.lineup();dealer=bj?seats.findIndex(s=>s.house):0;
    startChips=seats[0].chips;buildTable();clearTable();
    say(cfg.game==='pd'?N(dealer)+' เป็นเจ้ามือ':'นั่งครบวงแล้ว');save();this.announce();this.dirty();table();
  },
  announce(){
    Net.announceTable({code:this.code,host:myName(),n:1+this.present().length,st:this.started?'playing':'lobby',g:cfg.game});
  },
  /* ภาพโต๊ะจากมุมของที่นั่ง k */
  view(k){
    const n=seats.length,rot=i=>i<0?-1:(i-k+n)%n,g=cfg.game,me=seats[k];
    return{g,round,done:this.done,pot,dealer:rot(dealer),turn:rot(turnAt),msg:resolve(msgRaw,k),
      seats:seats.map((_,j)=>{
        const i=(k+j)%n,s=seats[i],see=i===k||s.open||(g==='bj'&&!s.house);
        return{name:s.name,face:s.face||faceOf(s.pid||this.uid),house:!!s.house,bot:!s.human&&!s.house,chips:s.chips,open:!!s.open,won:s.won||0,
          cards:s.cards.map(c=>see||c.pub?b4(c):0),tg:s.tg||null,fold:!!s.fold,show:!!(s.box&&s.box.classList.contains('show')),sc:s.sc||0,born:!!s.born};
      }),
      board:g==='pk'?board.map(b4):null,
      mx:g==='mx'&&joker?{joker:b4(joker),top:heap.length?b4(heap[heap.length-1]):null}:null,
      dm:g==='dm'?{pile:pile.map(b4),head:pile.indexOf(head),melds:melds.map(m=>({c:m.cards.map(b4),o:rot(m.owner),run:m.run})),
        score:dmScore?dmScore.map(r=>({...r,i:rot(r.i)})):null}:null,
      ask:me.ask?{id:me.ask.id,k:me.ask.k,list:me.ask.list}:null,
      fx:this.fxq.map(([q,type,a,b,c])=>type==='say'?[q,type,rot(a),b]:type==='float'?[q,type,rot(a),b,c]:type==='banner'?[q,type,resolve(a,k),b]:[q,type])};
  },
  async send(){
    if(online!==this)return;
    if(this.busy){this.again=true;return}
    this.busy=true;
    try{
      const hx={},lobbyInfo={wait:true,g:cfg.game,names:[myName(),...this.present().map(g=>g.name)],bots:cfg.netbots};
      for(const g of this.guests.values()){
        if(!g.online)continue;
        const k=this.started?seats.findIndex(s=>s.pid===g.id):-1;
        const v=k<0?{...lobbyInfo,started:this.started}:this.view(k);
        hx[g.id]=await Net.Crypto.seal(g.pk,JSON.stringify(v));
      }
      if(online===this)await Net.send('state',{c:this.code,h:this.uid,s:this.started?'playing':'lobby',v:++this.ver,g:cfg.game,hk:Net.Crypto.pub,hx});
    }catch(e){console.warn('ส่งสถานะไม่ได้',e)}
    this.busy=false;
    if(this.again){this.again=false;this.dirty()}
  },
  room(){
    if(online!==this||this.started)return;
    const names=[myName()+' (คุณ)',...this.present().map(g=>g.name)];
    showRoom(this.code,cfg.game,names,true);
  },
  askLeave(){confirmLeave('ปิดห้อง?','เราเป็นคนเปิดห้อง ออกแล้ววงจะจบสำหรับทุกคน')},
  async close(){
    clearInterval(this.beat);clearTimeout(this.timer);
    if(this.started&&seats[0]){cfg.chips=seats[0].chips>0?seats[0].chips:1000}
    for(const s of seats)if(s.cancel)s.cancel();
    await Net.announceTable(null);await Net.leaveTable();
  }
};

/* ---------- ฝั่งเพื่อนที่เข้าห้อง ---------- */
const Guest={
  host:false,code:'',hostId:null,v:0,snap:null,key:{},ask:0,done:null,fxSeen:null,peeking:false,hi:0,watch:0,chain:Promise.resolve(),
  async join(code){
    Object.assign(this,{code,hostId:null,v:0,snap:null,key:{},ask:0,done:null,fxSeen:null,peeking:false,chain:Promise.resolve()});
    await Net.joinTable(code,{
      state:m=>{this.chain=this.chain.then(()=>this.state(m)).catch(e=>console.warn(e))},
      err:m=>{if(m.data&&m.data.r==='full'){note2('ห้องเต็มแล้ว');leaveRoom()}},
      peers:ch=>{if(!this.hostId)return;const on=ch.peers.some(p=>Net.senderId(p)===this.hostId);if(!on&&this.snap)say('เจ้าของห้องหลุด รอสักครู่')}
    });
    this.hello();
    clearInterval(this.hi);this.hi=setInterval(()=>{if(!this.snap)this.hello()},2500);
    clearTimeout(this.watch);this.watch=setTimeout(()=>{if(online===this&&!this.snap){note2('ไม่เจอห้องนี้ หรือเจ้าของห้องไม่อยู่');leaveRoom()}},9000);
    showRoom(code,null,[],false);
  },
  hello(){Net.send('hello',{nm:myName(),pk:Net.Crypto.pub,chips:cfg.chips>0?cfg.chips:1000}).catch(()=>{})},
  async state(m){
    const d=m.data;if(online!==this||!d||typeof d!=='object')return;
    const from=Net.senderId(m);if(d.h!==from||(this.hostId&&from!==this.hostId))return;
    if(!CARD_GAMES.includes(d.g)){location.href='../#join='+this.code;return}   // ห้องเกมกระเบื้อง
    if(d.v<this.v)return;this.v=d.v;this.hostId=from;
    const box=d.hx&&d.hx[Net.selfId()];if(!box){this.hello();return}
    let snap;try{snap=JSON.parse(await Net.Crypto.open(d.hk,box))}catch(e){this.hello();return}
    this.snap=snap;this.show(snap);
  },
  send(id,a){if(this.ask!==id)return;Net.send('act',{t:'ans',id,a}).catch(()=>note2('ส่งไม่สำเร็จ ลองรีโหลด'))},
  show(S){
    if(S.wait){showRoom(this.code,S.g,S.names,false,S.started);return}
    if(this.peeking)return;
    for(const id of ['lobby','end','room'])$(id).hidden=true;
    const shape=S.g+JSON.stringify(S.seats.map(s=>[s.name,s.face,s.house]));
    cfg.game=S.g;practice=false;
    if(shape!==this.key.shape){
      this.key={shape};
      $('game').className=S.g+' net';$('coach').hidden=true;
      seats=S.seats.map((s,i)=>({name:s.name,face:s.face,house:s.house,human:true,chips:s.chips,cards:[],tilt:1,mood:0,took:[],st:freshStats()}));
      buildTable();$('board').replaceChildren();joker=null;heap=[];pile=[];melds=[];board=[];dmScore=null;
      startChips=seats[0].chips;this.ask=0;$('acts').replaceChildren();
    }
    round=S.round;pot=S.pot;dealer=S.dealer;
    S.seats.forEach((x,i)=>{const s=seats[i];s.chips=x.chips;s.open=x.open;s.won=x.won;s.sc=x.sc;s.born=x.born;s.fold=x.fold});
    /* กองกลาง */
    const bkey=JSON.stringify([S.board,S.mx,S.dm]),boardChanged=bkey!==this.key.board;this.key.board=bkey;
    if(boardChanged){
      if(S.g==='pk'){
        const fresh=S.board.length>board.length;board=S.board.map(card4);
        $('board').replaceChildren(...board.map(c=>miniCard(c,true)));if(fresh)snd.card();
      }
      if(S.g==='mx'){if(S.mx){joker=card4(S.mx.joker);heap=S.mx.top?[card4(S.mx.top)]:[];showHeap()}else{joker=null;heap=[];$('board').replaceChildren()}}
      if(S.g==='dm'){
        const more=S.dm.melds.length>melds.length;
        pile=S.dm.pile.map(card4);head=pile[S.dm.head]||null;melds=S.dm.melds.map(m=>({cards:m.c.map(card4),owner:m.o,run:m.run}));
        dmScore=S.dm.score;
        if(dmScore)showScore();else showFelt();
        if(more)snd.pile();
      }
    }
    /* ไพ่แต่ละคน */
    let squeeze=-1;
    S.seats.forEach((x,i)=>{
      const k=JSON.stringify([x.cards,x.open,S.g==='mx'&&S.mx&&S.mx.joker]);if(k===this.key['h'+i])return;
      const s=seats[i],before=s.cards.length,had=new Set(s.cards.map(cid));
      this.key['h'+i]=k;s.cards=x.cards.map(card4);
      if(s.cards.length>before)snd.card();
      if(i){paint(i);return}
      const last=s.cards.length-1;
      if(['pd','kk','pk'].includes(S.g)&&s.cards.length>before&&last>=1&&!had.has(cid(s.cards[last]))){squeeze=last;s.cards[last].up=false}
      if(S.g==='dm')dmHand();else if(S.g==='mx'&&joker&&s.cards.length)arrange();else paint(0);
      this.ask=0;   // ไพ่เปลี่ยน วาดปุ่มเลือกใหม่
    });
    S.seats.forEach((x,i)=>{
      const s=seats[i];
      if(x.tg)tag(i,x.tg[0],x.tg[1]);else if(S.g!=='dm'){tag(i,!i&&s.cards.length&&JUDGE[S.g]&&squeeze<0?judge(s.cards).name:'')}
      s.box.classList.toggle(i?'out':'fold',x.fold);s.box.classList.toggle('show',x.show);
      s.hc.classList.toggle('glow',S.done!==this.done&&x.won>0);
    });
    refresh();say(S.msg);
    if(S.turn===0&&this.key.turn!==0){snd.turn();buzz(15)}this.key.turn=S.turn;turn(S.turn);
    if(pot>(this.key.pot||0))snd.chip();this.key.pot=pot;
    /* เอฟเฟกต์ที่เกิดฝั่งเจ้าของห้อง */
    const top=S.fx.length?S.fx[S.fx.length-1][0]:0;
    if(this.fxSeen!==null)for(const [q,type,a,b,c] of S.fx){
      if(q<=this.fxSeen)continue;
      if(type==='say'&&seats[a]&&a)bubble(a,b);
      if(type==='float'&&seats[a]&&a)floatNum(seats[a].av,b,c);
      if(type==='banner'){banner(a,b);snd.wow()}
      if(type==='shake')shake();
    }
    this.fxSeen=Math.max(top,this.fxSeen||0);
    /* จบตา: เอฟเฟกต์ของเราเอง */
    if(this.done!==null&&S.done>this.done){
      const m=seats[0].won;if(m){floatNum($('mechips'),(m>0?'+':'−')+fmt(Math.abs(m)),m>0);if(m>0){snd.win();burst($('hand'),30);buzz([20,30,20])}else snd.lose()}
      say(S.msg+(m>0?' · คุณได้ '+fmt(m):m<0?' · คุณเสีย '+fmt(-m):''));
    }
    this.done=S.done;
    cfg.chips=seats[0].chips>0?seats[0].chips:1000;save();
    if(squeeze>=0){this.squeeze(squeeze);return}
    this.prompt(S.ask);
  },
  async squeeze(k){
    this.peeking=true;$('acts').replaceChildren();this.ask=0;
    try{say('บี้ไพ่ใบนี้ ค่อย ๆ ลาก');await peek(k);say('')}catch(e){if(e!==STOP)console.warn(e)}
    this.peeking=false;if(online===this&&this.snap)this.show(this.snap);
  },
  prompt(a){
    if(!a){if(this.ask){this.ask=0;$('acts').replaceChildren()}return}
    if(a.id===this.ask)return;
    const id=this.ask=a.id;
    if(a.k==='btn')ask(a.list.map((o,k)=>({t:o.t,c:o.c,v:k}))).then(v=>this.send(id,v));
    else if(a.k==='discard'){arrange();askDiscard().then(k=>{const c=seats[0].cards[k];this.send(id,{r:c.r,s:c.s})})}
    else if(a.k==='dmtake'){dmHand();dmAskTake().then(o=>this.send(id,o?{p:o.p,ids:o.m.map(cid).sort((x,y)=>x-y)}:{draw:1}))}
    else if(a.k==='dmmove'){dmHand();dmAskMove().then(m=>this.send(id,m.dark?{m:'dark'}:m.meld?{m:'meld',ids:m.meld.map(cid)}:{m:m.lay?'lay':'drop',ids:[cid(m.lay||m.drop)]}))}
  },
  askLeave(){confirmLeave('ออกจากห้อง?','ชิปของเราจำไว้ให้ บอทจะนั่งแทน')},
  async close(){
    clearInterval(this.hi);clearTimeout(this.watch);
    try{await Net.send('act',{t:'leave'})}catch(e){}
    await Net.leaveTable();
  }
};

/* ---------- ห้องรอและหน้าเลือกวง ---------- */
function showRoom(code,g,names,isHost,started){
  $('lobby').hidden=$('end').hidden=true;$('room').hidden=false;
  $('rCode').textContent=code.toUpperCase();
  $('rGame').textContent=g?GAMES[g].name:'กำลังเชื่อมต่อ...';
  $('rList').replaceChildren(...names.map((n,i)=>el('li','',faceOf(n)+' '+n+(i===0&&!isHost?' (เจ้าของห้อง)':''))));
  $('rBotsRow').hidden=!isHost;$('rStart').hidden=!isHost;
  if(isHost){
    const max=GAMES[g].max-(g==='bj'?1:0)-(names.length-1);
    $('rBots').replaceChildren(...Array.from({length:Math.max(0,max)+1},(_,k)=>new Option(k?'บอท '+k+' ตัว':'ไม่เอาบอท',k)));
    $('rBots').value=Math.min(cfg.netbots,max);
  }
  $('rNote').textContent=isHost?'ส่งรหัสหรือลิงก์ให้เพื่อน แล้วกดเริ่ม เครื่องนี้ต้องเปิดหน้าจอค้างไว้ตลอดวง':
    started?'วงเริ่มไปแล้ว จะได้นั่งตอนตาหน้า':'รอเจ้าของห้องกดเริ่ม';
}
function confirmLeave(h,p){
  sheet([el('h2','',h),el('p','',p)],'ออกเลย','อยู่ต่อ').then(ok=>{if(ok)leaveRoom()});
}
async function leaveRoom(){
  const o=online;if(!o)return;
  gen++;await o.close();online=null;
  for(const id of ['room','info','end'])$(id).hidden=true;
  seats=[];$('game').className='';
  try{Object.assign(cfg,{game:JSON.parse(localStorage.getItem(KEY)).game||cfg.game})}catch(e){}
  save();lobby();netUI();
}
async function needNet(){
  if(!Net||Net.state!=='on'){note2('ยังต่อเน็ตเกมไม่ได้');return false}
  for(let k=0;k<60&&!Net.selfId();k++)await new Promise(r=>setTimeout(r,60));
  return!!Net.selfId();
}
async function openRoom(){
  wake();if(online||!await needNet())return;
  online=Host;Host.uid=Net.selfId();
  try{await Host.open();Host.announce()}catch(e){console.warn(e);online=null;note2('เปิดห้องไม่สำเร็จ')}
}
async function joinRoom(code){
  wake();code=String(code||'').trim().toLowerCase();
  if(!/^[a-z0-9]{4}$/.test(code)){note2('รหัสห้องมี 4 ตัว');return}
  if(online||!await needNet())return;
  online=Guest;
  try{await Guest.join(code)}catch(e){console.warn(e);online=null;note2('เข้าห้องไม่สำเร็จ');$('room').hidden=true;$('lobby').hidden=false}
}
function netUI(){
  const on=!!Net&&Net.state==='on';
  $('nHost').disabled=$('nJoin').disabled=!on;
  $('nNote').textContent=on?'':!Net||Net.state==='off'?'ตอนนี้เล่นออนไลน์ไม่ได้ เล่นกับบอทได้ตามปกติ':'กำลังเชื่อมต่อ...';
  const rooms=on?Net.lobby.filter(x=>CARD_GAMES.includes(x.g)):[];
  $('nRooms').replaceChildren(...rooms.map(x=>{
    const b=el('button','ghost',x.host+' · '+GAMES[x.g].name+' · '+x.n+' คน · '+x.code.toUpperCase());b.onclick=()=>joinRoom(x.code);return b;
  }));
}

/* เอฟเฟกต์ที่ทุกคนควรเห็น ดักไว้ส่งต่อ */
const banner0=banner,shake0=shake,float0=floatNum,finish0=finish;
banner=(t,c)=>{banner0(resolve(t,0),c);if(online===Host)Host.fx(['banner',t,c])};
shake=()=>{shake0();if(online===Host)Host.fx(['shake'])};
floatNum=(at,t,g)=>{float0(at,t,g);if(online===Host){const i=seats.findIndex((s,k)=>s.av===at||(!k&&at===$('mechips')));if(i>=0)Host.fx(['float',i,t,g])}};
finish=(m,text)=>{Host.mute=1;try{finish0(m,text)}finally{Host.mute=0}};

cfg.netbots=cfg.netbots??2;
$('nName').value=nameStore.get();$('nName').oninput=e=>nameStore.set(e.target.value.slice(0,16));
$('nHost').onclick=openRoom;$('nJoin').onclick=()=>joinRoom($('nCode').value);
$('nCode').onkeydown=e=>{if(e.key==='Enter')joinRoom($('nCode').value)};
$('rBots').onchange=e=>{cfg.netbots=+e.target.value;save();Host.dirty()};
$('rStart').onclick=()=>Host.start();
$('rLeave').onclick=leaveRoom;
$('rCopy').onclick=()=>{
  const url=location.href.split('#')[0]+'#join='+$('rCode').textContent.toLowerCase();
  if(navigator.share)navigator.share({title:'เข้าวงไพ่',url}).catch(()=>{});
  else navigator.clipboard.writeText(url).then(()=>note2('คัดลอกลิงก์แล้ว'),()=>note2(url));
};
if(Net){
  let joined=false;
  Net.init(()=>{
    netUI();
    const m=location.hash.match(/^#join=([a-z0-9]{4})$/i);
    if(m&&!joined&&Net.state==='on'){joined=true;history.replaceState(null,'',location.pathname);joinRoom(m[1])}
  });
}
netUI();
