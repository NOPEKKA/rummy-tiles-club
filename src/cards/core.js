const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const rnd=n=>Math.random()*n|0,pick=a=>a[rnd(a.length)],fmt=n=>n.toLocaleString('en-US');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- ค่าที่จำไว้ ---------- */
const KEY='wongpai';
let cfg={game:'pd',coach:'off',seen:{},bots:4,dealer:'bot',rot:'3',ante:'10',deal:'3',spd:'1',sound:true,music:true,chips:1000,bet:10};
try{
  const old=JSON.parse(localStorage.getItem('pokdeng-game'));
  if(old&&old.chips&&old.chips[0]>0)cfg.chips=old.chips[0];
  Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)));
}catch(e){}
const save=()=>{if(demo)return;if(seats[0]&&!practice)cfg.chips=seats[0].chips;try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};

/* ---------- ไพ่และการนับ ---------- */
const RANK=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function newDeck(){
  const d=[];for(let s=0;s<4;s++)for(let r=1;r<14;r++)d.push({r,s});
  for(let i=51;i>0;i--){const j=rnd(i+1);[d[i],d[j]]=[d[j],d[i]]}
  return d;
}
const points=h=>h.reduce((a,c)=>a+(c.r<10?c.r:0),0)%10;
function shape(h){
  const r=h.map(c=>c.r).sort((a,b)=>a-b),qka=r[0]===1&&r[1]===12&&r[2]===13;
  return{r,flush:h.every(c=>c.s===h[0].s),tong:r[0]===r[2],run:qka||(r[1]===r[0]+1&&r[2]===r[1]+1&&r[0]!==1),
    sien:r[0]>10,high:r[0]===1?14:r[2]};
}
function pdHand(h){
  const p=points(h);
  if(h.length===2){
    const deng=h[0].s===h[1].s||h[0].r===h[1].r?2:1;
    return p>=8?{v:p===9?900:800,deng,name:'ป๊อก '+p,pok:true}:{v:p,deng,name:p?p+' แต้ม':'บอด'};
  }
  const s=shape(h);
  if(s.tong)return{v:700+s.high,deng:5,name:'ตอง '+RANK[s.r[0]]};
  if(s.run&&s.flush)return{v:600+s.high,deng:5,name:'สเตรทฟลัช'};
  if(s.run)return{v:500+s.high,deng:3,name:'เรียง'};
  if(s.sien)return{v:400,deng:3,name:'เซียน'};
  return{v:p,deng:s.flush?3:1,name:p?p+' แต้ม':'บอด'};
}
function kkHand(h){
  if(h.length<3)return{v:0,name:points(h)+' แต้ม'};
  const s=shape(h),p=points(h);
  const top=Math.max(...h.map(c=>(c.r===1?14:c.r)*4+3-c.s));
  const mk=(cat,main,name)=>({v:cat*1e6+main*1e3+top,name});
  if(s.tong)return mk(6,s.r[0]===3?99:s.high,'ตอง '+RANK[s.r[0]]);
  if(s.run&&s.flush)return mk(5,s.high,'สเตรทฟลัช');
  if(s.run)return mk(4,s.high,'เรียง');
  if(s.sien)return mk(3,0,'เซียน');
  if(s.flush)return mk(2,0,'สี');
  return mk(1,p,p?p+' แต้ม':'บอด');
}
const JUDGE={pd:pdHand,kk:kkHand};
const judge=h=>JUDGE[cfg.game](h);

