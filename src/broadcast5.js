/* 转播包装。覆盖 game.js 中依赖旧画布的三个入口，其余流程、倍率、赔率、导出复用原文件。 */
function prepareRace(){
  S.lieT=Array(9).fill(Infinity);S.lostT=Array(9).fill(Infinity);
  for(const f of S.race.fx){
    if(f.type==='lie')S.lieT[f.i]=f.t0;
    if(f.type==='rice'&&f.found===false&&f.tLook!=null)S.lostT[f.i]=f.tLook;
  }
  S.rowY=Array(9).fill(null);
  S.physical=S.race.result.filter(r=>r.status==='finish').sort((a,b)=>a.time-b.time);
  prepareCamera();scheduleFeeds();
  if(!ART.prepared) warmBroadcast();
}
function raceId(){return (String(S.raceNo).length<2?'0':'')+S.raceNo+'R'}
function logo(x,y,k=1){
  local(x,y,k);
  slant(-6,-2,201,60,13,ink);slant(0,0,191,54,12,gold);
  for(let j=0;j<3;j++)slant(-16-j*8,15+9*j,39,5,2,cream);
  catMark(33,30,1,ink,gold);tilt('赛麻薯',122,27,37,ink,'center',135,sans,ink,1.4);
  end();
}
function topHUD(t,order,phase){
  rect(0,0,W,134,vert(0,134,'#0c0e2adb','#0c0e2a00'));
  local(35,28);
  slant(5,2,322,62,14,'#0c1027c9');slant(123,0,206,55,14,navy);
  logo(0,0);num(raceId(),234,29,34,cream,'center',65);
  slant(270,11,66,31,7,'#ef3e63');heavy('LIVE',306,27,18,cream);
  local(367,0);
  slant(0,3,781,54,13,'#101328ed');slant(4,3,112,54,13,'#30395a');slant(3,3,5,54,13,ice);
  label('位置速报',66,29,22,cream);
  order.slice(0,3).forEach(({i},j)=>{
    let x=138+216*j;
    label(['先頭','2番手','3番手'][j],x+29,31,18,j?lilac:gold);
    chip(i,x+81,30,29);heavy(NAMES[i],x+105,31,21,cream,'left',99);
    if(j!==2)line([x+211,14,x+204,45],'#ffffff3d',2);
  });
  end();end();
  const elapsed=t-S.race.firstFinishT,slow=elapsed>=-1.8&&elapsed<2.6;
  local(1391,28);slant(0,3,476,55,13,'#101428ed');slant(0,3,177,55,13,slow?'#ee4267':ice);
  tilt(slow?'冲线慢放':['起跑直道','中场弯道','终局直道'][phase],94,30,28,ink);
  if(slow)tilt('冲线慢放',94,30,28,'#fff');
  heavy('TIME',238,31,20,lilac);num(ticker(t),446,31,40,cream,'right');
  if(slow)rect(0,58,474,3,'#ed4266');end();
}
function rankRail(t,order,dt){
  local(1618,123);
  rect(0,0,266,674,'#0d1126d9',10);rect(0,0,266,53,'#222943',9);
  rect(0,46,266,7,'#222943');rect(0,51,266,2,gold);
  tilt('即时排名',19,27,24,cream,'left');heavy('RANK',245,28,16,gold,'right');check(142,16,5,3,7,'#fff5d855');
  for(let j=0;j<order.length;j++){
    const q=order[j],i=q.i,target=89+j*68,old=S.rowY[i];
    let y=old==null||!dt||t===0||S.paused?target:lerp(old,target,1-Math.exp(-dt*17));S.rowY[i]=y;
    local(0,y);
    const c=S.cur[i],r=S.race.runners[i],dim=q.g>1;
    if(dim)ctx.globalAlpha*=.62;
    if(!j)rect(1,-33,264,66,'#fff0ba24');else if(j%2)rect(0,-33,266,66,'#ffffff08');
    rect(0,-30,4,58,j===0?gold:team[i]);
    num(j+1,24,1,31,j===0?gold:'#d3daed');
    avatar(i,68,0,22,'#eeeafb',team[i]);chip(i,88,15,21);
    heavy(RN[i].name,110,-11,21,cream,'left',146);
    let note=q.note.replace('✨ ','').replace('……',''),color=q.noteColor||lilac;
    if(q.g===1&&i===S.race.car?.driver&&t>=S.race.car.t0){note='驾驶度假车';color=ice}
    else if(q.g===1&&note.startsWith('距终点')){
      note=max(0,TR.L-c.d).toFixed(1)+' m';
      if(c.v>TR.v0*1.33){color=ice; for(let k=0;k<3;k++)slant(215+10*k,9,6,12,6,ice)}
    }else if(q.fin&&r.finished&&r.finishT<=t)note=r.finishT.toFixed(2)+' s';
    label(note,111,15,17,color,'left',sans,700,141);
    rect(10,33,246,1,'#ffffff1a');end();
  }
  end();
}
function miniMap(t,order){
  local(1618,822);rect(0,0,266,146,'#10152cde',10);
  const route=(col,sz)=>{
    ctx.beginPath();ctx.roundRect(30,31,206,84,42);stroke(col,sz);
  };
  route('#333e59',20);route('#8d92a9',2);check(67,98,3,5,6,cream);
  for(let j=8;j>=0;j--){
    const i=order[j].i,c=S.cur[i];if(c.pose===8||c.pose===7)continue;
    const p=lanePoint(min(TR.L,c.s),E.rLane(i));
    const x=72+p.x*1.22,y=73-p.y*1.38;
    dot(x,y,j?5.7:8.5,ink);dot(x,y,j?4.6:7.2,team[i]);if(!j)stroke(cream,2);
  }
  const remain=max(0,TR.L-S.cur[order[0].i].d);
  num(min(round(TR.L),Math.ceil(remain))+' m',133,74,27,cream);toneStamp(150,136,14,'#ffffff8c','center');end();
}
function commentary(t,order,phase){
  const R=S.race,n=i=>(i+1)+' 号 '+NAMES[i],front=order[0].i,second=order[1].i;
  if(S.scene==='countdown'||S.scene==='lineup')return '九位选手就位，等待发令！';
  const event=eventAt(t,['event'],2.8);
  if(event)return event.text;
  if(t<2.55)return '闸门开启！九只长条猫一起出发！';
  const ev=eventAt(t,['skill','rule','detail','finish'],3.4);
  if(ev){
    if(ev.kind==='rule'&&R.rule==='standin')return '超级替身生效！最终冠军将在颁奖台上揭晓！';
    if(ev.kind==='rule'&&R.rule==='van'&&!R.car.riders.length)return '度假车到站！Fable 独自开过终点。';
    if(ev.kind==='finish')return n(ev.i)+' 冲线！用时 '+R.runners[ev.i].finishT.toFixed(2)+' 秒。';
    if(ev.skill==='slow')return '6 号 Sol 似乎还没睡醒，先让大家跑几步。';
    if(ev.text.includes('在弯道倒下'))return '8 号 Carbon 在弯道倒下了……据说她和庄家关系很好。';
    if(ev.text.includes('中转站上班 开始营业'))return '2 号 DS 把白米饭找回来了！看她这一口气能追回多少！';
    return ev.text;
  }
  if(t>R.firstFinishT)return '终点镜头继续跟进，等待其余选手冲线。';
  const gap=abs(S.cur[front].d-S.cur[second].d);
  if(phase===2&&t>R.firstFinishT-5)return '最后冲刺！'+n(front)+' 能守住领先吗？';
  if(phase===1&&floor(t/4)%2)return '来到弯道！'+n(front)+' 在前，'+n(second)+' 紧随其后。';
  if(gap<1)return n(front)+' 和 '+n(second)+' 几乎并排，差距不到一米！';
  if(S.cur[second].v>S.cur[front].v+.3)return n(second)+' 正在加速，追上来的势头很猛！';
  return '领跑的是 '+n(front)+'，领先第二位 '+NAMES[second]+' 约 '+gap.toFixed(1)+' 米。';
}
function lowerThird(t,order,phase){
  const d=clamp(S.cur[order[0].i].d,0,TR.L);
  local(42,941);
  // 关字幕时将进度条收至距离牌上方，画面下方中央留给后期字幕。
  const width=showCommentary?1498:221;
  slant(2,4,width,93,20,'#070a1e7f');slant(4,0,width,90,20,'#11162ff2');
  slant(6,0,209,90,20,gold);slant(222,0,7,90,20,gold);
  label('剩余',49,46,21,ink);num(min(round(TR.L),Math.ceil(TR.L-d)),164,47,57,ink,'right',85);heavy('m',182,56,26,ink);
  if(showCommentary){
    local(258,46);for(let k=0;k<5;k++){let h=8+abs(sin(t*7+k))*19;rect(k*7,-h/2,4,h,ice,3)}end();
    label('实况',305,46,25,ice,'left');rect(376,24,2,42,'#ffffff30');
    label(commentary(t,order,phase),409,45,32,cream,'left',sans,800,1042);
  }
  rect(24,-7,width,7,'#efeee061');rect(24,-7,max(4,d/TR.L*width),7,ice);
  for(let r of [200,100,50])rect(24+(1-r/TR.L)*width,-9,3,10,cream);
  end();
  local(1618,985);
  slant(-2,0,258,46,9,'#11162fe8');tilt('暮 光 杯',65,23,20,gold);label(goingName()+' · 275 m',189,24,18,grassMode?ice:cream);end();
}
function confetti(t,big=false){
  if(t<0)return;
  for(let j=0;j<(big?158:94);j++){
    let a=rnd(j+12),v=big?.13:.34, q=big?frac(t*v*(1+a)+rnd(j)):t*v*(.72+a)-rnd(j)*.29;
    if(q<0||q>1.2)continue;
    let x=W*rnd(j+53)+sin(j+q*8)*56,y=q*H;
    local(x,y,1,5*t+j);rect(-5,-3,9+5*sin(t*6+j),4,[gold,ice,'#ff658d',cream,'#8ebdff'][j%5]);end();
  }
}
function photoFinish(t){
  const R=S.race,age=t-R.firstFinishT;
  if(age<.35||age>4.65||S.physical.length<2)return;
  const a=S.physical[0],b=S.physical.slice(1).reduce((u,v)=>stateAt(u.i,a.time).d>=stateAt(v.i,a.time).d?u:v);
  const delta=b.time-a.time;
  // 从冲线时间对应的记录帧插值。只对已过线的选手显示秒差。
  const gap=max(0,TR.L-stateAt(b.i,a.time).d), together=delta===0&&a.i===R.car?.driver&&R.car.riders.includes(b.i);
  const diff=together?'同车到达':gap<.21?'鼻差':gap<1.3?'一个头':gap<3.9?'半只猫':gap<6.2?'一只猫':gap.toFixed(1)+' 米';
  const f=out((age-.35)/.42)*(1-smooth(age,4.29,4.65));
  local(105+40*f,133,1,0,f);
  rect(7,8,717,384,'#0a0c207a',9);rect(0,0,717,384,ink,9);rect(2,1,713,382,'#fff5d6',8);
  rect(6,5,705,374,navy,5);slant(6,5,255,62,12,gold);check(27,16,4,4,10,ink);
  tilt('照片判定',160,36,35,ink);heavy('PHOTO FINISH',301,38,23,cream,'left');num(a.time.toFixed(3)+' s',680,38,29,ice,'right');
  local(13,70);clipBox(0,0,691,221);
  rect(0,0,691,221,vert(0,221,'#5b5573','#968097'));
  for(let j=0;j<11;j++)rect(31+62*j,0,2,222,'#fffdfa2a');
  rect(0,109,695,2,'#f7efe87c');
  if(together){
    const car=R.car, riders=car.inst.riders.filter(q=>car.riders.includes(q.i)).map(q=>({...q,at:-1}));
    drawVan({x:530,y:173,k:1.025,angle:0,riders},0);
    rect(0,0,150,221,'#171d3de8');
    label('司机',36,39,22,cream,'left');chip(2,113,39,31);
    label('乘客',36,99,22,cream,'left');
    for(let j=0;j<car.riders.length;j++)chip(car.riders[j],48+j%3*39,143+floor(j/3)*31,25);
  }else for(let j=0;j<2;j++){
    const res=j?b:a,i=res.i,y=95+j*108;
    const x=530-(j?min(212,gap*46):0);
    local(x,y,1.27);
    if(R.car&&R.car.t0<a.time&&R.car.driver===i)ctx.drawImage(vanSprite(),-258,-78,262,83);
    else body(picture(i,runPose(stateAt(i,a.time).d*.6+i*.173)),i,false,0,false);
    end();
    chip(i,33,y-61,32);heavy(NAMES[i],62,y-60,22,cream,'left');
    if(j===1&&gap*46>212)tilt('‹‹',561,y-39,38,cream);
  }
  for(let j=0;j<221;j+=4)rect(0,j,695,1,'#23203d36');
  rect(529,0,3,222,'#ff4261');poly([517,0,544,0,530,15],'#ff4e69');poly([517,221,544,221,530,206],'#ff4e69');
  for(let j=0;j<12;j++)rect(536,3+j*20,j%2?9:19,2,'#fff7d8');
  end();
  label('着差',33,338,24,lilac,'left');tilt(diff,109,338,36,gold,'left',206);
  label(together?'按上车顺序结算':t>=b.time?'+'+delta.toFixed(3)+' s':'首位冲线瞬间',675,339,28,cream,'right');
  end();
}
function drawRaceScene(t,dtw){
  sample(t);takeCamera(t);
  const order=liveOrder(t),car=S.race.car;
  // 同车选手的 d 相同。按已发生的上车顺序消除直播榜并列，不提前显示未上车的乘客。
  if(car&&t>=car.t0){
    const seats=[car.driver,...car.riders.filter(i=>S.cur[i].pose===7)];
    const slots=order.filter(o=>o.g===1&&seats.includes(o.i));
    const sorted=slots.slice().sort((a,b)=>seats.indexOf(a.i)-seats.indexOf(b.i));
    const offset=slots.map(o=>order.indexOf(o));offset.forEach((v,j)=>order[v]=sorted[j]);
  }
  const phase=E.phaseOfS(S.cur[order[0].i].s);
  const compress=S.race.fx.find(f=>f.type==='compress'&&active(f,t));
  const elapsed=t-S.race.firstFinishT;
  ctx.save();
  if(compress){
    const a=t-compress.t0;
    rect(0,0,W,H,navy);
    clipBox(0,0,W,H);
    const q=a<.22?smooth(a,0,.22):Math.exp(-6*(a-.22))*cos((a-.22)*17);
    ctx.translate(0,540);ctx.scale(1,1-q*.48);ctx.translate(0,-540);
  }
  const feed=feedAt(t);
  stadium(t,order);racePack(t);sideFeed(t,feed);
  if(elapsed>=0&&elapsed<5.7){
    confetti(elapsed);
    for(let j=0;j<16;j++){
      const u=frac(elapsed*2+rnd(j));
      if(u<.24){let x=rnd(j+22)*W,y=250+rnd(j+9)*80;glow(x,y,87,68,'#ffffff',1-u*4);spark(x,y,43*(1-u*4),cream)}
    }
  }
  end();ctx.drawImage(ART.vignette,0,0);
  topHUD(t,order,phase);rankRail(t,order,dtw);miniMap(t,order);lowerThird(t,order,phase);photoFinish(t);
  if(compress){
    const q=t-compress.t0;
    if(q<.21){local(0,0,1,0,.95-q*4.4);rect(0,0,W,H,'#fffdf4');end()}
    if(q<1.09){local(956,188,1,0,1-smooth(q,.48,1.09));slant(-250,-43,500,86,18,ink);tilt('上下文压缩',4,-1,47,ice);end()}
  }
  if(elapsed>=0&&elapsed<.18){local(0,0,1,0,.86*(1-elapsed/.18));rect(0,0,W,H,'#fff6e3');end()}
}

