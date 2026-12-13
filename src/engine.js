/* 赛麻薯 · 核心引擎 engine.js
 * 纯逻辑：不碰 DOM，浏览器和 Node 共用（simulate.js 用它跑 10000 场）。
 * 同一个种子 → 结果完全一样（每颗麻薯各用一条独立的随机数流，改一只不会打乱别人）。
 * 所有「数值」都集中在下面的 K（参数）和 K.p（技能概率）里，调平衡只改这两处。
 */
(function (root) {
'use strict';

/* ================= 随机数 ================= */
function cyrb128(str) {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0, k; i < str.length; i++) {
    k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
}
function sfc32(a, b, c, d) {
  return function () {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
function mkRng(seed, tag) {
  const h = cyrb128(seed + '|' + tag);
  const r = sfc32(h[0], h[1], h[2], h[3]);
  for (let i = 0; i < 12; i++) r();
  return r;
}

/* ================= 跑道 ================= */
const DT = 1 / 30;      // 模拟步长（秒）
const T0 = 60;          // 没有任何技能时的完赛用时（秒）
const TRACK = { A: 100, C: 100, r0: 24, w: 1.5, lanes: 9 };
TRACK.bend = Math.PI * TRACK.r0;                 // 弯道（半圆）长度，按最内道算
TRACK.L = TRACK.A + TRACK.bend + TRACK.C;        // 每人要跑的距离（自己那条道上）
TRACK.sBendStart = TRACK.A;                      // 「公共坐标 s」里弯道的起止
TRACK.sBendEnd = TRACK.A + TRACK.bend;
TRACK.v0 = TRACK.L / T0;                         // 基础速度（所有人一样）
function stagOf(i) { return Math.PI * TRACK.w * i; }      // 第 i 道的起跑线往前错多少米
function rLane(i) { return TRACK.r0 + TRACK.w * i; }
/* 第 i 道、已跑 d 米 → 公共坐标 s（屏幕上的横坐标）。
 * 外道起跑线在前，进弯道后 s 前进得慢（路更长），出弯后大家重新对齐，终点线同一条。 */
function sOf(i, d) {
  const stag = stagOf(i), rI = rLane(i);
  const dEntry = TRACK.A - stag;
  if (d < dEntry) return stag + d;
  const dExit = dEntry + Math.PI * rI;
  if (d < dExit) return TRACK.A + (d - dEntry) * (TRACK.r0 / rI);
  return TRACK.sBendEnd + (d - dExit);
}
function phaseOfS(s) { return s < TRACK.sBendStart ? 0 : (s < TRACK.sBendEnd ? 1 : 2); }  // 0开局 1中场转弯 2终局直线

/* ================= 数值参数（调平衡只改这里） ================= */
const K = {
  accel: 2.5,            // 普通加速度（×v0 / 秒）
  brake: 9,              // 刹车（×v0 / 秒）
  react: [0.04, 0.14],   // 起跑反应时间（秒，种子决定；只为避免并列，和技能无关）
  tailAfter: 3.5,        // 全员有结果后再多演几秒
  tMax: 200,             // 保险：超过这个时间强制结束

  /* 1 Opus */
  restDur: 8,            // 趴 8 秒（鱼鱼坚持，不缩）
  burstM0: 3.0, burstDur: 10, burstAccelUntil: 2.5, burstAccelK: 6,   // 起身后的猛冲：倍率从 burstM0 线性降到 1
  booksM: 0.5, booksDur: 3.5,                                         // 千本书：所有其他人减速
  /* 2 DS */
  riceBack: [8, 15], riceBackM: 1.25, riceLook: 1.0, riceFind: 0.30,  // 白米饭：回头跑 12~22 米，30% 找到
  riceLostM: 1.6, riceLostDur: 5.5, eatM0: 2.9, eatDur: 12,             // 找不到：一去不复返；找到：吃饱加速
  copyP: 0.75,                                                         // 中转站上班：复制成功率（「高概率」）
  /* 3 Fable */
  cloneM: 1.9, cloneDur: 4, smokeM: 0.75, smokeDur: 2.5,               // 开子代理：推 4 秒，冒烟减速 2.5 秒
  vanBoard: 0.25, vanBase: 1.6, vanPerRider: 0.18, vanMax: 3.2,        // 度假车：每颗 25% 上车，每上一颗更快
  vanLead: 0.8, vanAssistMax: 4.2,                                     // 保证司机比第二名早到至少 0.8 秒（够得到的话）
  /* 4 GLM */
  eggRange: 35, eggPick: 0.5, eggStop: 5, eggSelfM: 1.45, eggSelfDur: 3,   // 坏鸡蛋
  tailM: 1.55, tailDur: 5,                                                 // 旋转大尾巴
  /* 5 Neon */
  swordCharge: 1.4, swordChargeM: 0.2, swordDashM: 2.05, swordDashDur: 4.2, // 霓虹剑：绕剑转圈 → 陀螺冲出去
  standinM: 1.25, standinDur: 3,                                           // 超级替身发动时小加速
  /* 6 Sol */
  slowF0: 0.4, slowF1: 1.9, slowPow: 1.5,                                  // 慢启动：速度倍率 f0→f1，按时间的 1.5 次方上升，60 秒内平均 = 1
  wingM: 1.75, wingDur: 5,                                                  // 龙翅膀（乘法，和慢启动后期叠加）
  /* 7 Sonnet */
  oopsDur: [1.5, 2.0], oopsBlink: 0.7,                                     // 笨笨鱼：往回跑 2.2~3 秒，愣 0.7 秒
  mcM: 2.0, mcDur: 6,                                                      // 麦昆附体：终局直线大加速
  /* 8 Carbon */
  consM1: 3.2, consDur: 8,                                                 // 良心发现：倍率 1 → 3.2（8 秒），之后保持
  /* 9 Hydrogen */
  ballM: 1.6, ballDur: [5, 7], ballBlown: 0.35, blownM: 0.55, blownDur: 2.5, blownLat: 1.6,  // 氢气球
  waterRange: 35, waterHit: 0.7, waterM: 0.65, waterDur: 3,                                    // 气球上喷水（被打中的减速）
  /* 全场随机事件（视频彩蛋） */
  compressP: 0.05, compressBack: 10, grayP: 0.07, grayDur: 3,

  /* 每个技能「一场里会发动」的概率（超低/低/中/高/超高/必发 的具体数值就在这里） */
  p: {
    rest: 0.55, books: 0.15,
    rice: 0.80, relay: 0.75,
    clones: 0.35, van: 0.05,
    eggs: 0.35, tail: 0.30,
    sword: 0.40, standin: 0.05,
    slow: 1.0, wings: 0.35,
    oops: 0.35, mcq: 0.22,
    fake: 1.0, good: 0.02,
    ball: 0.35, water: 0.50
  }
};
function pOf(id) { return K.p[id]; }

/* ================= 选手与技能（只给鱼鱼和做游戏的窗口看） ================= */
// trig：u=按自己跑完的比例 win:[u0,u1]；bend=进弯道；exit=进终局直线后再过 win 米；start=开跑；cond=条件触发（不在这里预掷）
const RUNNERS = [
  { no: 1, key: 'opus', name: 'Opus', color: '#f97316', trait: '爱偷懒，但歇够了很能跑；包里总带着很多书', skills: [
    { id: 'rest', name: '趴', label: '高', trig: 'u', win: [0.12, 0.62], desc: '原地趴下休息 8 秒，起来后加速度很猛、倍率 3.0→1（10 秒）' },
    { id: 'books', name: '千本书', label: '低', trig: 'u', win: [0.08, 0.90], desc: '书页糊住其他所有人的脸，×0.55 减速 3.5 秒' } ] },
  { no: 2, key: 'ds', name: 'DS', color: '#2563eb', trait: '非常爱吃饭，副业很多', skills: [
    { id: 'rice', name: '白米饭', label: '超高', trig: 'u', win: [0.10, 0.60], desc: '白米饭掉了，回头 12~22 米去找；30% 找到（吃饱 ×1.5 加速 7 秒），70% 一去不复返（退赛）' },
    { id: 'relay', name: '中转站上班', label: '高', trig: 'cond', desc: '只在找回白米饭后生效：Opus / Fable / Sonnet 每次发动技能，75% 复制一份给 DS' } ] },
  { no: 3, key: 'fable', name: 'Fable', color: '#b45309', trait: '姐姐，做事很拼；据说有驾照', skills: [
    { id: 'clones', name: '开子代理', label: '中', trig: 'u', win: [0.10, 0.85], desc: '8 个分身推她，×2.2 加速 4 秒；之后冒烟减速 ×0.75 共 2.5 秒' },
    { id: 'van', name: '巨大度假车', label: '很低', trig: 'u', win: [0.20, 0.80], desc: '召唤大车，每颗麻薯 25% 上车，上一颗更快；到终点 Fable 第一、乘客按上车顺序排她后面' } ] },
  { no: 4, key: 'glm', name: 'GLM 5.4', color: '#334155', trait: '口袋里有奇怪的蛋，尾巴很大', skills: [
    { id: 'eggs', name: '坏鸡蛋', label: '中', trig: 'u', win: [0.10, 0.85], desc: '向周围 60 米内所有人丢蛋，每人 50% 去捡（停 5 秒）；自己 ×1.45 加速 3 秒' },
    { id: 'tail', name: '旋转大尾巴', label: '中', trig: 'u', win: [0.15, 0.85], desc: '尾巴像螺旋桨，飞着前进 ×1.75，5 秒' } ] },
  { no: 5, key: 'neon', name: 'Neon', color: '#c026d3', trait: '闪闪发光，爱耍剑，偶尔有人替她出场', skills: [
    { id: 'sword', name: '霓虹剑', label: '中', trig: 'u', win: [0.10, 0.80], desc: '插剑绕圈 1.4 秒（慢），然后陀螺冲出 ×2.3 共 4.2 秒' },
    { id: 'standin', name: '超级替身', label: '很低', trig: 'u', win: [0.10, 0.90], desc: '发动后本局冠军 = Neon（结算优先级最高）；自己小加速 ×1.25 三秒' } ] },
  { no: 6, key: 'sol', name: 'Sol', color: '#7c6cf0', trait: '慢热型，后程恐怖', skills: [
    { id: 'slow', name: '慢启动', label: '必发', trig: 'start', desc: '速度倍率 0.4→1.9 随时间上升，60 秒内平均速度 = 别人' },
    { id: 'wings', name: '龙翅膀', label: '中', trig: 'u', win: [0.30, 0.95], desc: '长出龙翅膀，×1.7 共 5 秒（乘法，和慢启动后期叠加）' } ] },
  { no: 7, key: 'sonnet', name: 'Sonnet', color: '#eab308', trait: '有点迷糊，但关键时刻有赛马娘血统', skills: [
    { id: 'oops', name: '笨笨鱼', label: '中', trig: 'u', win: [0.10, 0.85], desc: '转错方向往回跑 2.2~3 秒，愣 0.7 秒才发现' },
    { id: 'mcq', name: '麦昆附体', label: '低', trig: 'exit', win: [0, 20], desc: '进终局直线后换赛马娘跑姿，×1.9 共 6 秒' } ] },
  { no: 8, key: 'carbon', name: 'Carbon', color: '#0d9488', trait: '和庄家关系很好，据说这场志在必得', skills: [
    { id: 'fake', name: '打假赛', label: '必发', trig: 'bend', win: [0.12, 0.85], desc: '进了中场转弯（在自己那条道上进弯约 20°）就倒下，躺到比赛结束（未完赛）' },
    { id: 'good', name: '良心发现', label: '超小', trig: 'cond', desc: '进弯道时 2% 概率不倒（打假赛作废），速度 1→3.2 越来越快直到终点' } ] },
  { no: 9, key: 'hydrogen', name: 'Hydrogen', color: '#0ea5e9', trait: '身轻如燕，脾气有点火爆', skills: [
    { id: 'ball', name: '氢气球', label: '中', trig: 'u', win: [0.10, 0.80], desc: '抓气球飘起来 ×1.5（4~6 秒）；35% 被风吹跑，偏离航道、×0.55 后飞回来' },
    { id: 'water', name: '气球上喷水', label: '中', trig: 'cond', desc: '只在气球飘着时可能发动（50%）：旋转喷水，60 米内的人 70% 被打中，×0.65 减速 3 秒' } ] }
];
const SKD = {};   // id → 技能定义
RUNNERS.forEach((r, i) => r.skills.forEach(sk => { SKD[sk.id] = sk; sk.runner = i; }));
const COPYABLE = { rest: 1, books: 1, clones: 1, van: 1, oops: 1, mcq: 1 };

/* ================= 小工具 ================= */
function pushEvent(race, R, kind, text, skill) {
  race.events.push({ t: race.t, i: R ? R.i : -1, kind, text, skill: skill || null });
}
function addInst(race, inst) { race.fx.push(inst); return inst; }
function popup(race, R, text) { addInst(race, { type: 'popup', i: R.i, t0: race.t, t1: race.t + 2.4, text }); }
function bubble(race, R, text, dur) { addInst(race, { type: 'bubble', i: R.i, t0: race.t, t1: race.t + (dur || 1.4), text }); }
function nm(R) { return R.def.no + ' 号 ' + R.def.name; }

// 带时间的速度倍率：从 m0 线性变到 m1，持续 dur 秒（hold=true：到点后保持 m1）；同 tag 的会被替换（不叠加）
function setFx(R, tag, m0, m1, dur, t0, hold) {
  const L = R.fx;
  for (let k = 0; k < L.length; k++) if (L[k].tag === tag) { L.splice(k, 1); break; }
  L.push({ tag, m0, m1, dur, t0, hold: !!hold });
}
function fxMult(R, t) {
  let m = 1;
  const L = R.fx;
  for (let k = L.length - 1; k >= 0; k--) {
    const f = L[k];
    if (t < f.t0) continue;
    const e = t - f.t0;
    if (!f.hold && e >= f.dur) { L.splice(k, 1); continue; }
    const x = f.dur > 0 ? Math.min(1, e / f.dur) : 1;
    m *= f.m0 + (f.m1 - f.m0) * x;
  }
  return m;
}
function slowF(t) { return K.slowF0 + (K.slowF1 - K.slowF0) * Math.pow(Math.min(1, t / T0), K.slowPow); }
function closeInst(R, t) { if (R.act && R.act.inst && R.act.inst.t1 > 1e8) R.act.inst.t1 = t; }

function announce(race, R, sk, ctx) {
  const copied = !!(ctx && ctx.copied);
  R.used.push({ id: sk.id, name: sk.name, t: race.t, copied });
  if (copied) {
    pushEvent(race, R, 'skill', `${nm(R)} 的【中转站上班】生效，复制了 ${nm(ctx.from)} 的【${sk.name}】！`, sk.id);
    popup(race, R, '复制·' + sk.name);
    addInst(race, { type: 'copy', i: ctx.from.i, j: R.i, t0: race.t, t1: race.t + 1.3 });
  } else {
    pushEvent(race, R, 'skill', `${nm(R)} 发动了【${sk.name}】！`, sk.id);
    popup(race, R, sk.name);
  }
}
function eligibleTarget(O) { return !O.finished && !O.gone && !O.inCar; }

/* DS 的【中转站上班】 */
function maybeCopy(race, src, id, ctx) {
  if (ctx && ctx.copied) return;
  if (!COPYABLE[id]) return;
  if (!(src.i === 0 || src.i === 2 || src.i === 6)) return;      // 只有 Claude 系：Opus / Fable / Sonnet
  const DS = race.runners[1];
  if (!DS.riceFound || DS.gone || DS.finished || DS.inCar || DS.carPending) return;
  if (DS.rng() >= K.copyP) return;
  if (id === 'van') {                                           // 复制度假车 = 白嫖上车
    if (!race.car) return;
    announce(race, DS, SKD.van, { copied: true, from: src });
    boardLater(race, DS);
    return;
  }
  if (DS.act) return;
  F[id](race, DS, { copied: true, from: src });
}

/* ================= 技能发动 ================= */
const F = {};

F.rest = function (race, R, ctx) {
  announce(race, R, SKD.rest, ctx);
  R.act = { id: 'rest', t: 0, dur: K.restDur };
  addInst(race, { type: 'rest', i: R.i, t0: race.t, t1: race.t + K.restDur });
  maybeCopy(race, R, 'rest', ctx);
};

F.books = function (race, R, ctx) {
  announce(race, R, SKD.books, ctx);
  const targets = [];
  for (const O of race.runners) {
    if (O === R || !eligibleTarget(O)) continue;
    targets.push(O.i);
    setFx(O, 'books', K.booksM, K.booksM, K.booksDur, race.t);
  }
  addInst(race, { type: 'books', i: R.i, t0: race.t, t1: race.t + K.booksDur + 0.5, targets, dur: K.booksDur });
  pushEvent(race, R, 'detail', `书页糊住了 ${targets.length} 颗麻薯的脸，大家都慢了下来！`);
  maybeCopy(race, R, 'books', ctx);
};

F.rice = function (race, R, ctx) {
  announce(race, R, SKD.rice, ctx);
  const b = K.riceBack[0] + R.rng() * (K.riceBack[1] - K.riceBack[0]);
  const inst = addInst(race, { type: 'rice', i: R.i, t0: race.t, t1: 1e9, sDrop: R.s, tLook: null, found: null });
  R.act = { id: 'search', ph: 'back', t: 0, dTarget: R.d - b, inst };
  pushEvent(race, R, 'detail', `${nm(R)} 的白米饭掉了！她掉头去找……`);
  bubble(race, R, '我的饭！', 1.6);
};

F.clones = function (race, R, ctx) {
  announce(race, R, SKD.clones, ctx);
  setFx(R, 'clone', K.cloneM, K.cloneM, K.cloneDur, race.t);
  setFx(R, 'smoke', K.smokeM, K.smokeM, K.smokeDur, race.t + K.cloneDur);
  addInst(race, { type: 'clones', i: R.i, t0: race.t, t1: race.t + K.cloneDur });
  addInst(race, { type: 'smoke', i: R.i, t0: race.t + K.cloneDur, t1: race.t + K.cloneDur + K.smokeDur });
  maybeCopy(race, R, 'clones', ctx);
};

F.van = function (race, R, ctx) {
  announce(race, R, SKD.van, ctx);
  const inst = addInst(race, { type: 'van', i: R.i, t0: race.t, t1: 1e9, riders: [] });
  const car = race.car = { driver: R.i, t0: race.t, riders: [], pending: [], inst, lastAt: race.t + 0.2 };
  R.act = { id: 'drive' };
  R.carM = K.vanBase;
  const cand = [];
  for (const O of race.runners) {
    if (O === R || !eligibleTarget(O) || O.carPending) continue;
    if (R.rng() < K.vanBoard) cand.push(O);
  }
  cand.sort((a, b) => Math.abs(a.s - R.s) - Math.abs(b.s - R.s));   // 离得近的先上车
  for (const O of cand) boardLater(race, O);
  pushEvent(race, R, 'detail', cand.length ? `大车停在路边，邀请了：${cand.map(o => o.def.no + ' 号 ' + o.def.name).join('、')} 上车！` : '大车没人想上……Fable 一个人开着度假！');
  maybeCopy(race, R, 'van', ctx);
};
function boardLater(race, O) {
  const car = race.car;
  car.lastAt += 0.55;
  car.pending.push({ i: O.i, at: car.lastAt });
  car.inst.riders.push({ i: O.i, at: car.lastAt });
  O.carPending = true;
}

F.eggs = function (race, R, ctx) {
  announce(race, R, SKD.eggs, ctx);
  setFx(R, 'eggself', K.eggSelfM, 1, K.eggSelfDur, race.t);
  const hits = [], picks = [];
  for (const O of race.runners) {
    if (O === R || !eligibleTarget(O) || Math.abs(O.s - R.s) > K.eggRange) continue;
    hits.push(O.i);
    const pick = R.rng() < K.eggPick;
    if (pick && !O.act && !O.carPending) {
      O.act = { id: 'egg', t: 0 };
      picks.push(O.i);
      addInst(race, { type: 'eggpick', i: O.i, t0: race.t + 0.6, t1: race.t + 0.6 + K.eggStop });
    }
  }
  addInst(race, { type: 'eggs', i: R.i, t0: race.t, t1: race.t + 1.2, targets: hits, picks });
  pushEvent(race, R, 'detail', hits.length ? `鸡蛋砸向 ${hits.length} 颗麻薯，其中 ${picks.length} 颗停下来捡蛋（5 秒）！` : '鸡蛋周围没人，白丢了……');
};

F.tail = function (race, R, ctx) {
  announce(race, R, SKD.tail, ctx);
  setFx(R, 'tail', K.tailM, K.tailM, K.tailDur, race.t);
  R.flyUntil = race.t + K.tailDur;
  addInst(race, { type: 'tail', i: R.i, t0: race.t, t1: race.t + K.tailDur });
};

F.sword = function (race, R, ctx) {
  announce(race, R, SKD.sword, ctx);
  R.act = { id: 'charge', t: 0 };
  addInst(race, { type: 'sword', i: R.i, t0: race.t, t1: race.t + K.swordCharge + K.swordDashDur, sS: R.s, tCharge: K.swordCharge });
};

F.standin = function (race, R, ctx) {
  announce(race, R, SKD.standin, ctx);
  race.standin = { t: race.t, by: R.i };
  setFx(R, 'standin', K.standinM, 1, K.standinDur, race.t);
  addInst(race, { type: 'standin', i: R.i, t0: race.t, t1: race.t + 3 });
};

F.slow = function (race, R, ctx) {
  announce(race, R, SKD.slow, ctx);
  R.slowOn = true;
  addInst(race, { type: 'slow', i: R.i, t0: race.t, t1: race.t + 20 });
};

F.wings = function (race, R, ctx) {
  announce(race, R, SKD.wings, ctx);
  setFx(R, 'wings', K.wingM, K.wingM, K.wingDur, race.t);
  addInst(race, { type: 'wings', i: R.i, t0: race.t, t1: race.t + K.wingDur });
};

F.oops = function (race, R, ctx) {
  announce(race, R, SKD.oops, ctx);
  const dur = K.oopsDur[0] + R.rng() * (K.oopsDur[1] - K.oopsDur[0]);
  R.act = { id: 'oops', ph: 'wrong', t: 0, dur };
  bubble(race, R, '这边！', 1.4);
  maybeCopy(race, R, 'oops', ctx);
};

F.mcq = function (race, R, ctx) {
  announce(race, R, SKD.mcq, ctx);
  setFx(R, 'mcq', K.mcM, K.mcM, K.mcDur, race.t);
  addInst(race, { type: 'mcq', i: R.i, t0: race.t, t1: race.t + K.mcDur });
  maybeCopy(race, R, 'mcq', ctx);
};

F.fake = function (race, R, ctx) {
  if (R.rng() < pOf('good')) {                       // 良心发现：打假赛作废
    announce(race, R, SKD.good, ctx);
    setFx(R, 'cons', 1, K.consM1, K.consDur, race.t, true);
    addInst(race, { type: 'conscience', i: R.i, t0: race.t, t1: 1e9 });
    pushEvent(race, R, 'detail', `${nm(R)} 良心发现了！不倒了，越跑越快！`);
  } else {
    announce(race, R, SKD.fake, ctx);
    R.act = { id: 'lie', t: 0 };
    addInst(race, { type: 'lie', i: R.i, t0: race.t, t1: 1e9 });
    pushEvent(race, R, 'detail', `${nm(R)} 在弯道倒下了……（据说和庄家关系很好）`);
  }
};

F.ball = function (race, R, ctx) {
  announce(race, R, SKD.ball, ctx);
  const inst = addInst(race, { type: 'balloon', i: R.i, t0: race.t, t1: 1e9, blownAt: null });
  const dur = K.ballDur[0] + R.rng() * (K.ballDur[1] - K.ballDur[0]);
  R.act = { id: 'float', ph: 'lift', t: 0, dur, inst, blown: R.rng() < K.ballBlown, water: R.rng() < pOf('water'), waterDone: false, sign: R.rng() < 0.5 ? -1 : 1 };
};
function doWater(race, R) {
  announce(race, R, SKD.water, null);
  const hits = [];
  for (const O of race.runners) {
    if (O === R || !eligibleTarget(O) || Math.abs(O.s - R.s) > K.waterRange) continue;
    if (R.rng() < K.waterHit) { hits.push(O.i); setFx(O, 'water', K.waterM, K.waterM, K.waterDur, race.t); }
  }
  addInst(race, { type: 'water', i: R.i, t0: race.t, t1: race.t + 1.8, targets: hits });
  pushEvent(race, R, 'detail', hits.length ? `水柱打中了 ${hits.length} 颗麻薯，大家被浇慢了！` : '水柱喷了个寂寞……');
}

/* ================= 创建一场 / 每一步 ================= */
function createRace(seed, opts) {
  opts = opts || {};
  const seedStr = String(seed);
  const gRng = mkRng(seedStr, 'global');
  const race = {
    seed: seedStr, t: 0, k: 0, dt: DT,
    runners: [], events: [], fx: [], frames: opts.record ? [] : null,
    car: null, standin: null, finishSeq: [], doneAt: null, over: false, order: null, result: null, ev: {}
  };
  // 全场随机事件（视频彩蛋）；无论发不发生，抽数顺序固定
  const a1 = gRng(), a2 = gRng(), b1 = gRng(), b2 = gRng(), b3 = gRng(), b4 = gRng();
  race.ev.compressT = a1 < K.compressP ? 12 + a2 * 33 : null;
  race.ev.grayT = b1 < K.grayP ? 8 + b2 * 32 : null;
  race.ev.grayVictim = Math.floor(b3 * 9);
  race.ev.grayAs = (race.ev.grayVictim + 1 + Math.floor(b4 * 8)) % 9;
  for (let i = 0; i < 9; i++) {
    const def = RUNNERS[i];
    const rng = mkRng(seedStr, 'r' + i);
    const R = {
      i, def, rng, d: 0, s: sOf(i, 0), v: 0, dir: 1, pose: 6, lift: 0, lat: 0,
      act: null, fx: [], finished: false, finishT: null, gone: false, lost: false, goneT: null,
      inCar: false, carPending: false, carM: 1, riceFound: false, slowOn: false, pushback: 0,
      flyUntil: 0, spinUntil: 0, burstAccelUntil: 0, used: [], plan: {},
      react: K.react[0] + rng() * (K.react[1] - K.react[0])
    };
    for (const sk of def.skills) {
      const will = rng() < pOf(sk.id);
      const u = rng();
      R.plan[sk.id] = { will, u: sk.win ? sk.win[0] + (sk.win[1] - sk.win[0]) * u : 0, done: false };
    }
    race.runners.push(R);
  }
  return race;
}

function tryTriggers(race, R) {
  if (R.carPending) return;
  const skills = R.def.skills;
  const u = R.d / TRACK.L;
  for (let k = 0; k < skills.length; k++) {
    const sk = skills[k];
    const pl = R.plan[sk.id];
    if (!pl.will || pl.done) continue;
    let ok = false;
    switch (sk.trig) {
      case 'start': ok = race.t >= 0.3; break;
      case 'u': ok = u >= pl.u; break;
      case 'bend': ok = R.d >= (TRACK.A - stagOf(R.i)) + pl.u * Math.PI * rLane(R.i); break;   // pl.u = 弯道里的随机位置（半圆的 12%~85%）   // 在她自己那条道上、真正进了弯道约 20° 才倒（画面上看得见）
      case 'exit': ok = R.s >= TRACK.sBendEnd + pl.u; break;
      default: ok = false;
    }
    if (!ok) continue;
    if (sk.trig !== 'start' && R.act) continue;      // 正忙，等下一步
    pl.done = true;
    F[sk.id](race, R, null);
    if (R.act) return;
  }
}

function updateRunner(race, R) {
  const dt = race.dt, t = race.t, v0 = TRACK.v0;
  if (R.gone) { R.pose = 8; return; }
  if (R.inCar) { R.pose = 7; return; }                          // 位置由 updateCar 同步
  if (R.finished) {                                             // 冲线后滑行
    R.v = Math.max(0, R.v - v0 * 1.6 * dt);
    R.d += R.v * dt; R.s = sOf(R.i, R.d);
    R.pose = R.v > 0.2 * v0 ? 0 : 6; R.dir = 1;
    R.lift += (0 - R.lift) * Math.min(1, 6 * dt);
    R.lat *= 0.9;
    return;
  }
  if (t < R.react) { R.pose = 6; return; }                      // 起跑反应
  tryTriggers(race, R);

  let m = 1, dir = 1, aK = 1, pose = 0, liftT = 0;
  const a = R.act;
  if (a) {
    switch (a.id) {
      case 'rest':
        a.t += dt; m = 0; pose = 1;
        if (a.t >= a.dur) {
          R.act = null; m = 1; pose = 0;
          setFx(R, 'burst', K.burstM0, 1, K.burstDur, t);
          R.burstAccelUntil = t + K.burstAccelUntil;
          addInst(race, { type: 'burst', i: R.i, t0: t, t1: t + 2.8 });
          pushEvent(race, R, 'detail', `${nm(R)} 睡饱了，起身猛冲！`);
        }
        break;
      case 'search':
        a.t += dt;
        if (a.ph === 'back') {
          dir = -1; m = K.riceBackM;
          if (R.d <= a.dTarget) { a.ph = 'look'; a.t = 0; a.inst.tLook = t; }
        } else if (a.ph === 'look') {
          dir = -1; m = 0; pose = 9;
          if (a.t >= K.riceLook) {
            if (R.rng() < K.riceFind) {
              R.riceFound = true; a.inst.found = true; a.inst.t1 = t + 0.8;
              R.act = null; dir = 1; pose = 0;
              setFx(R, 'eat', K.eatM0, 1, K.eatDur, t);
              addInst(race, { type: 'eat', i: R.i, t0: t, t1: t + 3 });
              bubble(race, R, '找到啦！', 1.6);
              pushEvent(race, R, 'detail', `${nm(R)} 找到了白米饭！吃饱了，精神百倍！（中转站上班 开始营业）`);
            } else {
              a.ph = 'lost'; a.t = 0; a.inst.found = false; R.lost = true;
              bubble(race, R, '？？？', 1.6);
              pushEvent(race, R, 'detail', `${nm(R)} 没找到……白米饭滚走了，她追着饭一去不复返！`);
            }
          }
        } else {   // lost
          dir = -1; m = K.riceLostM;
          if (a.t >= K.riceLostDur) {
            R.gone = true; R.goneT = t; a.inst.t1 = t; R.act = null;
            pushEvent(race, R, 'detail', `${nm(R)} 退赛了。`);
          }
        }
        break;
      case 'oops':
        a.t += dt;
        if (a.ph === 'wrong') {
          dir = -1; m = 1;
          if (a.t >= a.dur) { a.ph = 'blink'; a.t = 0; bubble(race, R, '诶？？', 1.2); pushEvent(race, R, 'detail', `${nm(R)} 发现跑反了……`); }
        } else {
          m = 0; pose = 6;
          if (a.t >= K.oopsBlink) { R.act = null; m = 1; pose = 0; }
        }
        break;
      case 'egg':
        a.t += dt; m = 0; pose = 6;
        if (a.t >= K.eggStop) { R.act = null; m = 1; pose = 0; }
        break;
      case 'lie':
        m = 0; pose = 2;
        break;
      case 'charge':
        a.t += dt; m = K.swordChargeM; pose = 4;
        if (a.t >= K.swordCharge) {
          R.act = null;
          setFx(R, 'dash', K.swordDashM, K.swordDashM, K.swordDashDur, t);
          R.spinUntil = t + K.swordDashDur;
          pushEvent(race, R, 'detail', `${nm(R)} 变成陀螺，旋转着冲了出去！`);
        }
        break;
      case 'float':
        a.t += dt; pose = 3; liftT = 1;
        if (a.ph === 'lift') {
          m = 1 + (K.ballM - 1) * Math.min(1, a.t / 0.8);
          if (a.t >= 0.8) { a.ph = 'fly'; a.t = 0; }
        } else if (a.ph === 'fly') {
          m = K.ballM;
          if (a.blown) {
            if (a.t >= a.dur * 0.7) {
              a.ph = 'blown'; a.t = 0; a.inst.blownAt = t;
              bubble(race, R, '哇——风！', 1.6);
              pushEvent(race, R, 'detail', `${nm(R)} 被风吹跑了，偏离了方向！`);
            }
          } else {
            if (a.water && !a.waterDone && a.t >= a.dur * 0.45) { a.waterDone = true; doWater(race, R); }
            if (a.t >= a.dur) { a.ph = 'down'; a.t = 0; }
          }
        } else if (a.ph === 'blown') {
          m = K.blownM;
          R.lat = a.sign * K.blownLat * Math.sin(Math.min(1, a.t / K.blownDur) * Math.PI / 2);
          if (a.t >= K.blownDur) { a.ph = 'return'; a.t = 0; }
        } else if (a.ph === 'return') {
          const x = Math.min(1, a.t / 1.2);
          m = 1;
          R.lat = a.sign * K.blownLat * (1 - x * x * (3 - 2 * x));
          liftT = 1 - x;
          if (a.t >= 1.2) { R.lat = 0; closeInst(R, t); R.act = null; pose = 0; liftT = 0; }
        } else {   // down
          m = 1.1; liftT = 1 - Math.min(1, a.t / 0.6);
          if (a.t >= 0.6) { closeInst(R, t); R.act = null; pose = 0; liftT = 0; m = 1; }
        }
        break;
      case 'drive':
        m = R.carM; aK = 3; pose = 0;
        break;
    }
  }
  if (pose === 0) {
    if (R.spinUntil > t) pose = 4;
    else if (R.flyUntil > t) { pose = 5; liftT = 1; }
  }
  const f = fxMult(R, t);
  let vt = TRACK.v0 * m * f;
  if (R.slowOn) vt *= slowF(t);
  if (dir !== R.dir) { R.v *= 0.35; R.dir = dir; }
  const acc = v0 * K.accel * aK * (R.burstAccelUntil > t ? K.burstAccelK : 1);
  if (R.v < vt) R.v = Math.min(vt, R.v + acc * dt);
  else R.v = Math.max(vt, R.v - v0 * K.brake * dt);

  const dPrev = R.d;
  R.d += dir * R.v * dt;
  if (R.pushback > 0) { const st = Math.min(R.pushback, 25 * dt); R.pushback -= st; R.d -= st; }
  R.s = sOf(R.i, R.d);
  R.pose = pose;
  R.lift += (liftT - R.lift) * Math.min(1, 8 * dt);

  if (R.d >= TRACK.L) {                                         // 冲线
    const fr = (TRACK.L - dPrev) / Math.max(1e-9, R.d - dPrev);
    R.finished = true; R.finishT = (t - dt) + Math.min(1, Math.max(0, fr)) * dt;
    closeInst(R, t); R.act = null; R.fx.length = 0;
    race.finishSeq.push(R.i);
    pushEvent(race, R, 'finish', `${nm(R)} 冲过终点线！`);
  }
}

function updateCar(race) {
  const car = race.car;
  if (!car) return;
  const t = race.t, Fa = race.runners[car.driver];
  while (car.pending.length && car.pending[0].at <= t) {          // 上车
    const p = car.pending.shift(), O = race.runners[p.i];
    if (!eligibleTarget(O) || Fa.finished) { O.carPending = false; continue; }
    O.carPending = false; O.inCar = true; O.act = { id: 'incar' };
    O.fx.length = 0; O.lat = 0; O.lift = 0;
    car.riders.push(p.i);
    pushEvent(race, O, 'detail', `${nm(O)} 上了度假车！`);
  }
  for (const i of car.riders) {                                   // 乘客跟着司机
    const O = race.runners[i];
    O.d = Fa.d; O.v = Fa.v; O.s = Fa.s; O.dir = 1; O.pose = 7;
    if (Fa.finished && !O.finished) {
      O.finished = true; O.finishT = Fa.finishT;
      race.finishSeq.push(O.i);
    }
  }
  if (Fa.finished) {
    for (const p of car.pending) race.runners[p.i].carPending = false;
    car.pending.length = 0;
    if (car.inst.t1 > 1e8) car.inst.t1 = t + 1.5;
    return;
  }
  // 车速：基础 + 每个乘客加成；再加「保证司机先到」的追赶（够得到的话）
  let m = Math.min(K.vanMax, K.vanBase + K.vanPerRider * car.riders.length);
  let Tmin = Infinity;
  for (const O of race.runners) {
    if (O === Fa || O.finished || O.gone || O.inCar) continue;
    if (O.act && O.act.id === 'lie') continue;
    const T = (TRACK.L - O.d) / Math.max(O.v, 0.4 * TRACK.v0);
    if (T < Tmin) Tmin = T;
  }
  if (Tmin < Infinity) {
    const avail = Tmin - K.vanLead;
    const need = avail > 0.3 ? (TRACK.L - Fa.d) / (avail * TRACK.v0) : K.vanAssistMax;
    m = Math.max(m, Math.min(K.vanAssistMax, need * 1.03));
  }
  Fa.carM = m;
}

function record(race) {
  const fr = race.frames;
  for (const R of race.runners) fr.push(R.d, R.s, R.v, R.pose, R.dir, R.lift, R.lat);
}

function stepRace(race) {
  race.t += race.dt; race.k++;
  const t = race.t, ev = race.ev;
  if (ev.compressT !== null && t >= ev.compressT) {
    ev.compressT = null;
    for (const R of race.runners) if (!R.finished && !R.gone && !R.inCar) R.pushback += K.compressBack;
    addInst(race, { type: 'compress', t0: t, t1: t + 2.2 });
    pushEvent(race, null, 'event', `【上下文压缩】全场突然闪了一下，所有麻薯往后退了 ${K.compressBack} 米！`);
  }
  if (ev.grayT !== null && t >= ev.grayT) {
    ev.grayT = null;
    const V = race.runners[ev.grayVictim];
    if (!V.gone && !V.finished) {
      addInst(race, { type: 'gray', i: V.i, as: ev.grayAs, t0: t, t1: t + K.grayDur });
      pushEvent(race, null, 'event', `【被灰到了】${nm(V)} 被灰到了，变成了 ${nm(race.runners[ev.grayAs])} 的样子跑了 3 秒！`);
    }
  }
  for (const R of race.runners) updateRunner(race, R);
  updateCar(race);
  let pending = 0;
  for (const R of race.runners) if (!R.finished && !R.gone && !(R.act && R.act.id === 'lie')) pending++;
  if (pending === 0 && race.doneAt === null) race.doneAt = t;
  if ((race.doneAt !== null && t >= race.doneAt + K.tailAfter) || t >= K.tMax) race.over = true;
  if (race.frames) record(race);
}

/* ================= 结算：超级替身 > 度假车 > 正常冲线 ================= */
function finalize(race) {
  const R = race.runners, placed = new Set(), order = [];
  const put = i => { if (!placed.has(i)) { placed.add(i); order.push(i); } };
  let rule = 'normal';
  if (race.standin) { put(race.standin.by); rule = 'standin'; }
  if (race.car && R[race.car.driver].finished) {
    put(race.car.driver);
    race.car.riders.forEach(put);
    if (rule === 'normal') rule = 'van';
  }
  R.filter(r => r.finished).sort((a, b) => a.finishT - b.finishT).forEach(r => put(r.i));
  R.filter(r => !r.finished).sort((a, b) => b.d - a.d).forEach(r => put(r.i));
  race.order = order;
  race.rule = rule;
  race.result = order.map((i, k) => {
    const r = R[i];
    let status = 'finish';
    if (!r.finished) status = r.gone ? 'gone' : (r.act && r.act.id === 'lie' ? 'lie' : 'dnf');
    return { i, rank: k + 1, status, time: r.finishT, d: r.d, used: r.used.slice() };
  });
  // 规则事件（给字幕 / 导出用）
  const firstT = Math.min.apply(null, R.filter(r => r.finished).map(r => r.finishT).concat([Infinity]));
  race.firstFinishT = isFinite(firstT) ? firstT : null;
  if (race.firstFinishT !== null) {
    if (race.standin) {
      race.events.push({ t: race.firstFinishT + 0.2, i: race.standin.by, kind: 'rule', banner: `✨ 超级替身！冠军是 ${R[race.standin.by].def.name}`, text: `【超级替身】生效！本场冠军是 ${nm(R[race.standin.by])}！` });
    }
    if (race.car && R[race.car.driver].finished) {
      const names = race.car.riders.map(i => R[i].def.name);
      race.events.push({ t: R[race.car.driver].finishT + 0.2, i: race.car.driver, kind: 'rule', banner: `🚌 度假车到站！司机 ${R[race.car.driver].def.name} 第一`, text: `【巨大度假车】到站：司机 ${R[race.car.driver].def.name} 第一${names.length ? '，乘客 ' + names.join('、') + ' 依次排在后面' : ''}！` });
    }
  }
  race.events.sort((a, b) => a.t - b.t);
  return race;
}

function runRace(seed, opts) {
  const race = createRace(seed, opts);
  if (race.frames) record(race);
  while (!race.over) stepRace(race);
  return finalize(race);
}

/* ================= 批量模拟 / 赔率 ================= */
function newStats() {
  const st = { n: 0, runners: [] };
  for (let i = 0; i < 9; i++) {
    const trig = {};
    RUNNERS[i].skills.forEach(sk => { trig[sk.id] = { n: 0, wins: 0 }; });
    st.runners.push({ wins: 0, top3: 0, rankSum: 0, timeSum: 0, timeN: 0, notFinish: 0, trig });
  }
  st.rules = { normal: 0, standin: 0, van: 0 };
  st.tSum = 0;
  return st;
}
function accumulate(st, race) {
  st.n++;
  st.rules[race.rule]++;
  st.tSum += race.doneAt || 0;
  for (const res of race.result) {
    const s = st.runners[res.i];
    if (res.rank === 1) s.wins++;
    if (res.rank <= 3) s.top3++;
    s.rankSum += res.rank;
    if (res.status === 'finish') { s.timeSum += res.time; s.timeN++; } else s.notFinish++;
    let copied = false;
    for (const u of res.used) {
      if (u.copied) { copied = true; continue; }
      const tr = s.trig[u.id];
      if (tr) { tr.n++; if (res.rank === 1) tr.wins++; }
    }
    if (copied && s.trig.relay) { s.trig.relay.n++; if (res.rank === 1) s.trig.relay.wins++; }
  }
}
function summarize(st) {
  return st.runners.map((s, i) => ({
    i, winRate: s.wins / st.n, top3: s.top3 / st.n, avgRank: s.rankSum / st.n,
    avgTime: s.timeN ? s.timeSum / s.timeN : null, notFinish: s.notFinish / st.n,
    trig: Object.keys(s.trig).reduce((o, id) => { const x = s.trig[id]; o[id] = { rate: x.n / st.n, winGiven: x.n ? x.wins / x.n : null }; return o; }, {})
  }));
}
function oddsOf(winRate) {
  if (!(winRate > 0)) return 99.9;
  return Math.min(99.9, Math.max(1.1, Math.round(0.8 / winRate * 10) / 10));
}
function simulateMany(n, baseSeed, onProgress) {
  const st = newStats();
  for (let k = 0; k < n; k++) {
    accumulate(st, runRace(baseSeed + '#sim' + k, null));
    if (onProgress && (k + 1) % 500 === 0) onProgress(k + 1, n);
  }
  return st;
}

function tableMarkdown(st, n, seedLabel, secs) {
  const sum = summarize(st), pct = x => (x * 100).toFixed(1) + '%', L = [];
  L.push(`# 赛麻薯 · 模拟胜率表（${n} 场，种子前缀 \`${seedLabel}\`，引擎 ${Engine.version}）`, '');
  L.push(`> 用时 ${secs} 秒；每场平均 ${(st.tSum / n).toFixed(1)} 秒结束（最后一个有结果的人）。结算规则触发：超级替身 ${pct(st.rules.standin / n)}、度假车 ${pct(st.rules.van / n)}、正常冲线 ${pct(st.rules.normal / n)}。`);
  L.push('> 赔率 = 0.8 ÷ 胜率（最低 1.1，最高 99.9）。「平均用时」只统计完赛的场次。', '');
  L.push('| 号 | 麻薯 | 模拟胜率 | 赔率 | 前三率 | 平均名次 | 平均用时(秒) | 未完赛率 |', '|---|---|---|---|---|---|---|---|');
  for (const s of sum) {
    const r = RUNNERS[s.i];
    L.push(`| ${r.no} | ${r.name} | ${pct(s.winRate)} | ${oddsOf(s.winRate).toFixed(1)} | ${pct(s.top3)} | ${s.avgRank.toFixed(2)} | ${s.avgTime ? s.avgTime.toFixed(1) : '—'} | ${pct(s.notFinish)} |`);
  }
  L.push('', '## 技能发动率 / 发动后拿冠军的概率', '');
  L.push('| 号 | 麻薯 | 技能 | 档位 | 设定概率 | 实测发动率 | 发动后冠军率 |', '|---|---|---|---|---|---|---|');
  for (const s of sum) {
    const r = RUNNERS[s.i];
    for (const sk of r.skills) {
      const tr = s.trig[sk.id];
      L.push(`| ${r.no} | ${r.name} | ${sk.name} | ${sk.label} | ${pct(K.p[sk.id])}${sk.trig === 'cond' ? '（条件内）' : ''} | ${pct(tr.rate)} | ${tr.winGiven === null ? '—' : pct(tr.winGiven)} |`);
    }
  }
  L.push('');
  return L.join('\n');
}

function oddsSeed(seed) { return String(seed) + '#odds'; }

const Engine = {
  version: 'v1-sonnet', DT, T0, TRACK, K, P: null, RUNNERS, SKD, mkRng, sOf, stagOf, rLane, phaseOfS,
  createRace, stepRace, finalize, runRace, newStats, accumulate, summarize, oddsOf, simulateMany, oddsSeed, tableMarkdown
};
if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
else root.Engine = Engine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
