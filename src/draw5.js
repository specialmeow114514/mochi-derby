/* 赛麻薯 v5 · 暮光杯。比赛逻辑和时间轴来自原版 engine.js / game.js。
 * 本层只消费状态、事件、原画。所有装饰随机数只取决于索引和播放时间。 */
const E=window.Engine, RN=E.RUNNERS, TR=E.TRACK, DT=E.DT, W=1920,H=1080, STAGE_W=1600, INTRO_PER=4.4;
const $=id=>document.getElementById(id), cv=$('cv');
let ctx=cv.getContext('2d',{alpha:false});
const S={seed:'',raceNo:'01',race:null,sum:null,odds:null,oddsP:0,oddsReady:false,
  scene:'idle',sceneT:0,pt:0,speed:1,paused:false,slow:1,cam:{init:false},
  cur:Array.from({length:9},()=>({})),lostT:[],muted:false,hideUI:false,showOdds:true};
const NAMES=['Opus','DS','Fable','GLM','Neon','Sol','Sonnet','Carbon','Hydrogen'];
const IMG={},key=(i,suf)=>'0'+(i+1)+'_'+NAMES[i]+'_'+suf;
async function loadAssets(){
  await Promise.all(Object.entries(window.ASSETS.sprites).map(async ([k,src])=>{
    const im=new Image(); im.src=src; await im.decode();
    IMG[k]=typeof createImageBitmap==='function'?await createImageBitmap(im):im;
  }));
  prepareStadium();
  initSprites();
}
const TAU=Math.PI*2, PI=Math.PI, {sin,cos,abs,floor,min,max,round,sqrt}=Math;
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>max(a,min(b,x)), frac=x=>x-floor(x);
function rnd(n){return frac(sin(n*12.9898+78.233)*43758.5453)}
function ramp(x,a,b){return clamp((x-a)/(b-a))}
function smooth(x,a=0,b=1){let u=ramp(x,a,b);return u*u*(3-2*u)}
function out(x){return 1-(1-clamp(x))**3}
function pop(x){return 1+2.45*(clamp(x)-1)**3+1.45*(clamp(x)-1)**2}
const fmtT=t=>(t>=60?floor(t/60)+':':'')+(t%60).toFixed(1).padStart(t>=60?4:1,'0');
const ticker=t=>String(floor(t/60)).padStart(2,'0')+':'+(floor(t*100)%6000/100).toFixed(2).padStart(5,'0');
const navy='#14172e', ink='#12152d', gold='#ffda51', ice='#6ff4dc', cream='#fff9e9', lilac='#b6bcdc';
const team=['#ff703b','#3f91ff','#e34c64','#636490','#ea4cbc','#a582f8','#ffc13e','#009e91','#17bce6'];
const textInk=i=>[0,6,8].includes(i)?ink:'#fff';
const sans='"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif';
const wide='"Arial Black","Segoe UI",'+sans, narrow='Impact,"Arial Narrow",'+sans;
const TONE_KEY=[20055,22812,21611,30443,22517,22339,40184,40183,178,251,201,203,199,215,213,175,163];
const toneName=()=>String.fromCharCode(...TONE_KEY.map((v,i)=>v^((0x5a+i*7)&255)));
function toneStamp(x,y,size,col,align='right',rot=0){local(x,y,1,rot);label(toneName(),0,0,size,col,align,sans,800);end()}
function surface(w,h,paint){
  const old=ctx,c=document.createElement('canvas'); c.width=w;c.height=h; ctx=c.getContext('2d');
  try{paint(c)}finally{ctx=old}
  return c;
}
function local(x,y,scale=1,rot=0,opacity=1){
  ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot);if(scale!==1)ctx.scale(scale,scale);
  if(opacity!==1)ctx.globalAlpha*=clamp(opacity);
}
function end(){ctx.restore()}
function grad(x,y,u,v,...colors){
  const g=ctx.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>Array.isArray(c)?g.addColorStop(...c):g.addColorStop(i/(colors.length-1),c));return g;
}
const vert=(y,h,...cs)=>grad(0,y,0,y+h,...cs);
function rect(x,y,w,h,c,r=0){
  ctx.fillStyle=c;
  if(r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}else ctx.fillRect(x,y,w,h);
}
function path(p){
  ctx.beginPath();ctx.moveTo(p[0],p[1]);
  for(let j=2;j<p.length;j+=2)ctx.lineTo(p[j],p[j+1]);
}
function poly(p,c){path(p);ctx.closePath();ctx.fillStyle=c;ctx.fill()}
function slant(x,y,w,h,cut,c){poly([x+cut,y,x+w+cut,y,x+w,y+h,x,y+h],c)}
function stroke(col,w=1){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
function line(p,c,w=1){path(p);stroke(c,w)}
function ellipse(x,y,w,h,c,a=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,TAU);ctx.fillStyle=c;ctx.fill();
}
function dot(x,y,r,c){ellipse(x,y,r,r,c)}
function spark(x,y,r,c,turn=0){
  const pts=[];
  for(let k=0;k<8;k++){const a=turn+k*PI/4,R=k%2?.25*r:r;pts.push(x+cos(a)*R,y+sin(a)*R)}
  poly(pts,c);
}
function label(s,x,y,size,c='#fff',align='center',font=sans,weight=800,maxw=0,border='',sw=0){
  ctx.font=weight+' '+size+'px '+font;ctx.textBaseline='middle';ctx.textAlign=align;
  if(border){ctx.lineJoin='round';ctx.lineWidth=sw;ctx.strokeStyle=border;ctx.strokeText(s,x,y,maxw||5000)}
  ctx.fillStyle=c;ctx.fillText(s,x,y,maxw||5000);
}
function num(s,x,y,size,c='#fff',align='center',maxw=0){label(s,x,y,size,c,align,narrow,400,maxw)}
function heavy(s,x,y,size,c='#fff',align='center',maxw=0){label(s,x,y,size,c,align,wide,900,maxw)}
function tilt(s,x,y,sz,col,align='center',mw=0,face=sans,outline='',sw=0){
  local(x,y);ctx.transform(1,0,-.17,1,0,0);label(s,0,0,sz,col,align,face,900,mw,outline,sw);end();
}
function check(x,y,cols,rows,u,color){
  ctx.fillStyle=color;
  for(let j=0;j<rows;j++)for(let k=j%2;k<cols;k+=2)ctx.fillRect(x+k*u,y+j*u,u+.4,u+.4);
}
function avatar(i,x,y,r,bg=team[i],edge=cream){
  local(x,y);dot(0,0,r+2,edge);dot(0,0,r,bg);ctx.clip();
  ctx.drawImage(IMG['av_'+i],-r,-r,r*2,r*2);end();
}
function chip(i,x,y,size=32){
  slant(x-size*.55,y-size*.5,size,size,.13*size,team[i]);num(i+1,x,y+1,size*.82,textInk(i));
}
function catMark(x,y,s,fill=cream,detail=ink){
  local(x,y,s);ctx.beginPath();ctx.moveTo(-20,-2);ctx.lineTo(-18,-19);ctx.lineTo(-8,-12);
  ctx.quadraticCurveTo(0,-14,8,-12);ctx.lineTo(18,-19);ctx.lineTo(20,-2);
  ctx.bezierCurveTo(26,20,-26,20,-20,-2);ctx.fillStyle=fill;ctx.fill();
  ellipse(-9,0,1.9,2.7,detail);ellipse(9,0,1.9,2.7,detail);
  ctx.beginPath();ctx.moveTo(-5,3);ctx.quadraticCurveTo(-2,7,0,3);ctx.quadraticCurveTo(2,7,5,3);stroke(detail,1.6);
  ellipse(-14,4,3,1.5,'#ff8264');ellipse(14,4,3,1.5,'#ff8264');end();
}
function picture(i,suf='地面'){return IMG[key(i,suf)]||IMG[key(i,'地面')]}
function drawFrame(im,x,y,w,flip=false){
  local(x,y);if(flip)ctx.scale(-1,1);const h=im.height/im.width*w;
  ctx.drawImage(im,-w*.5,-h*.5,w,h);end();
}
function glow(x,y,w,h,col,alpha=1){
  local(x,y,1,0,alpha);ctx.scale(w,h);
  let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,col+'00');
  rect(-1,-1,2,2,g);end();
}
function clipBox(x,y,w,h,r=0){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.clip()}
function active(f,t,tail=0){return f && t>=f.t0 && t<f.t1+tail}
function eventAt(t,kinds,span){
  const evs=S.race.events;
  for(let k=evs.length-1;k>=0;k--){let e=evs[k];if(e.t<t-span)break;if(e.t<=t&&kinds.includes(e.kind))return e}
  return null;
}

