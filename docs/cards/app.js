/* ---------- หน้าเลือกวงและการวนเล่น ---------- */
const GAMES={pd:{ic:'9s Kd',goal:'ป็อกเด้ง: ทำแต้มให้ใกล้ 9 กว่าเจ้ามือ',name:'ป็อกเด้ง',sub:'วัดกับเจ้ามือ จั่วได้ใบเดียว',play:()=>playPD(),max:7},kk:{ic:'3s 3h 3d',goal:'เก้าเก: ไพ่ 3 ใบใหญ่สุดกินกอง หรือเกจนคนอื่นหมอบหมดก็ชนะ',name:'เก้าเก',sub:'3 ใบ เกทับ บลัฟ',play:()=>playKK(),max:7},
pk:{ic:'As Ks',goal:'โป๊กเกอร์: ไพ่ในมือ 2 ใบรวมกับไพ่กลาง 5 ใบ ใครได้มือใหญ่สุดกินกอง',name:'โป๊กเกอร์',sub:'เท็กซัสโฮลเอ็ม ลุ้นไพ่กลาง',play:()=>playPK(),max:7},bj:{ic:'Ah Js',goal:'แบล็กแจ็ก: รวมแต้มให้ใกล้ 21 กว่าเจ้ามือ แต่ห้ามเกิน',name:'แบล็กแจ็ก',sub:'ใกล้ 21 สุด ห้ามแตก',play:()=>playBJ(),max:7},mx:{ic:'4d 6c',goal:'ผสมสิบ: จับคู่ไพ่ให้ครบ 3 คู่ก่อนใคร',name:'ผสมสิบ',sub:'จับคู่ให้ครบ 3 คู่ก่อนใคร',play:()=>playMX(),max:5},
dm:{ic:'5h 6h 7h',goal:'ดัมมี่: ลงไพ่เป็นชุดเก็บแต้ม ใครแต้มสูงสุดตอนจบชนะ',name:'ดัมมี่',sub:'เก็บ ลงชุด ฝาก น็อก',play:()=>playDM(),max:3}};
async function table(){
  try{
    for(;;){
      if(online&&online.host)online.between();
      await GAMES[cfg.game].play();
      save();drift();
      if(online)for(let i=0;i<seats.length;i++)if(hum(i)&&seats[i].chips<=0){seats[i].chips=1000;say(N(i)+' ยืมชิปมาใหม่ 1,000');refresh();await wait(900)}
      if(seats[0].chips<=0){await wait(1200);return ending(true)}
      for(let i=1;i<seats.length;i++)if(seats[i].chips<=0&&!seats[i].human){
        const s=seats[i];if(s.house){s.chips=100000;continue}
        talk(i,'หมดตูด กลับก่อน');await wait(1100);
        const n=newFolk();for(const k of ['name','face','p','chips','tilt','mood','grudge','st'])s[k]=n[k];
        refresh();voice(i,'hello');await wait(500);
      }
    }
  }catch(e){if(e!==STOP)throw e}
}
function sit(run=table){
  wake();
  gen++;practice=cfg.coach!=='off';score={ok:0,all:0};
  speed=+cfg.spd;round=0;pot=0;fast=false;best=null;wins=0;
  if(cfg.chips<=0)cfg.chips=1000;
  const G=GAMES[cfg.game],n=Math.min(cfg.bots,G.max);
  seats=[{name:'คุณ',chips:practice?1000:cfg.chips,cards:[],bet:0,tilt:1,mood:0,st:freshStats(),took:[]}];
  for(let i=0;i<n;i++)seats.push(newFolk());
  if(cfg.game==='bj'){dealer=Math.ceil(n/2);Object.assign(seats[dealer],{name:'ดีลเลอร์',face:'🎩',house:true,p:null,chips:100000})}
  else dealer=cfg.game==='pd'?(cfg.dealer==='me'?0:1):rnd(seats.length);
  startChips=seats[0].chips;
  $('game').className=cfg.game+(practice?' train':'');$('coach').hidden=!practice;
  if(practice)coachSay('ครูนั่งอยู่ข้าง ๆ',cfg.coach==='show'?'ถึงตาเราเมื่อไรจะบอกว่าควรทำอะไร เพราะอะไร':'ตัดสินใจเองก่อน แล้วค่อยดูเฉลย');
  $('lobby').hidden=$('end').hidden=true;$('acts').replaceChildren();
  buildTable();clearTable();
  say(cfg.game==='pd'?(dealer?seats[dealer].name+' เป็นเจ้ามือ':'คุณเป็นเจ้ามือ'):'นั่งครบวงแล้ว');save();run();
}
async function begin(){
  const k='demo_'+cfg.game;
  if(!cfg.seen[k]){
    wake();cfg.seen={...cfg.seen,[k]:1};save();
    if(await sheet([el('h2','',GAMES[cfg.game].name),el('p','','เล่นเกมนี้ครั้งแรก ดูครูเล่นให้ดูหนึ่งตาก่อนไหม')],'ดูตัวอย่างก่อน','เล่นเลย'))return startDemo(cfg.game);
  }
  sit();
}
function ending(bust){
  if(online)return online.askLeave();
  const net=seats[0].chips-startChips;
  $('eh').textContent=bust?'หมดตัก!':'ลุกจากวง?';
  $('en').textContent=(net>0?'+':net<0?'−':'')+fmt(Math.abs(net));$('en').className='big3 '+(net>0?'good':net<0?'bad':'');
  $('ep').textContent=`เล่นไป ${round} ตา ได้ ${wins} ตา`+(best?` ตาที่ได้เยอะสุด +${fmt(best.m)} (${best.name})`:'')
    +(practice&&score.all?` ตัดสินใจตรงกับครู ${score.ok} จาก ${score.all} ครั้ง (${pct(score.ok/score.all)})`:'');
  $('eGo').textContent=bust?(practice?'เริ่มฝึกใหม่':'ยืมเพื่อน 1,000 เล่นต่อ'):'เล่นต่อ';
  $('eGo').onclick=()=>{if(bust){if(!practice)cfg.chips=1000;sit()}else $('end').hidden=true};
  $('eBack').textContent=bust?'พอก่อน':'ลุกเลย';
  $('eBack').onclick=()=>{gen++;if(bust&&!practice)seats[0].chips=1000;save();seats=[];lobby()};
  $('end').hidden=false;
}
function lobby(){
  $('end').hidden=true;$('lobby').hidden=false;$('acts').replaceChildren();
  $('purse').textContent='มีชิป '+fmt(cfg.chips)+' ใช้ต่อกันได้ทุกวง';
  document.querySelectorAll('#games button').forEach(b=>{b.classList.toggle('on',b.dataset.g===cfg.game);b.setAttribute('aria-pressed',b.dataset.g===cfg.game)});
  document.querySelectorAll('[data-for]').forEach(e=>e.hidden=!e.dataset.for.split(' ').includes(cfg.game));
  document.querySelectorAll('#oCoach button').forEach(b=>{b.classList.toggle('on',b.dataset.v===cfg.coach);b.setAttribute('aria-pressed',b.dataset.v===cfg.coach)});
  $('coachNote').textContent={off:'เล่นด้วยชิปของเรา ไม่มีคำแนะนำ',show:'ครูบอกทุกตาว่าควรทำอะไร ใช้ชิปฝึก ไม่กระทบชิปจริง',quiz:'เราเลือกก่อน ครูเฉลยทีหลัง ใช้ชิปฝึก ไม่กระทบชิปจริง'}[cfg.coach];
  $('anteL').textContent=cfg.game==='pk'?'สมอลบลายด์':cfg.game==='mx'?'ลงกองคนละ':cfg.game==='dm'?'แต้มห่างทุก 50 จ่าย':'ค่าต๋ง';
  const m=GAMES[cfg.game].max;$('oBots').replaceChildren(...Array.from({length:m},(_,k)=>new Option(cfg.game==='bj'?(k?'เรา + เพื่อน '+k:'เรากับดีลเลอร์'):'เรา + บอท '+(k+1),k+1)));
  $('oBots').value=Math.min(cfg.bots,m);
}
$('games').append(...Object.entries(GAMES).map(([k,g])=>{const b=el('button');b.dataset.g=k;b.append(row(g.ic),el('b','',g.name),el('span','',g.sub));b.onclick=()=>{cfg.game=k;save();lobby()};return b}));
document.querySelectorAll('#oCoach button').forEach(b=>b.onclick=()=>{cfg.coach=b.dataset.v;save();lobby()});
for(const [id,k] of [['oBots','bots'],['oDealer','dealer'],['oRot','rot'],['oAnte','ante'],['oDeal','deal'],['oSpd','spd']]){
  $(id).value=cfg[k];$(id).onchange=e=>{cfg[k]=k==='bots'?+e.target.value:e.target.value;save()};
}
const sndLabel=()=>{$('snd').textContent=!cfg.sound?'เสียง: ปิด':cfg.music?'เสียง + เพลง':'เสียง: ไม่มีเพลง'};
$('snd').onclick=()=>{if(!cfg.sound)cfg.sound=cfg.music=true;else if(cfg.music)cfg.music=false;else cfg.sound=false;sndLabel();save()};
$('leave').onclick=()=>{if(online)return online.askLeave();if(demo){endDemo();lobby()}else ending(false)};
$('sit').onclick=begin;$('sit').addEventListener('pointerdown',wake);$('how').onclick=()=>lesson(cfg.game);$('demo').onclick=()=>startDemo(cfg.game);
$('refill').onclick=()=>{cfg.chips=1000;seats=[];save();lobby()};
addEventListener('resize',()=>{if(seats[0]&&seats[0].hc)crowd(0)}); // หมุนจอหรือย่อหน้าต่าง
/* คีย์บอร์ดบนคอม: เลขตามปุ่ม, Enter หรือเว้นวรรค = ปุ่มหลัก */
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.sheet:not([hidden])'))return;
  const go=e.key==='Enter'||e.key===' ';if(go&&document.activeElement&&document.activeElement.tagName==='BUTTON')return;
  const nx=$('coach').querySelector('.next'),b=[...$('acts').children];let t=null;
  if(go)t=nx||(!demo&&(b.find(x=>x.classList.contains('main'))||(b.length===1&&b[0])));
  else if(!demo&&/^[1-9]$/.test(e.key))t=b[e.key-1];
  if(t&&!t.disabled){e.preventDefault();t.click()}
});
sndLabel();lobby();
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