/* ---------- วาดไพ่ ---------- */
const PIP=(()=>{const L=29,C=50,R=71,lr=(...y)=>y.flatMap(v=>[[L,v],[R,v]]),c=(...y)=>y.map(v=>[C,v]);
return{2:c(28,112),3:c(28,70,112),4:lr(28,112),5:[...lr(28,112),...c(70)],6:lr(28,70,112),7:[...lr(28,70,112),...c(49)],
8:[...lr(28,70,112),...c(49,91)],9:[...lr(28,56,84,112),...c(70)],10:[...lr(28,56,84,112),...c(42,98)]}})();
const red=c=>c.s===1||c.s===2;
function faceSVG(c){
  const u=(x,y,w,flip)=>`<use href="#s${c.s}" x="${x-w/2}" y="${y-w/2}" width="${w}" height="${w}"${flip?` transform="rotate(180 ${x} ${y})"`:''}/>`;
  let b='';
  if(c.r===1)b=u(50,70,46);
  else if(c.r<11)b=PIP[c.r].map(([x,y])=>u(x,y,19,y>70)).join('');
  else b=court(c,u);
  const ix=`<g class="ix"><text x="10" y="18" text-anchor="middle" font-size="${c.r===10?14:17}" font-weight="800">${RANK[c.r]}</text>${u(10,27,11)}<g transform="rotate(180 50 70)"><text x="10" y="18" text-anchor="middle" font-size="${c.r===10?14:17}" font-weight="800">${RANK[c.r]}</text>${u(10,27,11)}</g></g>`;
  return `<svg viewBox="0 0 100 140" fill="currentColor" role="img" aria-label="ไพ่">${b}${ix}</svg>`;
}
function bigCard(c,open){
  const e=el('div','big '+(open?(red(c)?'red ':'')+'flip':'back'));
  if(open)e.innerHTML=faceSVG(c);else e.style.color='#1b1b1b';
  return e;
}
function miniCard(c,open){
  if(!open)return el('div','m back');
  const e=el('div','m flip'+(red(c)?' red':''));
  e.innerHTML=`${RANK[c.r]}<svg fill="currentColor"><use href="#s${c.s}"/></svg>`;
  return e;
}