// 赛场近景机位。与主画面共享 c / fx 和播放时间，不能二次触发技能。
let feeds=[];
function scheduleFeeds(){
  const list=[];
  for(const e of S.race.events){
    if(e.kind!=='skill')continue;
    const id=e.i===1&&e.skill!=='rice'?'relay':e.skill;
    let dur={slow:3.3,rice:2.7,rest:2.8,fake:3.2,good:4,van:4.6,water:1.86,sword:3.4,tail:3.3,mcq:3.8,clones:3.9,eggs:1.8,oops:2.02}[id]||2.85;
    list.push({t0:id==='slow'?1.5:e.t,i:e.i,id,dur,desc:E.SKD[id].name});
  }
  for(const f of S.race.fx){
    if(f.type==='gray')list.push({t0:f.t0,i:f.i,id:'gray',dur:3,desc:'被灰到了'});
    if(f.type==='burst')list.push({t0:f.t0,i:f.i,id:'burst',dur:1.92,desc:'起身冲刺'});
    if(f.type==='eat')list.push({t0:f.t0,i:f.i,id:'eat',dur:2.4,desc:'找到了！'});
    if(f.type==='balloon'&&f.blownAt!=null)list.push({t0:f.blownAt,i:f.i,id:'wind',dur:3.32,desc:'偏离航道'});
    if(f.type==='smoke')list.push({t0:f.t0,i:f.i,id:'smoke',dur:1.46,desc:'额度燃烧'});
  }
  feeds=list.sort((a,b)=>a.t0-b.t0);
}
function feedAt(t){
  if(t<1.38)return {t0:-3,dur:4.38,id:'start',i:2,desc:'起跑闸门'};
  if(S.race.fx.some(f=>f.type==='compress'&&t>=f.t0&&t<f.t0+1.15))return null;
  let best=null;
  for(const f of feeds){
    if(f.t0>t||t>=f.t0+f.dur||S.cur[f.i].pose===7||S.cur[f.i].pose===8)continue;
    if(best?.id==='fake'&&t-best.t0<1.71)continue;
    if(['smoke','eat','burst'].includes(f.id)&&best&&t-best.t0<1.32)continue;
    best=f;
  }
  return best;
}
function sideFeed(t,f){
  if(!f||(t>S.race.firstFinishT+.33&&t<S.race.firstFinishT+4.68))return;
  const age=t-f.t0,i=f.i,a=anchors[i];
  const open=f.id==='start',ending=smooth(age,f.dur-.27,f.dur);
  local(43,110,.945,0,min(out(age/.19),1-ending));
  rect(3,6,586,248,'#0d122886',9);rect(0,0,586,248,ink,9);rect(3,3,580,242,ice,7);
  local(7,7);clipBox(0,0,572,234,5);
  rect(0,0,572,234,vert(0,234,'#324964','#468477',[.45,'#a55b47'],'#edb470'));
  rect(0,86,572,152,grassMode?vert(86,152,'#328657','#82b969'):vert(86,152,'#a6614b','#da8c5b'));
  const speed=a.c.d*50;
  if(grassMode)for(let j=-1;j<=2;j++)slant(j*448-speed%448,86,224,152,78,'#153f392a');
  const texture=grassMode?ART.blades:ART.dirt;
  ctx.drawImage(texture,-speed%760,46);ctx.drawImage(texture,760-speed%760,46);
  for(let j=0;j<5;j++){
    const x=j*169-speed%169;rect(x,47,8,48,'#e3e2da');rect(x,78,8,7,'#337781');
  }
  rect(0,41,572,10,cream);rect(0,65,572,4,'#b1dedc');rect(0,194,572,3,'#ffd9a289');
  if(open){
    gate(418,203,40,2,pop((t-.035)*3.7));
    const b={...a,x:404+speed,y:203-a.stride*5,k:1.65,ground:203,angle:0,opacity:1,flip:1,hidden:false};
    shadow(b);drawCat(b,t);
  }else if(f.id==='van'&&van){
    const b={...van,x:543-445*(1-out(age/.85)),y:209,angle:0,k:1.27};
    drawVan(b,t);
  }else{
    const flying=a.c.lift>.1||a.fx.wings,clone=!!(a.fx.clones||a.fx.smoke),spin=!!a.fx.sword;
    const size=flying?1.47:clone?1.27:spin?1.82:1.95;
    const y=194-(a.ground-a.y)*size/a.k*(flying?.38:1);
    const b={...a,x:clone?536:spin?415:a.flip===1?483:92,y,k:size,angle:clamp(a.angle,-.08,.08),ground:197,opacity:1,hidden:false};
    shadow(b);drawCat(b,t);
    if(f.id==='rice')bowl(43,166-abs(sin(age*8))*36,age*6);
    if(f.id==='eggs'&&age<.81)egg(135+age*470,100-sin(age*PI/.81)*71,2,age*9);
    if(f.id==='books')for(let j=0;j<9;j++)page(18+frac(age*.68+rnd(j))*552,37+rnd(j+1)*72,t*2+j,1.14,i===1);
  }
  slant(-10,0,245,43,12,ink);chip(i,25,21,30);heavy(NAMES[i],52,22,21,cream,'left',134);
  check(191,10,4,3,7,'#ffeeb593');
  slant(367,188,221,46,12,navy);tilt(f.desc,477,211,24,ice,'center',183);
  end();end();
}

