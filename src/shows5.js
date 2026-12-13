/* 转播外的几幕：片头、入闸、赔率表、计时、技能特写和颁奖。 */
function spot(x,y,w,h,c){
  local(x,y);poly([-22,0,22,0,w,h,-w,h],vert(0,h,c+'08',c+'38',c+'8e'));
  ellipse(0,h,w,h*.075,c+'2d');end();
}
function stageBack(t,dy=0){
  ctx.save();ctx.scale(1,(525+dy)/352);
  grandstand(t,240+sin(t*.24)*83,false,null);end();
  const yy=525+dy;
  rect(0,yy,W,H-yy,vert(yy,H-yy,'#396863','#163d45'));
  rect(0,yy+54,W,570,grassMode?vert(yy+54,490,'#296e51','#78b86d','#247357','#152735'):vert(yy+54,490,'#8c4d43','#d68c60','#86494b','#282039'));
  if(grassMode)for(let k=-2;k<7;k++)slant(k*456-(t*180)%456,yy+54,228,570,278,'#153f392a');
  for(let k=-1;k<4;k++)ctx.drawImage(grassMode?ART.blades:ART.dirt,k*760-(t*180)%760,yy+48);
  for(let k=0;k<6;k++)rect(0,yy+82+55*k+4*k*k,W,2.3,'#ffe4c050');
  for(let j=-1;j<22;j++){
    const x=j*102-(t*90)%102;
    rect(x,yy+7,8,54,'#d8dcd6');rect(x,yy+52,10,10,'#0f5658');
  }
  rect(0,yy+6,W,8,cream);rect(0,yy+26,W,5,'#dfe6e2');ctx.drawImage(ART.vignette,0,0);
}
function titleArt(t){
  local(960,262,1+.007*sin(t*2),-.065);
  for(let side of [-1,1]){
    local(0,0);ctx.scale(side,1);
    for(let j=0;j<3;j++){
      const x=525-j*43,y=-81+j*43;
      poly([242,y,x+53,y-21,x,y+18,241,y+40],navy);
      poly([244,y+7,x+30,y-11,x-4,y+12,252,y+34],j===1?gold:cream);
    }
    local(244,-121,1,-.44);rect(-5,0,11,182,ink);rect(0,0,163,84,ink);rect(3,4,156,76,cream);
    check(4,4,8,4,19,ink);dot(0,0,9,gold);end();end();
  }
  ctx.transform(1,0,-.18,1,0,0);
  const borders=[[21,ink,40],[12,cream,35],[3,ink,32],[9,'#ef4955',14],[0,'#ffed94',2]];
  for(const [dy,c,w] of borders)label('赛麻薯',0,dy,208,c,'center',sans,900,700,c,w);
  label('赛麻薯',0,0,208,vert(-85,182,'#fffcdd','#ffde48','#ffab31'),'center',sans,900,700,gold,3);
  end();
  local(957,83,1,-.065);
  slant(-213,-34,413,57,15,ink);catMark(-172,-4,.82,gold);heavy('MOCHI NIGHT CUP',21,-5,28,cream,'center',323);
  end();
  local(958,418,1,-.065);slant(-183,-35,357,70,23,ink);slant(-150,-28,294,56,20,'#ea4058');
  tilt('暮　光　杯',9,0,40,cream);end();
  for(let k=0;k<14;k++)spark(955+cos(k*2.4)*(457+152*rnd(k)),254+sin(k*2.4)*136,(8+rnd(k)*17)*(1+.4*sin(t*3+k)),k%3?cream:gold,t*.38);
}
function drawIdle(t){
  stageBack(t,-28);
  rect(0,0,W,520,vert(0,520,'#0f163557','#2d184e00','#24183942'));
  spot(250,109,342,681,'#ffe6ac');spot(1577,105,334,714,'#ffebbb');
  titleArt(t);
  const runners=[[3,413,613,1.65],[7,865,610,1.65],[5,1325,604,1.64],[8,1748,611,1.69],
    [6,616,738,2.09],[4,1216,738,2.24],[1,1811,720,2.14],[2,872,912,2.94],[0,1554,918,2.92]];
  for(const [i,x,y,z] of runners){
    let q=t*2.1+i*.182;
    local(x+33*sin(t*1.2+i),y,z,-.036);
    ellipse(-100,1,100,8,'#2c183458');dust(-163,-1,13,q);
    ctx.translate(0,-abs(sin(q*PI))*6);ctx.scale(1+.038*sin(q*TAU),1);
    body(picture(i,runPose(q)),i,true,sin(q*TAU),false);end();
  }
  rect(0,930,W,150,vert(930,150,'#10132a00','#10132ac7','#10132a'));
  slant(0,965,606,72,18,'#0f152eed');check(35,980,6,4,10,'#ffda51');
  num(raceId(),145,1005,35,cream,'center',85);label('夜间赛',250,1003,26,cream);heavy('275 m',376,1003,23,ice);label(goingName()+'    9 只',517,1003,23,lilac);
  slant(1285,965,680,72,18,'#0f152eed');heavy('SEED',1385,1004,23,lilac);label(S.seed,1632,1004,30,cream,'center',wide,800,359);catMark(1850,1002,1.05,gold);
  slant(669,960,554,86,20,ink);slant(677,961,537,78,20,gold);
  if(S.oddsReady){
    slant(719,976,112,48,10,navy);heavy('SPACE',781,1001,20,cream);
    tilt('开始比赛',999,1000,36,navy);for(let j=0;j<3;j++)slant(1106+19*j,983,10,33,12,navy);
  }else{
    label('赛前赔率计算中',899,1000,29,ink);num(round(S.oddsP*100)+'%',1093,1005,34,ink);
    rect(680,1034,535*S.oddsP,6,ice);
  }
}
function entryStrip(n,t){
  for(let k=0;k<9;k++){
    let x=115+92*k,y=946+(k===n?-8:0);
    local(x,y,1,0,k<=n?1:.48);avatar(k,0,0,k===n?39:29,k===n?team[n]:'#978ead',k===n?gold:cream);
    chip(k,26,20,21);end();
  }
  rect(76,1008,832,5,'#ffffff37');rect(76,1008,832*clamp(t/(9*INTRO_PER)),5,gold);
}
function drawIntro(t){
  const n=min(8,floor(t/INTRO_PER)),p=t-n*INTRO_PER,c=team[n],r=RN[n];
  stageBack(t,149);rect(0,0,W,H,'#110d2f66');
  spot(1450,-130,480,1075,'#ffedbf');glow(1428,552,544,543,c,.43);
  poly([0,0,1071,0,885,H,0,H],grad(0,0,967,H,'#0e1328','#222448','#15172dee'));
  slant(887,0,12,H,184,c);slant(905,0,3,H,184,'#ffeece');
  local(64,0,1,0,.085);check(-90,11,16,9,56,c);end();
  logo(74,56,1.1);label('选手入场',331,85,29,cream,'left');heavy('PADDOCK',540,86,19,lilac,'left');
  num('0'+(n+1),872,92,46,gold,'right');num('/ 09',946,92,28,lilac,'right');
  const a=out((p-.16)/.54),hide=smooth(p,4.18,4.4);
  local(79-(1-a)*260,0,1,0,a*(1-hide));
  slant(4,215,160,160,29,c);tilt(n+1,99,291,135,cream,'center',142,wide,ink,6);
  tilt(r.name,222,294,116,cream,'left',609,wide);slant(213,367,563,8,4,c);
  for(let j=0;j<3;j++)slant(792+j*20,353,9,22,7,c);
  local(0,0,1,0,out((p-.55)/.43));
  slant(0,465,150,44,12,gold);tilt('特  点',81,487,26,navy);
  const text=r.trait,split=text.length>16?max(text.indexOf('；')+1,text.indexOf('，')+1):0;
  const lines=split?[text.slice(0,split),text.slice(split)]:[text];
  lines.forEach((s,j)=>label(s,4,573+j*63,46,cream,'left',sans,800,805));end();
  if(S.showOdds&&S.oddsReady){
    local(0,0,1,0,out((p-1)/.42));
    label('本场赔率',6,785,32,lilac,'left');num(S.odds[n].toFixed(1),191,778,102,gold,'left');heavy('×',170,786,27,gold);end();
  }
  end();entryStrip(n,t);
  const down=smooth(p,3.13,3.65),sit=pop((p-3.51)/.39);
  local(1487,962,1,0,.83);ellipse(0,0,363,43,'#ffedb655');ellipse(0,0,120+124*down,23,'#2c1a447f');end();
  if(p<3.7){
    const im=picture(n,'抱起'),h=1006-163*down,w=h*.75;
    local(W+(1-out(p/.77))*926+smooth(p,3.47,3.7)*780,483+112*down,1,.15*sin(p*6)*Math.exp(-p*1.28)-.01,1-smooth(p,3.5,3.65));
    ctx.drawImage(im,-w,-h*.45,w,h);end();
  }
  if(p>3.35){
    const x=1747,y=948;
    local(x,y,2.69*max(.001,sit),0,1-hide);body(picture(n),n,false,0,false);dust(-122,0,9,p*1.7,1.45);end();
    local(1792,y,2.55*max(.001,pop((p-3.42)/.42)),0,1-hide);
    rect(-9,-108,18,108,'#134751');rect(-7,-108,4,108,cream);
    for(let j=0;j<4;j++)rect(-10,-102+25*j,20,9,c);
    rect(-31,-159,62,56,navy,5);chip(n,0,-132,46);end();
  }
  if(!S.hideUI)label('S    跳过入场',1818,1027,21,cream,'right');
}
function drawOddsBoard(){
  rect(0,0,W,H,'#0c0d22be');
  local(199,60);
  rect(0,0,1522,963,'#12152ef7',16);
  slant(-28,13,579,88,22,gold);catMark(40,59,1.5,ink,gold);tilt('赛前赔率',104,57,55,ink,'left');
  num(raceId(),491,59,49,ink,'right',113);check(596,37,10,4,12,'#7984a274');
  heavy('MOCHI    •    NIGHT CUP',1465,59,28,cream,'right');
  for(const [s,x] of [['号码',80],['选手',277],['特点',497],['赔率',1405]])label(s,x,153,24,lilac,x===497?'left':'center');
  RN.forEach((r,i)=>{
    const y=219+i*81;
    rect(22,y-37,1479,75,i%2?'#ffffff07':'#ffffff14',5);
    chip(i,80,y,45);avatar(i,173,y,29,'#efe7dc',team[i]);heavy(r.name,232,y,32,cream,'left');
    label(r.trait,497,y,29,cream,'left',sans,700,812);
    num(S.odds[i].toFixed(1),1450,y,46,gold,'right');
  });
  rect(25,938,1471,4,'#fff3');rect(25,938,1471*(1-clamp(S.sceneT/lineupLen())),4,gold);
  end();
}
function drawCountdown(t){
  const n=floor(t),u=frac(t);
  if(n<3)rect(0,0,W,H,'#100e2c35');
  local(833,626,1+.26*(1-out(u)),0,1-smooth(u,.65,1));
  slant(-202,-91,372,181,53,navy);slant(-194,-84,355,166,50,n===3?ice:gold);
  tilt(n<3?3-n:'GO!',5,0,n===3?121:144,ink,'center',326,wide);
  for(let j=0;j<3;j++){dot(-87+j*87,-129,19,ink);dot(-87+j*87,-129,14,n===3?ice:j<=n?'#ff4663':'#65647a')}
  end();
}

