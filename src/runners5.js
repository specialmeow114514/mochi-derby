/* 角色动作、特效和锚点。i 代表真实选手，skin 仅在「被灰到了」时改变。 */
const POSES={rest:['趴'],books:['千本书','千本书2'],rice:['回头'],relay:['抱饭碗'],
  clones:['开子代理','开子代理2'],eggs:['扔蛋','扔蛋2'],tail:['尾巴飞1_v2','尾巴飞2_v2'],
  sword:['插剑'],standin:['替身'],slow:['慢启动','慢启动2'],wings:['展翅1','展翅2'],
  oops:['跑反','跑反2'],mcq:['冲刺1','冲刺2'],fake:['倒下中','倒下'],good:['良心发现'],
  ball:['飘起来'],water:['喷水','喷水2','喷水3'],wind:['被吹走','被吹走2']};
const RUN=['跑步','跑步3','跑步2','跑步4'],runPose=f=>RUN[floor(f*4)%4];
const vanSprite=()=>IMG['03_Fable_度假车'];
function skillPose(sk,t){
  const frames=POSES[sk]||['地面'];return frames[floor(t*7.5)%frames.length]
}
function featureImage(e,t){
  if(e.i===1&&e.skill!=='rice')return picture(1,'抱饭碗');
  return e.skill==='van'?vanSprite():picture(e.i,skillPose(e.skill,t));
}
const boxes=new Map(), small=new Map();
function initSprites(){
  // 对齐不等宽的差分。以高不透明度像素确定边缘，忽略压缩噪点。
  const buffer=document.createElement('canvas');buffer.width=800;buffer.height=720;
  const g=buffer.getContext('2d',{willReadFrequently:true});
  for(const [k,im] of Object.entries(IMG)){
    if(k.startsWith('av_'))continue;
    const w=im.width,h=im.height;
    g.clearRect(0,0,w,h);g.drawImage(im,0,0);
    const d=g.getImageData(0,0,w,h).data;
    let x=w,y=h,b=0,r=0;
    for(let v=0;v<h;v+=2)for(let u=0;u<w;u+=2)if(d[(v*w+u)*4+3]>92){x=min(x,u);y=min(y,v);b=max(b,v);r=max(r,u)}
    boxes.set(im,{x,y,b,r,w:r-x,h:b-y});
    if(w>580)small.set(im,surface(400,round(h*400/w),()=>{ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,400,round(h*400/w))}));
  }
}
function fitImage(im,x,y,w,h){
  const b=boxes.get(im),s=min(w/b.w,h/b.h);ctx.drawImage(im,x-(b.r+b.x)*s*.5,y-(b.b+b.y)*s*.5,im.width*s,im.height*s);
}
function bib(i,x,y,k=1){
  local(x,y,k);if(ctx.getTransform().a<0)ctx.scale(-1,1);poly([-14,-10,16,-10,13,10,-14,10],ink);
  poly([-13,-10,15,-10,12,8,-13,8],team[i]);rect(-12,-9,2.5,16,cream);
  label(i+1,1,-.3,16,cream,'center',wide,900,17,ink,2.2);end();
}
// 本地坐标中角色约长 200。脚与鼻尖对齐 (0,0)，尾巴单独摆动。
function body(im,i,walking,wave,reverse,bibOn=true){
  const b=boxes.get(im),sc=200/706;
  const sprite=small.get(im)||im;
  const nose=reverse?b.x:b.r;
  const w=800*sc, h=im.height*sc, x=-nose*sc, y=-b.b*sc;
  ctx.save();if(reverse)ctx.scale(-1,1);
  if(walking){
    const cut=floor(sprite.width*.27),dw=w*cut/sprite.width;
    ctx.save();ctx.translate(x+dw,y*.5);ctx.transform(1,-wave*.076,0,1,0,0);
    ctx.drawImage(sprite,0,0,cut+1,sprite.height,-dw,y*.5,dw+w/sprite.width,h);end();
    ctx.drawImage(sprite,cut,0,sprite.width-cut,sprite.height,x+dw,y,w-dw,h);
  }else ctx.drawImage(sprite,x,y,w,h);
  end();
  if(bibOn)bib(i,-98,-min(19,.4*b.h*sc),.96);
}
function dust(x,y,n,clock,s=1,col='#ffdaa2'){
  for(let k=0;k<n;k++){
    const p=frac(clock+rnd(k+18)),a=rnd(k+121);
    local(x-(16+a*70)*p*s,y-(2+a*24)*sin(p*2.56)*s,1,0,(1-p)*.68);
    if(grassMode){
      ctx.rotate(p*9+k);
      poly([0,0,-4*s,-6*s,3*s,-s,6*s,s],k%2?'#deff7a':'#235738');
      poly([-11*s,0,-15*s,-7*s,-14*s,-s,-12*s,3*s],k%3?'#e1f9a3':'#87c656');
      if(k%3===1)ellipse(0,0,4*s,2.4*s,'#744934');
      end();continue;
    }
    ellipse(0,0,(2+p*10)*s,(1.2+p*6)*s,col);
    if(k%2)ellipse(-16,-5,3*s,1.4*s,'#ffe8b5');end();
  }
}
function streaks(t,n,len,col,y=-21,x=-95){
  for(let j=0;j<n;j++){
    let q=frac(t*2.9+rnd(j)*9),yy=y+(rnd(j*3)-.5)*67,xx=x-len*q;
    poly([xx,yy,xx+len*.61,yy-1-rnd(j),xx+len*.78,yy],col);
  }
}
function shock(q,col){
  if(q<=0||q>=1)return;
  local(-112,-17,1,0,1-q);ctx.beginPath();ctx.ellipse(0,0,50+150*q,8+34*q,0,0,TAU);stroke(col,5*(1-q)+1);
  for(let j=0;j<22;j++){
    const a=j*TAU/22,r=48+q*(80+46*rnd(j));
    line([cos(a)*r,sin(a)*r*.52,cos(a)*(r+27),sin(a)*(r+27)*.52],col,1.5+3*rnd(j+2));
  }end();
}
function bowl(x,y,turn){
  local(x,y,1,turn);
  ellipse(0,-5,18,13,ink);ellipse(0,-5,16,11,cream);
  for(let j=0;j<6;j++)ellipse(j*5-13,-8+sin(j*8)*3,4,6,'#fffdf4');
  ctx.beginPath();ctx.moveTo(-21,-4);ctx.quadraticCurveTo(-17,24,0,17);ctx.quadraticCurveTo(17,24,21,-4);
  ctx.closePath();ctx.fillStyle='#77daff';ctx.fill();stroke(ink,3);rect(-20,-3,40,5,'#416cd3');rect(-9,15,18,5,ink,2);
  catMark(0,8,.26);end();
}
function egg(x,y,sz,a){
  local(x,y,sz,a);ellipse(0,0,9,12,'#eff0a9');stroke('#4c372e',2);
  ellipse(-3,-4,2,4,'#fffad0',.4);dot(3,3,2,'#9c9960');dot(-2,6,1.25,'#a5a366');end();
}
function page(x,y,a,s,copy){
  local(x,y,s,a);poly([-12,-15,10,-15,13,-11,12,14,-10,15],copy?'#b4f4ff':'#fffae5');stroke('#76455d',1.3);
  for(let j=0;j<5;j++)rect(-7,-10+j*4.6,j===4?8:16,1.6,j?'#9b7b65':'#e97352');end();
}
function poseInfo(i,t,c,fx){
  let pose=c.v>.21&&c.pose!==6?runPose(c.d*.6+i*.173):'地面', running=pose!=='地面';
  const wrong=i===6&&c.dir<0, skin=fx.gray?fx.gray.as:i;
  let special='';
  if(c.pose===2)special=t-S.lieT[i]<.42?'倒下中':'倒下';
  else if(c.pose===1)special='趴';
  else if(fx.burst&&t-fx.burst.t0<.8)special='起身';
  else if(wrong)special=skillPose('oops',t);
  else if(c.dir<0&&i===1&&!fx.copy)special='回头';
  else if(c.pose===3)special=fx.water?skillPose('water',t):fx.balloon?.blownAt!=null&&t>fx.balloon.blownAt?skillPose('wind',t):'飘起来';
  else if(c.pose===4)special=fx.sword&&t-fx.sword.t0<.45?'插剑':(floor(t*14)%2?'陀螺1':'陀螺2');
  else if(c.pose===5)special=skillPose('tail',t);
  else if(fx.wings)special=skillPose('wings',t);
  else if(fx.mcq)special=skillPose('mcq',t);
  else if(fx.books&&t-fx.books.t0<1.48)special=skillPose('books',t);
  else if(fx.eggs)special=skillPose('eggs',t);
  else if(fx.conscience)special='良心发现';
  else if(fx.eat)special='抱饭碗';
  else if(fx.slow&&t<14)special=skillPose('slow',t);
  if(special&&!fx.gray&&IMG[key(i,special)]){pose=special;running=false}
  return {im:picture(skin,pose),wrong:pose.startsWith('跑反'),walking:running};
}
let anchors=[],van=null;
function makeAnchors(t){
  van=null;
  anchors=S.cur.map((c,i)=>{
    const fx={},all=S.race.fx;
    for(const f of all){
      if(f.i===i&&active(f,t))fx[f.type]=f;
      if(f.type==='copy'&&f.j===i&&active(f,t,1.2))fx.copy=f;
      if(f.type==='books'&&f.targets.includes(i)&&t>=f.t0+.55&&t<f.t0+f.dur)fx.paper=f;
      if(f.type==='water'&&f.targets.includes(i)&&active(f,t,E.K.waterDur-1.8))fx.wet=f;
    }
    const p=project(runnerWorld(c,i)),q=project(runnerWorld({...c,s:c.s+.2},i));
    const flip=c.dir*(q.x<p.x?-1:1),angle=clamp(Math.atan2((q.y-p.y)*Math.sign(q.x-p.x),abs(q.x-p.x)),-.48,.48);
    const k=max(.355,p.z*.026)*(1+.12*cam.ov);
    const phase=TAU*(c.d*.6+i*.173),stride=sin(phase),run=clamp(c.v/3);
    const jump=(c.pose===0?run*abs(sin(phase*.5))*8:0)+(fx.wings?18+13*sin(t*11):0);
    const fall=fx.lie?ramp(t,fx.lie.t0,fx.lie.t0+.5):0;
    const air=c.lift*(c.pose===5?64:96+9*sin(t*5)),lat=abs(c.lat)*19;
    const y=p.y-k*(jump+air+lat+sin(fall*PI)*21);
    const a={i,c,fx,k,x:p.x,y,ground:p.y,angle,flip,stride,run,fall,...poseInfo(i,t,c,fx),
      hidden:c.pose===7||c.pose===8,opacity:1};
    if(i===1&&S.lostT[i]<t)a.opacity=1-smooth(t,S.lostT[i]+4,S.lostT[i]+6);
    if(c.pose===2&&i===1)a.opacity=1;
    a.h=boxes.get(a.im).h*.284;
    if(i===2&&S.race.car&&t>=S.race.car.t0){
      const f=S.race.car.inst,prog=out((t-f.t0)/.83);
      van={...a,x:a.x-(1-prog)*530*k,y:p.y,k,age:t-f.t0,riders:f.riders.filter(r=>S.race.car.riders.includes(r.i))};
      a.hidden=prog>.86;
    }
    return a;
  });
  if(van)for(let j=0;j<van.riders.length;j++){
    let r=van.riders[j];if(t<r.at-.52||t>=r.at)continue;
    const a=anchors[r.i],f=clamp(1+(t-r.at)/.52),p=seatPos(j);
    a.x=lerp(a.x,van.x+(p.x+72)*van.k,f);a.y=lerp(a.y,van.y+p.y*van.k,f)-sin(f*PI)*159;
    a.k*=1-.64*f;a.angle-=f*.4;
  }
}
function seatPos(j){return j<3?{x:-159-j*69,y:-72}:{x:-86-(j-3)*56,y:-136}}
function drawVan(a,t){
  const {x,y,k,angle}=a;
  local(x,y,k,angle);
  ellipse(-178,0,183,13,'#331b32a8');dust(-295,0,18,t*2,1.45);
  streaks(t,9,128,'#ffd4869c',-39,-317);
  const im=vanSprite();
  ctx.translate(0,sin(t*20)*2);
  ctx.drawImage(im,-364,-118,369,123);
  a.riders.forEach((r,j)=>{
    if(t<r.at)return;
    const p=seatPos(j);local(p.x,p.y+sin(t*6+j)*2,pop((t-r.at)*4));
    const gray=anchors[r.i].fx.gray;
    avatar(gray?gray.as:r.i,0,0,j<3?22:24,team[r.i],cream);
    chip(r.i,17,15,18);end();
  });
  for(const x of [-303,-69]){
    local(x,-16,1,t*15);for(let j=0;j<4;j++){ctx.rotate(PI/2);rect(4,-1.4,6,2.8,'#ffe4ad')}end();
  }
  glow(-11,-37,41,23,'#ffeb95',.85);end();
}
function shadow(a){
  if(a.hidden||a.x<-100||a.x>2300)return;
  local(a.x,a.ground,a.k,a.angle,a.opacity);ctx.scale(a.flip,1);
  ellipse(-104,4,98,11,grassMode?'#082e365e':'#48223859');ellipse(-98,1,74,6,a.c.lift>.2?'#352a4433':grassMode?'#092b3270':'#421e3270');
  if(a.run>.1&&a.c.pose===0&&!a.c.lift)dust(-147,0,8,a.c.d*.58,.84);
  end();
}