// 首次切换机位、特写大字及照片面板会触发浏览器栅格化和图形管线编译。
// 浏览器开始合成第一帧之前，在同一个绘图上下文准备图层。最后立即还原片头。
function warmBroadcast(){
  ART.prepared=true;
  const R=S.race,previousGoing=grassMode;
  ctx.save();try{
    const flush=()=>{if(window.createImageBitmap)createImageBitmap(ctx.canvas).then(bitmap=>bitmap.close()).catch(()=>{})};
    drawRaceScene(0,0);flush();
    drawRaceScene(23,0);flush();
    grassMode=true;drawRaceScene(26,0);flush();grassMode=false;
    drawRaceScene(1.535,0);flush();
    for(const offs of [.37,.63,1.01]){drawRaceScene(R.firstFinishT+offs,0);flush()}
    local(800,625,.9,.24,.83);drawVan({x:0,y:0,k:1.1,angle:.21,riders:[{i:1,at:0}]},1);end();flush();
    for(const [i,skill] of [[0,'books'],[2,'van'],[1,'mcq'],[5,'wings'],[4,'standin']]){
      drawCutin({ev:{i,skill},age:.03,dur:1.7});flush();drawCutin({ev:{i,skill},age:.75,dur:1.7});flush();
    }
    drawResult(R,2.3);flush();
  }finally{grassMode=previousGoing;ctx.restore();sample(0);S.rowY.fill(null);drawIdle(0)}
}