// 场地和实况字幕开关仅在绘图层读取。保持到本页关闭，新一局、重播、暂停或特写中切换均不触碰引擎。
let grassMode=false,showCommentary=true;
const goingName=()=>grassMode?'草地':'沙地';
function setupDisplay(){
  const box=document.createElement('span');
  box.id='going';box.setAttribute('role','group');box.setAttribute('aria-label','场地外观');
  box.title='只切换画面，速度、赛果和赔率不变（T）';
  const caption=document.createElement('span');caption.textContent='场地';box.append(caption);
  const buttons=['沙地','草地'].map((s,i)=>{
    const b=document.createElement('button');b.id=i?'bTurf':'bDirt';b.type='button';b.textContent=s;
    b.onclick=()=>apply(i===1);box.append(b);return b;
  });
  function apply(grass){
    grassMode=grass;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(grass===(i===1))));
  }
  const speeds=$('bSp1').parentElement;speeds.after(box);
  const cc=document.createElement('button');
  cc.id='bCaption';cc.type='button';cc.setAttribute('aria-keyshortcuts','C');
  cc.setAttribute('aria-label','实况字幕');cc.title='比赛和颁奖的底部解说字幕（C），不影响声音';
  function captions(visible){
    showCommentary=visible;
    cc.setAttribute('aria-pressed',String(visible));
    cc.textContent=visible?'实况字幕 开':'实况字幕 关';
  }
  cc.onclick=()=>captions(!showCommentary);
  $('bPlayer').before(cc);captions(true);
  $('bar').querySelector('.keys').textContent+='　T 切换场地　C 实况字幕';
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||!$('modal').hidden||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    if(e.key.toLowerCase()==='t'){e.preventDefault();apply(!grassMode)}
    if(e.key.toLowerCase()==='c'){e.preventDefault();captions(!showCommentary)}
  });
  apply(false);
}
setupDisplay();
