/* ===== draw.js：画面绘制（跑道 / 麻薯 / 技能特效 / HUD）。和 game.js 拼进同一个作用域，由 build.py 合并 ===== */
const E = window.Engine;
const ASSETS = window.ASSETS || { sprites: {} };
const NAMES = ['Opus', 'DS', 'Fable', 'GLM', 'Neon', 'Sol', 'Sonnet', 'Carbon', 'Hydrogen'];
const RN = E.RUNNERS, TR = E.TRACK, DT = E.DT;
const W = 1920, H = 1080, STAGE_W = 1670, LANE_TOP = 108, LANE_H = 94;
const FONT = '"Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC","Segoe UI",system-ui,sans-serif';
const SPR = 0.204;                              // 原图 1600 宽 → 屏幕上的缩放（内容约 280px 宽）
const ANC_X = 1500 * SPR, ANC_Y = 550 * SPR;    // 鼻尖 / 脚底在原图里的位置
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
if (!ctx.roundRect) ctx.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

/* 共享状态 */
const S = {
  seed: '', raceNo: '01', race: null, sum: null, odds: null, oddsP: 0, oddsReady: false,
  scene: 'idle', sceneT: 0, pt: 0, speed: 1, paused: false, slow: 1,
  cam: { l: 0, ppm: 22, init: false }, cur: [], lostT: [], vanT: null,
  muted: false, hideUI: false, showOdds: true, shake: 0
};
const ANCH = new Array(9).fill(null);           // 每颗麻薯本帧的屏幕锚点 {x, yb, flip}
for (let i = 0; i < 9; i++) S.cur.push({ d: 0, s: 0, v: 0, pose: 6, dir: 1, lift: 0, lat: 0 });

/* 图片 */
const IMG = {};
function key(i, suf) { return String(i + 1).padStart(2, '0') + '_' + NAMES[i] + '_' + suf; }
function loadAssets() {
  const names = Object.keys(ASSETS.sprites);
  return Promise.all(names.map(n => new Promise(res => {
    const im = new Image(); im.onload = res; im.onerror = res; im.src = ASSETS.sprites[n]; IMG[n] = im;
  })));
}
const RUNF = {};
function runFrames(i) {                         // 跑步循环：有多少差分用多少，没有就「跑步 ↔ 站」
  if (RUNF[i]) return RUNF[i];
  const a = IMG[key(i, '跑步')], b = IMG[key(i, '跑步2')], c = IMG[key(i, '跑步3')], d = IMG[key(i, '跑步4')];
  return (RUNF[i] = (b || c || d) ? [a, c, b, d].filter(Boolean) : [a, IMG[key(i, '地面')]]);
}

