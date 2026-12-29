/* ---------- ตาตัวอย่าง ---------- ครูเล่นบนโต๊ะจริงให้ดู หยุดอธิบายทีละจังหวะ
   ใช้เลขสุ่มแบบกำหนดต้นทาง ทุกคนจึงเห็นตาเดียวกันที่เลือกไว้ว่าสอนได้ครบ */
let demo=null;
const DEMO={pd:{bots:2,seed:9},kk:{bots:2,seed:6},pk:{bots:3,seed:11},bj:{bots:1,seed:30},mx:{bots:2,seed:1},dm:{bots:2,seed:10}};
const realRandom=Math.random;
const seeded=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function note(key,text,focus){
  if(!demo||(key&&demo.seen.has(key)))return;if(key)demo.seen.add(key);demo.log.push(text);
  const g=gen,b=$('coach'),n=el('button','next','ต่อไป');b.hidden=false;b.replaceChildren(n,el('b','','ตัวอย่าง'),el('span','',text));
  if(focus)focus.classList.add('spot');
  await new Promise(r=>{n.onclick=r;if(speed===0)setTimeout(r)});
  if(focus)focus.classList.remove('spot');n.remove();if(g!==gen)throw STOP;
}
const finger=el('div','finger','👆');finger.hidden=true;document.body.append(finger);
async function press(e){
  if(!e)return;const r=e.getBoundingClientRect(),x=Math.min(innerWidth-30,r.left+Math.min(r.width/2,r.width>80?999:16)),y=r.top+r.height*.6;
  finger.hidden=speed===0;finger.style.transform=`translate(${x-12}px,${y}px)`;await wait(600);
  finger.classList.add('tap');await wait(180);finger.classList.remove('tap');e.click();await wait(120);finger.hidden=true;
}
const hush=p=>p.catch(e=>{if(e!==STOP)throw e});
async function peel(cov,open){ // บี้ไพ่ให้ดู
  if(speed!==0){
    const r=cov.getBoundingClientRect();finger.hidden=false;finger.style.transform=`translate(${r.left+r.width/2}px,${r.top+r.height*.6}px)`;await wait(500);
    cov.style.transition=finger.style.transition='transform 1.5s ease-in';cov.style.transform=`translate(${r.width*.62}px,-6px) rotate(3deg)`;
    finger.style.transform=`translate(${r.left+r.width*1.12}px,${r.top+r.height*.6-6}px)`;await wait(1500);finger.style.transition='';finger.hidden=true;
  }
  open();
}
async function demoAsk(list,a,asker){
  demo.hold=true;const p=asker(list);demo.hold=false;demo.picks.push(a.best);
  await note('',`ตาเรา ครูเลือก "${a.best}" ${a.why}`);
  if(a.drive)await a.drive();
  else{let k=list.findIndex(o=>a.is(o.v));if(k<0)k=list.findIndex(o=>a.ok(o.v));await press($('acts').children[Math.max(0,k)])}
  return p;
}
function endDemo(){ // คืนค่าทุกอย่างให้เหมือนก่อนดู
  if(!demo)return;Math.random=realRandom;Object.assign(cfg,demo.cfg);demo=null;finger.hidden=true;gen++;seats=[];$('game').classList.remove('demo');
}
async function startDemo(g,seed=DEMO[g].seed,spd='1'){
  wake();const keep={...cfg};
  demo={cfg:keep,seen:new Set(),log:[],picks:[],hold:false};
  Object.assign(cfg,{game:g,bots:DEMO[g].bots,ante:'10',deal:'3',rot:'0',dealer:'bot',coach:'show',bet:10,spd});
  Math.random=seeded(seed);
  sit(async()=>{
    try{
      const G=GAMES[g];$('game').classList.add('demo');
      await note('',G.goal);await G.play();
      const r={won:seats[0].won,picks:demo.picks,notes:demo.log.length,round:1};if(speed===0){window.demoResult=r;return}
      await note('','จบหนึ่งตาแล้ว ตาต่อไปลองเล่นเองได้เลย');
      const go=await sheet([el('h2','','จบตัวอย่าง '+G.name),el('p','','ลองเล่นเองโดยมีครูช่วยไหม ใช้ชิปฝึก ไม่กระทบชิปจริง')],'ลองเล่น มีครูช่วย','กลับหน้าเลือกวง');
      endDemo();if(go){cfg.game=g;cfg.coach='show';save();sit()}else lobby();
    }catch(e){if(e!==STOP)throw e}
  });
}
