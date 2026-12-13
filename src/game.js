/* ===== game.js：场景流程 / 回放 / 镜头 / 赔率 / 导出 / 按钮。和 draw.js 同一个作用域 ===== */

/* ---------- 回放：按时间取每颗麻薯的状态 ---------- */
function stateAt(i, t) {
  const fr = S.race.frames, n = fr.length / 63;
  const f = clamp(t / DT, 0, n - 1), i0 = Math.floor(f), a = f - i0, i1 = Math.min(n - 1, i0 + 1);
  const b0 = i0 * 63 + i * 7, b1 = i1 * 63 + i * 7, pk = a > .5 ? b1 : b0;
  return {
    d: lerp(fr[b0], fr[b1], a), s: lerp(fr[b0 + 1], fr[b1 + 1], a), v: lerp(fr[b0 + 2], fr[b1 + 2], a),
    pose: fr[pk + 3], dir: fr[pk + 4], lift: lerp(fr[b0 + 5], fr[b1 + 5], a), lat: lerp(fr[b0 + 6], fr[b1 + 6], a)
  };
}
function sample(t) { for (let i = 0; i < 9; i++) Object.assign(S.cur[i], stateAt(i, t)); }

/* ---------- 一场比赛的衍生数据 ---------- */
function prepareRace() {
  const R = S.race;
  S.lostT = new Array(9).fill(Infinity);
  S.lieT = new Array(9).fill(Infinity);
  S.vanT = null;
  for (const f of R.fx) {
    if (f.type === 'lie') S.lieT[f.i] = f.t0;
    if (f.type === 'conscience') S.consT = f.t0;
    if (f.type === 'rice' && f.found === false && f.tLook != null) S.lostT[f.i] = f.tLook;
    if (f.type === 'van') { f.t1 = 1e9; S.vanT = { hide: new Map([[f.i, f.t0]]) }; }
  }
  if (S.vanT) for (const f of R.fx) if (f.type === 'van') f.riders.forEach(r => { if (R.car.riders.indexOf(r.i) >= 0) S.vanT.hide.set(r.i, r.at + .45); });
  // 名次牌：冲线（或替身生效）那一刻挂出最终名次
  S.rankInfo = new Array(9).fill(null);
  R.result.forEach(res => {
    if (res.status === 'finish') S.rankInfo[res.i] = { rank: res.rank, t: res.time };
    else if (R.standin && res.i === R.standin.by && R.firstFinishT != null) S.rankInfo[res.i] = { rank: res.rank, t: R.firstFinishT + .2 };
  });
  S.rowY = new Array(9).fill(null);
}

/* ---------- 实时排名 ---------- */
function liveOrder(t) {
  const R = S.race, items = [], cur = S.cur;
  const standinOn = R.standin && R.firstFinishT != null && t >= R.firstFinishT + .2;
  for (let i = 0; i < 9; i++) {
    const r = R.runners[i], c = cur[i];
    let g, key, note = '', col;
    const fin = r.finished && r.finishT <= t, vfin = standinOn && R.standin.by === i;
    if (fin || vfin) { g = 0; key = R.order.indexOf(i); note = vfin && !fin ? '✨ 替身成功！' : fmtT(r.finishT) + ' 秒'; col = '#ffe27a'; }
    else if (r.gone && r.goneT <= t) { g = 3; key = -c.d; note = '退赛'; col = '#ff8a8a'; }
    else if (c.pose === 2) { g = 2; key = -c.d; note = '倒下……'; col = '#ff8a8a'; }
    else {
      g = 1; key = -c.d; note = '距终点 ' + Math.max(0, TR.L - c.d).toFixed(0) + ' m';
      if (c.pose === 1) note = '趴着休息 zZ'; else if (c.pose === 3) note = '飘在空中！'; else if (c.pose === 4) note = '陀螺冲刺！'; else if (c.pose === 5) note = '尾巴螺旋桨！';
      else if (c.pose === 7) { note = '坐在度假车上'; col = '#9fe3ff'; } else if (c.pose === 9) note = '找白米饭……'; else if (c.dir < 0) { note = '往回跑中？'; col = '#ffb36b'; }
    }
    items.push({ i, g, key, note, noteColor: col, fin: g === 0 });
  }
  items.sort((a, b) => a.g - b.g || a.key - b.key);
  return items;
}