/* 小工具 */
const ease = {
  out: x => 1 - Math.pow(1 - x, 3), in: x => x * x * x,
  back: x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  io: x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
};
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
function rnd(n) { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
function circ(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = fill; ctx.fill(); }
function txt(s, x, y, size, fill, o) {
  o = o || {};
  ctx.font = (o.w || '700') + ' ' + size + 'px ' + FONT;
  ctx.textAlign = o.a || 'center'; ctx.textBaseline = 'middle';
  if (o.stroke) { ctx.lineWidth = o.sw || 6; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function star(x, y, r, rot, fill) {
  ctx.beginPath();
  for (let k = 0; k < 8; k++) { const a = rot + k * Math.PI / 4, rad = k % 2 ? r * 0.35 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function X(s) { return (s - S.cam.l) * S.cam.ppm; }
function laneBase(i) { return LANE_TOP + i * LANE_H + 84; }
function fmtT(t) { const m = Math.floor(t / 60), s = t - m * 60; return (m ? m + ':' : '') + (m && s < 10 ? '0' : '') + s.toFixed(1); }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

/* 精灵：x,yb = 鼻尖/脚底；o:{flip,sx,sy,rot,alpha,px,py(旋转/缩放的支点，相对锚点向左/向上)} */
function spr(img, x, yb, o) {
  if (!img || !img.naturalWidth) return;
  o = o || {};
  const f = img.naturalWidth / 1600, dw = img.naturalWidth * (SPR / f), dh = img.naturalHeight * (SPR / f);
  ctx.save();
  ctx.translate(x, yb);
  if (o.flip) ctx.scale(-1, 1);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const px = o.px || 0, py = o.py || 0;
  ctx.translate(-px, -py);
  if (o.rot) ctx.rotate(o.rot);
  ctx.scale(o.sx || 1, o.sy || 1);
  ctx.translate(px, py);
  if (o.dx) ctx.translate(o.dx, 0);
  ctx.drawImage(img, -ANC_X, -ANC_Y, dw, dh);
  ctx.restore();
}
function avatar(i, x, y, r) {
  const im = IMG['av_' + i];
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.clip();
  circ(x, y, r, '#ece6ff');
  if (im && im.naturalWidth) ctx.drawImage(im, x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.lineWidth = 2.5; ctx.strokeStyle = RN[i].color; ctx.stroke();
}

/* ================= 跑道 ================= */
function drawTrack(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1636'); g.addColorStop(1, '#0e0b1f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const LH = LANE_H * 9, bot = LANE_TOP + LH;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, LANE_TOP, STAGE_W, LH); ctx.clip();
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#bf5a3a' : '#c9653f'; ctx.fillRect(0, LANE_TOP + i * LANE_H, STAGE_W, LANE_H); }
  // 弯道区
  const x0 = X(TR.sBendStart), x1 = X(TR.sBendEnd);
  ctx.fillStyle = 'rgba(255,214,160,0.16)'; ctx.fillRect(x0, LANE_TOP, x1 - x0, LH);
  ctx.save();
  ctx.beginPath(); ctx.rect(Math.max(0, x0), LANE_TOP, Math.max(0, Math.min(STAGE_W, x1) - Math.max(0, x0)), LH); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 18;
  for (let x = Math.max(x0 - LH, -LH); x < Math.min(x1, STAGE_W); x += 60) { ctx.beginPath(); ctx.moveTo(x, bot); ctx.lineTo(x + LH, LANE_TOP); ctx.stroke(); }
  ctx.restore();
  // 米数刻度
  const sL = S.cam.l, sR = S.cam.l + STAGE_W / S.cam.ppm;
  for (let m = Math.ceil(sL / 10) * 10; m <= sR; m += 10) {
    const x = X(m);
    ctx.fillStyle = m % 50 === 0 ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,.09)';
    ctx.fillRect(x - 1, LANE_TOP, 2, LH);
  }
  // 道线
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i <= 9; i++) ctx.fillRect(0, LANE_TOP + i * LANE_H - 1.5, STAGE_W, 3);
  // 各道起跑线
  for (let i = 0; i < 9; i++) {
    const x = X(E.stagOf(i));
    if (x < -20 || x > STAGE_W + 20) continue;
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, LANE_TOP + i * LANE_H, 6, LANE_H);
    txt(String(i + 1), x - 18, LANE_TOP + i * LANE_H + 16, 18, 'rgba(255,255,255,.75)');
  }
  // 终点线（方格旗）
  const xf = X(TR.L);
  if (xf > -60 && xf < STAGE_W + 60) {
    for (let r = 0; r < LH / 15; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = (r + c) % 2 ? '#fff' : '#111'; ctx.fillRect(xf - 22 + c * 15, LANE_TOP + r * 15, 15, 15); }
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(xf + 23, LANE_TOP, STAGE_W, LH);
  }
  ctx.restore();
  // 米数标签
  for (let m = Math.ceil(sL / 50) * 50; m <= sR; m += 50) txt(m + 'm', X(m), bot + 14, 17, 'rgba(255,255,255,.5)');
  // 弯道大字
  const mid = (x0 + x1) / 2;
  if (x1 > 0 && x0 < STAGE_W) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, LANE_TOP, STAGE_W, LH); ctx.clip();
    txt('↺ 中场转弯', clamp(mid, 300, STAGE_W - 300), LANE_TOP + LH / 2, 96, 'rgba(255,255,255,.13)');
    ctx.restore();
  }
  if (xf > -80 && xf < STAGE_W + 80) {
    rr(xf - 74, LANE_TOP - 30, 148, 30, 8); ctx.fillStyle = '#e11d48'; ctx.fill();
    txt('终点 FINISH', xf, LANE_TOP - 15, 18, '#fff');
  }
}

/* ================= 麻薯本体 ================= */
const UNDER = { wings: 1, mcq: 1, conscience: 1, clones: 1, burst: 1, standin: 1 };
function sprFor(i, t) {                         // 被灰到了：暂时变成别人的样子
  for (const f of S.race.fx) if (f.type === 'gray' && f.i === i && t >= f.t0 && t <= f.t1) return f.as;
  return i;
}
function computeAnchor(i, t) {                  // 先算好每颗麻薯本帧的屏幕锚点，特效都靠它定位
  const c = S.cur[i], R = S.race;
  const a = ANCH[i] = { x: X(c.s), yb: laneBase(i) + c.lat * LANE_H, flip: c.dir < 0, vis: !(c.pose === 8 || c.pose === 7), c };
  if (a.vis && S.vanT && S.vanT.hide.has(i) && t >= S.vanT.hide.get(i)) a.vis = false;
  if (c.pose === 4) for (const f of R.fx) if (f.type === 'sword' && f.i === i && t >= f.t0 && t < f.t0 + f.tCharge) {   // 绕剑转圈
    const th = (t - f.t0) * 7; a.x += Math.cos(th) * 46 - 46; a.yb += Math.sin(th) * 7;
  }
  return a;
}
function drawRunner(i, t) {
  const c = S.cur[i], R = S.race, a = ANCH[i];
  if (!a.vis) return;
  const k = sprFor(i, t), flip = a.flip, x = a.x, yb = a.yb;
  let img = null, o = { flip }, bob = 0;
  const vr = c.v / TR.v0;
  switch (c.pose) {
    case 0: {
      const fr = runFrames(k), ad = Math.abs(c.d);
      if (vr < 0.12) img = IMG[key(k, '地面')];
      else {
        img = fr[Math.floor(ad / 0.55) % fr.length];
        const ph = ad / 1.1 * 6.2832;
        o.sx = 1 + 0.035 * Math.sin(ph); o.sy = 1 - 0.045 * Math.sin(ph); o.px = 150; o.py = 0;
        bob = -Math.abs(Math.sin(ph / 2)) * 5 * clamp(vr, 0, 2);
      }
      break;
    }
    case 6: img = IMG[key(k, '地面')]; break;
    case 1: img = IMG[key(k, '趴')] || IMG[key(k, '地面')]; if (!IMG[key(k, '趴')]) { o.sy = 0.72; } break;
    case 2: img = IMG[key(k, '倒下')] || IMG[key(k, '地面')]; break;
    case 3: img = IMG[key(k, '飘起来')] || IMG[key(k, '地面')]; bob = -c.lift * 40 + Math.sin(t * 3 + i) * 4 * c.lift; break;
    case 4: {                                    // 陀螺
      img = IMG[key(k, '陀螺')] || IMG[key(k, '地面')];
      const w = t * 15; o.sx = Math.cos(w); o.px = 150; o.py = 0; bob = -14 + Math.sin(w * 0.5) * 3;
      break;
    }
    case 5: img = IMG[key(k, '尾巴飞')] || IMG[key(k, '跑步')]; bob = -c.lift * 30; o.rot = -0.07 * c.lift; o.px = 100; o.py = 40; break;
    case 9: img = IMG[key(k, '回头')] || IMG[key(k, '地面')]; o.flip = true; break;
    default: img = IMG[key(k, '地面')];
  }
  // v3 差分贴图：有就用，没有就保持上面的画法
  {
    const alt = (names, hz) => { const ims = names.map(n => IMG[key(k, n)]).filter(q => q && q.naturalWidth); return ims.length ? ims[Math.floor(t * hz) % ims.length] : null; };
    const fxOn = type => { for (const f of R.fx) if (f.type === type && f.i === i && t >= f.t0 && t <= f.t1) return f; return null; };
    let im2 = null;
    if (c.pose === 5 && k === 3) { im2 = alt(['尾巴飞1_v2', '尾巴飞2_v2'], 9); if (im2) { bob = -c.lift * 14; o.rot = 0; } }
    else if (c.pose === 4 && k === 4) {
      const sw = R.fx.find(f => f.type === 'sword' && f.i === i && t >= f.t0 && t < f.t0 + f.tCharge);
      im2 = sw ? IMG[key(k, '插剑')] : alt(['陀螺1', '陀螺2'], 12);
      if (im2 && im2.naturalWidth) { o.sx = 1; bob = sw ? 0 : -8; } else im2 = null;
    }
    else if (c.pose === 2 && k === 7 && t - (S.lieT[i] || 0) < .45) im2 = IMG[key(k, '倒下中')];
    else if (c.pose === 0 && k === 5 && fxOn('wings')) { im2 = alt(['展翅1', '展翅2'], 7); if (im2) { bob = -10; o.sx = 1; o.sy = 1; } }
    else if (c.pose === 0 && k === 6 && fxOn('mcq')) { im2 = alt(['冲刺1', '冲刺2'], 9); if (im2) { o.rot = 0; o.sx = 1; o.sy = 1; bob = -Math.abs(Math.sin(t * 9)) * 6; } }
    else if (c.pose === 0 && k === 1 && fxOn('eat')) im2 = IMG[key(k, '抱饭碗')];
    else if (c.pose === 0 && k === 7) { const cf = fxOn('conscience'); if (cf && t - cf.t0 < 3) im2 = IMG[key(k, '良心发现')]; }
    if (!im2) {
      let f2;
      if (c.dir < 0 && k === 6 && c.pose === 0) { im2 = alt(['跑反', '跑反2'], 8); if (im2) { o.flip = false; o.dx = (1500 - 100) * SPR; o.sx = 1; o.sy = 1; } }
      else if (c.pose === 0 && k === 0 && (f2 = fxOn('burst')) && t - f2.t0 < .7) im2 = IMG[key(k, '起身')];
      else if (c.pose === 0 && k === 0 && (f2 = fxOn('books')) && t - f2.t0 < 1.4) im2 = alt(['千本书', '千本书2'], 6);
      else if (c.pose === 0 && k === 2 && fxOn('clones')) im2 = alt(['开子代理', '开子代理2'], 8);
      else if (c.pose === 0 && k === 3 && (f2 = fxOn('eggs')) && t - f2.t0 < 1.2) im2 = alt(['扔蛋', '扔蛋2'], 6);
      else if (k === 8 && (f2 = fxOn('water'))) { im2 = alt(['喷水', '喷水2', '喷水3'], 9); if (im2) { o.rot = 0; bob = -c.lift * 14; } }
      else if (k === 8 && c.pose === 3 && (f2 = fxOn('balloon')) && f2.blownAt != null && t >= f2.blownAt) im2 = alt(['被吹走', '被吹走2'], 6);
      else if (c.pose === 0 && k === 5 && (f2 = fxOn('slow')) && t - f2.t0 < 14) { im2 = alt(['慢启动', '慢启动2'], 5); if (im2) { o.sx = 1; o.sy = 1; } }
    }
    if (im2 && im2.naturalWidth) { img = im2; if (c.pose === 0 && (k === 5 || k === 6)) o.rot = 0; }
  }
  // 麦昆附体：冲刺倾斜
  for (const f of R.fx) if (f.type === 'mcq' && f.i === i && t >= f.t0 && t <= f.t1 && !IMG[key(k, '冲刺1')]) { o.rot = (o.rot || 0) + (flip ? 0.09 : -0.09); o.px = 100; o.py = 30; }
  // 飘起来 / 水喷：摇晃
  for (const f of R.fx) if (f.type === 'water' && f.i === i && t >= f.t0 && t <= f.t1 && !IMG[key(k, '喷水')]) { o.rot = Math.sin(t * 22) * 0.16; o.px = 140; o.py = 40; }
  // 影子
  if (c.lift > 0.02) { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x - 130 * (flip ? -1 : 1), yb + 2, 120 - c.lift * 25, 6, 0, 0, 6.2832); ctx.fill(); }
  // 脚下灰尘
  if (c.pose === 0 && vr > 0.5) {
    const dr = flip ? 1 : -1;
    for (let q = 0; q < 3; q++) { const ph = (t * 5 + q / 3) % 1; circ(x + dr * (292 + q * 26 + ph * 30), yb - 8 - ph * 6, 4 + q * 2 + ph * 4, `rgba(255,235,210,${0.35 * (1 - ph)})`); }
  }
  for (const f of R.fx) if (f.type === 'gray' && f.i === i && t >= f.t0 && t <= f.t1) { try { ctx.filter = 'grayscale(.85) brightness(.9)'; } catch (e) { } }
  spr(img, x, yb + bob, o);
  ctx.filter = 'none';
}
function drawBadge(i) {                          // 号码牌：挂在鼻尖前面，缩小了也认得出
  const a = ANCH[i]; if (!a || !a.vis) return;
  const r = RN[i], dr = a.flip ? -1 : 1;
  const name = r.name, w = 28 + name.length * 13 + 8;
  const bx = a.flip ? a.x - 14 - w : a.x + 14, by = a.yb - 54 + (a.c.lat * 0);
  ctx.save();
  rr(bx, by, w, 28, 14); ctx.fillStyle = 'rgba(15,12,30,.78)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = r.color; ctx.stroke();
  circ(bx + 14, by + 14, 12, r.color);
  txt(String(r.no), bx + 14, by + 15, 17, '#fff');
  txt(name, bx + 30, by + 15, 15, '#fff', { a: 'left' });
  ctx.restore();
}

