/* ===== draw3.js（v3）：傍晚 / 夜赛配色、度假车贴图、弹字防重叠、Carbon 倒下特写、贴图对齐。拼在 draw2.js 之后 ===== */

/* ---------- 傍晚配色的场地 ---------- */
const GLOW = ['#ff6ab0', '#6ae6ff', '#ffc84a', '#b48cff'];
function drawWorld(t) {
  const hz = P(CAM.fx, CAM.fy + 160, 0).y, hy = clamp(hz, 110, 960);
  const sky = ctx.createLinearGradient(0, 100, 0, Math.max(hy, 180));
  sky.addColorStop(0, '#1a1040'); sky.addColorStop(.55, '#5a2a78'); sky.addColorStop(1, '#f0764a');
  ctx.fillStyle = sky; ctx.fillRect(0, 100, STAGE_W, 868);
  ctx.fillStyle = '#1f4137'; ctx.fillRect(0, hy, STAGE_W, 968 - hy);
  // 割草条纹
  ctx.fillStyle = 'rgba(120,200,190,.06)';
  for (let k = -6; k < 20; k++) { const q1 = P(k * 12, -90, 0), q2 = P(k * 12 + 6, -90, 0), q3 = P(k * 12 + 6, 150, 0), q4 = P(k * 12, 150, 0); ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y); ctx.fill(); }
  // 远处看台：深色剪影 + 荧光棒小亮点
  const sy0 = R_OUT + 7, H1 = 13;
  const a = P(-50, sy0, 0), b = P(150, sy0, 0), c = P(150, sy0, H1), d = P(-50, sy0, H1);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
  const g = ctx.createLinearGradient(0, d.y, 0, a.y); g.addColorStop(0, '#2a2150'); g.addColorStop(1, '#171132'); ctx.fillStyle = g; ctx.fill();
  const cheer = S.race && S.race.firstFinishT != null && t >= S.race.firstFinishT;
  for (let row = 0; row < 5; row++) for (let k = 0; k < 100; k++) {
    const wx = -48 + k * 2 + (row % 2), wh = 1.2 + row * 2.2, glow = rnd(k * 7 + row * 131) < .14;
    const sw = glow ? Math.sin(t * (cheer ? 9 : 2.5) + k * 1.3 + row) * (cheer ? 1.1 : .35) : 0;
    const q = P(wx, sy0, wh + (cheer ? Math.abs(Math.sin(t * 9 + k * 1.7 + row)) * .6 : 0) + sw * .3);
    if (q.x < -10 || q.x > STAGE_W + 10) continue;
    if (glow) { ctx.globalAlpha = .9; circ(q.x + sw * q.z * .4, q.y, Math.max(1.4, .5 * q.z), GLOW[Math.floor(rnd(k + row * 17) * 4)]); ctx.globalAlpha = 1; }
    else circ(q.x, q.y, Math.max(1.2, .55 * q.z), `rgb(${24 + row * 3},${18 + row * 2},${48 + row * 4})`);
  }
  // 灯塔：远处的灯光照在跑道上
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const lx of [-10, 50, 110]) {
    const base = P(lx, sy0 + 3, 0), top = P(lx, sy0 + 3, 22);
    ctx.strokeStyle = '#4a4470'; ctx.lineWidth = Math.max(1, base.z * .25); ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    const gl = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, base.z * 6); gl.addColorStop(0, 'rgba(255,236,180,.8)'); gl.addColorStop(1, 'rgba(255,236,180,0)'); ctx.fillStyle = gl; ctx.fillRect(top.x - base.z * 6, top.y - base.z * 6, base.z * 12, base.z * 12);
    const pool = P(lx, R_OUT - 8, 0), pg = ctx.createRadialGradient(pool.x, pool.y, 0, pool.x, pool.y, base.z * 14); pg.addColorStop(0, 'rgba(255,214,150,.22)'); pg.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(pool.x, pool.y, base.z * 14, base.z * 6, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  // 跑道：暖棕沙地；内场深蓝绿
  ctx.beginPath(); ringPath(R_OUT, 0); ringPath(R_IN, 0); ctx.fillStyle = '#a8784d'; ctx.fill('evenodd');
  ctx.beginPath(); ringPath(R_IN, 0); ctx.fillStyle = '#244a3e'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,214,.14)'; ctx.lineWidth = 1;
  for (let i = 1; i < 9; i++) { ctx.beginPath(); ringPath(TR.r0 + TR.w * i - TR.w / 2, 0); ctx.stroke(); }
  for (let i = 0; i < 9; i++) { const x = E.stagOf(i), r = E.rLane(i), p1 = P(x, r - TR.w / 2, 0), p2 = P(x, r + TR.w / 2, 0); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1.5, p1.z * .25); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
  for (let i = 0; i < 9; i++) for (let c2 = 0; c2 < 2; c2++) {
    const r1 = E.rLane(i) - TR.w / 2, r2 = E.rLane(i) + TR.w / 2, x1 = -c2 * .6, x2 = x1 - .6;
    const q1 = P(x1, -r1, 0), q2 = P(x1, -r2, 0), q3 = P(x2, -r2, 0), q4 = P(x2, -r1, 0);
    ctx.fillStyle = (i + c2) % 2 ? '#fff' : '#111'; ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q4.x, q4.y); ctx.fill();
  }
  for (const [sx, sy, label] of [[75, R_OUT + 1.5, '残り 200m'], [100, -R_OUT - 1.5, '残り 100m'], [50, -R_OUT - 1.5, '残り 50m']]) {
    const p = P(sx, sy, 0), top = P(sx, sy, 3.4), w = 7 * p.z; if (p.x < -50 || p.x > STAGE_W + 50) continue;
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = Math.max(1, p.z * .15); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    rr(top.x - w / 2, top.y - 2.2 * p.z, w, 2.2 * p.z, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#c00'; ctx.stroke();
    if (p.z > 7) txt(label, top.x, top.y - 1.1 * p.z, Math.max(9, 1.1 * p.z), '#c00');
  }
  { const p = P(0, -R_OUT - 1.5, 0), top = P(0, -R_OUT - 1.5, 5); if (p.x > -80 && p.x < STAGE_W + 80) { ctx.strokeStyle = '#ddd'; ctx.lineWidth = Math.max(1.5, p.z * .2); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(top.x, top.y); ctx.stroke(); rr(top.x - 4 * p.z, top.y - 2.6 * p.z, 8 * p.z, 2.6 * p.z, 4); ctx.fillStyle = '#e11d48'; ctx.fill(); if (p.z > 6) txt('ゴール', top.x, top.y - 1.3 * p.z, Math.max(10, 1.5 * p.z), '#fff'); } }
  const gate = clamp(1 - (t - .15) / .9, 0, 1);
  if (gate > 0) for (let i = 0; i < 9; i++) {
    const x = E.stagOf(i) + 1.2, r1 = E.rLane(i) - TR.w / 2 + .1, r2 = E.rLane(i) + TR.w / 2 - .1, hh = 1.7 + (1 - gate) * 2;
    const q1 = P(x, r1, 0), q2 = P(x, r2, 0), q3 = P(x, r2, hh), q4 = P(x, r1, hh);
    ctx.globalAlpha = gate; ctx.strokeStyle = '#cfd3ea'; ctx.lineWidth = Math.max(1.5, q1.z * .22);
    ctx.beginPath(); ctx.moveTo(q4.x, q4.y); ctx.lineTo(q1.x, q1.y); ctx.moveTo(q3.x, q3.y); ctx.lineTo(q2.x, q2.y); ctx.moveTo(q4.x, q4.y); ctx.lineTo(q3.x, q3.y); ctx.stroke(); ctx.globalAlpha = 1;
  }
}

