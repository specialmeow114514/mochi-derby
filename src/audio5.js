/* 音频只看场景和播放时钟，不驱动比赛。片头静音，点击/按键后才申请本机播放。 */
const musicBus=(()=>{
  const chunks={},activeFx=new Set();
  let context=null,bgm=null,sfx=null,current=null,musicOn=true,fxOn=true,volume=.52;
  let lastScene='',lastTime=-1,previousMuted=false,previousDuck=null,pausedMusic=null;
  const group=document.createElement('span');
  group.id='audio5';group.setAttribute('role','group');group.setAttribute('aria-label','声音');
  group.innerHTML='<button type="button" id="bMusic" aria-pressed="true">♫ 配乐</button><input type="range" aria-label="配乐音量" min="0" max="100" value="52" id="musicVolume"><button type="button" aria-pressed="true" id="bSfx">音效</button>';
  $('going').after(group);
  function paint(){
    $('bMusic').setAttribute('aria-pressed',String(musicOn&&!S.muted));
    $('bSfx').setAttribute('aria-pressed',String(fxOn&&!S.muted));
    $('bMusic').title=musicOn&&!S.muted?'关闭配乐':'开启配乐';
    $('bSfx').title=fxOn&&!S.muted?'关闭拎起、落地和倒数音效':'开启动作和倒数音效';
    $('musicVolume').title='配乐音量 '+round(volume*100)+'%';
    previousMuted=S.muted;
  }
  const names=['pickup','landing','parade','race','award'];
  function save(name,part){
    chunks[name]=part;
    if(context)buffer(name);
  }
  function buffer(name){
    const raw=chunks[name];if(!raw||!context)return null;
    if(!raw.L)return raw;
    const b=context.createBuffer(2,raw.L.length,raw.hz);
    b.copyToChannel(raw.L,0);b.copyToChannel(raw.R,1);
    chunks[name]=b;return b;
  }
  function synthesize(){
    // 独立线程合成所有乐段。Blob 只是同一 HTML 内的源码和内存 PCM，不读写网络。
    let fallback=false;
    function localBuild(){
      if(fallback)return;fallback=true;const synth=mochiAudio();
      for(const name of names)if(!chunks[name])save(name,synth[name]?synth[name]():synth.song(name));
    }
    try{
      const script='const bank=('+mochiAudio.toString()+')();for(const key of '+JSON.stringify(names)+
        '){const wave=bank[key]?bank[key]():bank.song(key);self.postMessage({key,wave},[wave.L.buffer,wave.R.buffer])}self.close()';
      const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
      const w=new Worker(url);let done=false;
      const finish=()=>{if(!done){done=true;URL.revokeObjectURL(url)}};
      w.onmessage=({data:{key,wave}})=>{save(key,wave);if(key==='award')finish()};
      w.onerror=()=>{finish();localBuild()};
    }catch{localBuild()}
  }
  function unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!context){
      context=new Audio();bgm=context.createGain();sfx=context.createGain();
      bgm.connect(context.destination);sfx.connect(context.destination);
      for(const k in chunks)buffer(k);
      levels(true);
    }
    if(context.state==='suspended')context.resume().catch(()=>{});
  }
  function levels(now=false){
    if(S.muted!==previousMuted){paint();previousDuck=null}
    if(!context)return;
    const duck=S.scene==='race'&&S.cutin ? .7 : S.scene==='race'&&S.slow<.68 ? .8 : 1;
    const g=S.muted||!musicOn?0:volume*duck,f=S.muted||!fxOn?0:.79;
    const target=g+'|'+f;
    if(!now&&target===previousDuck)return;
    previousDuck=target;
    if(now){bgm.gain.value=g;sfx.gain.value=f}
    else{bgm.gain.setTargetAtTime(g,context.currentTime,.028);sfx.gain.setTargetAtTime(f,context.currentTime,.009)}
  }
  function leave(){
    if(!current)return;
    const {source,env}=current,t=context.currentTime;
    env.gain.cancelScheduledValues(t);env.gain.setTargetAtTime(0,t,.036);
    source.stop(t+.19);current=null;
  }
  function play(name,offset=0){
    const b=buffer(name);if(!b)return;
    const source=context.createBufferSource(),env=context.createGain(),t=context.currentTime;
    source.buffer=b;source.loop=name!=='award';source.connect(env);env.connect(bgm);
    env.gain.value=0;env.gain.setTargetAtTime(1,t,.025);
    source.start(t,offset%b.duration);current={name,source,env,since:t-offset};
  }
  function effect(id,n){
    if(!context||S.muted||!fxOn)return;
    const b=buffer(id);if(!b)return;
    const source=context.createBufferSource();source.buffer=b;
    source.playbackRate.value=2**(([0,3,-1,-4,4,2,1,-3,5][n]||0)/12);
    source.connect(sfx);activeFx.add(source);source.onended=()=>activeFx.delete(source);source.start();
  }
  function clearFx(){for(const src of activeFx)src.stop();activeFx.clear()}
  function tick(){
    levels();
    if(!context)return;
    const scene=S.scene,time=S.sceneT,changed=scene!==lastScene||time<lastTime;
    if(changed){
      clearFx();
      if(scene==='intro'||scene==='race'||scene==='result'||scene==='idle'){leave();pausedMusic=null}
      lastTime=-1;
    }
    const music=(scene==='intro'||scene==='lineup')?'parade':scene==='race'?'race':scene==='result'?'award':null;
    const paused=scene==='race'&&S.paused;
    if(paused&&current)pausedMusic={name:current.name,at:context.currentTime-current.since};
    if(current&&(current.name!==music||paused))leave();
    if(!current&&music&&!paused){
      const offset=pausedMusic?.name===music?pausedMusic.at:time;
      play(music,offset);pausedMusic=null;
    }
    if(scene==='intro'){
      const n=min(8,floor(time/INTRO_PER)),before=lastTime-n*INTRO_PER,at=time-n*INTRO_PER;
      if(before<.125&&at>=.125)effect('pickup',n);
      if(before<3.655&&at>=3.655)effect('landing',n);
    }
    lastScene=scene;lastTime=time;
  }
  function count(f,d){
    if(!context||S.muted||!fxOn)return;
    const osc=context.createOscillator(),env=context.createGain(),t=context.currentTime;
    osc.type='triangle';osc.frequency.value=f;
    env.gain.value=0;env.gain.linearRampToValueAtTime(.21,t+.006);env.gain.exponentialRampToValueAtTime(.001,t+d);
    osc.connect(env);env.connect(sfx);osc.start(t);osc.stop(t+d+.01);
  }
  $('bMusic').onclick=()=>{
    unlock();if(S.muted){S.muted=false;musicOn=true;fxOn=false}else musicOn=!musicOn;
    paint();levels();
  };
  $('bSfx').onclick=()=>{
    unlock();if(S.muted){S.muted=false;fxOn=true;musicOn=false}else fxOn=!fxOn;
    paint();levels();
  };
  $('musicVolume').oninput=()=>{unlock();volume=Number($('musicVolume').value)/100;paint();levels()};
  $('musicVolume').addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()});
  document.addEventListener('click',ev=>{
    if(['bStart','bSkip','bReplay','cv'].includes(ev.target.id))unlock();
  },true);
  document.addEventListener('keydown',ev=>{
    if(!/INPUT|TEXTAREA/.test(ev.target.tagName)&&[' ','s','r','m'].includes(ev.key.toLowerCase())&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey)unlock();
  },true);
  paint();synthesize();
  return {tick,count};
})();
// 覆盖旧的方波倒计时，开关和 M 总静音始终一致。
function beep(f,d){musicBus.count(f,d)}