/* ---------- 解说字幕 ---------- */
const EV_COLOR = { skill: '#ffe27a', rule: '#ffd34d', event: '#9fe3ff', detail: '#fff', finish: '#c9d6ff' };
function subtitleAt(t) {
  const evs = S.race.events; let k = -1;
  for (let q = 0; q < evs.length; q++) { if (evs[q].t <= t) k = q; else break; }
  if (k < 0 || t - evs[k].t > 5.5) return { main: '', mainA: 0, sub: '' };
  const e = evs[k], age = t - e.t;
  const prev = k > 0 && t - evs[k - 1].t < 9 ? evs[k - 1].text : '';
  return { main: e.text, mainA: clamp((5.5 - age) / 1, 0, 1), mainColor: EV_COLOR[e.kind] || '#fff', sub: prev, big: e.kind === 'skill' || e.kind === 'rule' };
}
function slowFactor(pt) {
  const R = S.race; if (R.firstFinishT == null) return 1;
  const d = pt - R.firstFinishT;
  if (d < -1.8 || d > 2.6) return 1;
  const edge = Math.min((d + 1.8) / .6, (2.6 - d) / .6, 1);
  return lerp(1, .35, clamp(edge, 0, 1));
}

/* ---------- 镜头：始终让所有还在场上的麻薯都入镜，距离拉开就自动缩小 ---------- */
function updateCamera(dtw, snap) {
  const cam = S.cam, cur = S.cur, t = S.pt;
  let mn = Infinity, mx = -Infinity;
  for (let i = 0; i < 9; i++) { const c = cur[i]; if (c.pose === 8 || c.pose === 2 || t >= S.lostT[i]) continue; mn = Math.min(mn, c.s); mx = Math.max(mx, c.s); }
  if (!isFinite(mn)) return;
  const spread = Math.max(mx - mn, 6), PADL = 40, PADR = 190, avail = STAGE_W - PADL - PADR - 306;
  const ppm = clamp(avail / spread, 9, 34);
  if (!cam.init || snap) { cam.ppm = ppm; cam.l = mn - (PADL + 306 + (avail - spread * ppm) / 2) / ppm; cam.init = true; return; }
  cam.ppm += (ppm - cam.ppm) * Math.min(1, 2.5 * dtw);
  const l2 = mn - (PADL + 306 + Math.max(0, avail - spread * cam.ppm) / 2) / cam.ppm;
  cam.l += (l2 - cam.l) * Math.min(1, 5 * dtw);
}

/* ---------- 比赛画面 ---------- */
function drawRaceScene(t, dtw) {
  sample(t);
  updateCamera(dtw, false);
  const R = S.race;
  drawTrack(t);
  for (let i = 0; i < 9; i++) computeAnchor(i, t);
  const act = R.fx.filter(f => t >= f.t0 && t <= f.t1 && f.type !== 'compress');
  for (let i = 0; i < 9; i++) {
    for (const f of act) if (UNDER[f.type] && f.i === i) FX[f.type](f, t);
    drawRunner(i, t);
  }
  ctx.save(); ctx.beginPath(); ctx.rect(0, 60, STAGE_W, 960); ctx.clip();
  for (const f of act) if (!UNDER[f.type] && FX[f.type]) FX[f.type](f, t);
  for (let i = 0; i < 9; i++) drawBadge(i);
  const rankOf = S.rankInfo.map(x => (x && t >= x.t) ? x : null);
  drawRankCards(t, rankOf);
  ctx.restore();
  // HUD
  let lead = -Infinity;
  for (let i = 0; i < 9; i++) { const c = S.cur[i]; if (c.pose === 8 || c.pose === 2 || t >= S.lostT[i]) continue; lead = Math.max(lead, c.s); }
  drawTopBar(t, E.phaseOfS(isFinite(lead) ? lead : 0), R);
  drawRankPanel(liveOrder(t), t, S.rowY);
  drawMinimap();
  drawSubtitle(S.scene === 'race' || S.scene === 'result' ? subtitleAt(t) : { main: S.scene === 'countdown' ? '各就各位，预备——' : '', mainA: 1, sub: '' });
  for (const ev of R.events) if (ev.kind === 'rule') drawRuleBanner(ev, t);
  for (const f of R.fx) if (f.type === 'compress' && t >= f.t0 && t <= f.t1) FX.compress(f, t);
}

