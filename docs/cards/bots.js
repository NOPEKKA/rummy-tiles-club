/* ---------- นิสัยบอท ----------
   ชื่อเป็นแค่หน้าตากับสำเนียง นิสัยสุ่มใหม่ทุกครั้งที่นั่ง และค่อย ๆ เปลี่ยนระหว่างเล่น
   loose = ใจถึง ชอบตาม, aggr = ชอบเก, bluff = บลัฟ, trap = มีไพ่ดีแล้วแกล้งเงียบ,
   tilt = หัวร้อนง่าย, read = จำนิสัยคนอื่น, size = ขนาดเงินที่เก
   talky = พูดเรื่องไพ่บ่อยแค่ไหน, honest = โอกาสที่พูดจริง */
const P=(name,face,lines)=>({name,face,lines});
const between=(a,b)=>a+Math.random()*(b-a);
const rollStyle=()=>({loose:between(.2,.9),aggr:between(.15,.95),bluff:.03+.5*Math.random()**1.6,trap:between(0,.9),
  tilt:between(0,1),read:between(0,1),size:between(.4,1.3),talky:between(.2,1),honest:between(.1,.9)});
function makeStyle(lines){
  return{...rollStyle(),lines,get act(){return Math.random()>this.talky?0:Math.random()<this.honest?1:-1}};
}
function drift(){ // บางตาก็เปลี่ยนแนวเล่น จะได้จับทางตายตัวไม่ได้
  for(const s of seats)if(s.p&&Math.random()<.12){const n=rollStyle();for(const k in n)s.p[k]=(s.p[k]+n[k])/2}
}
const FOLK=[
P('ป้าแดง','👵',
 {raise:['ป้าขอเพิ่มนิดนึงนะลูก'],weak:['ไพ่ป้าแย่จัง','ป้าแก่แล้ว ใจอ่อน'],strong:['ระวังป้านะลูก'],call:['ป้าดูด้วยคน'],fold:['ป้าไปหุงข้าวก่อน'],win:['ขอบใจนะลูก ๆ'],lose:['เออ เก่งกว่าป้า'],trap:['เกใส่ป้าเหรอ ป้าทับจ้ะ']}),
P('ลุงชัย','👴',
 {raise:['ตานี้ลุงมีจริงนะ'],call:['ขอดูหน่อยเถอะ','ลุงไม่เชื่อ'],fold:['ลุงยอมก็ได้'],weak:['อืม... ไม่สวยเลย'],strong:['ไพ่ลุงดีนะเตือนไว้'],lose:['รู้งี้ไม่ดูดีกว่า'],win:['เห็นไหม ลุงว่าแล้ว']}),
P('เจ๊หมวย','💁‍♀️',
 {raise:['มาค่ะ ใครกล้า'],strong:['ตานี้เจ๊มีของนะ','หมอบไปเถอะลูก'],weak:['อุ๊ย เจ๊กลัวจัง'],call:['แค่นี้เจ๊ไหว'],fold:['เจ๊ให้ตานึง'],bluffed:['เจ๊ไม่มีอะไรเลย 555'],win:['บอกแล้วไม่เชื่อเจ๊'],lose:['โกงหรือเปล่าเนี่ย']}),
P('ไอ้ตี๋','😎',
 {raise:['บวก!','เล็ก ๆ ไม่ ใหญ่ ๆ ทำ','ใจป่าว'],call:['ตามดิ รอไร'],fold:['เซ็ง ผ่าน'],allin:['เทหมดหน้าตัก ใจป่าว!'],win:['ง่าย ๆ'],lose:['ตาเดียวก็คืนทุน'],strong:['ของดีเว้ย'],weak:['ไพ่กากว่ะ']}),
P('น้าเปี๊ยก','🧔',
 {raise:['น้าขอนิดเดียว'],trap:['เข้าทางน้าพอดี','รอคำนี้อยู่เลย'],weak:['น้าตามเฉย ๆ นะ','ไพ่งั้น ๆ อะ'],strong:['น้าว่าน้าได้'],call:['ตามก็ได้'],fold:['น้าถอย'],win:['ติดกับแล้วไอ้หนู'],lose:['พลาดท่าซะแล้ว']}),
P('นุ่น','👧',
 {raise:['อันนี้ต้องเกใช่ไหมคะ'],strong:['กรี๊ด ไพ่สวยมาก','หนูว่าหนูชนะ'],weak:['ทำไงดี ไพ่ไม่ดีเลย'],call:['ตาม... มั้งคะ'],fold:['หนูกลัว ไม่เอาแล้ว'],win:['ได้ด้วยอะ!'],lose:['งืออ']}),
P('บอย','🧢',
 {raise:['เก! ไม่ต้องคิด'],call:['ตามโว้ย'],fold:['โด่ว ไพ่อะไรเนี่ย'],tilt:['เอาคืน!','ไม่ยอมเว้ย','ทบเลย!'],win:['ต้องงี้ดิ!'],lose:['โว้ย!!','อีกแล้วเหรอ'],allin:['หมดนี่แหละ!']}),
P('ช่างหนุ่ย','👷',
 {raise:['คำนวณแล้วคุ้ม'],call:['ราคานี้ตามได้'],fold:['ไม่คุ้ม'],win:['ตามสูตร'],lose:['เปอร์เซ็นต์มันก็พลาดได้'],strong:['เกินครึ่งครับ'],weak:['ไม่น่ารอด']}),
P('พี่ก้อย','👩‍🦰',
 {raise:['เห็นหน้าก็รู้แล้ว','ลองดูว่าจะหมอบไหม'],call:['ไม่เชื่อหรอก'],fold:['อันนี้มีจริง พี่ไม่ยุ่ง'],strong:['พี่ว่าพี่นำอยู่'],weak:['ตานี้พี่แค่มาดู'],win:['อ่านออกหมดแหละ'],lose:['อ่านพลาดไปนิด']}),
P('เฮียเล้ง','🤵',
 {raise:['เฮียลงหนักหน่อยนะ','เงินเล็กเฮียไม่เล่น'],call:['เศษเงิน'],fold:['ให้เด็กมันเล่น'],allin:['หมดนี่ก็แค่ค่าข้าว'],win:['เลี้ยงข้าวทุกคน'],lose:['ช่างมัน เดี๋ยวก็มา'],strong:['เฮียมั่นใจ'],weak:['เฮียเล่นขำ ๆ']})];
