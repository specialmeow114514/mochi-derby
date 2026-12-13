/* ===== draw2.js（v2）：电视转播视角的 2.5D 椭圆跑道。拼在 game.js 之后，同名函数覆盖 v1 的画法 =====
 * 世界坐标：和引擎/小地图一致（米）。起跑直道在 y=+r（远处），右侧半圆弯，终局直道在 y=-r（近处），终点在 x=0。
 * 相机在看台（北侧）斜着往下看：近处大远处小；朝向跟着跑道切线转。 */
const CATLEN = 6.5;                               // 一只长条猫在世界里有多长（米）
const KY = .5, KP = .0035, SCX = 835, SCY = 575;
const CAM = { fx: 45, fy: 6, zoom: 8.5, init: false };
const WLD = [];                                   // 每颗麻薯的世界坐标
for (let i = 0; i < 9; i++) WLD.push({ x: 0, y: 0 });
const R_IN = TR.r0 - TR.w / 2 - .4, R_OUT = TR.r0 + TR.w * 8 + TR.w / 2 + .4;

function P(x, y, h) {
  const dx = -(x - CAM.fx), dy = y - CAM.fy;
  const s = clamp(1 / (1 + dy * KP), .45, 2.2), z = CAM.zoom * s;
  return { x: SCX + dx * z, y: SCY - dy * KY * z - (h || 0) * z * .85, s, z };
}
function trackPosR(i, d, rI) {
  const stag = E.stagOf(i), dEntry = TR.A - stag, dExit = dEntry + Math.PI * rI;
  if (d < dEntry) return { x: stag + d, y: rI };
  if (d < dExit) { const ph = (d - dEntry) / rI; return { x: TR.A + rI * Math.sin(ph), y: rI * Math.cos(ph) }; }
  return { x: TR.A - (d - dExit), y: -rI };
}
const RINGS = {};
function ring(R) {
  if (RINGS[R]) return RINGS[R];
  const pts = [], A = TR.A;
  for (let k = 0; k <= 12; k++) pts.push([A * k / 12, R]);
  for (let k = 1; k <= 40; k++) { const ph = Math.PI * k / 40; pts.push([A + R * Math.sin(ph), R * Math.cos(ph)]); }
  for (let k = 1; k <= 12; k++) pts.push([A - A * k / 12, -R]);
  for (let k = 1; k < 40; k++) { const ph = Math.PI * k / 40; pts.push([-R * Math.sin(ph), -R * Math.cos(ph)]); }
  return RINGS[R] = pts;
}
function ringPath(R, h) { const pts = ring(R); ctx.moveTo(...(q => [q.x, q.y])(P(pts[0][0], pts[0][1], h))); for (let k = 1; k < pts.length; k++) { const q = P(pts[k][0], pts[k][1], h); ctx.lineTo(q.x, q.y); } ctx.closePath(); }