/* ---------- 流程 ---------- */
const INTRO_TOTAL = 9 * INTRO_PER;
function lineupLen() { return S.showOdds ? 6.5 : 2.2; }
function mkCut(ev) { return { ev, age: 0, dur: ev.skill === 'slow' ? 1.2 : 1.7 }; }
function setScene(name) { S.scene = name; S.sceneT = 0; S.lastBeep = -1; S.cutin = null; S.cutQ = []; if (name === 'race') { S.pt = 0; S.paused = false; } }
function startFlow(skipIntro) {
  if (!S.oddsReady) { toast('赔率还在算，稍等一下…'); return; }
  S.cam.init = false; S.pt = 0;
  setScene(skipIntro ? 'lineup' : 'intro');
}
function replay() { if (!S.race) return; S.cam.init = false; S.pt = 0; S.rowY = new Array(9).fill(null); setScene('countdown'); }
function update(dtw) {
  if (S.scene === 'idle') { S.sceneT += dtw; return; }
  if (S.paused && S.scene === 'race') return;
  S.sceneT += dtw;
  switch (S.scene) {
    case 'intro': if (S.sceneT >= INTRO_TOTAL) setScene('lineup'); break;
    case 'lineup': if (S.sceneT >= lineupLen()) setScene('countdown'); break;
    case 'countdown': {
      const n = Math.floor(S.sceneT);
      if (n !== S.lastBeep && n <= 3) { S.lastBeep = n; beep(n < 3 ? 520 : 880, n < 3 ? .12 : .35); }
      if (S.sceneT >= 4) setScene('race');
      break;
    }
    case 'race':
      if (S.cutin) {                                   // 技能特写：比赛时间暂停
        S.cutin.age += dtw;
        if (S.cutin.age >= S.cutin.dur) S.cutin = S.cutQ.length ? mkCut(S.cutQ.shift()) : null;
        break;
      }
      S.slow = lerp(S.slow, slowFactor(S.pt), Math.min(1, 8 * dtw));
      {
        const prev = S.pt, nxt = prev + dtw * S.speed * S.slow;
        if (typeof drawCutin === 'function') {
          const hits = S.race.events.filter(e => e.kind === 'skill' && e.skill !== 'slow' && e.skill !== 'fake' && e.t > prev && e.t <= nxt);
          if (hits.length) { S.pt = hits[0].t; S.cutQ = hits.slice(1); S.cutin = mkCut(hits[0]); break; }
        }
      }
      S.pt += dtw * S.speed * S.slow;
      if (S.pt >= S.race.doneAt + 1.2) { S.pt = S.race.doneAt + 1.2; setScene('result'); }
      break;
  }
}
function render(dtw) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  switch (S.scene) {
    case 'idle': drawIdle(S.sceneT); break;
    case 'intro': drawIntro(S.sceneT); break;
    case 'lineup': drawRaceScene(0, dtw); if (S.showOdds) drawOddsBoard(); break;
    case 'countdown': drawRaceScene(0, dtw); drawCountdown(S.sceneT); break;
    case 'race': drawRaceScene(S.pt, dtw); if (S.cutin && typeof drawCutin === 'function') drawCutin(S.cutin); break;
    case 'result': drawRaceScene(S.pt, 0); drawResult(S.race, S.pt); break;
  }
  if (S.scene === 'race' && S.paused) txt('⏸ 暂停', STAGE_W / 2, 140, 70, 'rgba(255,255,255,.85)', { stroke: '#222', sw: 10 });
  if (toastT > 0) { toastT -= dtw; ctx.save(); ctx.globalAlpha = clamp(toastT, 0, 1); rr(W / 2 - 300, 30, 600, 56, 14); ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fill(); txt(toastMsg, W / 2, 59, 28, '#fff'); ctx.restore(); }
}
let toastT = 0, toastMsg = '';
function toast(m) { toastMsg = m; toastT = 2.5; }