const COMMON={raise:['เก!','ทับอีก'],strong:['มาเลย'],weak:['อืม...'],call:['ตาม'],fold:['หมอบ'],check:['ผ่าน','เช็ค'],win:['เฮง ๆ'],lose:['ซวยจริง'],trap:['ทับ!'],allin:['หมดตัก!'],
 tilt:['ขอคืนทุน'],hit:['จั่ว','ขอใบนึง','เอามาอีกใบ'],stay:['อยู่','พอแล้ว'],bluffed:['บลัฟจ้า 555','หลอกเฉย ๆ'],caught:['จับบลัฟได้แล้ว','ที่แท้ก็ลม'],bust:['แตก!','เกินซะงั้น'],hello:['ขอเล่นด้วยคน','มา ๆ แจกเลย'],revenge:['ตานี้ขอเอาคืน','รอมานานแล้ว']};
const voice=(i,k,p=1)=>i&&seats[i].p&&talk(i,seats[i].p.lines[k]||COMMON[k]||COMMON.weak,p);
const freshStats=()=>({n:0,r:0,face:0,f:0,bl:0,sd:0});
function newFolk(){
  const used=seats.map(s=>s&&s.name),p=pick(FOLK.filter(x=>!used.includes(x.name)));
  return{name:p.name,face:p.face,p:makeStyle(p.lines),chips:Math.random()<.15?1500+rnd(6)*100:600+rnd(9)*100,cards:[],open:false,bet:0,tilt:1,mood:0,grudge:-1,st:freshStats(),took:[]};
}
// อารมณ์หลังจบตา: แพ้หนักแล้วร้อน จำคนที่กินเงินไป
function feel(i,net,who){
  const s=seats[i];if(!i||!s.p)return;
  if(net)floatNum(s.av,(net>0?'+':'−')+fmt(Math.abs(net)),net>0);
  if(net<0){s.mood=Math.min(1,s.mood+s.p.tilt*Math.min(.7,.2-net/(s.chips-net+1)));if(-net>s.chips*.1)s.grudge=who}
  else{s.mood*=.5;if(net>0)s.grudge=-1}
  if(net===0)s.mood*=.8;
}

