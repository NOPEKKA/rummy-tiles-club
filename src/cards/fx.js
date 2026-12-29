/* ---------- เสียง ---------- สังเคราะห์สดทั้งหมด ไม่มีไฟล์เสียง */
let ac=null,bus=null,hall=null;
function wake(){
  if(!ac){
    try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    bus=ac.createDynamicsCompressor();bus.connect(ac.destination);
    const n=ac.sampleRate*1.1|0,b=ac.createBuffer(2,n,ac.sampleRate); // เสียงก้องห้องเล็ก ๆ
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)d[i]=(fxR()*2-1)*(1-i/n)**4}
    hall=ac.createConvolver();hall.buffer=b;const g=ac.createGain();g.gain.value=.22;hall.connect(g).connect(bus);
  }
  if(ac.resume)ac.resume();
}
const fxR=Math.random.bind(Math); // แยกจากสุ่มของเกม ตาตัวอย่างจะได้เหมือนเดิมทุกครั้ง
function out(node,wet){node.connect(bus);if(wet)node.connect(hall)}
function tone(f,t=0,d=.12,g=.08,type='sine',wet=false,to=0){
  if(!cfg.sound||!ac)return;
  const o=ac.createOscillator(),v=ac.createGain(),at=ac.currentTime+t;
  o.type=type;o.frequency.setValueAtTime(f,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+d);
  v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(g,at+.005);v.gain.exponentialRampToValueAtTime(.0001,at+d);
  o.connect(v);out(v,wet);o.start(at);o.stop(at+d+.02);
}
function hiss(t,d,g,f,q=1,type='bandpass'){
  if(!cfg.sound||!ac)return;
  const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);
  for(let i=0;i<n;i++)x[i]=(fxR()*2-1)*(1-i/n)**2;
  const s=ac.createBufferSource(),w=ac.createBiquadFilter(),v=ac.createGain();
  s.buffer=b;w.type=type;w.frequency.value=f;w.Q.value=q;v.gain.value=g;s.connect(w).connect(v);out(v);s.start(ac.currentTime+t);
}
const bar=(f,t=0,g=.09)=>{tone(f,t,.5,g,'sine',true);tone(f*3.9,t,.09,g*.35,'sine')}; // คล้ายระนาด
const snd={
  card(){hiss(0,.07,.28,2600+fxR()*900,.8);hiss(.045,.025,.3,900,.7)},
  shuffle(){for(let i=0;i<16;i++)hiss(i*.026,.022,.16+.1*fxR(),1800+fxR()*2200,1);hiss(.47,.12,.25,1100,.6)},
  chip(){const f=3100+fxR()*500;[0,.045,.08].forEach((t,i)=>{tone(f*(1+i*.13),t,.06,.045,'triangle');tone(f*1.52,t,.03,.02)})},
  pile(){for(let i=0;i<7;i++)tone(2700+fxR()*1500,i*.04,.06,.04,'triangle')},
  drum(){tone(95,0,.24,.4,'sine',false,48);hiss(0,.03,.12,300,.6,'lowpass');const m=$('mat');m.classList.add('tense');clearTimeout(snd.t);snd.t=setTimeout(()=>m.classList.remove('tense'),650)},
  turn(){bar(880,0,.05)},
  win(){[523,659,784,1047].forEach((f,i)=>bar(f,i*.09,.1));snd.pile()},
  big(){[392,523,659,784,1047,1319].forEach((f,i)=>bar(f,i*.075,.11));[523,659,784].forEach(f=>tone(f,.5,.9,.04,'triangle',true));snd.pile()},
  lose(){[392,330,262].forEach((f,i)=>bar(f,i*.15,.07))},
  wow(){[659,784,988,1319].forEach((f,i)=>bar(f,i*.06,.09))},
  bad(){tone(180,0,.22,.12,'sawtooth',false,110)},
  knock(){[0,.13].forEach(t=>{tone(210,t,.07,.4,'sine',true,120);hiss(t,.03,.4,700,.7)})}
};
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
/* ดนตรีคลอ: ไล่ห้าเสียงเบา ๆ ไปเรื่อย ๆ */
let step=0,walk=4;
const PENTA=[262,294,330,392,440,523,587,659,784];
setInterval(()=>{
  if(!cfg.music||!cfg.sound||!ac||document.hidden)return;
  step++;if(step%8===1)tone(PENTA[[0,3,4,1][(step/8|0)%4]]/2,0,1.6,.03,'triangle',true);
  if(fxR()<.42){walk=Math.max(0,Math.min(8,walk+(fxR()*5|0)-2));bar(PENTA[walk],0,.022)}
},300);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