/* ---------- 相机：开局远景 → 跟着马群（自动拉远拉近）→ 终局拉近 ---------- */
function computeWorld(t) {
  for (let i = 0; i < 9; i++) { const c = S.cur[i], p = trackPosR(i, c.d, E.rLane(i) + c.lat * TR.w); WLD[i].x = p.x; WLD[i].y = p.y; }
}
function updateCam2(t, dtw) {
  const OV = { x: 42, y: 12, z: 15 };
  let tg = OV;
  const racing = (S.scene === 'race' || S.scene === 'result');
  if (racing) {
    let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, lead = 0, n = 0;
    for (let i = 0; i < 9; i++) {
      const c = S.cur[i]; if (c.pose === 8 || (c.pose === 2 && t > (S.lieT[i] || 0) + 4) || t >= S.lostT[i]) continue;
      n++; mnx = Math.min(mnx, WLD[i].x); mxx = Math.max(mxx, WLD[i].x); mny = Math.min(mny, WLD[i].y); mxy = Math.max(mxy, WLD[i].y); lead = Math.max(lead, c.d);
    }
    if (n) {
      const spanX = mxx - mnx + 34, spanY = (mxy - mny + 6) * KY + 8;
      let z = Math.min(1480 / spanX, 520 / spanY, 24);
      if (TR.L - lead < 90) z = Math.min(z * 1.15, 30);
      z = Math.max(z, 7);
      const fw = ease.io(clamp((t - 1.2) / 2.4, 0, 1));
      tg = { x: lerp(OV.x, (mnx + mxx) / 2, fw), y: lerp(OV.y, (mny + mxy) / 2, fw), z: lerp(OV.z, z, fw) };
    }
  }
  if (!CAM.init || !racing) { CAM.fx = tg.x; CAM.fy = tg.y; CAM.zoom = tg.z; CAM.init = racing ? true : false; return; }
  const k = Math.min(1, 2.4 * dtw);
  CAM.fx += (tg.x - CAM.fx) * k; CAM.fy += (tg.y - CAM.fy) * k; CAM.zoom *= Math.pow(tg.z / CAM.zoom, k);
}