/* ---------- 技能名牌错开 ---------- */
function placePop(a, h) {
  const x = a.x, y0 = a.yb - 58 * a.k - 46; let slot = 0, y = y0;
  while (slot < 8 && POP.some(p => Math.abs(p.x - x) < 210 && Math.abs(p.y - y) < h)) { slot++; y = y0 - slot * h; }
  POP.push({ x, y }); return { x, y };
}
FX.popup = function (f, t) {
  const a = ANCH[f.i]; if (!a) return;
  const p = (t - f.t0) / (f.t1 - f.t0), sc = p < .12 ? ease.back(p / .12) : 1, al = p > .8 ? (1 - p) / .2 : 1;
  const pos = placePop(a, 54);
  ctx.save(); ctx.globalAlpha = al; ctx.translate(pos.x, pos.y - 10 * ease.out(Math.min(1, p * 2))); ctx.scale(sc, sc);
  ctx.font = '800 32px ' + FONT; const w = ctx.measureText(f.text).width + 32;
  rr(-w / 2, -23, w, 46, 23); ctx.fillStyle = 'rgba(20,16,40,.9)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = RN[f.i].color; ctx.stroke();
  txt(f.text, 0, 2, 32, '#fff', { w: '800' }); ctx.restore();
};
FX.bubble = function (f, t) {
  const a = ANCH[f.i]; if (!a) return;
  const p = (t - f.t0) / (f.t1 - f.t0), sc = p < .15 ? ease.back(p / .15) : 1, al = p > .8 ? (1 - p) / .2 : 1, pos = placePop(a, 46);
  ctx.save(); ctx.globalAlpha = al; ctx.translate(pos.x + 24, pos.y); ctx.scale(sc, sc);
  ctx.font = '800 22px ' + FONT; const w = ctx.measureText(f.text).width + 24;
  rr(-w / 2, -18, w, 34, 16); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#222'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 15); ctx.lineTo(-12, 26); ctx.lineTo(4, 15); ctx.fillStyle = '#fff'; ctx.fill();
  txt(f.text, 0, 0, 22, '#222', { w: '800' }); ctx.restore();
};