/* ---------- เอฟเฟกต์ ---------- */
const quiet=()=>calm||speed===0;
function banner(t,cls=''){
  if(quiet())return;const b=el('div','banner '+cls,t);$('mat').append(b);setTimeout(()=>b.remove(),1300);
}
function shake(){if(!quiet())$('mat').animate([0,-5,5,-3,3,0].map(x=>({transform:`translateX(${x}px)`})),{duration:320})}
function floatNum(at,t,good){
  if(quiet()||!at)return;const r=at.getBoundingClientRect(),e=el('div','num '+(good?'good':'bad'),t);
  e.style.top=r.top+'px';document.body.append(e);e.style.left=Math.max(6,Math.min(innerWidth-e.offsetWidth-8,r.left))+'px';
  e.animate([{transform:'translateY(6px) scale(.7)',opacity:0},{transform:'translateY(-14px) scale(1.15)',opacity:1,offset:.25},{transform:'translateY(-46px)',opacity:0}],{duration:1500,easing:'ease-out'}).onfinish=()=>e.remove();
}
function burst(at,n=22){
  if(quiet()||!at)return;const r=at.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  for(let i=0;i<n;i++){
    const e=el('div',i%3?'spark':'spark coin');e.style.cssText=`left:${x}px;top:${y}px;background:${i%3?['#e3bd6c','#fff6e4','#e0604c','#6fc3a0'][i%4]:''}`;
    document.body.append(e);const a=fxR()*6.28,d=60+fxR()*130;
    e.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d-70}px) rotate(${fxR()*500}deg)`,opacity:1,offset:.55},
      {transform:`translate(${Math.cos(a)*d*1.2}px,${Math.sin(a)*d+90}px) rotate(${fxR()*900}deg) scale(.6)`,opacity:0}],{duration:900+fxR()*600,easing:'cubic-bezier(.2,.7,.5,1)'}).onfinish=()=>e.remove();
  }
}
/* ---------- รูปคนบนไพ่ J Q K ---------- */
function court(c,u){
  const robe=red(c)?'#c3241c':'#24406e',gold='#dba63f',hair=c.r===13?'#6b4a32':red(c)?'#a8642c':'#2c2320',skin='#f7d8b5';
  const head={
    13:`<path d="M40 38Q41 54 50 55 59 54 60 38 55 46 50 45 45 46 40 38Z" fill="${hair}"/><path d="M38.500 30 37 20.500 44 25.500 50 19.500 56 25.500 63 20.500 61.500 30Z" fill="${gold}"/><circle cx="50" cy="26.500" r="1.700" fill="${robe}"/>`,
    12:`<path d="M41 29Q50 17.500 59 29L57 31Q50 27 43 31Z" fill="${gold}"/><circle cx="50" cy="25" r="1.800" fill="${robe}"/><circle cx="40.500" cy="45" r="1.500" fill="${gold}"/><circle cx="59.500" cy="45" r="1.500" fill="${gold}"/>`,
    11:`<path d="M37.500 32Q38 21.500 51 21 64 21.500 62.500 32 50 28 37.500 32Z" fill="${robe}"/><path d="M57 25Q66 17.500 73 25 66 25.500 58 29Z" fill="${gold}"/>`}[c.r];
  const back=c.r===12?`<path d="M38 38Q37 24 50 24 63 24 62 38L66 58H34Z" fill="${hair}"/>`:c.r===11?`<path d="M39 32H61L62 47Q58 48 57 42H43Q42 48 38 47Z" fill="${hair}"/>`:'';
  const half=`${back}<path d="M22 70 28 57Q50 45 72 57L78 70Z" fill="${robe}"/><path d="M43 52 50 62 57 52 62 70H38Z" fill="${gold}"/><path d="M46 56H54L55 70H45Z" fill="#fff6e4"/><path d="M28 57 32 70M72 57 68 70" stroke="${gold}" stroke-width="2"/>
<rect x="46" y="45" width="8" height="9" fill="${skin}"/><ellipse cx="50" cy="38" rx="9.500" ry="11" fill="${skin}"/>${head}
<circle cx="46.300" cy="37" r="1.200" fill="#222"/><circle cx="53.700" cy="37" r="1.200" fill="#222"/><path d="M50 38.500V41.500" stroke="#b98a62"/><path d="M47.500 44Q50 45.500 52.500 44" stroke="#a4342a" stroke-width="1.300" fill="none"/>${u(29,29,13)}`;
  return `<rect x="20" y="17" width="60" height="106" rx="4" fill="#fbeccb" stroke="${gold}" stroke-width="2"/><g>${half}</g><g transform="rotate(180 50 70)">${half}</g><path d="M21 70H79" stroke="${gold}" stroke-width="2.500"/>`;
}
