/* 暮色、看台及灯塔在远景中分层平移。重复的楼窗、观众和沙砾离屏预绘。 */
const ART={}, SKY_W=2680;
function prepareStadium(){
  ART.sky=surface(SKY_W,340,()=>{
    rect(0,0,SKY_W,412,vert(0,338,'#241d50',[.25,'#704080'],[.47,'#dc6383'],[.63,'#ff9866'],[.78,'#ffd073'],'#ff6759'));
    glow(1610,221,760,232,'#ff9d3d',.68);glow(1610,220,305,144,'#ffed88',.75);
    dot(1610,224,61,vert(162,110,'#fffde3','#ffdd70'));
    for(let j=0;j<154;j++){const x=rnd(j)*SKY_W,y=rnd(j+3)*137;dot(x,y,.45+rnd(47+j), '#fff8e498')}
    for(let b=0;b<44;b++){
      let x=rnd(b+8)*SKY_W,y=32+rnd(b+30)*204,d=70+rnd(b+72)*390,ht=5+rnd(900+b)*30;
      local(x,y,1,-.045,.23+rnd(b)*.35);
      const p=[-d*.66,0];
      for(let k=0;k<=14;k++){let q=k/14; p.push((q-.5)*d,-ht*(.15+.85*rnd(b*31+k))*sin(q*PI))}
      p.push(d*.6,0,d*.28,3,-d*.35,4);
      poly(p,y>150?'#f98573':'#77437d');poly([-d*.65,1,d*.6,0,d*.05,4,-d*.29,5],y>138?'#ffdd90':'#fb8791');end();
    }
    for(let j=0;j<3;j++){
      const p=[0,370];
      for(let x=0;x<=SKY_W+25;x+=23){
        let h=206+29*j+sin(x*.013+2*j)*19+sin(x*.027+j)*6+sin(x*.006+j*2)*23+rnd(x+j)*13;
        p.push(x,h);
      }
      p.push(SKY_W,370);poly(p,['#994d71','#633f68','#3b315b'][j]);
    }
    for(let j=0;j<3;j++){
      for(let x=0,k=123*j;x<SKY_W;k++){
        let w=10+rnd(k*7)*34, y=177+j*25+rnd(k*11)*65+55*Math.exp(-(((x-1630)/180)**2)), col=['#87476b','#583662','#30264e'][j];
        rect(x,y,w,330-y,col);rect(x,y,3,330-y,'#ff96664a');
        if(rnd(k+2)<.4){rect(x+w*.2,y-7,w*.65,8,col);line([x+w*.6,y,x+w*.6,y-24],col,2);dot(x+w*.6,y-24,1.6,'#ffcc88')}
        for(let u=x+5;u<x+w-4;u+=6)for(let v=y+6;v<302;v+=7)if(rnd(u*7+v)>.62)rect(u,v,3,3,rnd(u+v)<.55?'#ffca76b2':'#f2ace097');
        x+=w+2;
      }
    }
    // 暮光城的尖塔
    for(let x of [403,1270,2239]){
      poly([x-38,275,x-11,185,x,112,x+11,185,x+38,275], '#44305a');
      poly([x-20,264,x,206,x+20,264],'#ff9f7a');rect(x-18,177,36,9,'#563362');rect(x-16,179,32,3,'#ffd583');
      rect(x-1,103,2,54,'#523061');dot(x,102,3,'#ffb075');glow(x,102,14,14,'#ff8972');
      for(let j=0;j<6;j++)rect(x-4-j,134+j*11,8+j*2,2,'#ffc388');
    }
    // 摩天轮
    local(1880,224);line([-36,78,0,0,36,78],'#513659',6);
    for(let r of [47,59,66]){ctx.beginPath();ctx.arc(0,0,r,0,TAU);stroke(r===59?'#ff9988':'#583663',2)}
    for(let k=0;k<24;k++){let a=k*TAU/24;line([0,0,cos(a)*65,sin(a)*65],'#5c355c',1.4);dot(cos(a)*66,sin(a)*66,3.8,'#ffdc98')}
    end();
  });
  ART.tribune=surface(1280,144,()=>{
    rect(0,25,1280,119,vert(25,119,'#533758','#211e41','#141834'));
    for(let j=0;j<2;j++){
      let x=j*640;
      poly([x-6,33,x+41,4,x+600,4,x+648,33], '#211f41');
      poly([x,31,x+46,2,x+594,2,x+640,31,x+600,11,x+43,11],'#584468');
      line([x+43,4,x+596,4],'#ffb4a0',3);
      for(let k=0;k<21;k++){
        const v=x+50+k*26;
        line([v,30,v+12,12,v+26,30],'#726182',2);
        rect(v,29,19,3,k%3?'#fff0c8':'#ffbe9b');
      }
      rect(x,34,640,3,'#f47c79');rect(x,37,640,9,'#131935');
    }
    for(let y=49;y<=119;y+=12)rect(0,y,1280,2,'#9a658c6a');
    for(let j=0;j<8;j++){
      const x=j*160;
      for(let q=0;q<9;q++)rect(x-q,43+q*9,7+2*q,5,'#675570');
      line([x,38,x-6,120],'#ffdeb799',1);
    }
    rect(0,115,1280,29,'#11172f');rect(0,116,1280,2,'#ffbf86');
    for(let j=0;j<8;j++){
      const x=j*160;rect(x+2,120,156,21,['#183f58','#503363','#31345c','#a9505c'][j%4]);
      if(j%2){check(x+6,124,4,3,4,'#fff4d399');tilt(j%4===1?'MOCHI CUP':'NIGHT RACE',x+89,131,14,'#fff6d5','center',118,wide)}
      else{catMark(x+27,131,.4);label(j%4===0?'赛 麻 薯':'暮 光 杯',x+95,130,15,'#ffeeb5')}
    }
  });
  ART.crowds=Array.from({length:4},(_,f)=>surface(1280,102,()=>{
    for(let j=0;j<5;j++)for(let k=0;k<149;k++){
      const a=j*152+k, x=k*8.6+rnd(a)*6;if((x+8)%160<14)continue;
      const col=['#3b2a52','#2c2448','#191939','#241f42','#11132b'][j];
      let y=24+j*14+rnd(a+65)*7-(f?abs(sin(a+f))*8:0);
      const r=2.8+rnd(a+12)*2;
      ellipse(x,y+8,r*1.6,r*1.9,col);dot(x,y,r,col);
      if(a%6===2)poly([x-r-1,y,x-r-1,y-7,x,y-4,x+r,y-7,x+r,y],col);
      if(rnd(a+72)>.52){
        const c=['#ff8e87','#ffdb72','#67f3e5','#de90ff','#99caff','#fff6cd'][a%6],u=x-5+sin(a*7+f)*6,v=y-4-rnd(a)*6;
        line([x-4,y+10,u,v],col,2.5);
        line([x-5,y+3,u,v],c+'50',5);line([x-5,y+3,u,v],c,2.1);dot(u,v,1.25,'#fff8e0');
      }
    }
  }));
  ART.lamp=surface(326,270,()=>{
    local(163,50);poly([-9,217,-4,0,4,0,9,217],'#23213c');rect(-5,0,3,207,'#93829a');
    for(let i=0;i<11;i++)line([-7,40+15*i,9,40+15*i],'#c8b4c9',2);
    line([-45,-14,-45,-28,45,-28,45,-12],'#3c2a4e',2);
    rect(-60,-19,120,40,ink,4);rect(-58,-17,116,35,'#f59e86',2);
    for(let j=0;j<3;j++)for(let k=0;k<10;k++)rect(-55+k*11.2,-15+j*10.5,9,9,cream,2);
    glow(0,0,154,80,'#ffd9a3',.76);glow(0,0,160,12,'#fff6c8',.85);
    spark(-18,-4,37,'#fffdeb');dot(0,-29,2.6,'#ff5968');end();
  });
  ART.grass=surface(640,620,()=>{
    rect(0,0,640,620,vert(0,620,'#287367','#174c4d','#0d303a'));
    for(let x=-640;x<1300;x+=160)slant(x,0,80,625,220,'#70bd8819');
    for(let i=0;i<7700;i++)rect(rnd(i)*640,rnd(i+5)*620,1+3*rnd(i+81),1.4,i%2?'#edd68936':'#12324442');
    toneStamp(600,560,26,'#ffffff1c','right',-.06);
  });
  ART.dirt=surface(760,800,()=>{
    for(let i=0;i<13800;i++){
      let x=rnd(i)*760,y=rnd(i+51)*800,a=rnd(i+14);
      rect(x,y,.8+a**4*8,1+1.6*rnd(i+34),['#ffe19d40','#73373633','#ffe3a525','#5a2a302b'][i%4]);
    }
    for(let i=0;i<72;i++)rect(rnd(i)*760,rnd(i+301)*800,5+rnd(i+12)*65,1.8,'#ffcc8c39');
    toneStamp(700,700,30,'#fff1d21e','right',-.06);
  });
  ART.blades=surface(760,800,()=>{
    for(let j=0;j<17600;j++){
      const x=rnd(j+7)*760,y=rnd(j+38)*800,u=rnd(j+911);
      poly([x,y,x+1.8+u,y,x+2+u*5,y-1-u*3],['#dcff983f','#0d543846','#e9ffc92f','#154f383b'][j%4]);
      if(j%8===0)poly([x-3,y-3,x+1,y+1,x+3,y],j%16?'#ddff9c57':'#13583245');
      if(j%16===1)rect(x,y,9+rnd(j)*16,1,'#deffa431');
    }
    toneStamp(700,700,30,'#f4ffe01c','right',-.06);
  });
  ART.vignette=surface(W,H,()=>{
    const g=ctx.createRadialGradient(925,561,465,925,561,1150);g.addColorStop(0,'#150b3100');g.addColorStop(1,'#150b3168');rect(0,0,W,H,g);
    rect(0,827,W,253,vert(827,253,'#080d2200','#080c2266','#080c22df'));
    toneStamp(1540,1000,22,'#ffffff59');
  });
}
function grandstand(t,move,cheer,order,base=352){
  local(0,base-352);clipBox(0,0,1920,352);
  ctx.drawImage(ART.sky,-375-210*sin(move*.0016),0);
  for(let i=0;i<5;i++){
    let x=i*675-640-move*.35%675+220;
    ctx.drawImage(ART.lamp,x-163,72+0);
  }
  for(let i=-1;i<=2;i++){
    let x=round(i*1280-(move+470)%1280);
    ctx.drawImage(ART.tribune,x,208);
    ctx.drawImage(ART.crowds[cheer?1+floor(t*9)%3:0],x,229-(cheer?abs(sin(t*13+i))*2:0));
  }
  if(order)jumbotron(t,order,350+65*sin(move*.0018));
  end();
}
function jumbotron(t,order,x){
  local(x,211);
  rect(-96,50,12,85,ink);rect(84,50,12,85,ink);
  rect(-163,-95,326,188,'#201b3c',9);rect(-159,-91,318,180,'#88839f',6);
  rect(-156,-88,312,174,ink,4);
  rect(-151,-82,302,23,'#423156');check(-147,-78,6,3,5,gold);
  label('MOCHI   •   NIGHT CUP',0,-70,14,cream,'center',wide,900);check(117,-78,6,3,5,gold);
  const ev=eventAt(t,['skill'],3.5);
  const i=ev?ev.i:order[0].i;
  rect(-149,-55,156,134,grad(-150,0,0,80,team[i],ink));
  local(-71,12);clipBox(-78,-67,156,134);
  for(let j=0;j<6;j++)slant(-155+j*36+frac(t*2)*36,-64,9,133,60,'#fffaef1f');
  if(ev)drawFrame(featureImage(ev,t),0,-10+sin(t*9)*2,172);
  else{drawFrame(picture(i,runPose(t*3)),0,-10+sin(19*t)*2,171)}
  label(ev?E.SKD[ev.skill].name:'先頭   '+NAMES[i],0,42,19,gold,'center',sans,900,149);end();
  for(let j=0;j<3;j++){
    const k=order[j].i,y=-34+j*44;
    rect(11,y-20,138,41,'#292d4a');num(j+1,24,y,21,j?cream:gold);chip(k,51,y,23);heavy(NAMES[k],70,y,16,'#fff','left',75);
  }
  for(let j=-80;j<81;j+=4)rect(-150,j,300,1,'#11162c55');
  rect(-155,85,310,3,gold);end();
}