function cutDecor(e,t){
  const i=e.i,id=e.skill;
  for(let j=0;j<12;j++){
    const q=frac(t*.64+rnd(j)),x=842+q*1150,y=244+rnd(j+30)*611;
    if(id==='books')page(x,y,t*4+j,1+j%3,i===1);
    else if(id==='eggs')egg(x,y,2+j%2,t*3+j);
    else if(id==='water'||id==='ball'){dot(x,y,6+12*rnd(j+3),'#9af3ff85');dot(x-4,y-5,3,'#effeff')}
    else spark(x,y,(8+19*rnd(j))*sin(q*PI),j%2?gold:cream,t*.75);
  }
}
function drawCutin(c){
  const {ev:e,age:t,dur:D}=c, i=e.i, copy=i===1&&e.skill!=='rice',col=team[i],sk=E.SKD[e.skill];
  const enter=out(t/.23),exit=smooth(t,D-.22,D),p=t/D,h=enter*(1-exit);
  if(h<.001)return;
  local(0,0,1,0,clamp(h*2));rect(0,0,W,H,'#070d23d9');
  local(960,530,1,-.103);
  ctx.scale(1,h);rect(-1210,-404,2420,808,navy);
  rect(-1210,-390,2420,780,grad(-900,-210,1000,60,'#151632',col,'#262542'));
  rect(-1210,-407,2420,13,cream);rect(-1210,390,2420,12,cream);
  rect(-1210,412,2420,6,col);rect(-1210,-424,2420,6,col);
  ctx.save();clipBox(-1200,-390,2400,780);
  for(let j=0;j<50;j++){
    const a=j*TAU/50,b=a+.01+.041*rnd(j);
    poly([360,17,360+cos(a)*1920,sin(a)*1920,360+cos(b)*1920,sin(b)*1920],j%3?'#fff3cb23':'#12172f29');
  }
  for(let j=0;j<48;j++){
    let y=rnd(j+4)*787-396,len=220+rnd(j)*696,x=frac(t*(.69+rnd(j+5))+.81*rnd(j))*3120-1860;
    poly([x,y,x+len,y-1,x+len*.78,y+2+8*rnd(j+42)],j%3?'#fffad257':'#24183763');
  }
  local(143,11,1,0,.15);
  const av=IMG['av_'+i];ctx.drawImage(av,-1070,-690,1480,1480);end();
  num('0'+(i+1),820,58,748,'#fff3c72d','right');
  check(-1080,-390,32,5,28,'#fff8e41a');check(288,285,28,5,26,'#fff8e428');end();end();
  local(0,0,1,0,h);
  const flip=e.skill==='rice'||e.skill==='oops',im=featureImage(e,t);
  const x=1350+(flip?1:-1)*(1-out(t/.38))*1303+exit*880+42*p;
  const sy=526-44*p+sin(t*7)*9;
  glow(x,sy,706,426,col,.88);
  local(x,sy,(.95+.08*p)*(.6+.4*pop(t/.32)),-.066);
  if(e.skill==='rice')ctx.scale(-1,1);
  if(e.skill==='sword'||e.skill==='standin')glow(0,2,470,365,'#ffcff9',.66);
  for(let j=2;j>0;j--){local(-j*26,j*9,1,0,.12);fitImage(im,0,0,985,635);end()}
  fitImage(im,0,0,985,646);
  if(e.skill==='rice'){local(397,238,3.2,t*6);bowl(0,0,0);end()}
  if(e.skill==='rest')for(let j=0;j<3;j++)tilt('Z',289+j*69,-154-sin(t*4+j)*26-j*49,54+j*19,cream,'center',0,wide,ink,9);
  end();cutDecor(e,t);
  local(116-(1-out((t-.08)/.31))*1016-exit*1200,405,1,-.074);
  slant(-22,-120,588,135,31,ink);slant(-15,-111,120,117,31,gold);tilt(i+1,60,-51,95,ink,'center',100,wide);
  tilt(RN[i].name,148,-52,76,cream,'left',391,wide);check(590,-109,6,4,26,'#fffbd1af');
  const skillName=copy?'中转站上班':sk.name;
  const size=skillName.length>4?136:skillName.length===1?205:158;
  tilt(skillName,3,142,size,ink,'left',787,sans,ink,34);
  tilt(skillName,0,127,size,cream,'left',790,sans,col,15);
  tilt(skillName,0,127,size,cream,'left',790,sans,cream,3);
  slant(-10,256,copy?625:441,64,17,gold);slant(-28,256,10,64,17,cream);
  if(copy)tilt('复制  /  '+sk.name,28,288,37,ink,'left',552);
  else{tilt('技能发动',25,289,34,ink,'left');heavy('SKILL  ON',288,290,28,ink);for(let k=0;k<3;k++)slant(380+k*15,273,9,30,11,ink)}
  end();end();end();
  if(t<.11){local(0,0,1,0,.8*(1-t/.11));rect(0,0,W,H,cream);end()}
}
function fireworks(t){
  for(let j=0;j<6;j++){
    let q=frac(t*.29+j*.34);if(q>.86)continue;
    const x=186+j*310,y=154+125*rnd(j+8),col=[gold,ice,'#ff9eae','#ff8f69'][j%4];
    local(x,y,1,0,1-smooth(q,.32,.86));glow(0,0,189,174,col,.22);
    for(let k=0;k<28;k++){
      let a=k*TAU/28+j*2.7,L=(103+rnd(k+j)*112)*out(q*1.5),fall=q*q*92;
      line([cos(a)*L*.8,sin(a)*L*.8+fall-7,cos(a)*L,sin(a)*L+fall],col,1.8);
      spark(cos(a)*L,sin(a)*L+fall,3.4,cream);
    }end();
  }
}
function crown(x,y,z){
  local(x,y,z,-.12);
  poly([-50,18,-62,-35,-22,-11,0,-52,23,-11,63,-35,49,18],vert(-44,58,'#fffac2','#fff185','#f4a72c'));stroke(ink,5);
  for(const [u,v] of [[-62,-35],[0,-52],[63,-35]]){dot(u,v,7,ink);dot(u,v,5,gold)}
  rect(-49,13,99,12,gold,6);stroke(ink,4);
  poly([0,-15,10,-2,0,10,-10,-2],'#ec4869');end();
}
function laurel(x,y,z){
  for(const sign of [-1,1]){
    local(x,y,z);ctx.scale(sign,1);
    ctx.beginPath();ctx.moveTo(2,24);ctx.quadraticCurveTo(-107,37,-117,-88);stroke('#f5ba44',3);
    for(let j=0;j<9;j++){
      let u=j/9,x=-23-96*sin(u*PI/2),y=24-u*u*114;
      ellipse(x-6,y-6,6,17,'#ffdf74',-.78+u*.6);ellipse(x-18,y+11,6,16,'#ffbe49',-1.96+u*.65);
    }
    end();
  }
}
function resultList(t){
  local(1293,127);
  rect(0,0,571,842,'#0e142bef',14);rect(0,0,571,6,gold,4);
  tilt('正式赛果',31,54,39,cream,'left');heavy('RESULTS',538,56,25,gold,'right');rect(23,100,525,2,'#454965');
  S.race.result.forEach((r,j)=>{
    const i=r.i;
    local(0,145+j*73);
    if(j===0)rect(1,-35,569,70,'#fee58e20');
    else if(j%2)rect(1,-35,569,70,'#ffffff08');
    num(j+1,41,0,39,j<3?[gold,'#dde4fb','#fca77f'][j]:lilac);
    avatar(i,99,0,25,'#f7ebdf',team[i]);chip(i,151,0,32);
    heavy(RN[i].name,187,1,27,cream,'left',195);
    let msg=r.status==='finish'?r.time.toFixed(3)+' s':r.status==='gone'?'退赛':r.status==='lie'?'倒下':'未完赛';
    if(j===0&&S.race.standin)msg='超级替身';
    if(S.race.car&&S.race.car.riders.includes(i)&&!(j===0&&S.race.standin))msg='同车抵达';
    label(msg,536,1,25,r.status==='finish'?j===0?gold:ice:'#ff9ca4','right');end();
  });
  rect(23,777,525,1,'#454965');heavy('SEED',31,810,17,lilac,'left');label(S.seed,537,810,23,cream,'right',wide,800,395);end();
}
function drawResult(R,t){
  const swap=!!R.standin,first=R.order[0], original=S.physical[0].i;
  const before=R.order.filter(i=>i!==original&&i!==first);before.unshift(original);
  const progress=swap?smooth(t,1.63,2.07):1,changed=progress>=.5;
  const winners=swap&&!changed?before:R.order;
  stageBack(t,28);rect(0,0,W,H,'#100e2c7a');fireworks(t);
  spot(658,-60,391,948,'#ffe99a');
  logo(69,48,1.15);num(raceId(),357,82,42,cream,'center',119);
  local(657,212,1,-.05);
  slant(-371,-73,730,131,38,ink);check(-327,-44,6,4,18,'#ffde60ab');check(221,-44,6,4,18,'#ffde60ab');
  tilt(swap&&changed?'超级替身':'暮光杯颁奖',7,-7,72,gold,'center',414,sans,gold,1.5);
  end();
  for(const j of [1,2,0]){
    let x=[656,266,1052][j],y=[593,748,798][j],col=[gold,'#dce7ff','#ffae79'][j],i=winners[j];
    const amt=pop((t-(j===0?.42:j===1?.17:0))/.64);
    local(x,0,1,0,clamp(amt));ctx.translate(0,(1-amt)*161);
    const half=j===0?215:174;
    rect(-half,y,2*half,960-y,vert(y,960-y,j===0?'#43365d':'#2d3355',ink),7);
    rect(-half,y,2*half,15,col);rect(-half,y+18,2*half,3,col);
    if(!j)laurel(0,y+152,1.09);
    tilt(j+1,0,y+(j?68:119),j?78:151,col,'center',136,wide);
    heavy(NAMES[i],0,919,j?36:48,cream,'center',2*half-16);
    ellipse(0,y,half*.93,17,'#120f25a8');
    if(!j&&changed&&swap){
      local(0,y,1+(1-progress)*.35);fitImage(picture(4,'替身'),0,-147,364,302);end();
      crown(51,y-298,.68);
    }else{
      local(0,y,j?1.62:2.11);if(j===2)ctx.scale(-1,1);ctx.translate(98,0);
      body(picture(i),i,false,0,false);end();
      if(!j)crown(104,y-175,.94);
    }
    end();
  }
  if(swap&&changed&&first!==original){
    local(213,474,pop((t-1.85)/.52));avatar(original,0,0,97,'#fff5de',team[original]);
    tilt('?!',91,-74,88,gold,'center',0,wide,ink,12);
    slant(-163,104,312,53,12,navy);label('率先冲线  '+NAMES[original],0,131,24,cream);end();
  }
  if(!swap||changed)resultList(t);
  else{local(1568,428);slant(-253,-45,494,92,18,navy);tilt('正在确认名次',0,0,43,gold);end()}
  if(swap&&t>1.63&&t<2.22){local(0,0,1,0,sin((t-1.63)*PI/.59));rect(0,0,W,H,'#fff7fd');end()}
  confetti(t,true);
  const caption=swap&&changed?(first===original?'5 号 Neon 自己跑了第一，还派来了替身！':'冠军换人！5 号 Neon 站上了最高领奖台。'):swap?'等等，冠军的位置好像有些不对劲……':
    R.car?'度假车抵达！Fable 拿下冠军，乘客按上车顺序排位。':'恭喜 '+(first+1)+' 号 '+NAMES[first]+' 赢得本场暮光杯！';
  if(showCommentary){slant(72,989,1159,62,14,'#101329e8');label(caption,653,1019,29,cream)}
  if(!S.hideUI)label('R   重播         N   新一场         H   隐藏按钮',1842,1021,22,cream,'right');
}
function render(dtw){
  musicBus.tick();
  ctx.setTransform(1,0,0,1,0,0);
  switch(S.scene){
    case 'idle':drawIdle(S.sceneT);break;
    case 'intro':drawIntro(S.sceneT);break;
    case 'lineup':drawRaceScene(0,dtw);if(S.showOdds)drawOddsBoard();break;
    case 'countdown':drawRaceScene(0,dtw);drawCountdown(S.sceneT);break;
    case 'race':
      drawRaceScene(S.pt,dtw);
      if(S.cutin)drawCutin(S.cutin);
      if(S.paused&&!S.hideUI){slant(765,118,182,47,12,navy);label('Ⅱ   暂停',859,142,23,gold)}
      break;
    case 'result':drawResult(S.race,S.sceneT);break;
  }
  ctx.setTransform(1,0,0,1,0,0);toneStamp(1890,1064,17,'#ffffff4d');
  if(toastT>0){
    toastT-=dtw;local(960,128,1,0,clamp(toastT));rect(-268,-29,536,58,'#0c1229ec',11);label(toastMsg,0,0,26,cream);end();
  }
}
// 片头里的开始提示也可点，H 隐藏后不为录制引入额外热区。
cv.addEventListener('click',ev=>{
  if(S.scene!=='idle'||S.hideUI)return;
  const box=cv.getBoundingClientRect(),scale=min(box.width/W,box.height/H);
  const x=(ev.clientX-box.left-box.width*.5)/scale+W*.5,y=(ev.clientY-box.top-box.height*.5)/scale+H*.5;
  if(x>663&&x<1250&&y>954&&y<1050)startFlow(false);
});