/* ---------- โอกาสชนะ: สุ่มไพ่ที่มองไม่เห็นทั้งหมด ไม่รับไพ่คนอื่นเข้ามา ---------- */
const VAL=c=>c.r===1?14:c.r;
function straightTop(m){if(m&1<<14)m|=2;for(let h=14;h>4;h--)if((m>>(h-4)&31)===31)return h;return 0}
const PKN=['ไพ่สูง','คู่','สองคู่','ตอง','สเตรท','ฟลัช','ฟูลเฮาส์','โฟร์การ์ด','สเตรทฟลัช'];
function pkHand(cs){
  const n=new Array(15).fill(0),sm=[0,0,0,0],sc=[0,0,0,0];let m=0;
  for(const c of cs){const v=VAL(c);n[v]++;m|=1<<v;sm[c.s]|=1<<v;sc[c.s]++}
  const enc=(cat,...k)=>{let v=cat;for(let i=0;i<5;i++)v=v*15+(k[i]||0);const a=k[0];return{v,cat,name:cat===8&&a===14?'รอยัลฟลัช':PKN[cat]+([0,1,3,7].includes(cat)?' '+RANK[a===14?1:a]:'')}};
  const f=sc.findIndex(x=>x>4),tops=(mask,k,skip=[])=>{const o=[];for(let v=14;v>1&&o.length<k;v--)if(mask>>v&1&&!skip.includes(v))o.push(v);return o};
  if(f>=0){const t=straightTop(sm[f]);if(t)return enc(8,t)}
  const g=k=>{const o=[];for(let v=14;v>1;v--)if(n[v]===k)o.push(v);return o},q=g(4),t=g(3),p=g(2);
  if(q.length)return enc(7,q[0],...tops(m,1,[q[0]]));
  if(t.length&&(t.length>1||p.length))return enc(6,t[0],Math.max(t[1]||0,p[0]||0));
  if(f>=0)return enc(5,...tops(sm[f],5));
  const st=straightTop(m);if(st)return enc(4,st);
  if(t.length)return enc(3,t[0],...tops(m,2,[t[0]]));
  if(p.length>1)return enc(2,p[0],p[1],...tops(m,1,p.slice(0,2)));
  if(p.length)return enc(1,p[0],...tops(m,3,[p[0]]));
  return enc(0,...tops(m,5));
}
const cid=c=>c.r*4+c.s;
function equity(game,mine,table,n,sims){
  const seen=new Set([...mine,...table].map(cid)),d=newDeck().filter(c=>!seen.has(cid(c)));
  const size=game==='pk'?2:3,val=game==='pk'?h=>pkHand(h).v:h=>kkHand(h).v;let w=0;
  for(let k=0;k<sims;k++){
    let x=0;const draw=()=>{const j=x+rnd(d.length-x),c=d[j];d[j]=d[x];d[x++]=c;return c};
    const bd=table.slice();if(game==='pk')while(bd.length<5)bd.push(draw());
    const me=mine.slice();while(me.length<size)me.push(draw());
    const mv=val(me.concat(bd));let tie=1,ok=true;
    for(let o=0;o<n;o++){const h=bd.slice();for(let q=0;q<size;q++)h.push(draw());const v=val(h);if(v>mv){ok=false;break}if(v===mv)tie++}
    if(ok)w+=1/tie;
  }
  return w/sims;
}

/* ---------- สมองตอนเกทับ ----------
   รับแค่ view = ไพ่ตัวเอง + ของที่ทุกคนบนโต๊ะเห็น ฟังก์ชันนี้ไม่แตะ seats เลย */