/* ---------- 度假车：用 Sol 画的贴图 ---------- */
const oldVan = FX.van;
FX_SELF.van = 0;
FX.van = function (f, t) {
  const R = S.race, a = ANCH[f.i], img = IMG['03_Fable_度假车'];
  if (!a || !R.car) return;
  if (!img || !img.naturalWidth) { const k = clamp(a.k * 1.5, .3, 1.1); ctx.save(); ctx.translate(a.x, a.yb); ctx.scale(k, k); ctx.translate(-a.x, -a.yb); oldVan(f, t); ctx.restore(); return; }
  const age = t - f.t0, pop = ease.back(clamp(age / .5, 0, 1)), Wv = 17 * a.z, Hv = Wv / 3;
  ctx.save(); ctx.translate(a.x, a.yb + Math.sin(t * 14) * 1.5); ctx.rotate(a.rot); if (a.flip) ctx.scale(-1, 1); ctx.scale(pop, pop);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(-Wv * .35, 0, Wv * .5, Hv * .06, 0, 0, 6.29); ctx.fill();
  const ox = -Wv * .85, oy = -Hv * .95;
  ctx.drawImage(img, ox, oy, Wv, Hv);
  R.car.riders.forEach((ri, k) => {
    const at = (f.riders.find(q => q.i === ri) || { at: f.t0 }).at; if (t < at + .3) return;
    const sc = ease.back(clamp((t - at - .3) / .3, 0, 1));
    const wx = k < 3 ? [.21, .40, .59][k] : .12 + (k - 3) * .1, wy = k < 3 ? .40 : -.06;
    ctx.save(); ctx.translate(ox + wx * Wv, oy + wy * Hv); ctx.scale(sc * (a.flip ? -1 : 1), sc); avatar(ri, 0, 0, Hv * .14); ctx.restore();
  });
  ctx.restore();
};

/* ---------- 其他特效：有贴图就不再画「对不上」的程序图形 ---------- */
const oldTail = FX.tail, oldSword = FX.sword, oldLie = FX.lie;
FX.tail = function (f, t) {
  if (!IMG[key(f.i, '尾巴飞1_v2')]) return oldTail(f, t);
  const a = ANCH[f.i]; if (!a) return; const dr = a.flip ? 1 : -1;
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
  for (let q = 0; q < 4; q++) { const y = a.yb - 30 - q * 16, x0 = a.x + dr * (320 + rnd(q) * 40); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dr * 70, y); ctx.stroke(); }
  ctx.restore();
};
FX.sword = function (f, t) {
  if (!IMG[key(f.i, '插剑')]) return oldSword(f, t);
  const a = ANCH[f.i]; if (!a) return; const age = t - f.t0; if (age < f.tCharge) return;   // 插剑 / 陀螺贴图自带光剑
  const dr = a.flip ? 1 : -1, q = clamp((age - f.tCharge) / (f.t1 - f.t0 - f.tCharge), 0, 1);
  ctx.save(); ctx.globalAlpha = .6 * (1 - q * .6);
  for (let k = 0; k < 5; k++) { ctx.strokeStyle = k % 2 ? '#7ef0ff' : '#ff6bf0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(a.x + dr * (150 + k * 40), a.yb - 40, 30 + k * 6, 40 - k * 3, 0, 0, 6.28); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
  for (let k = 0; k < 6; k++) { const y = a.yb - 10 - k * 12, x0 = a.x + dr * (330 + rnd(k) * 40); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dr * 90, y); ctx.stroke(); }
  ctx.restore();
};
FX.mcq = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const p = (t - f.t0) / (f.t1 - f.t0), dr = a.flip ? -1 : 1, al = p > .85 ? (1 - p) / .15 : clamp((t - f.t0) / .25, 0, 1);
  ctx.save(); ctx.globalAlpha = al;
  const gr = ctx.createRadialGradient(a.x - dr * 120, a.yb - 50, 10, a.x - dr * 120, a.yb - 50, 230); gr.addColorStop(0, 'rgba(255,230,120,.5)'); gr.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = gr; ctx.fillRect(a.x - 400, a.yb - 240, 800, 300);
  ctx.strokeStyle = 'rgba(255,240,170,.85)'; ctx.lineWidth = 4;
  for (let q = 0; q < 8; q++) { const y = a.yb - 6 - q * 9, x0 = a.x - dr * (-250 - rnd(q) * 40); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 - dr * (80 + rnd(q + 3) * 100), y); ctx.stroke(); }
  ctx.restore();
};
FX.lie = function (f, t) {                          // Carbon 倒在弯道上：尘土 + 一圈聚光 + 标签，让镜头里一眼看见
  oldLie(f, t);
  const a = ANCH[f.i]; if (!a) return; const age = t - f.t0; if (age > 3) return;
  ctx.save(); ctx.globalAlpha = age > 2.2 ? (3 - age) / .8 : 1;
  const r = 150 + Math.sin(age * 8) * 12; ctx.strokeStyle = '#ff6a8a'; ctx.lineWidth = 6; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -age * 60;
  ctx.beginPath(); ctx.ellipse(a.x - 120, a.yb - 30, r, r * .42, 0, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
  txt('倒下！', a.x - 120, a.yb - 150, 42, '#fff', { stroke: '#c0143c', sw: 9 });
  ctx.restore();
};