function behind(a,t){
  let {i,c,fx,k}=a;
  if(fx.burst){
    const p=t-fx.burst.t0;
    streaks(t,14,180,'#ffe795',-23,-140);shock(p/.8,'#fff4b0');dust(-139,0,12,t*1.8,2);
    glow(-142,-20,146,53,'#ffbe27',.78);
  }
  if(fx.clones||fx.smoke){
    const p=fx.clones?pop((t-fx.clones.t0)*2):1-clamp((t-fx.smoke.t0)*3);
    if(p>0){
      for(let j=0;j<8;j++){
        const x=-162-(j%4)*51-18*floor(j/4),y=-21+floor(j/4)*23-5*abs(sin(t*14+j));
        local(x,y,p*.34);
        body(picture(i,runPose(t*3+j*.14)),i,true,sin(t*16+j),false,false);end();
        dust(x-43,y,3,t*2+j*.31,.38);
      }
    }
    if(fx.smoke){
      let age=t-fx.smoke.t0;
      for(let j=0;j<8;j++){
        if(age<.53)dot(-180-(j%4)*51,-15+floor(j/4)*17-age*50,9*(1-age/.53),'#fff6dc');
        const q=frac(age*1.35+j/8);local(-41+sin(q*8)*14,-61-q*85,1,0,1-q);
        dot(0,0,10+q*18,j%2?'#635463':'#73616a');end();
      }
    }
  }
  if(fx.sword){
    const age=t-fx.sword.t0;
    glow(-68,-41,151,100,'#f826ea',.82);
    if(age>.44){
      for(let j=0;j<5;j++){
        local(-72,-31,1,0,.95-.16*j);ctx.beginPath();
        const len=min(280,age*151);
        ctx.moveTo(0,j*6);ctx.quadraticCurveTo(-len*.56,-29+j*9,-len-24*j,sin(t*17+j)*24);
        stroke(j%2?'#fff3fd':'#ed3bff',8-j);end();
      }
    }
  }
  if(fx.standin){
    const q=(t-fx.standin.t0)/3;
    local(-150,-79,pop(q*6),-.22,.8*(1-smooth(q,.65,1)));fitImage(picture(4,'替身'),0,0,92,113);end();
    shock(q,'#ff97ee');
  }
  if(fx.conscience){
    const age=t-fx.conscience.t0,L=84+clamp(age/7)*375;
    for(let j=0;j<6;j++){
      const col=['#ff6370','#ffaa38','#fff17d','#55ffac','#63e1ff','#ae80ff'][j];
      ctx.beginPath();ctx.moveTo(-130,-38+6*j);
      ctx.bezierCurveTo(-180,-44+j*8,-130-L*.72,14*sin(t*5)-42+j*8,-155-L,-29+sin(t*6)*23+j*8);
      stroke(grad(-155-L,0,-137,0,col+'00',col,col),8);
    }
    for(let j=0;j<9;j++){let f=frac(j/9+t*1.5);spark(-152-L*f,-16+sin(j*77)*28,(1-f)*8,cream)}
  }
  if(fx.mcq||fx.eat||fx.wings||(i===5&&c.v>TR.v0)){
    const m=fx.mcq||fx.eat||fx.wings?1:clamp((c.v/TR.v0-1)*1.25),col=fx.wings?'#e8ceff':fx.eat?'#a2edff':'#ffe398';
    streaks(t,round(m*13),75+m*137,col,-23,-164);
    for(let j=0;j<6;j++){const p=frac(t*1.3+j/6);spark(-141-184*p,-19+sin(j*44)*39,7*(1-p)*m,col)}
  }
  if(fx.copy||i===1&&(fx.mcq||fx.clones||fx.rest||fx.books)){
    glow(-90,-27,161,83,'#25a7ff',.87);streaks(t,8,162,'#61efff');
    if(fx.copy)shock((t-fx.copy.t0)/1.22,'#88faff');
  }
  if(fx.tail){
    for(let j=0;j<5;j++){
      const q=frac(t*3+j/5);
      local(-152,-24+87*q,1,0,1-q);ctx.beginPath();ctx.ellipse(0,0,22+q*40,5,0,0,PI*1.65);stroke('#e2ffff',2.5);end();
    }
    streaks(t,5,139,'#c8eaffaa',-33,-178);
  }
  if(fx.gray){
    for(let j=0;j<20;j++)rect(-205+173*rnd(j+floor(t*18)),-63+54*rnd(j),45*rnd(j+1),4,['#87eaf0','#ff91ad','#f0eaf2'][j%3]);
  }
}
function onTop(a,t){
  const {i,fx,c,fall}=a;
  if(fx.rest)for(let j=0;j<3;j++){
    const u=frac(t*.65+j/3);local(-27+u*31,-37-72*u,.65+u,.21*sin(u*9),sin(u*PI));
    label('z',0,0,25,cream,'center',wide,900,30,ink,4);end();
  }
  if(fx.lie&&fall<1){shock(fall,'#fff2c6');dust(-60,0,12,t,1.4)}
  if(fx.eggpick){egg(7,-9+sin(t*8)*2,1.35,.24*sin(t*6));spark(18,-28,4+sin(t*11)*3,cream)}
  if(fx.sword&&t-fx.sword.t0>.39){
    const x=-47;
    for(let j=0;j<3;j++){
      const u=t*17+j*TAU/3;
      ctx.beginPath();ctx.ellipse(x,-30+j*5,74+j*6,13,.05,u,u+2.25);stroke(j===1?'#a8faff':'#ffb7fa',2.5);
    }
    spark(x,-77,10+sin(t*23)*5,'#fffcea',t);
  }
  if(fx.tail){
    for(let j=0;j<3;j++){
      const u=t*21+j*TAU/3;
      ctx.beginPath();ctx.ellipse(-150,-49,50+j*7,12+j*2,.18*sin(t*9),u,u+1.72);
      stroke(j===1?'#68e7fc':'#fffceb',3);
    }
  }
  if(fx.mcq){
    local(-39,-47,1,.1);poly([-12,6,-17,-20,-5,-14,0,5],'#613843');poly([-11,0,-14,-15,-7,-10,-4,0],'#feb297');
    poly([0,5,1,-22,10,-14,11,6],'#743e36');poly([4,-2,4,-16,8,-11,9,0],'#ffbf94');end();
    bib(i,-100,-24,1.23);
  }
  if(fx.conscience) spark(-22,-24,8+sin(t*15)*4,'#fff7c7',.3);
  if(fx.gray){
    local(0,0,1,0,.74);
    for(let j=0;j<42;j++)rect(-184+rnd(j+floor(t*30))*163,-32+rnd(j)*22,4+16*rnd(j+19),1+rnd(j+11)*2,j%3?'#e0e0db':'#414352');
    end();
  }
  if(fx.paper&&c.pose!==2)page(-22,-26+sin(t*25)*4,sin(t*16)*.37,1.43,fx.paper.i===1);
  if(fx.wet){
    for(let j=0;j<13;j++){
      const q=frac(t*1.6+rnd(j));
      local(-155+rnd(j+24)*150,-36+q*43,1,0,1-q*q);
      ellipse(0,0,2+q,4+6*q,'#57d9ff',-.35);dot(-1,1,1.2,cream);end();
    }
  }
  if(i===1&&fx.copy){
    for(let j=0;j<3;j++){let u=frac(t*1.4+j/3);local(-105,-25,1,0,1-u);
      ctx.beginPath();ctx.ellipse(0,0,54+u*88,27+u*44,-.14,0,TAU);stroke('#a1faff',3);end()}
  }
  if(i===1&&c.dir<0&&!fx.rice){local(9,-61);ctx.scale(-1,1);label('?',0,0,35,gold,'center',wide,900,34,ink,4);end()}
  if(fx.slow&&t<11){const q=frac(t*.69);local(3+q*7,-17-18*q,1,0,1-q);ellipse(0,0,4+q*7,4+q*6,'#ecf6ff80');stroke(cream,1.3);end()}
}
function drawCat(a,t){
  if(a.hidden||a.x<-180||a.x>2460||a.y>1280||a.y<-150)return;
  const {i,c,fx,im,stride,fall,run,walking}=a;
  local(a.x,a.y,a.k,a.angle,a.opacity);ctx.scale(a.flip,1);behind(a,t);
  ctx.save();
  if(fx.lie)ctx.rotate(-.27*sin(fall*PI));
  if(fx.water){ctx.translate(-86,-24);ctx.rotate(t*9);ctx.translate(86,24)}
  if(fx.sword&&t-fx.sword.t0>.45)ctx.translate(9*sin(t*23),sin(t*29)*3);
  if(fx.paper||fx.eggpick)ctx.rotate(sin(t*(fx.paper?35:9))*.041);
  if(fx.eggpick)ctx.scale(1,.77+.07*sin(t*9));
  if(c.pose===1&&i===1)ctx.scale(1,.48);
  if(walking)ctx.scale(1+stride*run*.055,1-stride*run*.048);
  if(fx.gray)ctx.filter='grayscale(96%)';
  const noBib=fx.mcq||c.pose===4||c.pose===2||c.pose===1||fx.water;
  body(im,i,walking,stride,a.wrong,!noBib);end();
  onTop(a,t);end();
}
function mouth(a){
  return {x:a.x-a.flip*26*a.k,y:a.y-(min(28,a.h*.4)+a.flip*sin(a.angle)*26)*a.k};
}
function ranged(t){
  for(const f of S.race.fx){
    if(!active(f,t)||!['books','water','eggs','rice','copy'].includes(f.type))continue;
    const age=t-f.t0,a=anchors[f.i],k=a.k,A=mouth(a);if(a.hidden)continue;
    if(f.type==='rice'){
      if(f.tLook!=null&&t>=f.tLook+1&&f.found)continue;
      let start=at(f.sDrop,E.rLane(1));
      const q=out(age/.83),u=age*9;
      bowl(lerp(start.x,A.x-74*k,q),lerp(start.y-38*k,a.ground-17*k,q)-abs(sin(u))*42*k*(1-clamp(age/2)),age*7);
    }else if(f.type==='copy'){
      const b=anchors[f.j],B=mouth(b);if(b.hidden)continue;
      ctx.save();ctx.lineCap='round';let x=(A.x+B.x)*.5,y=min(A.y,B.y)-159;
      ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.quadraticCurveTo(x,y,B.x,B.y);stroke('#437dffc9',8);
      ctx.setLineDash([13,13]);ctx.lineDashOffset=-t*135;stroke('#c6ffff',4);end();
      for(let j=0;j<6;j++){let q=frac(age*1.4+j/6);spark(lerp(A.x,B.x,q),lerp(A.y,B.y,q)-q*(1-q)*295,7,'#a4fcff')}
    }else if(f.type==='books'){
      for(let j=0;j<36;j++){
        const q=frac(age*.88+j/36),ang=j*TAU/36+t*.88;
        local(0,0,1,0,clamp(age*3)*clamp(f.t1-t)*sin(q*PI));
        page(A.x+cos(ang)*q*k*330,A.y-(65+sin(ang)*110)*q*k,ang+q*5,k*(.56+.4*rnd(j)),f.i===1);end();
      }
      if(age<.75)for(const j of f.targets){
        const B=mouth(anchors[j]),q=out(age/.75);
        page(lerp(A.x,B.x,q),lerp(A.y,B.y,q)-sin(q*PI)*120,age*11,k,f.i===1);
      }
    }else for(const j of f.targets){
      const b=anchors[j],B=mouth(b);if(b.hidden)continue;
      if(f.type==='eggs'){
        if(age<.62){
          const q=age/.62;egg(lerp(A.x-157*k,B.x,q),lerp(A.y-42*k,B.y,q)-sin(q*PI)*(82+35*rnd(j)),1.45*lerp(k,b.k,q),q*8);
        }else{
          local(B.x,B.y,b.k,0,clamp((1.17-age)*2));
          const q=(age-.62)*2;
          for(let n=0;n<8;n++)ellipse(cos(n*2.4)*q*39,sin(n*2.4)*q*32+18*q*q,4,7,n%2?'#fff5bf':'#fdb335',n);end();
        }
      }else if(f.type==='water'){
        const x=(A.x+B.x)/2,y=min(A.y,B.y)-110+sin(t*21+j)*63;
        local(0,0,1,0,smooth(age,0,.15)*smooth(age,1.8,1.24));
        ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.quadraticCurveTo(x,y,B.x,B.y);stroke('#278cea99',12*k);stroke('#6fe7ff',6*k);stroke('#e3fdff',2*k);
        for(let n=0;n<7;n++){const u=frac(n/7+t*2),v=1-u;
          dot(lerp(A.x,B.x,u),A.y*v*v+2*v*u*y+B.y*u*u+7*sin(n*4),2+n%3,'#b5f9ff')}
        end();
      }
    }
  }
}
function runnerNumbers(t){
  const list=anchors.filter(a=>!a.hidden&&a.opacity>.3&&a.x>20&&a.x<1645&&a.y<988);
  if(van)list.push({...van,h:118});
  const used=[];
  for(const a of list.sort((a,b)=>a.y-b.y)){
    const {x,y,k,i,flip,angle}=a, r=clamp(14+k*3,14,19);
    const foot=x-31*k*flip,tip=y-(a.h+sin(angle)*31*flip)*k;
    let u=foot,v=tip-r-5, best=Infinity;
    if(foot<610&&v<366&&y>327){u=foot+45;v=366}
    // 尽量不挡其他猫的脸。高度密集时把号码移到鼻尖前方。
    for(const [j,l] of [[0,0],[1,.38],[2,.6],[-1,.14],[-2,.22],[0,-.65],[2,-.15],[3,.33],[1.2,.05]]){
      const tx=foot+j*35*flip,ty=v+l*50;
      let cost=abs(j)*2+abs(l)*3+(tx<20||tx>1585?120:0)+(tx<610&&ty<363&&y>327?64:0);
      for(const b of list){
        if(b.i===i)continue;
        const h=mouth(b);
        if(abs(tx-h.x)<r+32*b.k&&abs(ty-h.y)<r+26*b.k)cost+=45;
        else if(tx<b.x&&tx>b.x-b.k*181&&abs(ty-h.y)<r+12*b.k)cost+=7;
      }
      if(used.some(b=>abs(b.u-tx)<r*2+5&&abs(b.v-ty)<r*2+5))cost+=70;
      if(cost<best){best=cost;u=tx;a.badgeY=ty}
    }
    v=a.badgeY;used.push({u,v});
    local(u,v,1,0,a.opacity);
    if(abs(foot-u)>20){line([0,0,foot-u,tip-v],ink,4);line([0,0,foot-u,tip-v],cream,2)}
    poly([-6,r-2,0,r+6,6,r-2],cream);dot(0,1,r+2.6,ink);dot(0,0,r+1.8,cream);dot(0,0,r-.5,team[i]);
    num(i+1,0,1,r*1.56,textInk(i));end();
  }
}
function racePack(t){
  makeAnchors(t);
  const entries=anchors.slice();if(van)entries.push(van);entries.sort((a,b)=>a.ground-b.ground);
  anchors.forEach(shadow);
  for(const a of entries){if(a===van)drawVan(a,t);else drawCat(a,t)}
  ranged(t);nearRail();runnerNumbers(t);
}