/* ---------- 场地 ---------- */
function drawWorld(t) {
  const hz = P(CAM.fx, CAM.fy + 160, 0).y;
  const sky = ctx.createLinearGradient(0, 100, 0, Math.max(hz, 160)); sky.addColorStop(0, '#6fa8dc'); sky.addColorStop(1, '#d6ebf8');
  ctx.fillStyle = sky; ctx.fillRect(0, 100, STAGE_W, 868);
  const hy = clamp(hz, 110, 960);
  ctx.fillStyle = '#4b9a3c'; ctx.fillRect(0, hy, STAGE_W, 968 - hy);
  // 远处看台（起跑直道后面）
  const sy0 = R_OUT + 7, H1 = 13;
  const a = P(-50, sy0, 0), b = P(150, sy0, 0), c = P(150, sy0, H1), d = P(-50, sy0, H1);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
  const g = ctx.createLinearGradient(0, d.y, 0, a.y); g.addColorStop(0, '#8b93b8'); g.addColorStop(1, '#5d6490'); ctx.fillStyle = g; ctx.fill();
  const cheer = S.race && S.race.firstFinishT != null && t >= S.race.firstFinishT;
  for (let row = 0; row < 5; row++) for (let k = 0; k < 100; k++) {
    const wx = -48 + k * 2, wh = 1.2 + row * 2.2, q = P(wx, sy0, wh + (cheer ? Math.abs(Math.sin(t * 9 + k * 1.7 + row)) * .9 : 0));
    if (q.x < -10 || q.x > STAGE_W + 10) continue;
    circ(q.x, q.y, Math.max(1.2, .55 * q.z), `hsl(${Math.floor(rnd(k * 7 + row * 131) * 360)},55%,${55 + row * 4}%)`);
  }
  // 草地条纹
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let k = -6; k < 20; k++) { const q1 = P(k * 12, -90, 0), q2 = P(k * 12 + 6, -90, 0), q3 = P(k * 12 + 6, 150, 0), q4 = P(k * 12, 150, 0); ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y); ctx.fill(); }
  // 跑道（外环 - 内环）
  ctx.beginPath(); ringPath(R_OUT, 0); ringPath(R_IN, 0); ctx.fillStyle = '#c9a26b'; ctx.fill('evenodd');
  ctx.beginPath(); ringPath(R_IN, 0); ctx.fillStyle = '#5aa84a'; ctx.fill();
  // 道线（细、淡）
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
  for (let i = 1; i < 9; i++) { ctx.beginPath(); ringPath(TR.r0 + TR.w * i - TR.w / 2, 0); ctx.stroke(); }
  // 弯道区淡色提示（半圆那一段）
  // 起跑线（每道错开）
  for (let i = 0; i < 9; i++) { const x = E.stagOf(i), r = E.rLane(i), p1 = P(x, r - TR.w / 2, 0), p2 = P(x, r + TR.w / 2, 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, p1.z * .25); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  // 终点线（近处，x=0）
  for (let i = 0; i < 9; i++) for (let c2 = 0; c2 < 2; c2++) {
    const r1 = E.rLane(i) - TR.w / 2, r2 = E.rLane(i) + TR.w / 2, x1 = -c2 * .6, x2 = x1 - .6;
    const q1 = P(x1, -r1, 0), q2 = P(x1, -r2, 0), q3 = P(x2, -r2, 0), q4 = P(x2, -r1, 0);
    ctx.fillStyle = (i + c2) % 2 ? '#fff' : '#111'; ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y); ctx.fill();
  }
  // 距离标
  const signs = [[75, R_OUT + 1.5, '残り 200m'], [100, -R_OUT - 1.5, '残り 100m'], [50, -R_OUT - 1.5, '残り 50m']];
  for (const [sx, sy, label] of signs) {
    const p = P(sx, sy, 0), top = P(sx, sy, 3.4), w = 7 * p.z; if (p.x < -50 || p.x > STAGE_W + 50) continue;
    ctx.strokeStyle = '#eee'; ctx.lineWidth = Math.max(1, p.z * .15); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    rr(top.x - w / 2, top.y - 2.2 * p.z, w, 2.2 * p.z, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#c00'; ctx.stroke();
    if (p.z > 7) txt(label, top.x, top.y - 1.1 * p.z, Math.max(9, 1.1 * p.z), '#c00');
  }
  // 终点牌
  { const p = P(0, -R_OUT - 1.5, 0), top = P(0, -R_OUT - 1.5, 5); if (p.x > -80 && p.x < STAGE_W + 80) { ctx.strokeStyle = '#eee'; ctx.lineWidth = Math.max(1.5, p.z * .2); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke(); rr(top.x - 4 * p.z, top.y - 2.6 * p.z, 8 * p.z, 2.6 * p.z, 4); ctx.fillStyle = '#e11d48'; ctx.fill(); if (p.z > 6) txt('ゴール', top.x, top.y - 1.3 * p.z, Math.max(10, 1.5 * p.z), '#fff'); } }
  // 起跑闸门（开跑瞬间掀起）
  const gate = clamp(1 - (t - .15) / .9, 0, 1);
  if (gate > 0) for (let i = 0; i < 9; i++) {
    const x = E.stagOf(i) + 1.2, r1 = E.rLane(i) - TR.w / 2 + .1, r2 = E.rLane(i) + TR.w / 2 - .1, hh = 1.7 + (1 - gate) * 2;
    const q1 = P(x, r1, 0), q2 = P(x, r2, 0), q3 = P(x, r2, hh), q4 = P(x, r1, hh);
    ctx.globalAlpha = gate; ctx.strokeStyle = '#3a3f55'; ctx.lineWidth = Math.max(1.5, q1.z * .22);
    ctx.beginPath(); ctx.moveTo(q4.x, q4.y); ctx.lineTo(q1.x, q1.y); ctx.moveTo(q3.x, q3.y); ctx.lineTo(q2.x, q2.y); ctx.moveTo(q4.x, q4.y); ctx.lineTo(q3.x, q3.y); ctx.stroke(); ctx.globalAlpha = 1;
  }
}
function drawRails(front) {                        // 白色栏杆：内栏、外栏；front=在跑道前面（挡住马）的那一半
  for (const [R, inner] of [[R_IN, true], [R_OUT, false]]) {
    const pts = ring(R);
    const isFront = y => inner ? y > 0 : y < 0;
    ctx.strokeStyle = '#fafafa'; ctx.lineWidth = Math.max(1.2, CAM.zoom * .16);
    let on = false;
    ctx.beginPath();
    for (let k = 0; k <= pts.length; k++) {
      const p = pts[k % pts.length], ok = isFront(p[1]) === front, q = P(p[0], p[1], .95);
      if (ok) { if (!on) { ctx.moveTo(q.x, q.y); on = true; } else ctx.lineTo(q.x, q.y); } else on = false;
    }
    ctx.stroke();
    ctx.lineWidth = Math.max(1, CAM.zoom * .1); ctx.beginPath();
    for (let k = 0; k < pts.length; k += 3) {
      const p = pts[k]; if (isFront(p[1]) !== front) continue;
      const q0 = P(p[0], p[1], 0), q1 = P(p[0], p[1], .95); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y);
    }
    ctx.stroke();
  }
}