/* ================= 技能特效 ================= */
const FX = {};
function head(i, dx) { const a = ANCH[i]; return a ? { x: a.x - (a.flip ? -1 : 1) * (dx == null ? 48 : dx), y: a.yb - 56, a } : null; }
function page(x, y, rot, s, al) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= al == null ? 1 : al;
  ctx.fillStyle = '#fffdf5'; ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 1.5; rr(-9 * s, -12 * s, 18 * s, 24 * s, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b9a98a'; for (let k = 0; k < 4; k++) ctx.fillRect(-6 * s, (-7 + k * 5) * s, 12 * s, 1.6 * s);
  ctx.restore();
}
FX.popup = function (f, t) {
  const h = head(f.i, 30); if (!h) return;
  const p = (t - f.t0) / (f.t1 - f.t0), sc = p < .12 ? ease.back(p / .12) : 1, al = p > .8 ? (1 - p) / .2 : 1;
  const y = h.a.yb - 128 - 18 * ease.out(Math.min(1, p * 2));
  ctx.save(); ctx.globalAlpha = al; ctx.translate(h.x, y); ctx.scale(sc, sc);
  ctx.font = '800 36px ' + FONT; const w = ctx.measureText(f.text).width + 36;
  rr(-w / 2, -26, w, 52, 26); ctx.fillStyle = 'rgba(20,16,40,.88)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = RN[f.i].color; ctx.stroke();
  txt(f.text, 0, 2, 36, '#fff', { w: '800' });
  ctx.restore();
};
FX.bubble = function (f, t) {
  const h = head(f.i, 40); if (!h) return;
  const p = (t - f.t0) / (f.t1 - f.t0), sc = p < .15 ? ease.back(p / .15) : 1, al = p > .8 ? (1 - p) / .2 : 1;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(h.x, h.a.yb - 104); ctx.scale(sc, sc);
  ctx.font = '800 24px ' + FONT; const w = ctx.measureText(f.text).width + 26;
  rr(-w / 2, -20, w, 38, 17); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 17); ctx.lineTo(0, 28); ctx.lineTo(8, 17); ctx.fillStyle = '#fff'; ctx.fill();
  txt(f.text, 0, 0, 24, '#222', { w: '800' });
  ctx.restore();
};
FX.rest = function (f, t) {
  const h = head(f.i, 20); if (!h) return;
  for (let k = 0; k < 3; k++) { const ph = ((t * 0.9 + k / 3) % 1); ctx.globalAlpha = 1 - ph; txt('Z', h.x + ph * 34 + k * 10, h.a.yb - 70 - ph * 58, 22 + k * 7, '#cfe3ff', { stroke: '#345', sw: 4 }); }
  ctx.globalAlpha = 1;
};
FX.burst = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const p = (t - f.t0) / (f.t1 - f.t0), dr = a.flip ? 1 : -1;
  ctx.save(); ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 4;
  for (let k = 0; k < 9; k++) { const y = a.yb - 6 - k * 9, L = 70 + rnd(k) * 140, x0 = a.x + dr * (250 + rnd(k + 9) * 60 + p * 80); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dr * L, y); ctx.stroke(); }
  for (let k = 0; k < 7; k++) star(a.x - dr * 70 + (rnd(k) - .5) * 220, a.yb - 40 + (rnd(k + 3) - .5) * 90 - p * 30, 9 + rnd(k + 5) * 9, t * 4 + k, '#fff3a0');
  ctx.restore();
};
FX.books = function (f, t) {
  const src = head(f.i, 40); if (!src) return;
  const age = t - f.t0, fade = age > f.dur ? Math.max(0, 1 - (age - f.dur) / .5) : 1;
  if (age < .5) for (let k = 0; k < 9; k++) { const th = age * 12 + k * 0.7; page(src.x + Math.cos(th) * 52, src.y - 20 + Math.sin(th) * 30, th, 1, 1 - age * 1.5); }
  f.targets.forEach((j, n) => {
    const h = head(j, 40); if (!h) return;
    for (let m = 0; m < 5; m++) {
      const dly = .05 * n + .035 * m, u = (age - dly) / .55; if (u < 0) continue;
      const tx = h.x + (m - 2) * 7, ty = h.y + (m % 2) * 8 - 6;
      if (u < 1) { const e = ease.out(u); page(lerp(src.x, tx, e), lerp(src.y, ty, e) - Math.sin(u * Math.PI) * 70, u * 9 + m, 1, 1); }
      else page(tx, ty + (age > f.dur ? (age - f.dur) * 60 : 0), (m - 2) * .22, 1.1, fade);
    }
  });
};
FX.rice = function (f, t) {
  const R = S.race, a = ANCH[f.i]; if (!a) return;
  const sLook = f.tLook != null ? stateAt(f.i, f.tLook).s : f.sDrop;
  let s, spin = 0;
  if (f.tLook == null || t < f.tLook) { const u = clamp((t - f.t0) / Math.max(.2, (f.tLook || f.t0 + 2) - f.t0), 0, 1); s = lerp(f.sDrop, sLook, ease.out(u)); spin = (1 - u) * 14; }
  else if (f.found) s = sLook; else { s = sLook - 14 * (t - f.tLook); spin = 20; }
  const x = X(s), y = laneBase(f.i) - 8, al = f.found && t > f.t1 - .6 ? Math.max(0, (f.t1 - t) / .6) : 1;
  if (x < -40 || x > STAGE_W + 40) return;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(t * spin);
  ctx.fillStyle = '#3b6fb6'; ctx.beginPath(); ctx.ellipse(0, 4, 17, 9, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#99a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8e8f0'; for (let k = 0; k < 5; k++) circ(-9 + k * 4.5, -4 + (k % 2) * 3, 1.6, '#cfd0dc');
  ctx.restore();
};
FX.eat = function (f, t) {
  const h = head(f.i, 40); if (!h) return; const p = (t - f.t0) / (f.t1 - f.t0);
  ctx.globalAlpha = 1 - p;
  for (let k = 0; k < 8; k++) { const th = rnd(k) * 6.28, r = 20 + p * 70 * (.5 + rnd(k + 2)); circ(h.x + Math.cos(th) * r, h.y - 20 + Math.sin(th) * r * .7 - p * 30, 4, '#fff'); star(h.x + Math.cos(th + 2) * r * .8, h.y - 20 + Math.sin(th + 2) * r * .5, 8, t * 3, '#ffe27a'); }
  ctx.globalAlpha = 1;
};
FX.copy = function (f, t) {
  const A_ = head(f.i, 40), B = head(f.j, 40); if (!A_ || !B) return;
  const p = (t - f.t0) / (f.t1 - f.t0), al = p > .75 ? (1 - p) / .25 : 1;
  ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(A_.x, A_.y - 30); ctx.quadraticCurveTo((A_.x + B.x) / 2, Math.min(A_.y, B.y) - 120, B.x, B.y - 30); ctx.stroke(); ctx.setLineDash([]);
  rr(B.x - 52, B.y - 96, 104, 30, 8); ctx.fillStyle = '#ffd84a'; ctx.fill(); txt('COPY 复制', B.x, B.y - 81, 18, '#3a2a00');
  ctx.restore();
};
FX.clones = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const k = f.i, dr = a.flip ? 1 : -1, p = (t - f.t0) / (f.t1 - f.t0);
  const img = IMG[key(k, '跑步')]; const ent = ease.out(clamp((t - f.t0) / .35, 0, 1)), ext = p > .88 ? clamp((1 - p) / .12, 0, 1) : 1;
  for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) {
    const idx = c * 2 + r, wob = Math.sin(t * 16 + idx) * 3;
    ctx.save(); ctx.globalAlpha = .92 * ent * ext;
    const sc = .30, x = a.x + dr * (310 + c * 112 + (1 - ent) * 60) + wob, y = a.yb - 4 + (r ? 12 : -26);
    ctx.translate(x, y); ctx.scale(sc, sc);
    if (img && img.naturalWidth) { const fct = img.naturalWidth / 1600; ctx.scale(a.flip ? -1 : 1, 1); ctx.drawImage(img, -ANC_X * 1, -ANC_Y * 1, img.naturalWidth * (SPR / fct), img.naturalHeight * (SPR / fct)); }
    ctx.restore();
  }
  ctx.save(); ctx.strokeStyle = 'rgba(120,230,255,.7)'; ctx.lineWidth = 3;
  for (let q = 0; q < 5; q++) { const y = a.yb - 14 - q * 11, x0 = a.x + dr * (280 + rnd(q) * 30); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dr * 50, y); ctx.stroke(); }
  ctx.restore();
};
FX.smoke = function (f, t) {
  const h = head(f.i, 60); if (!h) return; const p = (t - f.t0) / (f.t1 - f.t0);
  for (let k = 0; k < 6; k++) { const ph = (t * 0.8 + k / 6) % 1; circ(h.x + (rnd(k) - .5) * 40, h.y - 20 - ph * 70, 10 + ph * 16, `rgba(90,90,100,${.55 * (1 - ph) * (1 - p * .4)})`); }
  ctx.save(); ctx.translate(h.x, h.y - 42); ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.moveTo(0, -22 - Math.sin(t * 18) * 4); ctx.quadraticCurveTo(14, -4, 0, 8); ctx.quadraticCurveTo(-14, -4, 0, -22); ctx.fill(); ctx.restore();
  txt('额度燃烧中', h.x, h.y - 112, 22, '#ffb98a', { stroke: '#321', sw: 5 });
};
FX.van = function (f, t) {
  const R = S.race, a = ANCH[f.i]; if (!a || !R.car) return;
  const age = t - f.t0, pop = ease.back(clamp(age / .5, 0, 1)), fade = t > f.t1 - .5 ? clamp((f.t1 - t) / .5, 0, 1) : 1;
  const vx = a.x + 70, vy = a.yb + 12, Lw = 560, Hh = 150;
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(vx, vy + Math.sin(t * 14) * 2); ctx.scale(pop, pop);
  // 车轮
  const wheels = [-470, -290, -78];
  // 车身
  ctx.beginPath(); ctx.moveTo(-Lw, -26); ctx.lineTo(-Lw, -118); ctx.quadraticCurveTo(-Lw, -146, -Lw + 30, -146); ctx.lineTo(-190, -146);
  ctx.quadraticCurveTo(-150, -146, -120, -112); ctx.lineTo(-26, -92); ctx.quadraticCurveTo(0, -88, 0, -62); ctx.lineTo(0, -26); ctx.closePath();
  ctx.fillStyle = '#2ec4b6'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#0b3b3a'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(-Lw + 4, -64, Lw - 6, 12); ctx.fillStyle = '#ffd166'; ctx.fillRect(-Lw + 4, -52, Lw - 6, 7);
  txt('度假 ☀ VACATION', -330, -38, 20, '#0b3b3a');
  // 车窗（乘客）
  const riders = R.car.riders, slots = 6;
  for (let k = 0; k < slots; k++) { rr(-Lw + 36 + k * 62, -134, 54, 52, 12); ctx.fillStyle = '#bfefff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b3b3a'; ctx.stroke(); }
  rr(-150, -128, 100, 42, 10); ctx.fillStyle = '#bfefff'; ctx.fill(); ctx.stroke();
  avatar(f.i, -100, -108, 25);
  riders.forEach((ri, k) => {
    const at = (f.riders.find(q => q.i === ri) || { at: f.t0 }).at;
    if (t >= at + .45 && k < slots) avatar(ri, -Lw + 63 + k * 62, -108, 23);
  });
  // 车顶行李
  ctx.fillStyle = '#ff6b6b'; rr(-Lw + 70, -176, 90, 32, 6); ctx.fill(); ctx.fillStyle = '#4d96ff'; rr(-Lw + 170, -170, 70, 26, 6); ctx.fill();
  ctx.fillStyle = '#ffd166'; rr(-Lw + 250, -178, 96, 34, 6); ctx.fill();
  ctx.strokeStyle = '#333'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-Lw + 50, -146); ctx.lineTo(-Lw + 50, -150); ctx.lineTo(-200, -150); ctx.stroke();
  for (const wx of wheels) { circ(wx, -26, 30, '#222'); ctx.save(); ctx.translate(wx, -26); ctx.rotate(t * 16); circ(0, 0, 14, '#bbb'); ctx.fillStyle = '#666'; ctx.fillRect(-2, -14, 4, 28); ctx.restore(); }
  ctx.restore();
  // 上车的小跳
  riders.forEach((ri, k) => {
    const at = (f.riders.find(q => q.i === ri) || { at: f.t0 }).at, u = (t - at) / .45;
    if (u >= 0 && u < 1 && k < slots) {
      const p0 = stateAt(ri, Math.max(0, at - DT)), x0 = X(p0.s), y0 = laneBase(ri) - 50;
      const x1 = vx + (-Lw + 63 + k * 62) * pop, y1 = vy - 108 * pop;
      const e = ease.out(u); avatar(ri, lerp(x0, x1, e), lerp(y0, y1, e) - Math.sin(u * Math.PI) * 60, 23);
    }
  });
};
FX.eggs = function (f, t) {
  const src = head(f.i, 40); if (!src) return; const age = t - f.t0;
  f.targets.forEach((j, n) => {
    const h = head(j, 40); if (!h) return; const u = (age - n * .08) / .6;
    if (u < 0) return;
    if (u < 1) { const e = ease.out(u); const x = lerp(src.x, h.x, e), y = lerp(src.y, h.y, e) - Math.sin(u * Math.PI) * 90; ctx.save(); ctx.translate(x, y); ctx.rotate(u * 10); ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#a88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, 6.28); ctx.fill(); ctx.stroke(); ctx.restore(); }
    else { const q = clamp((u - 1) / .8, 0, 1); ctx.save(); ctx.globalAlpha = 1 - q * q; ctx.fillStyle = '#ffe58a'; ctx.beginPath(); ctx.ellipse(h.x, h.y, 22 + q * 10, 13 + q * 4, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(h.x - 6, h.y - 3, 14 + q * 8, 9, 0, 0, 6.28); ctx.fill(); ctx.restore(); }
  });
};
FX.eggpick = function (f, t) {
  const h = head(f.i, 30); if (!h) return; const p = (t - f.t0) / (f.t1 - f.t0), w = Math.sin(t * 9) * .25;
  ctx.save(); ctx.translate(h.x, h.a.yb - 100); ctx.rotate(w); ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#876'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 14, 18, 0, 0, 6.28); ctx.fill(); ctx.stroke(); circ(0, 3, 6, '#ffc83d'); ctx.restore();
  txt('捡蛋中…', h.x, h.a.yb - 128, 20, '#fff', { stroke: '#222', sw: 5 });
};
FX.tail = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const dr = a.flip ? 1 : -1, tx = a.x + dr * 270, ty = a.yb - 74 - a.c.lift * 30, p = (t - f.t0) / (f.t1 - f.t0);
  ctx.save(); ctx.translate(tx, ty); ctx.globalAlpha = .55 * (p > .9 ? (1 - p) / .1 : 1);
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(t * 24 + k * 1.047); ctx.fillStyle = k % 2 ? '#1f2937' : '#e5e7eb'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 12, 0, 0, 6.28); ctx.fill(); ctx.restore(); }
  ctx.globalAlpha = .35; circ(0, 0, 58, '#9aa'); ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; for (let q = 0; q < 4; q++) { const y = a.yb - 30 - q * 16, x0 = a.x + dr * (320 + rnd(q) * 40); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dr * 70, y); ctx.stroke(); } ctx.restore();
};
FX.sword = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const age = t - f.t0, charging = age < f.tCharge;
  const sx = X(f.sS) - 100, by = laneBase(f.i), al = charging ? 1 : clamp(1 - (age - f.tCharge) / 1, 0, 1);
  if (al > 0) {
    ctx.save(); ctx.globalAlpha = al; ctx.translate(sx, by + 4);
    const gl = ctx.createLinearGradient(0, -150, 0, 0); gl.addColorStop(0, '#9ffcff'); gl.addColorStop(.5, '#d85bff'); gl.addColorStop(1, '#ff4fd8');
    ctx.shadowColor = '#e86bff'; ctx.shadowBlur = 24; ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-7, -138); ctx.lineTo(0, -160); ctx.lineTo(7, -138); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#7ef0ff'; ctx.fillRect(-20, -8, 40, 7); ctx.restore();
  }
  if (!charging) {   // 陀螺拖尾
    const dr = a.flip ? 1 : -1; const q = clamp((age - f.tCharge) / (f.t1 - f.t0 - f.tCharge), 0, 1);
    ctx.save(); ctx.globalAlpha = .6 * (1 - q * .6);
    for (let k = 0; k < 5; k++) { ctx.strokeStyle = k % 2 ? '#7ef0ff' : '#ff6bf0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(a.x + dr * (150 + k * 40), a.yb - 40, 30 + k * 6, 40 - k * 3, 0, 0, 6.28); ctx.stroke(); }
    ctx.restore();
  }
};
FX.standin = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const p = (t - f.t0) / (f.t1 - f.t0);
  ctx.save(); ctx.globalAlpha = .55 * (1 - p); for (let k = 0; k < 10; k++) star(a.x - 150 + rnd(k) * 260, a.yb - 90 + rnd(k + 4) * 90 - p * 30, 10 + rnd(k + 8) * 10, t * 3 + k, k % 2 ? '#ffe27a' : '#fff'); ctx.restore();
};
FX.slow = function (f, t) {
  const h = head(f.i, 20); if (!h) return; const age = t - f.t0; if (age > 14) return;
  ctx.globalAlpha = clamp(1 - age / 14, 0, 1) * .9;
  for (let k = 0; k < 2; k++) { const ph = ((t * .6 + k / 2) % 1); txt('z', h.x + ph * 20, h.a.yb - 78 - ph * 40, 20 + k * 6, '#e0d8ff', { stroke: '#334', sw: 4 }); }
  ctx.globalAlpha = 1;
};
FX.wings = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const dr = a.flip ? -1 : 1, p = (t - f.t0) / (f.t1 - f.t0), ent = ease.out(clamp((t - f.t0) / .3, 0, 1)) * (p > .9 ? (1 - p) / .1 : 1);
  const fl = Math.sin(t * 16) * .45;
  ctx.save(); ctx.translate(a.x - dr * 110, a.yb - 66); ctx.scale(dr, 1); ctx.globalAlpha = ent;
  for (let side = 0; side < 2; side++) {
    ctx.save(); ctx.rotate(-.5 - fl * (side ? .8 : 1) + (side ? .25 : 0)); if (side) ctx.globalAlpha *= .75;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-10, -60, 40, -120, 120, -118); ctx.bezierCurveTo(100, -92, 104, -78, 86, -60); ctx.bezierCurveTo(84, -46, 66, -38, 58, -24); ctx.bezierCurveTo(44, -18, 24, -10, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 120, -120); g.addColorStop(0, '#c9b6ff'); g.addColorStop(1, '#7a4fd8'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#3d2a78'; ctx.stroke();
    ctx.strokeStyle = 'rgba(61,42,120,.6)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(86, -60); ctx.moveTo(0, 0); ctx.lineTo(58, -24); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  for (let k = 0; k < 6; k++) star(a.x - dr * (110 + rnd(k) * 120), a.yb - 70 - rnd(k + 5) * 80 + Math.sin(t * 5 + k) * 6, 6 + rnd(k) * 6, t * 2 + k, '#e6dcff');
};
FX.mcq = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const p = (t - f.t0) / (f.t1 - f.t0), dr = a.flip ? -1 : 1, al = p > .85 ? (1 - p) / .15 : clamp((t - f.t0) / .25, 0, 1);
  ctx.save(); ctx.globalAlpha = al;
  const gr = ctx.createRadialGradient(a.x - dr * 120, a.yb - 50, 10, a.x - dr * 120, a.yb - 50, 230); gr.addColorStop(0, 'rgba(255,230,120,.55)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = gr; ctx.fillRect(a.x - 400, a.yb - 240, 800, 300);
  // 赛马娘剪影（占位：没有赛马娘跑姿素材，用金色剪影代替）
  const cx = a.x - dr * 40, cy = a.yb - 150, ph = t * 14, s = dr;
  ctx.translate(cx, cy); ctx.scale(s, 1); ctx.globalAlpha = al * .8; ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(14, -44, 14, 0, 6.28); ctx.fill();                                   // 头
  ctx.beginPath(); ctx.moveTo(0, -48); ctx.bezierCurveTo(-30, -52, -52, -34, -64, -18); ctx.bezierCurveTo(-44, -30, -22, -30, -4, -34); ctx.fill();   // 马尾
  ctx.lineWidth = 11; ctx.strokeStyle = '#ffe27a'; ctx.beginPath(); ctx.moveTo(8, -30); ctx.lineTo(-6, 0); ctx.stroke();                          // 身体前倾
  ctx.lineWidth = 8;
  for (let q = 0; q < 2; q++) { const sw = Math.sin(ph + q * Math.PI); ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-6 + 22 * sw, 22); ctx.lineTo(-6 + 40 * sw - 8, 44 - 6 * Math.abs(sw)); ctx.stroke(); }  // 腿
  for (let q = 0; q < 2; q++) { const sw = Math.sin(ph + q * Math.PI + 1); ctx.beginPath(); ctx.moveTo(6, -28); ctx.lineTo(6 - 20 * sw, -12); ctx.lineTo(6 - 6 * sw + 14, -8 + 8 * sw); ctx.stroke(); }  // 手臂
  ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(255,240,170,.8)'; ctx.lineWidth = 4;
  for (let q = 0; q < 8; q++) { const y = a.yb - 6 - q * 9, x0 = a.x - dr * (-250 - rnd(q) * 40); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - dr * (80 + rnd(q + 3) * 100), y); ctx.stroke(); } ctx.restore();
};
FX.conscience = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const dr = a.flip ? 1 : -1, age = t - f.t0, spd = clamp(age / 8, 0, 1);
  ctx.save();
  for (let k = 0; k < 7; k++) { ctx.strokeStyle = `hsl(${(k * 50 + t * 200) % 360},90%,62%)`; ctx.lineWidth = 7; ctx.globalAlpha = .55; const y = a.yb - 6 - k * 11, L = 120 + spd * 380 + rnd(k) * 60; ctx.beginPath(); ctx.moveTo(a.x + dr * 270, y); ctx.lineTo(a.x + dr * (270 + L), y); ctx.stroke(); }
  ctx.restore();
  for (let k = 0; k < 6; k++) star(a.x - dr * (-20 + rnd(k) * 260), a.yb - 70 + (rnd(k + 6) - .5) * 70, 7 + rnd(k) * 8, t * 3 + k, `hsl(${(k * 60 + t * 180) % 360},95%,75%)`);
};
FX.lie = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const age = t - f.t0;
  if (age < .9) for (let k = 0; k < 7; k++) { const q = age / .9, th = rnd(k) * 6.28; circ(a.x - 120 + Math.cos(th) * (30 + q * 120), a.yb - 8 + Math.sin(th) * 14 * (1 - q * .3) - q * 12, 8 + q * 10, `rgba(220,210,200,${.6 * (1 - q)})`); }
  if (age > 1.2) txt('……', a.x - 40, a.yb - 66, 26, 'rgba(255,255,255,.7)');
};
FX.balloon = function (f, t) {
  const a = ANCH[f.i]; if (!a) return;
  if (f.blownAt != null && t >= f.blownAt) {     // 被风吹跑：画风的线条
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) { const y = a.yb - 120 + k * 16 + Math.sin(t * 6 + k) * 6, x0 = a.x - 150 + rnd(k) * 100 - ((t * 400 + k * 90) % 300); ctx.beginPath(); ctx.moveTo(x0, y); ctx.bezierCurveTo(x0 + 30, y - 10, x0 + 60, y + 10, x0 + 90, y); ctx.stroke(); }
    ctx.restore();
  }
};
FX.water = function (f, t) {
  const src = head(f.i, 40); if (!src) return; const age = t - f.t0;
  ctx.save(); ctx.strokeStyle = 'rgba(120,200,255,.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) { const th = t * 12 + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(src.x + Math.cos(th) * 30, src.y - 60 + Math.sin(th) * 18); ctx.lineTo(src.x + Math.cos(th) * 100, src.y - 60 + Math.sin(th) * 56); ctx.stroke(); }
  ctx.restore();
  f.targets.forEach((j, n) => {
    const h = head(j, 40); if (!h) return; const u = (age - n * .06) / .5; if (u < 0) return;
    if (u < 1) { for (let m = 0; m < 5; m++) { const e = ease.out(clamp(u - m * .05, 0, 1)); circ(lerp(src.x, h.x, e), lerp(src.y - 60, h.y, e) - Math.sin(e * Math.PI) * 40, 5, 'rgba(130,210,255,.9)'); } }
    else { const q = clamp((u - 1) / 1.2, 0, 1); for (let m = 0; m < 6; m++) { const th = rnd(m) * 6.28; circ(h.x + Math.cos(th) * q * 40, h.y + Math.sin(th) * q * 26 + q * 14, 5 * (1 - q * .5), `rgba(130,210,255,${1 - q})`); } }
  });
};
FX.compress = function (f, t) {
  const p = (t - f.t0) / (f.t1 - f.t0);
  ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p * 3) * .85; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (p < 1) { ctx.save(); ctx.globalAlpha = p > .7 ? (1 - p) / .3 : 1; txt('上下文压缩', STAGE_W / 2, 520, 120, '#fff', { stroke: '#222', sw: 14 }); txt('全体后退 10 米！', STAGE_W / 2, 620, 54, '#ffe27a', { stroke: '#222', sw: 10 }); ctx.restore(); }
};
const FX_UNDER_ORDER = ['clones', 'burst', 'conscience', 'standin', 'wings', 'mcq'];