/* ---------- 声音（只有倒数的哔哔声，M 静音） ---------- */
let ac = null;
function beep(f, d) {
  if (S.muted) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = .05; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) { }
}

/* ---------- 种子 / 赔率（开跑前偷偷模拟 10000 场） ---------- */
const yieldNow = (function () {                   // 用 MessageChannel 让出主线程：切到别的标签页也不会被降到每秒一次
  try { const ch = new MessageChannel(); let cb = null; ch.port1.onmessage = () => { const f = cb; cb = null; f && f(); }; return f => { cb = f; ch.port2.postMessage(0); }; }
  catch (e) { return f => setTimeout(f, 0); }
})();
let oddsToken = 0;
const SIM_N = 10000;
function newSeed() { return String(Math.floor(Math.random() * 1e8)).padStart(8, '0'); }
function setSeed(seed) {
  S.seed = String(seed).trim() || newSeed();
  $('iSeed').value = S.seed;
  S.race = E.runRace(S.seed, { record: true });
  prepareRace();
  S.pt = 0; S.cam.init = false; S.scene = 'idle'; S.sceneT = 0; S.paused = false; S.slow = 1;
  S.oddsReady = false; S.oddsP = 0; S.sum = null; S.odds = null;
  startOdds(S.seed);
  refreshButtons();
}
function startOdds(seed) {
  const token = ++oddsToken, st = E.newStats(), base = E.oddsSeed(seed); let k = 0;
  (function chunk() {
    if (token !== oddsToken) return;
    const t0 = performance.now();
    while (k < SIM_N && performance.now() - t0 < 25) { E.accumulate(st, E.runRace(base + '#' + k, null)); k++; }
    S.oddsP = k / SIM_N;
    if (k < SIM_N) { yieldNow(chunk); }
    else { S.sum = E.summarize(st); S.odds = S.sum.map(s => E.oddsOf(s.winRate)); S.oddsReady = true; refreshButtons(); }
  })();
}