/* ---------- 麻薯：位置、朝向、缩放 ---------- */
function computeAnchor(i, t) {
  const c = S.cur[i], R = S.race, rI = E.rLane(i) + c.lat * TR.w;
  const pos = trackPosR(i, c.d, rI), p = P(pos.x, pos.y, 0);
  const p0 = trackPosR(i, c.d - .6, rI), p1 = trackPosR(i, c.d + .6, rI);
  let tx = (p1.x - p0.x), ty = (p1.y - p0.y); const L = Math.hypot(tx, ty) || 1; tx = tx / L * c.dir * 2; ty = ty / L * c.dir * 2;
  const q = P(pos.x + tx, pos.y + ty, 0), hx = q.x - p.x, hy = q.y - p.y;
  const flip = hx < 0;
  const rot = flip ? Math.atan2(-hy, -hx) : Math.atan2(hy, hx);
  const a = ANCH[i] = { x: p.x, yb: p.y, flip, rot: clamp(rot, -1.4, 1.4), k: clamp(CATLEN * p.z / 280, .1, 1.2), z: p.z, vis: !(c.pose === 8 || c.pose === 7), c };
  if (a.vis && S.vanT && S.vanT.hide.has(i) && t >= S.vanT.hide.get(i)) a.vis = false;
  if (c.pose === 4) for (const f of R.fx) if (f.type === 'sword' && f.i === i && t >= f.t0 && t < f.t0 + f.tCharge) { const th = (t - f.t0) * 7; a.x += Math.cos(th) * 12 * a.k; a.yb += Math.sin(th) * 4 * a.k; }
  return a;
}
function drawRunnerW(i, t) {
  const a = ANCH[i]; if (!a.vis) return;
  ctx.save(); ctx.translate(a.x, a.yb); ctx.rotate(a.rot); ctx.scale(a.k, a.k); ctx.translate(-a.x, -a.yb);
  drawRunner(i, t);
  ctx.restore();
}
function drawBadge(i) {                            // 小号码牌：悬在头上，橘毛 / 黑毛靠它分
  const a = ANCH[i]; if (!a || !a.vis) return;
  const r = RN[i], big = a.k > .5;
  const x = a.x, y = a.yb - 58 * a.k - 16;
  ctx.save();
  if (big) { const w = 26 + r.name.length * 11 + 6; rr(x - w / 2, y - 12, w, 24, 12); ctx.fillStyle = 'rgba(15,12,30,.8)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = r.color; ctx.stroke(); circ(x - w / 2 + 12, y, 10, r.color); txt(String(r.no), x - w / 2 + 12, y + 1, 14, '#fff'); txt(r.name, x - w / 2 + 26, y + 1, 13, '#fff', { a: 'left' }); }
  else { circ(x, y, 10, r.color); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); txt(String(r.no), x, y + 1, 13, '#fff'); }
  ctx.restore();
}
function drawRankCards(t, rankOf) {
  const R = S.race;
  for (let i = 0; i < 9; i++) {
    const rk = rankOf[i]; if (!rk) continue;
    let a = ANCH[i]; if (!a) continue;
    let x = a.x, y = a.yb - 58 * a.k - 50;
    if (!a.vis) { const dr = R.car ? ANCH[R.car.driver] : null; if (!dr) continue; const k = i === R.car.driver ? -1 : R.car.riders.indexOf(i); x = dr.x - (k + 1) * 36; y = dr.yb - 170 * dr.k - 50; }
    const q = ease.back(clamp((t - rk.t) / .4, 0, 1)), col = ['#ffd34d', '#d7dbe6', '#e0a070'][rk.rank - 1] || '#8c84b4';
    ctx.save(); ctx.translate(x, y); ctx.scale(q, q); circ(0, 0, 19, col); ctx.lineWidth = 3; ctx.strokeStyle = '#2a1f55'; ctx.stroke(); txt(String(rk.rank), 0, 1, 24, '#2a1f55', { w: '900' }); ctx.restore();
  }
}
/* 特效：自身相关的按猫的大小缩放；跨猫的（书页 / 鸡蛋 / 水 / 复制）保持原样 */
const FX_SELF = { clones: 1, smoke: 1, tail: 1, wings: 1, mcq: 1, conscience: 1, burst: 1, rest: 1, standin: 1, slow: 1, lie: 1, van: 1, sword: 1 };
function callFx(f, t) {
  const a = ANCH[f.i], fn = FX[f.type]; if (!fn) return;
  if (a && FX_SELF[f.type]) { const k = clamp(a.k * (f.type === 'van' ? 1.5 : 1.7), .3, 1.1); ctx.save(); ctx.translate(a.x, a.yb); ctx.scale(k, k); ctx.translate(-a.x, -a.yb); fn(f, t); ctx.restore(); }
  else fn(f, t);
}
FX.sword = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const age = t - f.t0, charging = age < f.tCharge, al = charging ? 1 : clamp(1 - (age - f.tCharge), 0, 1);
  if (al > 0) { ctx.save(); ctx.globalAlpha = al; ctx.translate(a.x, a.yb + 4); const gl = ctx.createLinearGradient(0, -150, 0, 0); gl.addColorStop(0, '#9ffcff'); gl.addColorStop(.5, '#d85bff'); gl.addColorStop(1, '#ff4fd8'); ctx.shadowColor = '#e86bff'; ctx.shadowBlur = 24; ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-7, -138); ctx.lineTo(0, -160); ctx.lineTo(7, -138); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#7ef0ff'; ctx.fillRect(-20, -8, 40, 7); ctx.restore(); }
  if (!charging) { const dr = a.flip ? 1 : -1; ctx.save(); ctx.globalAlpha = .6; for (let k = 0; k < 5; k++) { ctx.strokeStyle = k % 2 ? '#7ef0ff' : '#ff6bf0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(a.x + dr * (60 + k * 36), a.yb - 40, 30 + k * 6, 40 - k * 3, 0, 0, 6.28); ctx.stroke(); } ctx.restore(); }
};
FX.rice = function (f, t) {
  const i = f.i, d0 = stateAt(i, f.t0).d, dLook = f.tLook != null ? stateAt(i, f.tLook).d : d0 - 10;
  let d, spin = 0;
  if (f.tLook == null || t < f.tLook) { const u = clamp((t - f.t0) / Math.max(.2, (f.tLook || f.t0 + 2) - f.t0), 0, 1); d = lerp(d0, dLook, ease.out(u)); spin = (1 - u) * 14; }
  else if (f.found) d = dLook; else { d = dLook - 14 * (t - f.tLook); spin = 20; }
  const pos = trackPosR(i, d, E.rLane(i)), p = P(pos.x, pos.y, 0), al = f.found && t > f.t1 - .6 ? Math.max(0, (f.t1 - t) / .6) : 1, k = clamp(p.z / 12, .5, 1.4);
  if (p.x < -40 || p.x > STAGE_W + 40) return;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(p.x, p.y - 6 * k); ctx.scale(k, k); ctx.rotate(t * spin);
  ctx.fillStyle = '#3b6fb6'; ctx.beginPath(); ctx.ellipse(0, 4, 17, 9, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#99a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 15, 11, 0, Math.PI, 0); ctx.fill(); ctx.stroke(); ctx.restore();
};
function X() { return ANCH[2] ? ANCH[2].x : 0; }          // v1 的度假车「跳上车」动画用，v2 里近似
function laneBase() { return ANCH[2] ? ANCH[2].yb : 0; }

/* ---------- 位置速报 / 照片判定 / 口语解说 ---------- */
const BAN = ['先頭', '2番手', '3番手', '4番手'];
function drawPosBar(order) {
  rr(10, 106, STAGE_W - 20, 34, 17); ctx.fillStyle = 'rgba(15,12,35,.7)'; ctx.fill();
  let x = 34; const items = order.slice(0, 5);
  items.forEach((it, k) => {
    const r = RN[it.i], lab = k === 0 ? '先頭' : (k + 1) + '番手';
    txt(lab, x, 123, 16, '#ffb4d6', { a: 'left', w: '600' }); x += lab.length * 16 + 10;
    circ(x + 11, 123, 11, r.color); txt(String(r.no), x + 11, 124, 14, '#fff'); x += 28;
    txt(r.name, x, 123, 20, '#fff', { a: 'left', w: '800' }); x += r.name.length * 13 + 22;
    if (k < items.length - 1) { txt('→', x - 12, 123, 16, '#8c84b4'); x += 12; }
  });
}
function margin(m) { return m < .5 ? '鼻差' : m < 1.2 ? '一个头' : m < 3.5 ? '半只猫' : m < 7 ? '一只猫' : (m / CATLEN).toFixed(1) + ' 只猫'; }
function drawPhoto(t) {
  const R = S.race; if (R.firstFinishT == null) return;
  const age = t - (R.firstFinishT + 1.0); if (age < 0 || age > 3.6) return;
  const fin = R.order.map(i => R.runners[i]).filter(r => r.finished).slice(0, 4);
  if (fin.length < 2) return;
  const a = ease.back(clamp(age / .35, 0, 1)) * (age > 3.2 ? (3.6 - age) / .4 : 1), x0 = 250, y0 = 250, w = 1170, h = 430;
  ctx.save(); ctx.translate(x0 + w / 2, y0 + h / 2); ctx.scale(a, a); ctx.translate(-w / 2, -h / 2);
  rr(0, 0, w, h, 20); ctx.fillStyle = 'rgba(12,10,30,.95)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke();
  txt('📷 PHOTO FINISH　写真判定', w / 2, 36, 34, '#ffe27a', { w: '900' });
  const lx = w - 230; ctx.fillStyle = '#e11d48'; ctx.fillRect(lx - 2, 64, 4, h - 84);
  fin.forEach((r, k) => {
    const gap = (r.finishT - fin[0].finishT) * TR.v0, y = 100 + k * 80, img = IMG[key(r.i, '地面')];
    spr(img, lx - gap * 26 + 0, y + 56, { sx: .8, sy: .8 }); // 鼻尖对着终点线
    ctx.save(); ctx.translate(0, 0); txt((k + 1) + '着  ' + RN[r.i].no + ' ' + RN[r.i].name, 28, y + 30, 26, '#fff', { a: 'left', w: '800' }); ctx.restore();
    txt(k === 0 ? '' : margin(gap), w - 40, y + 36, 28, '#ffd34d', { a: 'right', w: '800' });
  });
  ctx.restore();
}
function subtitleAt(t) {
  const evs = S.race.events; let k = -1;
  for (let q = 0; q < evs.length; q++) { if (evs[q].t <= t) k = q; else break; }
  if (k >= 0 && t - evs[k].t <= 5.5) {
    const e = evs[k], age = t - e.t, prev = k > 0 && t - evs[k - 1].t < 9 ? evs[k - 1].text : '';
    return { main: e.text, mainA: clamp((5.5 - age) / 1, 0, 1), mainColor: EV_COLOR[e.kind] || '#fff', sub: prev, big: e.kind === 'skill' || e.kind === 'rule' };
  }
  if (t < 3) return { main: '闸门打开——各马冲出！', mainA: 1, sub: '', big: true };
  const o = liveOrder(t).filter(x => !x.fin), L = (k0) => o[k0] ? `${RN[o[k0].i].no} 号 ${RN[o[k0].i].name}` : '';
  if (o.length >= 2) {
    const ph = Math.floor(t / 5) % 3, line = ph === 0 ? `先头是 ${L(0)}！${L(1)} 紧紧咬在后面！` : ph === 1 ? `外侧 ${L(1)} 追上来了！${L(2) ? L(2) + ' 在后面伺机而动' : ''}` : `${L(0)} 领先，后面的马群挤成一团！`;
    return { main: line, mainA: .95, mainColor: '#fff', sub: '', big: false };
  }
  return { main: '', mainA: 0, sub: '' };
}

/* ---------- 比赛画面（覆盖 v1） ---------- */
const POP = [];
function drawRaceScene(t, dtw) {
  POP.length = 0; sample(t); computeWorld(t); updateCam2(t, dtw);
  const R = S.race;
  for (let i = 0; i < 9; i++) computeAnchor(i, t);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 100, STAGE_W, 868); ctx.clip();
  drawWorld(t); drawRails(false);
  const act = R.fx.filter(f => t >= f.t0 && t <= f.t1 && f.type !== 'compress');
  const ord = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort((p, q) => ANCH[p].yb - ANCH[q].yb);
  for (const i of ord) {
    for (const f of act) if (UNDER[f.type] && f.i === i) callFx(f, t);
    drawRunnerW(i, t);
  }
  drawRails(true);
  for (const f of act) if (!UNDER[f.type] && FX[f.type]) callFx(f, t);
  for (const i of ord) drawBadge(i);
  drawRankCards(t, S.rankInfo.map(x => (x && t >= x.t) ? x : null));
  const order = liveOrder(t);
  drawPosBar(order);
  drawPhoto(t);
  ctx.restore();
  let lead = -Infinity;
  for (let i = 0; i < 9; i++) { const c = S.cur[i]; if (c.pose === 8 || c.pose === 2 || t >= S.lostT[i]) continue; lead = Math.max(lead, c.s); }
  drawTopBar(t, E.phaseOfS(isFinite(lead) ? lead : 0), R);
  drawRankPanel(order, t, S.rowY);
  drawMinimap();
  drawSubtitle(S.scene === 'race' || S.scene === 'result' ? subtitleAt(t) : { main: S.scene === 'countdown' ? '各就各位，预备——' : '', mainA: 1, sub: '' });
  for (const ev of R.events) if (ev.kind === 'rule') drawRuleBanner(ev, t);
  for (const f of R.fx) if (f.type === 'compress' && t >= f.t0 && t <= f.t1) FX.compress(f, t);
}

function drawRuleBanner(ev, t) {                   // v2：横幅挪到上方，别挡住照片判定
  const age = t - ev.t; if (age < 0 || age > 4) return;
  const a = age < .3 ? ease.back(age / .3) : (age > 3.4 ? (4 - age) / .6 : 1), text = ev.banner || ev.text;
  ctx.font = '900 52px ' + FONT; const nat = ctx.measureText(text).width + 80, fit = Math.min(1, (STAGE_W - 80) / nat);
  ctx.save(); ctx.translate(STAGE_W / 2, 200); ctx.scale(a * fit, a * fit);
  rr(-nat / 2, -44, nat, 88, 22); ctx.fillStyle = 'rgba(20,12,50,.92)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffd34d'; ctx.stroke();
  txt(text, 0, 3, 52, '#ffe27a', { w: '900' }); ctx.restore();
}