/* ================= HUD ================= */
function drawTopBar(t, phase, race) {
  const g = ctx.createLinearGradient(0, 0, 0, 100); g.addColorStop(0, '#2a1f55'); g.addColorStop(1, '#1b1636'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 100);
  ctx.fillStyle = '#ffb4d6'; ctx.fillRect(0, 98, W, 2);
  txt('🍡 赛麻薯', 36, 38, 44, '#fff', { a: 'left', w: '800' });
  txt('第 ' + S.raceNo + ' 场　种子 ' + S.seed, 40, 78, 22, '#c9bff0', { a: 'left', w: '500' });
  const labels = ['开局', '中场转弯', '终局直线'];
  for (let k = 0; k < 3; k++) {
    const x = 760 + k * 190, on = k === phase;
    rr(x, 26, 176, 48, 24); ctx.fillStyle = on ? '#ff8fc0' : 'rgba(255,255,255,.08)'; ctx.fill();
    txt(labels[k], x + 88, 51, 26, on ? '#2a1038' : '#8c84b4');
  }
  txt('⏱ ' + fmtT(Math.max(0, t)), 1640, 50, 44, '#fff', { a: 'right', w: '800' });
}
function drawRankPanel(order, t, rowY) {
  const x0 = STAGE_W + 10, w = W - x0 - 10;
  rr(x0, 108, w, 580, 16); ctx.fillStyle = 'rgba(16,12,36,.92)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,180,214,.5)'; ctx.stroke();
  txt('实时排名', x0 + w / 2, 132, 24, '#ffb4d6');
  const R = S.race;
  order.forEach((it, k) => {
    const i = it.i, y = rowY[i] = lerp(rowY[i] == null ? 160 + k * 58 : rowY[i], 160 + k * 58, .25);
    rr(x0 + 8, y - 25, w - 16, 52, 12); ctx.fillStyle = it.fin ? 'rgba(255,214,102,.16)' : 'rgba(255,255,255,.05)'; ctx.fill();
    txt(String(k + 1), x0 + 26, y + 1, 26, k < 3 ? ['#ffd34d', '#d7dbe6', '#e0a070'][k] : '#8c84b4', { w: '800' });
    avatar(i, x0 + 70, y + 1, 21);
    txt(RN[i].no + ' ' + RN[i].name, x0 + 98, y - 8, 20, '#fff', { a: 'left' });
    txt(it.note, x0 + 98, y + 14, 15, it.noteColor || '#a99bd8', { a: 'left', w: '500' });
  });
}
function trackPos(i, d) {                         // 小地图用的俯视坐标（米）
  const stag = E.stagOf(i), rI = E.rLane(i), dEntry = TR.A - stag, dExit = dEntry + Math.PI * rI;
  if (d < dEntry) return { x: stag + d, y: rI };
  if (d < dExit) { const ph = (d - dEntry) / rI; return { x: TR.A + rI * Math.sin(ph), y: rI * Math.cos(ph) }; }
  return { x: TR.A - (d - dExit), y: -rI };
}
function drawMinimap() {
  const x0 = STAGE_W + 10, w = W - x0 - 10, y0 = 700, h = 258;
  rr(x0, y0, w, h, 16); ctx.fillStyle = 'rgba(16,12,36,.92)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,180,214,.5)'; ctx.stroke();
  txt('跑道图', x0 + w / 2, y0 + 20, 20, '#ffb4d6');
  const sc = 1.55, ox = x0 + 14 + 6 * sc, oy = y0 + 150;
  const P = (x, y) => [ox + x * sc, oy + y * sc];
  ctx.lineWidth = 3;
  for (const i of [0, 8]) {
    const r = E.rLane(i); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath();
    let q = P(0, r); ctx.moveTo(q[0], q[1]); q = P(TR.A, r); ctx.lineTo(q[0], q[1]);
    ctx.arc(ox + TR.A * sc, oy, r * sc, Math.PI / 2, -Math.PI / 2, true);
    q = P(0, -r); ctx.lineTo(q[0], q[1]); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(201,101,63,.35)'; ctx.beginPath();
  ctx.moveTo(...P(0, E.rLane(0))); ctx.lineTo(...P(TR.A, E.rLane(0))); ctx.arc(ox + TR.A * sc, oy, E.rLane(0) * sc, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(...P(0, -E.rLane(0)));
  ctx.lineTo(...P(0, -E.rLane(8))); ctx.arc(ox + TR.A * sc, oy, E.rLane(8) * sc, -Math.PI / 2, Math.PI / 2, false); ctx.lineTo(...P(0, E.rLane(8))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...P(0, -E.rLane(0))); ctx.lineTo(...P(0, -E.rLane(8))); ctx.stroke();   // 终点
  txt('终', ox - 12, oy - E.rLane(4) * sc, 14, '#fff');
  for (let i = 0; i < 9; i++) {
    const c = S.cur[i]; if (c.pose === 8) continue;
    const p = trackPos(i, c.d); const q = P(p.x, p.y);
    circ(q[0], q[1], 8, RN[i].color); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); txt(String(i + 1), q[0], q[1] + 1, 11, '#fff');
  }
}
function drawSubtitle(lines) {
  const y0 = 968;
  const g = ctx.createLinearGradient(0, y0, 0, H); g.addColorStop(0, 'rgba(10,8,24,.88)'); g.addColorStop(1, 'rgba(10,8,24,.98)'); ctx.fillStyle = g; ctx.fillRect(0, y0, W, H - y0);
  ctx.fillStyle = '#ff8fc0'; ctx.fillRect(0, y0, W, 3);
  if (lines.main) { ctx.save(); ctx.globalAlpha = lines.mainA; txt(lines.main, W / 2, y0 + 50, lines.big ? 52 : 44, lines.mainColor || '#fff', { w: '800', stroke: 'rgba(0,0,0,.5)', sw: 8 }); ctx.restore(); }
  if (lines.sub) txt(lines.sub, W / 2, y0 + 96, 24, '#a99bd8', { w: '500' });
}
function drawRankCards(t, rankOf) {              // 冲线后的名次牌
  const R = S.race;
  for (let i = 0; i < 9; i++) {
    const rk = rankOf[i]; if (!rk) continue;
    let a = ANCH[i]; if (!a) continue;
    let x = a.x - 100 * (a.flip ? -1 : 1), y = a.yb - 118;
    if (!a.vis) {                                  // 坐在度假车里的：名次牌挂在车顶
      const dr = R.car ? ANCH[R.car.driver] : null; if (!dr) continue;
      const k = i === R.car.driver ? -1 : R.car.riders.indexOf(i);
      x = dr.x + 70 - 120 - (k + 1) * 62; y = dr.yb - 210;
    }
    const q = ease.back(clamp((t - rk.t) / .4, 0, 1));
    ctx.save(); ctx.translate(x, y); ctx.scale(q, q);
    const col = ['#ffd34d', '#d7dbe6', '#e0a070'][rk.rank - 1] || '#8c84b4';
    circ(0, 0, 25, col); ctx.lineWidth = 4; ctx.strokeStyle = '#2a1f55'; ctx.stroke();
    txt(String(rk.rank), 0, 2, 32, '#2a1f55', { w: '900' });
    ctx.restore();
  }
}
function drawRuleBanner(ev, t) {
  const age = t - ev.t; if (age < 0 || age > 4) return;
  const a = age < .3 ? ease.back(age / .3) : (age > 3.4 ? (4 - age) / .6 : 1);
  const text = ev.banner || ev.text;
  ctx.font = '900 56px ' + FONT; const natural = ctx.measureText(text).width + 80, fit = Math.min(1, (STAGE_W - 80) / natural);
  ctx.save(); ctx.translate(STAGE_W / 2, 330); ctx.scale(a * fit, a * fit);
  rr(-natural / 2, -48, natural, 96, 24); ctx.fillStyle = 'rgba(20,12,50,.92)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffd34d'; ctx.stroke();
  txt(text, 0, 3, 56, '#ffe27a', { w: '900' });
  ctx.restore();
}

/* ================= 入场 / 赔率板 / 倒数 / 赛果 ================= */
const INTRO_PER = 4.4;
function drawIntroBG(tt) {
  const g = ctx.createRadialGradient(W * .3, H * .4, 80, W * .5, H * .5, 1300); g.addColorStop(0, '#3a2a78'); g.addColorStop(1, '#0d0a20'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = .12; for (let k = 0; k < 6; k++) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(300 + k * 260, 0); ctx.lineTo(120 + k * 260 + 260, H); ctx.lineTo(120 + k * 260 + 340, H); ctx.lineTo(340 + k * 260, 0); ctx.fill(); } ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(0, 930, W, 150);
  txt('🍡 赛麻薯　第 ' + S.raceNo + ' 场　入场', 60, 60, 40, '#ffb4d6', { a: 'left', w: '800' });
}
function drawIntro(tt) {
  drawIntroBG(tt);
  const n = Math.min(8, Math.floor(tt / INTRO_PER)), tau = tt - n * INTRO_PER, r = RN[n];
  const slideIn = ease.out(clamp(tau / .9, 0, 1)), slideOut = ease.in(clamp((tau - (INTRO_PER - .6)) / .6, 0, 1));
  const off = (1 - slideIn) * 900 + slideOut * 900;
  const img = IMG[key(n, '抱起')];
  if (img && img.naturalWidth) {
    const hh = 980, ww = hh * img.naturalWidth / img.naturalHeight, px = W, py = 90 + hh * .46;
    ctx.save(); ctx.translate(px + off, py); ctx.rotate(Math.sin(tau * 2.1) * .022 * slideIn); ctx.translate(-px, -py);
    ctx.drawImage(img, W - ww, 90, ww, hh); ctx.restore();
  }
  const pop = (a, b) => ease.back(clamp((tau - a) / b, 0, 1)), fadeOut = 1 - slideOut;
  ctx.save(); ctx.globalAlpha = fadeOut;
  let sc = pop(.5, .4); ctx.save(); ctx.translate(250, 250); ctx.scale(sc, sc); circ(0, 0, 130, r.color); ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke(); txt(String(r.no), 0, 8, 190, '#fff', { w: '900' }); ctx.restore();
  sc = pop(.9, .4); ctx.save(); ctx.translate(460, 245); ctx.scale(sc, sc); txt(r.name, 0, 0, 130, '#fff', { a: 'left', w: '900', stroke: r.color, sw: 16 }); ctx.restore();
  sc = pop(1.5, .5); ctx.save(); ctx.translate(120, 560); ctx.globalAlpha *= clamp(sc, 0, 1);
  rr(0, 0, 1020, 230, 26); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = r.color; ctx.stroke();
  txt('【特点】', 40, 52, 38, r.color === '#334155' ? '#cbd5e1' : '#ffd34d', { a: 'left', w: '800' });
  wrapText(r.trait, 40, 130, 940, 56, 46, '#fff');
  ctx.restore();
  if (S.oddsReady && S.showOdds && tau > 2.6) { const q = pop(2.6, .4); ctx.save(); ctx.translate(120, 860); ctx.scale(q, q); txt('赔率', 0, 0, 34, '#c9bff0', { a: 'left' }); txt(S.odds[n].toFixed(1), 120, 4, 80, '#ffd34d', { a: 'left', w: '900', stroke: '#2a1f55', sw: 10 }); ctx.restore(); }
  ctx.restore();
  for (let k = 0; k < 9; k++) circ(W / 2 - 160 + k * 40, 1030, k === n ? 11 : 7, k === n ? RN[k].color : 'rgba(255,255,255,.3)');
}
function wrapText(s, x, y, maxW, lh, size, fill) {
  ctx.font = '700 ' + size + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let line = '', yy = y;
  for (const ch of s) { const test = line + ch; if (ctx.measureText(test).width > maxW && line) { txt(line, x, yy, size, fill, { a: 'left' }); line = ch; yy += lh; } else line = test; }
  txt(line, x, yy, size, fill, { a: 'left' });
}
function drawOddsBoard() {
  ctx.fillStyle = 'rgba(8,6,20,.95)'; ctx.fillRect(0, LANE_TOP, STAGE_W, LANE_H * 9);
  txt('本场赔率　· 全体就位 ·', STAGE_W / 2, LANE_TOP + 36, 40, '#ffb4d6', { w: '800' });
  for (let i = 0; i < 9; i++) {
    const y = LANE_TOP + 78 + i * 80, r = RN[i];
    rr(130, y, STAGE_W - 260, 70, 16); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
    circ(180, y + 35, 26, r.color); txt(String(r.no), 180, y + 37, 32, '#fff', { w: '900' });
    txt(r.name, 232, y + 35, 34, '#fff', { a: 'left', w: '800' });
    ctx.font = '600 25px ' + FONT; txt(r.trait, 520, y + 36, 25, '#c9bff0', { a: 'left', w: '500' });
    txt(S.oddsReady ? S.odds[i].toFixed(1) : '…', STAGE_W - 160, y + 36, 46, '#ffd34d', { a: 'right', w: '900' });
  }
}
function drawCountdown(tt) {
  const n = Math.floor(tt), f = tt - n; const label = n < 3 ? String(3 - n) : 'GO!';
  const sc = 1 + (1 - ease.out(f)) * .8, al = n === 3 ? 1 - f * .8 : 1 - f * .4;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(STAGE_W / 2, 520); ctx.scale(sc, sc);
  txt(label, 0, 0, n < 3 ? 380 : 300, n < 3 ? '#fff' : '#ff8fc0', { w: '900', stroke: '#2a1f55', sw: 26 }); ctx.restore();
}
function drawResult(race, tNow) {
  const x0 = 360, y0 = 150, w = 950, h = 790;
  ctx.fillStyle = 'rgba(8,6,20,.7)'; ctx.fillRect(0, LANE_TOP, STAGE_W, LANE_H * 9);
  rr(x0, y0, w, h, 24); ctx.fillStyle = 'rgba(24,18,52,.96)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffb4d6'; ctx.stroke();
  txt('🏁 第 ' + S.raceNo + ' 场　赛果', x0 + w / 2, y0 + 44, 44, '#ffe27a', { w: '900' });
  txt('种子 ' + S.seed + (race.rule === 'standin' ? '　· 【超级替身】生效' : race.rule === 'van' ? '　· 【巨大度假车】生效' : ''), x0 + w / 2, y0 + 88, 22, '#c9bff0', { w: '500' });
  race.result.forEach((res, k) => {
    const r = RN[res.i], y = y0 + 128 + k * 73;
    rr(x0 + 24, y, w - 48, 66, 14); ctx.fillStyle = k === 0 ? 'rgba(255,211,77,.2)' : 'rgba(255,255,255,.06)'; ctx.fill();
    txt(String(res.rank), x0 + 62, y + 34, 36, k < 3 ? ['#ffd34d', '#d7dbe6', '#e0a070'][k] : '#8c84b4', { w: '900' });
    avatar(res.i, x0 + 128, y + 33, 26);
    txt(r.no + ' 号 ' + r.name, x0 + 170, y + 22, 26, '#fff', { a: 'left', w: '800' });
    const used = res.used.map(u => (u.copied ? '复制·' : '') + u.name).join('、') || '（没有发动技能）';
    txt(used, x0 + 170, y + 50, 18, '#a99bd8', { a: 'left', w: '500' });
    const st = res.status === 'finish' ? fmtT(res.time) + ' 秒' : (res.status === 'lie' ? '倒下·未完赛' : res.status === 'gone' ? '退赛' : '未完赛');
    txt(st, x0 + w - 48, y + 34, 26, res.status === 'finish' ? '#fff' : '#ff8a8a', { a: 'right', w: '700' });
  });
}
function drawIdle(tt) {
  drawIntroBG(tt);
  const bob = Math.sin(tt * 2) * 6;
  for (let i = 0; i < 9; i++) { const img = IMG[key(i, '地面')]; const x = 330 + (i % 3) * 600, y = 470 + Math.floor(i / 3) * 220 + (i % 2 ? bob : -bob); spr(img, x, y, {}); }
  txt('🍡 赛麻薯', W / 2, 190, 150, '#fff', { w: '900', stroke: '#ff8fc0', sw: 22 });
  txt('第 ' + S.raceNo + ' 场　·　种子 ' + S.seed, W / 2, 300, 40, '#c9bff0', { w: '600' });
  const msg = S.oddsReady ? '按【空格】或点「▶ 开始」：入场仪式 → 开跑' : '正在偷偷模拟 10000 场算赔率……' + Math.round(S.oddsP * 100) + '%';
  txt(msg, W / 2, 960, 38, S.oddsReady ? '#ffd34d' : '#c9bff0', { w: '700' });
  if (!S.oddsReady) { rr(W / 2 - 300, 1000, 600, 14, 7); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill(); rr(W / 2 - 300, 1000, 600 * S.oddsP, 14, 7); ctx.fillStyle = '#ff8fc0'; ctx.fill(); }
}