/* ---------- 导出 ---------- */
const pct = x => (x * 100).toFixed(1) + '%';
function exportPlayer() {
  if (!S.oddsReady) return toast('赔率还在算');
  let md = `## 第 ${S.raceNo} 场 · 赛麻薯（选手版）\n\n种子：\`${S.seed}\`（同一种子重跑，结果完全一样）\n\n| 号 | 麻薯 | 【特点】 | 赔率 |\n|---|---|---|---|\n`;
  RN.forEach((r, i) => { md += `| ${r.no} | ${r.name} | ${r.trait} | ${S.odds[i].toFixed(1)} |\n`; });
  md += '\n> 赔率 = 0.8 ÷ 胜率（开跑前用同样的设置偷偷模拟 10000 场；最低 1.1，最高 99.9）。技能谁都不告诉，选手和观众都只能看【特点】和赔率。\n';
  showModal('选手版（贴进 小黑板\\第' + S.raceNo + '场.md）', md, '第' + S.raceNo + '场_选手版.md');
}
function exportBackstage() {
  if (!S.oddsReady) return toast('赔率还在算');
  let md = `# 第 ${S.raceNo} 场 · 赛麻薯（后台版 · 只给鱼鱼，别给选手和观众）\n\n种子：\`${S.seed}\`　模拟 ${SIM_N} 场（种子前缀 \`${E.oddsSeed(S.seed)}\`）　引擎 ${E.version}\n\n`;
  md += '## 模拟结果\n\n| 号 | 麻薯 | 模拟胜率 | 赔率 | 前三率 | 平均名次 | 平均用时(秒) | 未完赛率 |\n|---|---|---|---|---|---|---|---|\n';
  S.sum.forEach((s, i) => { md += `| ${RN[i].no} | ${RN[i].name} | ${pct(s.winRate)} | ${S.odds[i].toFixed(1)} | ${pct(s.top3)} | ${s.avgRank.toFixed(2)} | ${s.avgTime ? s.avgTime.toFixed(1) : '—'} | ${pct(s.notFinish)} |\n`; });
  md += '\n## 技能（概率档 / 具体数值 / 实测发动率 / 发动后拿冠军的概率）\n\n| 号 | 麻薯 | 技能 | 档位 | 设定概率 | 实测发动率 | 发动后冠军率 | 效果 |\n|---|---|---|---|---|---|---|---|\n';
  RN.forEach((r, i) => r.skills.forEach(sk => {
    const tr = S.sum[i].trig[sk.id];
    md += `| ${r.no} | ${r.name} | ${sk.name} | ${sk.label} | ${pct(E.K.p[sk.id])}${sk.trig === 'cond' ? '（条件内）' : ''} | ${pct(tr.rate)} | ${tr.winGiven === null ? '—' : pct(tr.winGiven)} | ${sk.desc} |\n`;
  }));
  md += '\n> 结算顺序：超级替身 > 度假车 > 正常冲线。\n';
  showModal('后台版（只给鱼鱼）', md, '第' + S.raceNo + '场_后台版.md');
}
function exportAfter() {
  const R = S.race;
  if (S.scene !== 'result') return toast('比完了才能导出赛果');
  let md = `## 第 ${S.raceNo} 场 · 赛麻薯 赛果\n\n种子：\`${S.seed}\`　结算规则：${R.rule === 'standin' ? '超级替身生效' : R.rule === 'van' ? '巨大度假车生效' : '正常冲线'}\n\n| 名次 | 号 | 麻薯 | 用时 | 发动的技能（发动时刻） |\n|---|---|---|---|---|\n`;
  R.result.forEach(res => {
    const r = RN[res.i], used = res.used.map(u => `${u.copied ? '复制·' : ''}${u.name}（${fmtT(u.t)}s）`).join('、') || '—';
    md += `| ${res.rank} | ${r.no} | ${r.name} | ${res.status === 'finish' ? fmtT(res.time) + ' 秒' : (res.status === 'lie' ? '倒下·未完赛' : res.status === 'gone' ? '退赛' : '未完赛')} | ${used} |\n`;
  });
  md += '\n### 本场事件\n\n';
  R.events.forEach(e => { md += `- ${fmtT(e.t)}s　${e.text}\n`; });
  showModal('赛后导出', md, '第' + S.raceNo + '场_赛果.md');
}
function runTable() {
  const N = clamp(parseInt($('iN').value, 10) || 10000, 100, 100000), base = S.seed + '#table', st = E.newStats(); let k = 0; const t0 = performance.now();
  $('status').textContent = '模拟中 0%';
  (function chunk() {
    const t1 = performance.now();
    while (k < N && performance.now() - t1 < 25) { E.accumulate(st, E.runRace(base + '#' + k, null)); k++; }
    $('status').textContent = '模拟中 ' + Math.round(k / N * 100) + '%';
    if (k < N) return yieldNow(chunk);
    $('status').textContent = '';
    showModal('模拟 ' + N + ' 场胜率表', E.tableMarkdown(st, N, base, ((performance.now() - t0) / 1000).toFixed(1)), '胜率表_' + N + '场.md');
  })();
}