function decide(v,p,mem){
  const n=v.opp.length,eq0=equity(v.game,v.cards,v.board,n,n>4?110:170),R=Math.random,fair=1/(n+1);
  // คนที่เกน่าเชื่อแค่ไหน ดูจากประวัติที่เห็นกันทั้งวง
  let press=0;
  for(const o of v.opp)if(o.raised){
    const rate=(o.st.r+1)/(o.st.n+4),liar=(o.st.bl+.4)/(o.st.sd+2);
    press+=.09*(1-p.read*Math.min(1,rate*1.3+liar))*Math.min(1.6,.6+o.raised/(v.pot||1));
  }
  const eq=Math.max(0,eq0-press),odds=v.need/(v.pot+v.need||1),heavy=v.need/(v.chips||1);
  const foldy=v.opp.reduce((t,o)=>t*((o.st.f+1)/(o.st.face+3)),1); // โอกาสที่ทุกคนจะหมอบ
  const canRaise=v.chips>v.need+v.last&&v.raises<5&&v.opp.some(o=>o.chips>0);
  const size=k=>Math.min(v.chips-v.need,Math.max(v.last,Math.round((v.pot+v.need)*k*(.75+R()*.5)/5)*5||5));
  const monster=eq0>Math.max(.72,fair*2.3),good=eq>Math.min(.78,fair*(1.75-p.aggr*.45));
  if(canRaise){
    if(monster&&mem.trap)return{raise:size(p.size*1.3),why:'trap'};           // กับดักทำงาน
    if(monster&&!v.final&&R()<p.trap)return{call:true,why:'slow'};            // ซุ่ม
    if(good&&R()<.35+p.aggr*.55)return{raise:heavy>.35||(monster&&R()<.12)?v.chips-v.need:size(p.size),why:'value'};
    let b=p.bluff*(v.need?.4:.75)*(n<3?1.25:.6)*(1-p.read+p.read*(.4+foldy*2.2))+mem.mood*.12;
    if(mem.plan==='bluff')b=p.bluff+.2;                                        // บลัฟแล้วยิงต่อ
    if(!v.need&&v.late)b+=p.aggr*.12;                                          // ทุกคนผ่านหมด ขโมยกอง
    if(heavy<.3&&R()<b)return{raise:size(p.size*(.8+R()*.4)),why:'bluff'};
  }
  if(!v.need)return{call:true,why:'check'};
  let nerve=p.loose*.15+mem.mood*.12+(mem.grudge?.06:0);
  if(heavy>.4)nerve*=.45;
  if(eq+nerve>=odds)return{call:true,why:eq>=odds?'call':'curious'};
  if(v.need<=v.pot*.3&&heavy<.12&&R()<p.loose*.55)return{call:true,why:'float'}; // ตามถูก ๆ ไว้ขโมยทีหลัง
  return{fold:true};
}
function viewFor(i,need){ // สิ่งเดียวที่ส่งให้สมองบอท
  const s=seats[i],c=q=>({r:q.r,s:q.s});
  return{game:cfg.game,cards:s.cards.map(c),board:board.map(c),need,pot,chips:s.chips,last:B.last,raises:B.raises,final:B.final,
    late:B.checks>=alive().length-1,opp:alive().filter(k=>k!==i).map(k=>({chips:seats[k].chips,raised:seats[k].hraise,st:{...seats[k].st}}))};
}
function botMove(i,need){
  const s=seats[i],mv=decide(viewFor(i,need),s.p,{mood:s.mood,trap:s.trap,plan:s.plan,grudge:s.grudge>=0&&s.grudge===B.raiser});
  if(mv.why==='slow')s.trap=true;
  if(mv.raise)s.plan=mv.why==='bluff'?'bluff':'';
  // คำพูด: บางคนพูดจริง บางคนพูดกลับด้าน
  const strong=mv.why==='value'||mv.why==='trap'||mv.why==='slow',a=s.p.act;
  if(mv.fold)mv.say='fold';
  else if(mv.why==='trap')mv.say='trap';
  else if(a&&Math.random()<.55)mv.say=(a>0)===strong?'strong':'weak';
  else mv.say=mv.raise?'raise':need?'call':'check';
  if(!mv.fold&&s.grudge>=0&&s.grudge===B.raiser&&Math.random()<.4)mv.say='revenge';
  if(mv.raise&&s.mood>.5)mv.say='tilt';
  return mv;
}
function profile(i){
  const s=seats[i];if(!i||!s||s.house||s.human)return;
  const t=s.st,pc=(a,b)=>b?Math.round(a/b*100)+'%':'ยังไม่มีข้อมูล';
  sheet([el('h2','',s.face+' '+s.name),el('p','','นิสัยสุ่มใหม่ทุกวง ดูจากที่เล่นมาแล้วเดาเอาเอง'),
    ...[['เกบ่อยแค่ไหน',pc(t.r,t.n)],['หมอบเมื่อโดนเก',pc(t.f,t.face)],['โดนจับบลัฟ',t.bl+' ครั้ง']].map(([a,b])=>{const l=el('div','ln');l.append(el('span','',a),el('b','',b));return l})]);
}
