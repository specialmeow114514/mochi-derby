/* ===== draw4.js（v4）：技能发动 = 暂停时间 + 全屏特写动画；去掉头顶的名牌 / 圈圈 / 文字 ===== */
FX.popup = function () { };
FX.bubble = function () { };
FX.copy = function (f, t) {                               // 只留金色虚线，不要文字
  const A_ = head(f.i, 40), B = head(f.j, 40); if (!A_ || !B) return;
  const p = (t - f.t0) / (f.t1 - f.t0), al = p > .75 ? (1 - p) / .25 : 1;
  ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 90;
  ctx.beginPath(); ctx.moveTo(A_.x, A_.y - 30); ctx.quadraticCurveTo((A_.x + B.x) / 2, Math.min(A_.y, B.y) - 120, B.x, B.y - 30); ctx.stroke(); ctx.restore();
};
FX.eggpick = function (f, t) {
  const a = ANCH[f.i]; if (!a) return; const w = Math.sin(t * 9) * .25, y = a.yb - 58 * a.k - 34;
  ctx.save(); ctx.translate(a.x, y); ctx.rotate(w); ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#876'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 12, 15, 0, 0, 6.28); ctx.fill(); ctx.stroke(); circ(0, 3, 5, '#ffc83d'); ctx.restore();
};
FX.smoke = function (f, t) {
  const h = head(f.i, 60); if (!h) return; const p = (t - f.t0) / (f.t1 - f.t0);
  for (let k = 0; k < 6; k++) { const ph = (t * 0.8 + k / 6) % 1; circ(h.x + (rnd(k) - .5) * 40, h.y - 20 - ph * 70, 10 + ph * 16, `rgba(90,90,100,${.55 * (1 - ph) * (1 - p * .4)})`); }
};
FX.lie = function (f, t) {                                // 只留倒下的尘土
  const a = ANCH[f.i]; if (!a) return; const age = t - f.t0;
  if (age < .9) for (let k = 0; k < 7; k++) { const q = age / .9, th = rnd(k) * 6.28; circ(a.x - 120 + Math.cos(th) * (30 + q * 120), a.yb - 8 + Math.sin(th) * 14 * (1 - q * .3) - q * 12, 8 + q * 10, `rgba(220,210,200,${.6 * (1 - q)})`); }
};

/* ---------- 技能特写 ---------- */
const CUT_IMG = { rest: ['趴'], books: ['千本书', '千本书2'], rice: ['回头'], relay: ['抱饭碗', '地面'], clones: ['开子代理', '开子代理2'], eggs: ['扔蛋', '扔蛋2'], tail: ['尾巴飞1_v2', '尾巴飞2_v2'], sword: ['插剑'], standin: ['替身'], slow: ['地面'], wings: ['展翅1', '展翅2'], oops: ['跑反', '跑反2'], mcq: ['冲刺1', '冲刺2'], fake: ['倒下中'], good: ['良心发现'], ball: ['飘起来'], water: ['喷水', '喷水2', '喷水3'] };
function drawCutin(c) {
  const ev = c.ev, i = ev.i, r = RN[i], a = c.age, D = c.dur, p = a / D, sk = E.SKD[ev.skill];
  const inn = clamp(a / .18, 0, 1), out = clamp((D - a) / .22, 0, 1), al = Math.min(inn, out);
  ctx.save();
  ctx.fillStyle = `rgba(8,5,22,${.62 * al})`; ctx.fillRect(0, 0, W, H);
  // 斜条
  ctx.save(); ctx.translate(W / 2, 520); ctx.rotate(-.12); ctx.globalAlpha = al;
  const g = ctx.createLinearGradient(-W, 0, W, 0); g.addColorStop(0, hexA(r.color, 0)); g.addColorStop(.25, hexA(r.color, .9)); g.addColorStop(.75, hexA(r.color, .9)); g.addColorStop(1, hexA(r.color, 0));
  ctx.fillStyle = g; ctx.fillRect(-W, -230 * ease.out(inn), W * 2, 460 * ease.out(inn));
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 6;
  for (let k = 0; k < 26; k++) { const y = (rnd(k) - .5) * 440, len = 200 + rnd(k + 9) * 500, x0 = ((a * (900 + rnd(k + 3) * 900) + rnd(k + 5) * 2400) % 2800) - 1400; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + len, y); ctx.stroke(); }
  ctx.restore();
  // 角色
  const slide = ease.back(clamp(a / .38, 0, 1)), shake = a < .5 ? Math.sin(a * 80) * 4 * (1 - a / .5) : 0;
  const fl = ev.skill === 'oops' || ev.skill === 'rice';
  ctx.save(); ctx.globalAlpha = al; ctx.translate(lerp(fl ? 2400 : -500, fl ? 620 : 1330, slide) + shake, 700);
  if (ev.skill === 'van') {
    const im = IMG['03_Fable_度假车']; if (im && im.naturalWidth) { const w = 1100; ctx.drawImage(im, -w * .85, -w / 3 * .95, w, w / 3); }
  } else {
    const names = (CUT_IMG[ev.skill] || ['地面']).slice(), ims = names.map(n => IMG[key(i, n)]).filter(q => q && q.naturalWidth);
    const img = ims.length ? ims[Math.floor(a * 8) % ims.length] : IMG[key(i, '地面')];
    if (ev.skill === 'standin' && img === IMG[key(i, '替身')]) {          // 立牌贴纸：裁掉透明边，放大
      const bb = alphaBBox(img), sc = 760 / bb.h; ctx.drawImage(img, bb.x, bb.y, bb.w, bb.h, -bb.w * sc * .5 - 150, -bb.h * sc, bb.w * sc, bb.h * sc);
    } else if (ev.skill === 'oops' && IMG[key(i, '跑反')]) { ctx.scale(4.4, 4.4); spr(img, 0, 0, { flip: false, dx: (1500 - 100) * SPR }); }
    else { ctx.scale(4.4, 4.4); spr(img, 0, 0, { flip: fl }); }
  }
  ctx.restore();
  // 文字：号 + 名字 + 技能名
  const tx = lerp(W + 300, 160, ease.out(clamp((a - .12) / .3, 0, 1)));
  ctx.save(); ctx.globalAlpha = al;
  txt((ev.text.indexOf('复制了') >= 0 ? '中转站上班 · 复制  ' : '') + r.no + ' 号 ' + r.name, tx, 330, 44, '#fff', { a: 'left', w: '800', stroke: 'rgba(0,0,0,.6)', sw: 8 });
  txt(sk ? sk.name : '', tx, 450, 150, '#fff', { a: 'left', w: '900', stroke: r.color, sw: 24 });
  ctx.restore();
  if (a < .09) { ctx.fillStyle = `rgba(255,255,255,${.8 * (1 - a / .09)})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

const BBOX = new Map();
function alphaBBox(img) {
  if (BBOX.has(img)) return BBOX.get(img);
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const r = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) }; BBOX.set(img, r); return r;
}
const oldClones4 = FX.clones;
FX.clones = function (f, t) { if (IMG[key(f.i, '开子代理')]) return; oldClones4(f, t); };   // 有贴图时分身画在贴图里