/* ---------- 弹窗 / 按钮 ---------- */
let modalName = 'export.md';
function showModal(title, text, fname) { $('mTitle').textContent = title; $('mText').value = text; modalName = fname; $('modal').hidden = false; }
function refreshButtons() {
  const ready = S.oddsReady;
  ['bStart', 'bPlayer', 'bBack'].forEach(id => $(id).disabled = !ready);
  $('bAfter').disabled = S.scene !== 'result';
  $('bReplay').disabled = !S.race || S.scene === 'idle' || S.scene === 'intro';
  $('status').textContent = ready ? '赔率就绪 ✓' : '算赔率中…';
  [['bSp05', .5], ['bSp1', 1], ['bSp2', 2]].forEach(([id, v]) => $(id).classList.toggle('on', S.speed === v));
}
function setHide(v) { S.hideUI = v; document.body.classList.toggle('hide', v); }
function bind() {
  $('bStart').onclick = () => startFlow(false);
  $('bSkip').onclick = () => { if (S.scene === 'idle') startFlow(true); else if (S.scene === 'intro') setScene('lineup'); else if (S.scene === 'lineup') setScene('countdown'); };
  $('bNew').onclick = () => setSeed(newSeed());
  $('bSeed').onclick = () => setSeed($('iSeed').value);
  $('iSeed').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') setSeed($('iSeed').value); });
  $('iNo').addEventListener('keydown', e => e.stopPropagation());
  $('iNo').addEventListener('input', () => { S.raceNo = ($('iNo').value || '01').trim(); try { localStorage.setItem('maxueNo', S.raceNo); } catch (e) { } });
  $('iN').addEventListener('keydown', e => e.stopPropagation());
  $('bReplay').onclick = replay;
  $('bSp05').onclick = () => { S.speed = .5; refreshButtons(); };
  $('bSp1').onclick = () => { S.speed = 1; refreshButtons(); };
  $('bSp2').onclick = () => { S.speed = 2; refreshButtons(); };
  $('bPlayer').onclick = exportPlayer; $('bBack').onclick = exportBackstage; $('bAfter').onclick = exportAfter; $('bSim').onclick = runTable;
  $('bHide').onclick = () => setHide(true);
  $('chOdds').onchange = () => { S.showOdds = $('chOdds').checked; };
  $('mClose').onclick = () => { $('modal').hidden = true; };
  $('mCopy').onclick = () => { const t = $('mText'); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (!ok && navigator.clipboard) navigator.clipboard.writeText(t.value); toast('已复制'); };
  $('mSave').onclick = () => { const b = new Blob([$('mText').value], { type: 'text/markdown;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = modalName; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  document.addEventListener('keydown', e => {
    if (!$('modal').hidden) { if (e.key === 'Escape') $('modal').hidden = true; return; }
    const k = e.key.toLowerCase();
    if (k === ' ') {
      e.preventDefault();
      if (S.scene === 'idle') startFlow(false); else if (S.scene === 'race') S.paused = !S.paused; else if (S.scene === 'result') replay();
      else if (S.scene === 'intro') setScene('lineup');
    }
    else if (k === 'n') setSeed(newSeed()); else if (k === 'r') replay();
    else if (k === 's') { if (S.scene === 'idle') startFlow(true); else if (S.scene === 'intro') setScene('lineup'); else if (S.scene === 'lineup') setScene('countdown'); }
    else if (k === 'h') setHide(!S.hideUI); else if (k === 'm') { S.muted = !S.muted; toast(S.muted ? '已静音' : '声音开'); }
    else if (k === '1') { S.speed = .5; refreshButtons(); } else if (k === '2') { S.speed = 1; refreshButtons(); } else if (k === '3') { S.speed = 2; refreshButtons(); }
  });
  try { S.raceNo = localStorage.getItem('maxueNo') || '01'; } catch (e) { }
  $('iNo').value = S.raceNo;
}

/* ---------- 主循环 ---------- */
let lastT = 0;
function loop(now) {
  const dtw = Math.min(.1, (now - lastT) / 1000 || 0); lastT = now;
  const prev = S.scene;
  try { update(dtw); render(dtw); } catch (err) { if (!loop.warned) { loop.warned = true; console.error('赛麻薯 画面出错（已忽略，继续跑）：', err); } }
  if (prev !== S.scene) refreshButtons();
  requestAnimationFrame(loop);
}
window.addEventListener('DOMContentLoaded', () => {
  bind();
  loadAssets().then(() => { setSeed(newSeed()); requestAnimationFrame(loop); });
});
window.__maxue = {   // 方便调试 / 截图
  S, E, setSeed, startFlow, replay, setScene, stateAt,
  quick(seed, t) { S.seed = String(seed); S.race = E.runRace(S.seed, { record: true }); prepareRace(); S.cam.init = false; setScene('race'); S.paused = true; S.pt = t || 0; S.oddsReady = true; S.odds = S.odds || [5, 30, 7, 6, 4, 6, 9, 50, 6]; }
};