/* 公共坐标 s 只决定直道/弯道的方位，各道半径、错位、横移直接读比赛状态。
 * 摄影机本身绕弯，保持前进方向从左往右，角色倾斜量由局部切线决定。 */
const inner=TR.r0-TR.w*.5, outer=TR.r0+TR.w*8.5, HALF=TR.L, lap=2*TR.A+TR.bend*2;
function lanePoint(s,r){
  if(s<0)return {x:s,y:r};
  if(s<=TR.A)return{x:s,y:r};
  if(s<TR.sBendEnd){const a=(s-TR.A)/TR.r0;return{x:TR.A+r*sin(a),y:r*cos(a)}}
  if(s<HALF)return{x:HALF-s,y:-r};
  const a=(s-HALF)/TR.r0;return{x:-r*sin(a),y:-r*cos(a)};
}
function runnerWorld(c,i){
  const r=E.rLane(i)+TR.w*c.lat;
  return c.s>HALF?{x:HALF-c.s,y:-r}:lanePoint(c.s,r);
}
function cameraTarget(t){
  const R=S.race,all=[];
  for(let i=0;i<9;i++){
    const c=stateAt(i,t);
    if(c.pose===8||c.pose===7||t>S.lieT[i]+2.9||t>S.lostT[i]+1.4)continue;
    if(t>R.firstFinishT+5.6&&R.runners[i].finishT!=null&&t>R.runners[i].finishT+1)continue;
    all.push({i,...c,...runnerWorld(c,i)});
  }
  all.sort((a,b)=>b.d-a.d);
  const lead=all[0]||{d:TR.L,s:TR.L},remain=max(0,TR.L-lead.d);
  const last=smooth(remain,73,15), near=smooth(remain,24,3);
  const group=all.filter(q=>q.d>=lead.d-lerp(52,28,last)||abs(t-S.lieT[q.i])<2.6);
  const mid=group.length?group.reduce((s,q)=>s+q.s,0)/group.length:TR.L;
  const bend=clamp((mid-TR.A)/TR.bend);
  const angle=PI*bend+.12*sin(TAU*bend)-.09*(1-last);
  const ca=cos(angle),sa=sin(angle),origin=lanePoint(mid,30);
  const us=group.map(q=>(q.x-origin.x)*ca-(q.y-origin.y)*sa);
  const u0=min(...us,0),u1=max(...us,0), spread=u1-u0;
  let z=clamp(1280/(spread+4),22.5,41+last*8);
  const diff=sin(bend*PI);
  z=min(z,42-6*diff+last*6);
  const u=(u0+u1)*.5+50/z;
  // 终点机位固定在方格线前，杜绝冲线后跟着滑行动作漂走。
  return {x:lerp(origin.x+u*ca,5.8,near),y:lerp(origin.y-u*sa,-30,near),a:lerp(angle,PI,near),
    z:lerp(z,50,near),ky:lerp(.79-.11*diff,.715,near),cy:636+near*17-diff*36,
    move:lerp(mid*13+angle*280,TR.L*13+PI*280,near),ov:0};
}
let shots=[],cam={};
function prepareCamera(){
  const raw=[],fields=['x','y','a','z','ky','cy','move'];
  for(let i=0;i<=Math.ceil(S.race.doneAt*5)+10;i++)raw.push(cameraTarget(i*.2));
  // 离线双向平滑，不用上一帧的机位，拖动及重播也是同一构图。
  shots=raw.map((q,i)=>{
    const dst={};
    for(const f of fields){
      let w=0,v=0;
      for(let j=-8;j<=8;j++){
        const a=cos(j/9*PI/2)**2; w+=a;v+=a*raw[clamp(i+j,0,raw.length-1)][f];
      }
      dst[f]=v/w;
    }
    return dst;
  });
}
function takeCamera(t){
  const f=clamp(t*5,0,shots.length-1),k=floor(f),a=shots[k],b=shots[min(k+1,shots.length-1)];
  const wideShot={x:50,y:0,a:0,z:8.94,ky:.715,cy:643,move:0},v=smooth(t,1.1,5.1);
  // 同时拉近和横移时，在投影后的位置做插值，起跑队列不会先被推到看台上。
  const z=lerp(a.z,b.z,f-k),shift=v*z/lerp(wideShot.z,z,v);
  for(const name of Object.keys(wideShot)){
    cam[name]=lerp(wideShot[name],lerp(a[name],b[name],f-k),name==='x'||name==='y'?shift:v);
  }
  cam.ca=cos(cam.a);cam.sa=sin(cam.a);cam.ov=1-v;cam.k=.002+.007*v;cam.cx=829;
}
function project(p,h=0){
  const dx=p.x-cam.x,dy=p.y-cam.y,u=dx*cam.ca-dy*cam.sa,v=dx*cam.sa+dy*cam.ca,z=cam.z/max(.42,1+v*cam.k);
  return {x:cam.cx+u*z,y:cam.cy-(v*cam.ky+h*.87)*z,z};
}
function at(s,r,h=0){return project(lanePoint(s,r),h)}
const rings=new Map();
function outline(r){
  if(!rings.has(r)){
    const a=[];
    for(let side of [0,1]){
      for(let i=0;i<25;i++)a.push(lanePoint(side*TR.sBendEnd+TR.A*i/25,r));
      for(let i=0;i<54;i++)a.push(lanePoint(side*TR.sBendEnd+TR.A+TR.bend*i/54,r));
    }
    rings.set(r,a);
  }
  return rings.get(r);
}
function ringPath(r,h=0){
  let start=true;
  for(const p of outline(r)){let q=project(p,h);if(start){ctx.moveTo(q.x,q.y);start=false}else ctx.lineTo(q.x,q.y)}
  ctx.closePath();
}
function band(ri,ro){ctx.beginPath();ringPath(ro);ringPath(ri)}
function rim(r,c,w,h=0){ctx.beginPath();ringPath(r,h);stroke(c,w)}
function infield(){
  const dx=-(cam.move*1.7)%640;
  for(let i=-1;i<=4;i++)ctx.drawImage(ART.grass,dx+i*640,341,641,770);
  rect(0,340,W,132,vert(340,132,'#2030488f','#15494b00'));
  if(cam.ov>.2){
    local(cam.cx,cam.cy,1,0,smooth(cam.ov,.2,1));ctx.transform(1,0,-.4,.62,0,0);
    ellipse(0,0,242,106,'#0c354333');ctx.beginPath();ctx.ellipse(0,0,223,92,0,0,TAU);stroke('#e1e6b949',3);
    catMark(-147,-8,1.68,'#ffffce99','#15494c');tilt('赛麻薯',37,-13,69,'#fff6bda9');
    heavy('M O C H I    C U P',23,46,20,'#ffe6a69e');
    for(let i of [-1,1])for(let j=0;j<3;j++)slant(i*(276+j*47)-9,-39,23,78,15,'#d4eece42');end();
  }
}
// 割痕按跑道公共坐标铺设。弯道上也沿着半径展开，跟拍时固定在地面。
function mowing(){
  rect(0,0,W,H,vert(330,765,'#246950',[.2,'#389465'],[.49,'#70b572'],[.72,'#479967'],'#185847'));
  const step=lap/72;
  for(let n=0;n<72;n+=2){
    const q=at(step*(n+.5),30),margin=cam.z*13;
    if(q.x<-margin||q.x>W+margin||q.y>H+margin||q.y<300-margin)continue;
    const pts=[];
    for(let j=0;j<=5;j++){const p=at((n+j*.2)*step,inner);pts.push(p.x,p.y)}
    for(let j=5;j>=0;j--){const p=at((n+j*.2)*step,outer);pts.push(p.x,p.y)}
    poly(pts,'#193f3928');
  }
}
function drawCourse(){
  let z=cam.z;
  rim(outer+.11,'#49333888',z*.58);rim(inner-.1,'#392d3699',z*.52);
  ctx.save();band(inner,outer);ctx.clip('evenodd');
  if(grassMode)mowing();else rect(0,0,W,H,vert(305,780,'#985343',[.19,'#b76949'],[.47,'#db9260'],[.72,'#c57c56'],'#995142'));
  const dx=-(cam.move*2.35)%760;
  for(let i=-1;i<=3;i++)ctx.drawImage(grassMode?ART.blades:ART.dirt,dx+760*i,304);
  for(let i=0;i<9;i++){
    const r=E.rLane(i);if(i%2)rim(r,grassMode?'#bde89911':'#ffe69e12',z*cam.ky*1.47);
    if(i>0)rim(r-TR.w/2,grassMode?'#efffce54':'#ffedc15c',max(1,z*.034));
    for(let j=0;j<2;j++)rim(r+(j-.5)*.76,grassMode?'#15563d22':'#6e343019',z*(grassMode?.115:.075));
  }
  rim(outer,grassMode?'#1452379c':'#71353688',z*.45);rim(inner,grassMode?'#195a417a':'#79393884',z*.42);
  ctx.restore();
  rim(outer-.08,'#ffefc8',max(1,z*.053));rim(inner+.08,'#ffefc8',max(1,z*.053));
}
function rail(r){
  const z=cam.z,sz=max(1.55,z*.084);
  rim(r,'#14253466',sz*2,-.07);
  for(let j=0;j<126;j++){
    let p=at(lap*j/126,r);
    if(p.x<-20||p.x>W+20||p.y<333||p.y>1180)continue;
    const h=p.z*.83;
    line([p.x-1,p.y,p.x-h*.69,p.y+4],'#32284577',sz*1.7);
    rect(p.x-sz,p.y-h,sz*2,h+2,'#afc4c4');rect(p.x,p.y-h,sz*.85,h,cream);
    rect(p.x-sz,p.y-h*.28,sz*2,h*.18,'#158b91');
  }
  rim(r,'#50627e',sz*2,.86);rim(r,'#ecfcf5',sz*1.65,.91);rim(r,'#fff6ea',sz*.68,1.005);
  rim(r,'#b8dedc',sz*.83,.43);
}
function gate(x,y,z,i,open){
  local(x,y,z);const c=team[i];
  rect(-4,-3.1,4.28,.29,'#142438');
  for(let j=0;j<5;j++)rect(-4+j*.87,-2.85,.09,2.57,'#e8ede77a');
  rect(-4,-2.86,.18,2.92,'#24525a');rect(-4,-3.13,4.34,.09,'#fff6db');
  rect(.03,-3,.3,3,ink);rect(.04,-3,.13,3,'#e3f8dc');
  local(.14,-2.73,1,open*PI*.52);
  rect(-.16,0,.34,2.72,'#177779');rect(-.13,.13,.1,2.5,cream);
  for(let j=0;j<3;j++)rect(-.15,.6+j*.7,.32,.14,'#cff0c1');
  end();
  rect(-.82,-4.08,1.74,1.37,navy,.12);rect(-.73,-3.98,1.55,1.17,c,.08);
  ctx.scale(.02,.02);num(i+1,2,-169,53,textInk(i));end();
}
function signsAndGates(t){
  if(t<19){
    for(let i=8;i>=0;i--){
      let s=E.stagOf(i),r=E.rLane(i),q=at(s,r),a=at(s,r-.73),b=at(s,r+.73);
      if(q.x<-90||q.x>W+240)continue;
      line([a.x,a.y,b.x,b.y],cream,max(2,q.z*.1));
      local(0,0,1,0,1-smooth(t,7,12));gate(q.x,q.y,q.z,i,pop((t-.035)*3.7));end();
    }
  }
  for(let d of [200,100,50]){
    const q=at(HALF-d,outer+1.45);if(q.x<-100||q.x>W+120||q.y>1000||q.y<329)continue;
    const sz=clamp(q.z/36,.54,1.02);local(q.x,q.y,sz);
    rect(-4,-111,8,114,'#e8f2db');rect(-59,-119,118,70,cream,5);rect(-55,-115,110,62,navy,4);
    rect(-55,-115,110,21,d===50?'#de4666':'#297174',3);label('残 り',0,-105,16,cream);num(d, -7,-73,36);heavy('m',29,-70,17,gold);
    end();
  }
}
function finishLine(front=false){
  const a=at(HALF,outer),b=at(HALF,inner);
  if(max(a.x,b.x)<-160||min(a.x,b.x)>W+150||min(a.y,b.y)>H+160||max(a.y,b.y)<325)return;
  const p=front?b:a;
  if(!front){
    for(let j=0;j<30;j++){
      const l=j/30,r=(j+1)/30;
      for(let k=0;k<3;k++){
        const u=(k-1.5)*.43,v=u+.43,z1=lerp(a.z,b.z,l),z2=lerp(a.z,b.z,r);
        const x=lerp(a.x,b.x,l),y=lerp(a.y,b.y,l),xx=lerp(a.x,b.x,r),yy=lerp(a.y,b.y,r);
        poly([x+u*z1,y,x+v*z1,y,xx+v*z2,yy+.5,xx+u*z2,yy+.5],(k+j)%2?'#272138':cream);
      }
    }
    line([a.x,a.y,b.x,b.y],'#ff5a4a',max(1.2,p.z*.05));
  }
  const z=clamp(p.z/36,.47,1.32);
  local(p.x,p.y,z);let ht=front?85:154;
  rect(-16,-ht,32,ht,ink,3);rect(-12,-ht,24,ht,'#ffede3');
  for(let y=-ht;y<-16;y+=34)rect(-12,y,24,17,'#e63b58');
  rect(-24,-12,48,14,navy,3);
  if(!front){
    rect(-86,-204,172,62,ink,6);rect(-82,-200,164,54,cream,4);rect(-78,-196,156,46,'#d83352',3);
    tilt('ゴール',0,-173,33,cream);check(-74,-194,3,6,7,'#fff9d9');check(53,-194,3,6,7,'#fff9d9');
    spark(-80,-197,14,'#fffefa');
  }else{dot(0,-ht,18,cream);dot(0,-ht,12,'#ed3056')}
  end();
}
function stadium(t,order){
  const cheer=t>=S.race.firstFinishT;
  infield();drawCourse();grandstand(t,cam.move,cheer,order);
  signsAndGates(t);finishLine();rail(outer+.17);
  if(cam.ov>.03){local(0,0,1,0,cam.ov);rail(inner-.17);end()}
  for(let i=0;i<5;i++){
    const x=i*675-420-cam.move*.35%675, y=122+0;
    if(x<-150||x>2070)continue;
    poly([x-43,y,x+43,y,x+370,861,x-356,861],vert(y,700,'#fff9d931','#fff6ce08','#ffe79000'));
    glow(x,646,412,196,'#ffe59a',.13);
  }
}
function nearRail(){
  if(cam.ov<.99){
    local(0,0,1,0,(1-cam.ov)*.9);clipBox(0,cam.cy+2,1920,620);rail(inner-.17);end();
  }
  finishLine(true);
}
