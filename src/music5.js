/* 赛麻薯 · 暮光杯原创曲谱与音色。音乐、手拎和落地音效全在本机合成，
 * 不用音频文件、第三方采样、在线服务或比赛随机数。可独立在 Worker / Node 中运行。
 * 列为八分音符，0 休止，-1 延音。入场每 8 拍 4.4 秒，正赛每分钟 160 拍。 */
function mochiAudio(){
  const hz=32000,TAU=Math.PI*2,{sin,cos,exp,min,max,round,floor,pow,tanh}=Math;
  const secs=n=>round(n*hz),tone=n=>440*pow(2,(n-69)/12),cache=new Map();
  let seed=662173;
  function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
  function sample(length,fn){
    const a=new Float32Array(secs(length));
    for(let i=0;i<a.length;i++)a[i]=fn(i/hz,i)*min(1,i/26,(a.length-i-1)/85);
    return a;
  }
  function voice(name,note=60){
    const key=name+note;
    if(cache.has(key))return cache.get(key);
    let s,lp=0,prior=0;
    const w=TAU*tone(note);
    switch(name){
      case 'bass': // 轻拨低音，保留二次谐波，笔记本扬声器也有节奏
        s=sample(.9,t=>{
          let x=w*t+.54*(1-exp(-67*t));
          return (.73*sin(x)+.34*sin(2*x)*exp(-3*t)+.18*sin(3*x+.17)*exp(-7*t)+.071*sin(5*x)*exp(-21*t))*min(1,t*290)*exp(-3.25*t)
        });break;
      case 'reed': // 两支微微错开的玩具簧管
        s=sample(1.2,t=>{
          const x=w*t+.047*sin(TAU*5.3*t)*min(1,t*8)+.23*exp(-83*t);
          let y=.51*sin(x)+.32*sin(x*1.002)+.23*sin(2*x+.25)*exp(-1.8*t)+.18*sin(3*x+.13)+.084*sin(5*x)*exp(-3*t);
          return tanh(1.14*y)*min(1,t*72)*(.69+.31*exp(-15*t))*exp(-.55*t)
        });break;
      case 'key': // 软槌木琴
        s=sample(.82,t=>{
          const x=w*t;
          return (sin(x+.8*sin(x*2.005)*exp(-36*t))*.78+sin(x*4.015)*.32*exp(-17*t)+sin(x*8.21)*.1*exp(-45*t))*exp(-6.5*t)
        });break;
      case 'pluck':
        s=sample(.79,t=>{
          const x=w*t+.22*exp(-45*t);
          return (.67*sin(x)+.35*sin(x*2.004+.3)+.28*sin(x*2.998+.08)*exp(-8*t)+.16*sin(x*4.004+.12)*exp(-9*t)+.09*sin(x*6.2)*exp(-39*t))*exp(-7.13*t)
        });break;
      case 'ping':
        s=sample(1.28,t=>(.68*sin(w*t)+.22*sin(2.006*w*t)+.14*sin(3.02*w*t)*exp(-6*t))*exp(-4.1*t));break;
      case 'flute':
        s=sample(1.28,t=>{const x=w*t+.07*sin(34*t)-.27*(1-exp(-46*t));return (.8*sin(x)+.14*sin(2*x)+.07*sin(3*x))*min(1,t*45)*exp(-.9*t)});break;
      case 'kick':
        s=sample(.39,t=>.94*sin(TAU*(55*t+2.63*(1-exp(-64*t))))*exp(-13*t)+.19*noise()*exp(-330*t));break;
      case 'snap':
        s=sample(.28,t=>{
          const r=noise();lp+=.46*(r-lp);let k=r-lp;
          const tail=t<.023?1:t<.036?.67:exp(-(t-.036)*23)*.51;
          return (.51*k+.38*lp)*tail+.37*sin(TAU*201*t+.69*sin(715*t))*exp(-29*t);
        });break;
      case 'tick':
        s=sample(.182,t=>.52*(sin(TAU*873*t)+.64*sin(TAU*1394*t))*exp(-50*t)+.24*noise()*exp(-65*t));break;
      case 'hat':case 'open':case 'cym':
        s=sample(name==='cym'?1.36:.38,t=>{
          const n=noise(),r=n-prior;prior=n;lp+=.29*(r-lp);
          return (r-lp)*.6*exp(-(name==='hat'?54:name==='open'?14:4.6)*t)
        });break;
      case 'tom':
        s=sample(.32,t=>sin(w*t+2.8*(1-exp(-34*t)))*exp(-14*t)+.24*noise()*exp(-60*t));break;
    }
    cache.set(key,s);return s;
  }
  function mix(duration){
    const n=secs(duration),L=new Float32Array(n),R=new Float32Array(n);
    function put(at,s,g=1,pan=0,length=3){
      const from=secs(at),len=min(secs(length),s.length,n-from),rel=min(floor(len*.27),secs(.044));
      const l=g*Math.sqrt(.5-pan*.5),r=g*Math.sqrt(.5+pan*.5);
      for(let k=max(0,-from);k<len;k++){
        const a=s[k]*(k>=len-rel?(len-1-k)/rel:1);
        L[from+k]+=l*a;R[from+k]+=r*a;
      }
    }
    function fx(g=.91,room=.095){
      const dl=secs(.111),dr=secs(.151);
      let lp=0,rp=0;
      for(let i=0;i<n;i++){
        lp+=.38*((i>dl?R[i-dl]:0)-lp);rp+=.38*((i>dr?L[i-dr]:0)-rp);
        const fade=min(1,(n-i-1)/secs(.05));
        L[i]=tanh((L[i]+room*lp)*g)*fade;
        R[i]=tanh((R[i]+room*rp)*g)*fade;
      }
      return {hz,L,R};
    }
    return {put,fx};
  }
  function pickup(){
    const m=mix(.69);
    // 从画外滑入的气流、向上弯的两声啵唧、抓稳时的玻璃糖音。
    let q=0;
    m.put(0,sample(.39,t=>{q+=.13*(noise()-q);return q*sin(Math.PI*t/.39)**2}),.44,.62);
    m.put(.034,sample(.237,t=>{
      const x=TAU*(205*t+826*t*t+1706*t*t*t);
      return (sin(x)*.77+sin(x*2)*.19)*sin(Math.PI*t/.237)**1.61;
    }),.72,.36);
    m.put(.207,sample(.139,t=>sin(TAU*(736*t+894*t*t))*exp(-16*t)),.45,.22);
    m.put(.245,voice('ping',88),.23,.08,.32);m.put(.307,voice('ping',95),.15,-.09,.36);
    return m.fx(.91,.06);
  }
  function landing(){
    const m=mix(.55);
    m.put(0,sample(.23,t=>sin(TAU*(89*t+3.7*(1-exp(-49*t))))*exp(-16*t)+.14*noise()*exp(-79*t)),1,.18);
    m.put(.015,sample(.24,t=>sin(TAU*(159*t+2.47*(1-exp(-51*t))+293*t*t))*exp(-14*t)),.73,.14);
    m.put(.115,sample(.19,t=>sin(TAU*(312*t+353*t*t))*exp(-22*t)),.34,.07);
    m.put(.183,voice('tick'),.21,.28);return m.fx(.92,.052);
  }
  // 根音、转位和旋律。入场《拎一只带走》、正赛《尾巴先冲线》及终场短句。
  const chords={
    C:[36,52,55,57,60],G:[35,50,53,55,59],Am:[33,48,52,55,57],Em:[40,50,52,55,59],
    F:[41,48,53,57,60],Fm:[41,48,53,56,62],Dm:[38,50,53,57,60],G7:[43,50,53,55,59],
    A7:[33,49,52,55,57],E7:[40,50,52,56,59],Bb:[34,50,53,58,62],D7:[38,48,50,54,57],
    Cg:[43,48,52,55,60],Ab:[32,48,51,56,60],Cs:[36,48,52,55,60]
  };
  const A=[
    ['C', 76,0,79,81,-1,79,76,72],['G',74,-1,71,0,67,71,74,0],
    ['Am',72,0,76,79,81,-1,84,81],['Em',79,-1,76,-1,71,0,74,76],
    ['F',77,0,81,84,-1,81,77,76],['C',76,-1,72,0,67,72,76,79],
    ['Dm',81,77,74,0,77,74,72,69],['G7',71,-1,74,0,79,0,74,75]
  ];
  const A2=[...A.slice(0,4),
    ['F',77,0,81,84,86,84,81,79],['Fm',80,-1,77,0,74,77,80,0],
    ['Cg',79,76,72,0,76,79,76,72],['G7',74,0,71,74,79,-1,0,0]
  ];
  const B=[
    ['Am',81,-1,-1,79,76,0,72,76],['E7',80,-1,-1,76,71,0,68,71],
    ['Am',72,76,81,0,84,-1,83,81],['C',79,-1,0,76,72,0,67,0],
    ['F',69,72,77,-1,81,-1,-1,79],['Dm',77,-1,74,0,69,0,74,77],
    ['D7',78,-1,81,78,74,0,72,69],['G7',71,74,79,-1,0,79,81,83]
  ];
  const C=[
    ['C',84,0,84,83,84,79,76,0],['Em',79,0,83,81,79,-1,76,0],
    ['F',81,0,77,81,84,-1,86,84],['G7',83,0,81,79,74,0,79,0],
    ['Em',76,79,83,-1,79,76,74,71],['A7',73,76,81,-1,79,76,73,69],
    ['Dm',74,77,81,84,86,84,81,77],['G7',79,0,74,71,67,0,74,0]
  ];
  const march=[
    ['C',0,0,64,67,69,0,67,0],['G',62,0,0,59,62,-1,0,0],
    ['Am',0,0,60,64,69,-1,72,0],['Em',71,0,67,0,64,-1,0,0],
    ['F',0,0,65,69,72,0,69,67],['C',64,-1,60,0,67,0,0,0],
    ['Dm',0,0,62,65,69,0,72,69],['G7',67,-1,62,0,59,0,62,0]
  ];
  const ending=[['C',72,76,79,84,0,79,84,0],['F',81,84,89,-1,88,86,84,81],['G7',83,0,79,0,74,77,79,83],['Cs',84,-1,-1,-1,-1,-1,-1,-1]];
  function song(kind){
    const parade=kind==='parade',final=kind==='award',beat=parade?.55:final?.415:.375;
    const score=parade?[...march,...march,['C',0,0,64,67,72,76,79,0],['Cs',84,-1,79,0,72,-1,0,0]]:
      final?ending:[...A,...A2,...B,...C,...B,...A2];
    const m=mix(score.length*beat*4);
    const shift=final?5:0;
    score.forEach(([id,...mel],bar)=>{
      const chord=chords[id],bass=chord[0]+shift,section=floor(bar/8),fill=bar%8===7;
      const start=bar*beat*4,at=u=>start+(u+(u%2===1?(parade?.15:.074):0))*beat/2;
      const add=(u,inst,n,g,len,pan=0,delay=0)=>m.put(at(u)+delay,voice(inst,n),g,pan,len*beat);
      const hit=(u,name,g,pan=0)=>m.put(at(u),voice(name),g,pan);
      const stop=final&&bar===3;
      // 正反拍低音与错开十几毫秒的分解和弦
      const low=parade?[[0,0],[4,7]]:[[0,0],[3,7],[4,12],[6,7]];
      for(const [u,v] of low)if(!stop||!u)add(u,'bass',bass+v,u?.36:.46,stop?2.6:(u===0?1.12:.52));
      for(const u of stop?[0]:parade?[2,6]:[1,3,5,7]){
        for(let j=1;j<5;j++){
          const n=chord[j]+shift+(j===1&&bar%2?12:0);
          add(u,parade?'pluck':'key',n,(parade?.14:.105)*(u===1||u===5?1:.78),stop?2:.37,.37,j*.005);
          if(!parade&&j>1)add(u,'pluck',n,.077,.32,-.41,j*.006);
        }
      }
      // 主题、木琴应答、末段八度重奏
      for(let u=0;u<8;u++){
        if(mel[u]<=0)continue;
        let spans=1;while(mel[u+spans]===-1)spans++;
        const n=mel[u]+shift,len=.5*(spans-.18),accent=u%2===0?1:.84;
        if(parade){
          add(u,'key',n+12,.32*accent,len+.33,-.18);
          add(u,section===1?'flute':'pluck',n,.23*accent,len,.22);
        }else{
          const voiceA=section===2||section===4?'flute':'reed';
          add(u,voiceA,n,.285*accent,len,-.09);
          add(u,'pluck',n-12,.19*accent,len,.14);
          if(section===3||section===5||final)add(u,'ping',n+12,.075*accent,len+.1,.26);
          if(u===0||u===4)add(u,'key',n,.126,len+.12,-.26);
        }
      }
      if(parade&&bar%2===1){add(6,'ping',chord[2]+29,.105,.55,.36);add(7,'ping',chord[3]+29,.09,.57,.35)}
      if(section===1||section===4){
        for(let j=0;j<3;j++)add([2,5,7][j],'key',chord[1+j]+12,.14,.38,.48);
      }
      if(parade){
        hit(0,'kick',.25);hit(4,'kick',.19);hit(2,'tick',.15,-.42);hit(6,'tick',.18,.34);
        for(let j=0;j<4;j++)hit(1+j*2,'hat',.039,-.23);
      }else{
        for(let u=0;u<8;u++){
          if(stop&&u)break;
          if(u===0||u===4||u===3&&bar%2||u===7&&bar%4===2)hit(u,'kick',u%4===0?.55:.38);
          if(u===2||u===6){hit(u,'snap',.38);hit(u,'tick',.119,.17)}
          if(!stop)hit(u,u===7&&bar%2?'open':'hat',u%2?.093:.054,(u%2?-.36:.29));
        }
        if(!bar||bar%8===0||stop)hit(0,'cym',.167,.16);
        if(fill||final&&bar===2){add(5,'tom',55,.3,.4,-.36);add(6,'tom',50,.32,.39,.1);add(7,'tom',45,.38,.46,.42)}
      }
    });
    return m.fx(parade?.94:.88,parade?.117:.088);
  }
  return {song,pickup,landing};
}
if(typeof module!=='undefined'&&module.exports)module.exports=mochiAudio;