/* ---------- โต๊ะ ---------- */
const SPOT={1:[[.5,0]],2:[[.1,0],[.9,0]],3:[[0,.45],[.5,0],[1,.45]],4:[[0,.65],[.12,0],[.88,0],[1,.65]],
5:[[0,.85],[0,.3],[.5,0],[1,.3],[1,.85]],6:[[0,1],[0,.5],[.12,0],[.88,0],[1,.5],[1,1]],7:[[0,1],[0,.5],[0,0],[.5,0],[1,0],[1,.5],[1,1]]};
let practice=false,board=[];
let seats=[],deck=[],gen=0,round=0,dealer=0,pot=0,startChips=0,fast=false,best=null,wins=0;
const STOP=Symbol('stop');
let speed=1;
async function wait(ms){
  sync();const g=gen;await new Promise(r=>setTimeout(r,ms*speed*(fast?.4:1)));
  if(g!==gen)throw STOP;
}
function buildTable(){
  $('seats').replaceChildren();
  seats.forEach((s,i)=>{
    if(!i){s.box=$('me');s.hc=$('hand');s.tag=$('metag');s.cash=$('mechips');return}
    const [x,y]=cfg.game==='dm'?[seats.length===2?.5:(i-1)/(seats.length-2),0]:SPOT[seats.length-1][i-1],b=el('div','seat');
    b.style.left=`calc((100% - var(--sw))*${x})`;b.style.top=`calc((100% - var(--sh))*${y})`;
    const w=el('div','who');s.av=el('div','av');s.nm=el('div','nm');s.nt=document.createTextNode('');s.cash=el('span');
    s.nm.append(s.nt,s.cash);w.append(s.av,s.nm);
    b.onclick=()=>profile(i);s.hc=el('div','hc');s.tag=el('div','tag');b.append(w,s.hc,s.tag);s.box=b;$('seats').append(b);
  });
  refresh();
}
function refresh(){
  seats.forEach((s,i)=>{
    if(i){s.nt.data=s.name;s.av.textContent=s.face}
    s.cash.textContent='● '+fmt(Math.max(0,s.chips));
    s.box.classList.toggle('crown',(cfg.game==='pd'||cfg.game==='bj')&&i===dealer);s.box.classList.toggle('btn',cfg.game==='pk'&&i===dealer);
    if(s.house)s.cash.textContent='เจ้ามือ';
  });
  $('mename').textContent=(cfg.game==='pd'&&dealer===0?'👑 ':cfg.game==='pk'&&dealer===0?'Ⓓ ':'')+'คุณ';
  $('pot').replaceChildren(...(pot?[chipStack(pot),'กอง '+fmt(pot)]:[]));
  $('title').textContent=(demo?'ตัวอย่าง · ':practice?'ฝึก · ':'')+GAMES[cfg.game].name+(round?' · ตาที่ '+round:'');
}
/* ชื่อในข้อความ: แต่ละเครื่องเห็นตัวเองเป็น "คุณ" */
let msgRaw='',turnAt=-1,online=null;
const hum=i=>!!(seats[i]&&seats[i].human);
const N=i=>'\u0001'+i+'\u0001';
const resolve=(t,k)=>String(t).replace(/\u0001(\d+)\u0001/g,(m,i)=>+i===k?'คุณ':seats[+i]?seats[+i].name:'');
const sync=()=>{if(online&&online.host)online.dirty()};
const say=t=>{msgRaw=t;$('msg').textContent=resolve(t,0);sync()};
const chipStack=n=>{const d=el('div','stack'),k=Math.min(4,1+(n/80|0));for(let c=0;c<k;c++){const t=el('i');t.style.setProperty('--h',Math.min(7,2+(n/(30*(c+1))|0)));t.className='c'+c;d.append(t)}return d};
function turn(i){turnAt=i;seats.forEach((s,k)=>s.box.classList.toggle('turn',k===i))}
function tag(i,t,cls=''){seats[i].tg=[t,cls];sync();const e=seats[i].tag;e.textContent=t;e.className=(i?'tag ':'')+cls}
function talk(i,lines,p=1){
  if(!i||seats[i].human||Math.random()>p)return;
  bubble(i,Array.isArray(lines)?pick(lines):lines);
}
function bubble(i,text){
  const s=seats[i];if(s.bub)s.bub.remove();
  const b=s.bub=el('div','say',text);s.box.append(b);
  if(online&&online.host)online.fx(['say',i,text]);
  setTimeout(()=>b.remove(),1700*Math.max(.5,speed));
}
const crowd=i=>{
  const h=seats[i].hc,n=seats[i].cards.length,dm=cfg.game==='dm';h.classList.toggle('many',!dm&&n>3);
  if(dm&&!i){const w=parseFloat(getComputedStyle(h).getPropertyValue('--cw'))||68;h.style.setProperty('--st',Math.min(w-2,(h.clientWidth-w-2)/Math.max(1,n-1))+'px')}
};
function paint(i){
  const s=seats[i];
  s.hc.replaceChildren(...s.cards.map(c=>i?miniCard(c,s.open||c.up):bigCard(c,c.up)));crowd(i);
  [...s.hc.children].forEach(e=>e.classList.remove('flip'));
}
function clearTable(){
  seats.forEach((s,i)=>{s.cards=[];s.open=false;s.bet=0;s.fold=false;s.won=0;s.hraise=0;s.trap=false;s.plan='';s.took=[];s.box.classList.remove('out','fold');s.hc.classList.remove('glow');tag(i,'');paint(i)});
  turn(-1);seats.forEach(s=>s.tg=null);deck=newDeck();board=[];$('board').replaceChildren();
}
function fly(from,to,cls,text,ms=260){
  if(calm||speed===0)return Promise.resolve();
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),e=el('div','fly '+cls,text);
  document.body.append(e);
  const ew=e.offsetWidth/2,eh=e.offsetHeight/2,at=r=>`translate(${r.left+r.width/2-ew}px,${r.top+r.height/2-eh}px)`;
  const card=cls.includes('m'),mx=(a.left+b.left)/2,my=Math.min(a.top,b.top)-(card?18:46);
  const an=e.animate([{transform:at(a)+(card?' rotate(-25deg)':'')},{transform:at({left:mx+(a.width+b.width)/4,top:my+(a.height+b.height)/4,width:0,height:0})+(card?' rotate(120deg)':' scale(1.25)'),offset:.5},{transform:at(b)+(card?' rotate(360deg)':'')}],{duration:ms*speed*(fast?.4:1),easing:'ease-out',fill:'forwards'});
  return an.finished.catch(()=>{}).then(()=>e.remove());
}
async function give(i){
  const c=deck.pop();snd.card();
  await fly($('deck'),seats[i].hc,'m back','',230);await wait(20);
  seats[i].cards.push(c);
  seats[i].hc.append(i?miniCard(c,false):bigCard(c,false));crowd(i);
}
const who=(from,n=seats.length)=>Array.from({length:n},(_,k)=>(from+k)%n);
async function dealRound(from,n){for(let k=0;k<n;k++)for(const i of who(from))await give(i)}
async function money(a,b){snd.chip();await Promise.all([0,1,2].map(k=>new Promise(r=>setTimeout(r,speed*k*55)).then(()=>fly(a,b,'chip c'+k,'',360))))}
const spot=i=>i?seats[i].av:$('mechips');

/* ---------- ปุ่มของเรา ---------- */
function ask(list){
  return new Promise(res=>{
    $('acts').replaceChildren(...list.map(o=>{
      const b=el('button',o.c||'',o.t);
      b.onclick=()=>{if(o.keep)return o.keep();$('acts').replaceChildren();res(o.v)};
      return b;
    }));
    if(demo&&!demo.hold)hush(press($('acts').querySelector('.main')||$('acts').firstChild));
  });
}
/* บี้ไพ่: ลากหลังไพ่ออกเอง ยังไม่เห็นเลขมุมจนกว่าจะเปิดสุด */
async function peek(k){
  const s=seats[0],c=s.cards[k],old=s.hc.children[k],card=bigCard(c,true);
  card.className='big hide'+(red(c)?' red':'');
  const cov=el('div','cover back');card.append(cov);old.replaceWith(card);
  const g=gen;
  await new Promise(res=>{
    let x=0,y=0,on=false,done=false;
    const open=(dx,dy)=>{
      if(done)return;done=true;c.up=true;card.classList.remove('hide');$('acts').replaceChildren();
      const end=()=>{cov.remove();res()};snd.card();buzz(20);
      if(calm||speed===0||!cov.animate)return end();
      cov.animate([{transform:cov.style.transform||'none',opacity:1},{transform:`translate(${dx*3}px,${dy*3}px) rotate(12deg)`,opacity:0}],{duration:220}).onfinish=end;
    };
    cov.onpointerdown=e=>{on=true;x=e.clientX;y=e.clientY;cov.setPointerCapture(e.pointerId);cov.classList.add('drag');cov.style.transition=''};
    cov.onpointermove=e=>{
      if(!on||done)return;const dx=e.clientX-x,dy=e.clientY-y;
      cov.style.transform=`translate(${dx}px,${dy}px) rotate(${dx*.04}deg)`;
      if(Math.hypot(dx/card.offsetWidth,dy/card.offsetHeight)>.8){on=false;open(dx,dy)}
    };
    cov.onpointerup=cov.onpointercancel=()=>{if(done)return;on=false;cov.style.transition='transform .2s';cov.style.transform='';cov.classList.remove('drag')};
    if(demo)hush(peel(cov,()=>open(60,-10)));
    else{ask([{t:'เปิดเลย',v:1,c:'wide'}]).then(()=>open(60,-40));if(online)setTimeout(()=>open(60,-40),online.host?15000:12000)}
  });
  if(g!==gen)throw STOP;
  tag(0,judge(s.cards.filter(q=>q.up)).name);
}
async function myCards(squeezeFrom){ // ใบแรก ๆ หงายให้ ใบสุดท้ายลุ้นเอง
  const s=seats[0];
  for(let k=0;k<s.cards.length;k++){
    if(s.cards[k].up)continue;
    if(k<squeezeFrom){s.cards[k].up=true;s.hc.children[k].replaceWith(bigCard(s.cards[k],true));snd.card();await wait(260)}
    else{say('บี้ไพ่ใบนี้ ค่อย ๆ ลาก');await peek(k)}
  }
  tag(0,judge(s.cards).name);say('');
}
async function reveal(i,slow){
  const s=seats[i];if(s.open)return;if(!i){s.open=true;sync();return}
  for(let k=0;k<s.cards.length;k++){
    const last=k===s.cards.length-1;
    if(slow&&last){snd.drum();await wait(420);snd.drum();await wait(420)}
    s.cards[k].up=true;s.hc.children[k].replaceWith(miniCard(s.cards[k],true));snd.card();await wait(slow?300:140);
  }
  s.open=true;
}
const pdName=e=>e.name+(e.deng>1?' '+e.deng+' เด้ง':'');

function finish(m,text){
  say(text);if(online&&online.host)online.settle();seats.forEach(s=>s.hc.classList.toggle('glow',s.won>0));if(m)floatNum($('mechips'),(m>0?'+':'−')+fmt(Math.abs(m)),m>0);
  if(m>0){const big=m>=startChips*.15;big?snd.big():snd.win();burst($('hand'),big?46:20);if(big)banner('+'+fmt(m),'gold');wins++;buzz([20,30,20,30,60])}else if(m<0)snd.lose();
  const h=seats[0];if(h.cards.length&&m>0&&(!best||m>best.m))best={m,name:judge(h.cards).name};
}

