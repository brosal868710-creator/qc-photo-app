/* QC 不良照片标注 PWA — ថតរូប → ជ្រើសកំហុស → ចុចដាក់ព្រួញ+អក្សរចិន → រក្សាទុក
   រចនាសញ្ញាដូច PPT ដើម: ប្រអប់ព្រួញក្រហម (block arrow) + អក្សរចិនសទិន្នពណ៌លើ */
'use strict';

/* ================= 数据: 19 种不良 (ខ្មែរ = ជម្រើស UI, 中文 = លើរូប) ================= */
const DEFECTS = [
  { km: 'ផ្សាប្រេះសាច់បំពង់',      cn: '开裂' },
  { km: 'ផ្សាធ្លុះសាច់បំពង់',      cn: '焊破' },
  { km: 'ភ្លេចថ្នេរផ្សា',          cn: '漏焊' },
  { km: 'ភ្នែកម្ជុល',             cn: '针眼' },
  { km: 'ស្នាមផត',              cn: '凹陷' },
  { km: 'មុខតំណរផ្សាខុសគ្នា',    cn: '管料搭接偏心' },
  { km: 'ភ្នែកត្រី',              cn: '鱼眼/熔坑' },
  { km: 'ផ្សាឆេះម៉ាស់',          cn: '电击伤' },
  { km: 'ផ្សាខុសវៀច',          cn: '焊道偏心' },
  { km: 'ចំណុចផ្តើមបញ្ចប់ខុស',  cn: '起止点不良' },
  { km: 'ទំហំថ្នេរផ្សាខុសគ្នា',    cn: '宽窄不一' },
  { km: 'គម្លាតស្រកាត្រី',        cn: '鱼鳞片间隙' },
  { km: 'ទំហំស្រកាត្រី',          cn: '鱼鳞片宽度' },
  { km: 'ប៉ោងខ្ពស់ពេក',         cn: '堆焊' },
  { km: 'ផ្សាស៊ីសាច់បំពង់',      cn: '咬边' },
  { km: 'ស្រកាត្រីផ្សាពីរដង',    cn: '焊道重叠' },
  { km: 'ផ្សាអត់ដល់គ្នា',        cn: '填充不足' },
  { km: 'ស្នាមដាច់សាច់បំពង់',    cn: '碰刮伤' },
  { km: 'ផ្សាបែកទឹកអន្សា',      cn: '焊渣' },
];

/* ================= 状态 ================= */
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const stage = document.getElementById('stage');

let img = null;            // HTMLImageElement
let anns = [];             // [{def, x, y(tip), ang(tip方向), s}]
let armed = -1;            // 当前武装的缺陷 index (-1 = 未武装)
let sel = -1;              // 选中的标注 index
let viewScale = 1, viewOx = 0, viewOy = 0;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const RED = '#FF0000', NAVY = '#1A2233', WHITE = '#FFFFFF', SEL_Y = '#FFD24D';
const FONT = '"Microsoft YaHei","Noto Sans SC","PingFang SC",sans-serif';

/* ================= DOM ================= */
const $ = id => document.getElementById(id);
const fileInput = $('fileInput'), fileAny = $('fileInputAny');
const emptyHint = $('emptyHint'), placeHint = $('placeHint');
const selBar = $('selBar'), selName = $('selName');

/* 缺陷按钮 */
const grid = $('defectGrid');
DEFECTS.forEach((d, i) => {
  const b = document.createElement('button');
  b.className = 'defect-btn';
  b.dataset.search = (d.km + ' ' + d.cn).toLowerCase();
  b.innerHTML = `<span class="km">${d.km}</span><span class="cn">${d.cn}</span>`;
  b.onclick = () => arm(i);
  grid.appendChild(b);
});
const btns = [...grid.children];

/* ===== Bottom sheet + ស្វែងរកកំហុស + ចំនួនសញ្ញា ===== */
const sheetPanel = $('defectPanel'), sheetHandle = $('sheetHandle');
const armedNameEl = $('armedName'), markerCountEl = $('markerCount');
const defectSearch = $('defectSearch'), noDefectEl = $('noDefect');
function setSheet(open) {
  if (!sheetPanel || !sheetHandle) return;
  sheetPanel.classList.toggle('collapsed', !open);
  sheetHandle.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function updateArmedLabel() {
  if (!armedNameEl) return;
  armedNameEl.textContent = armed >= 0 ? DEFECTS[armed].cn + ' · ' + DEFECTS[armed].km : 'មិនទាន់ជ្រើស';
  armedNameEl.classList.toggle('on', armed >= 0);
}
function applyFilter() {
  const q = defectSearch ? defectSearch.value.trim().toLowerCase() : '';
  let visible = 0;
  btns.forEach(b => { const show = !q || (b.dataset.search || '').includes(q); b.style.display = show ? '' : 'none'; if (show) visible++; });
  if (noDefectEl) noDefectEl.classList.toggle('hidden', visible > 0);
}
if (sheetHandle) sheetHandle.onclick = () => setSheet(sheetPanel.classList.contains('collapsed'));
if (defectSearch) defectSearch.addEventListener('input', applyFilter);

function arm(i) {
  armed = (armed === i) ? -1 : i;   // 再点一次取消
  sel = -1;
  btns.forEach((b, j) => b.classList.toggle('armed', j === armed));
  selBar.classList.add('hidden');
  updateArmedLabel();
  if (armed >= 0 && img) {
    placeHint.textContent = `点选照片上的问题位置 → 放置「${DEFECTS[armed].cn}」`;
    placeHint.classList.remove('hidden');
    setSheet(false);   // បិទបញ្ជីកំហុស ដើម្បីឱ្យផ្ទាំងរូបធំងាយចុចដាក់សញ្ញា
  } else {
    placeHint.classList.add('hidden');
  }
  draw();
}

/* ================= 图片载入 ================= */
function loadFile(f) {
  if (!f || !f.type.startsWith('image/')) return;
  const url = URL.createObjectURL(f);
  const im = new Image();
  im.onload = () => {
    img = im; anns = []; sel = -1; armed = -1;
    btns.forEach(b => b.classList.remove('armed'));
    placeHint.classList.add('hidden'); selBar.classList.add('hidden');
    emptyHint.classList.add('hidden');
    $('btnSave').disabled = $('btnClear').disabled = false;
    updateArmedLabel();
    if (defectSearch) { defectSearch.value = ''; applyFilter(); }
    setSheet(true);   // បើកបញ្ជីកំហុសឱ្យជ្រើសភ្លាមៗក្រោយផ្ទុករូប
    resize(); draw();
    URL.revokeObjectURL(url);
  };
  im.src = url;
}
$('btnPhoto').onclick = () => fileInput.click();           // 后置相机优先
$('btnGallery').onclick = () => fileAny.click();           // 从相册选图
const _bpe = $('btnPhotoEmpty'), _bge = $('btnGalleryEmpty');   // ប៊ូតុងធំក្នុង empty state
if (_bpe) _bpe.onclick = () => fileInput.click();
if (_bge) _bge.onclick = () => fileAny.click();
fileInput.onchange = e => { loadFile(e.target.files[0]); e.target.value=''; };
fileAny.onchange = e => { loadFile(e.target.files[0]); e.target.value=''; };

$('btnClear').onclick = () => { anns = []; sel = -1; selBar.classList.add('hidden'); draw(); };
$('btnDel').onclick = () => { if (sel >= 0) { anns.splice(sel, 1); sel = -1; selBar.classList.add('hidden'); draw(); } };
function zoomSel(f) {
  if (sel < 0 || !anns[sel]) return;
  const a = anns[sel];
  a.s = Math.max(0.5, Math.min(2.5, (a.s || 1) * f));
  draw();
}
$('btnZoomIn').onclick = () => zoomSel(1.18);
$('btnZoomOut').onclick = () => zoomSel(1 / 1.18);
$('btnRot').onclick = () => {   // 每按一次顺时针转 45°
  if (sel < 0 || !anns[sel]) return;
  anns[sel].ang += Math.PI / 4;
  draw();
};
$('btnDone').onclick = () => { armed = -1; btns.forEach(b=>b.classList.remove('armed')); placeHint.classList.add('hidden'); updateArmedLabel(); setSheet(true); draw(); };

/* ================= 视图变换 ================= */
function resize() {
  const r = stage.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  if (img) fit();
}
new ResizeObserver(() => { resize(); draw(); }).observe(stage);   // 画布跟随舞台尺寸(选中栏出现/旋转屏幕)

function fit() {
  const r = stage.getBoundingClientRect();
  viewScale = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
  viewOx = (r.width - img.naturalWidth * viewScale) / 2;
  viewOy = (r.height - img.naturalHeight * viewScale) / 2;
}
function toImg(sx, sy) { return { x: (sx - viewOx) / viewScale, y: (sy - viewOy) / viewScale }; }

/* ================= 箭头几何(仿 PPT block arrow) =================
   坐标系: 局部原点在箭头中心, 箭头朝上(tip 在上).
   世界: tip 点 = (x,y) = 缺陷位置; 中心 C = tip - dir*(AL/2);
   dir = (cos ang, sin ang) 为 tip 方向(中心→tip).                                    */
function dims(a) {
  const m = Math.min(img.naturalWidth, img.naturalHeight);
  const s = a.s || 1;
  const AW = m * 0.15 * s;          // 箭头宽度
  const AL = m * 0.36 * s;          // 箭头长度
  const RC = m * 0.075 * s;         // 缺陷点红圈半径
  const head = AL * 0.36;           // 箭头三角部分
  const shaft = AL - head;
  const cn = DEFECTS[a.def].cn;
  const n = Math.max(1, [...cn].length);
  // 字号: 沿箭杆竖排, 尽量占满箭杆(仿 PPT dim*72*0.82/n) 并放大保证清晰
  let fs = shaft * 0.92 / n;
  fs = Math.max(m * 0.022, Math.min(m * 0.060, fs)) * s;
  return { AW, AL, RC, head, shaft, fs };
}
function centerOf(a) {
  const { AL, RC } = dims(a);
  const ux = Math.cos(a.ang), uy = Math.sin(a.ang);
  // tip 停在红圈边缘: tipPt = P - dir*RC; 中心 = tipPt - dir*AL/2
  return { x: a.x - ux * (RC + AL / 2), y: a.y - uy * (RC + AL / 2), ux, uy };
}
/* 局部(箭头朝上,中心原点) → 世界 */
function toWorld(c, lx, ly) {
  const ca = Math.cos(c.rotA), sa = Math.sin(c.rotA);
  return { x: c.x + lx * ca - ly * sa, y: c.y + lx * sa + ly * ca };
}
function centerCtx(a) {
  const c = centerOf(a);
  // 局部 -Y(朝上) 旋转到 dir 方向: rotA = ang + PI/2
  c.rotA = a.ang + Math.PI / 2;
  return c;
}
function arrowPoly(a) {
  const { AW, AL, head } = dims(a);
  const hy = -AL / 2 + head;        // 头底 y
  const ty = AL / 2;                // 尾 y
  return [
    [0, -AL / 2],                   // tip
    [-AW / 2, hy], [ -AW / 2, ty], [AW / 2, ty], [AW / 2, hy],
  ];
}
function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > p.y) !== (yj > p.y)) && (p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

/* ================= 绘制 ================= */
function draw() {
  const r = stage.getBoundingClientRect();
  if (markerCountEl) markerCountEl.textContent = anns.length + ' សញ្ញា';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, r.width, r.height);
  if (!img) return;
  ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, dpr * viewOx, dpr * viewOy);
  ctx.drawImage(img, 0, 0);
  // 日期角标(与报告一致)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const today = new Date();
  const ds = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  ctx.font = `700 ${Math.max(13, r.width*0.022)}px sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.strokeText(ds, r.width-10, r.height-8);
  ctx.fillStyle = NAVY; ctx.fillText(ds, r.width-10, r.height-8);
  ctx.textAlign = 'left';
  // 标注
  ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, dpr * viewOx, dpr * viewOy);
  anns.forEach((a, i) => drawAnn(ctx, a, i === sel));
}

function drawAnn(c, a, isSel) {
  const cc = centerCtx(a);
  const { AW, AL, RC, head, shaft, fs } = dims(a);
  const poly = arrowPoly(a);
  const lw = Math.max(2.5, AW * 0.016);

  // —— 缺陷点红圈(白底+红圈, 与箭头相连) ——
  c.lineWidth = RC * 0.34; c.strokeStyle = 'rgba(255,255,255,.95)';
  c.beginPath(); c.arc(a.x, a.y, RC, 0, Math.PI * 2); c.stroke();
  c.lineWidth = RC * 0.20; c.strokeStyle = RED;
  c.beginPath(); c.arc(a.x, a.y, RC, 0, Math.PI * 2); c.stroke();
  // 圈心小点
  c.fillStyle = RED;
  c.beginPath(); c.arc(a.x, a.y, RC * 0.10, 0, Math.PI * 2); c.fill();

  // —— 箭头本体: 红底 + 白描边(圆角) ——
  c.save();
  c.translate(cc.x, cc.y); c.rotate(cc.rotA);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) c.lineTo(poly[i][0], poly[i][1]);
  c.closePath();
  c.fillStyle = RED; c.fill();
  c.strokeStyle = isSel ? SEL_Y : WHITE;
  c.lineWidth = lw * (isSel ? 2.2 : 1);
  c.stroke();
  c.restore();

  // —— 白字: 沿箭杆竖排(仿 PPT vert), 字符保持正立 ——
  const cn = DEFECTS[a.def].cn;
  const chars = [...cn];
  const n = chars.length;
  const step = shaft * 0.94 / Math.max(n, 1);
  const y0 = head / 2;                    // 文字块中心 = 箭杆区域中点(局部坐标)
  c.save();
  c.font = `700 ${fs}px ${FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  chars.forEach((ch, i) => {
    const ly = y0 + (i - (n - 1) / 2) * step;   // 第一个字在最上面(仿 PPT 竖排)
    const w = toWorld(cc, 0, ly);
    c.fillText(ch, w.x, w.y);
  });
  c.restore();

  // —— 选中: 尾部旋转手柄(加大便于触摸) ——
  if (isSel) {
    const tail = toWorld(cc, 0, AL / 2 + AW * 0.30);
    c.fillStyle = SEL_Y; c.strokeStyle = NAVY; c.lineWidth = Math.max(2.5, AW * 0.02);
    c.beginPath(); c.arc(tail.x, tail.y, AW * 0.16, 0, Math.PI * 2); c.fill(); c.stroke();
    // 手柄内画旋转箭头图标
    c.strokeStyle = NAVY; c.lineWidth = Math.max(2, AW * 0.028); c.lineCap = 'round';
    const hr = AW * 0.085;
    c.beginPath(); c.arc(tail.x, tail.y, hr, -0.6, Math.PI * 1.15); c.stroke();
    const ea = Math.PI * 1.15;
    c.beginPath();
    c.moveTo(tail.x + hr * Math.cos(ea), tail.y + hr * Math.sin(ea));
    c.lineTo(tail.x + hr * Math.cos(ea) + hr * 0.55 * Math.cos(ea - 0.5),
             tail.y + hr * Math.sin(ea) + hr * 0.55 * Math.sin(ea - 0.5));
    c.moveTo(tail.x + hr * Math.cos(ea), tail.y + hr * Math.sin(ea));
    c.lineTo(tail.x + hr * Math.cos(ea) + hr * 0.55 * Math.cos(ea + 0.5),
             tail.y + hr * Math.sin(ea) + hr * 0.55 * Math.sin(ea + 0.5));
    c.stroke();
    c.strokeStyle = 'rgba(255,210,77,.55)'; c.setLineDash([5, 5]); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(cc.x, cc.y); c.lineTo(tail.x, tail.y); c.stroke();
    c.setLineDash([]);
  }
}

/* ================= 命中测试 ================= */
function toLocal(a, p) {
  const cc = centerCtx(a);
  const dx = p.x - cc.x, dy = p.y - cc.y;
  const ca = Math.cos(-cc.rotA), sa = Math.sin(-cc.rotA);
  return { x: dx * ca - dy * sa, y: dx * sa + dy * ca };
}
function hitAnn(a, p) {
  const { AW, AL, RC } = dims(a);
  // 红圈/缺陷点附近容易点中
  if (Math.hypot(p.x - a.x, p.y - a.y) < Math.max(AW * 0.45, RC * 1.4)) return true;
  const lp = toLocal(a, p);
  const inside = pointInPoly(lp, arrowPoly(a));
  if (inside) return true;
  // 放宽: 包围盒
  return Math.abs(lp.x) <= AW * 0.75 && lp.y >= -AL * 0.6 && lp.y <= AL * 0.75;
}
function hitHandle(a, p) {
  const { AW, AL } = dims(a);
  const cc = centerCtx(a);
  const t = toWorld(cc, 0, AL / 2 + AW * 0.30);
  return Math.hypot(p.x - t.x, p.y - t.y) < AW * 0.42;   // 触摸区域放大
}

/* ================= 触摸交互 ================= */
let drag = null;   // {mode:'move'|'rotate', idx, sx,sy, ax,ay, startAng, startPtr}
cv.addEventListener('pointerdown', e => {
  if (!img) return;
  const rect = cv.getBoundingClientRect();
  const p = toImg(e.clientX - rect.left, e.clientY - rect.top);
  cv.setPointerCapture(e.pointerId);
  // 1) 旋转手柄
  if (sel >= 0 && anns[sel] && hitHandle(anns[sel], p)) {
    const a = anns[sel];
    // 以 tip(缺陷点)为轴心旋转: 尾部相对 tip 的角度 = ang + PI
    drag = { mode: 'rotate', idx: sel,
             startAng: a.ang, startPtr: Math.atan2(p.y - a.y, p.x - a.x) };
    return;
  }
  // 2) 命中已有标注 → 拖动
  for (let i = anns.length - 1; i >= 0; i--) {
    if (hitAnn(anns[i], p)) {
      sel = i; showSel();
      drag = { mode: 'move', idx: i, cx: e.clientX, cy: e.clientY, ax: anns[i].x, ay: anns[i].y };
      draw(); return;
    }
  }
  // 3) 空白处 + 已武装缺陷 → 放置新标注(tip=缺陷点)
  if (armed >= 0) {
    const w = img.naturalWidth, h = img.naturalHeight;
    const px = Math.max(0, Math.min(w, p.x)), py = Math.max(0, Math.min(h, p.y));
    // 默认箭头朝上(tip 朝上,身体在缺陷下方); 缺陷靠近顶部则翻转(tip 朝下)
    const ang = py < h * 0.30 ? Math.PI / 2 : -Math.PI / 2;
    const a = { def: armed, x: px, y: py, ang, s: 1 };
    anns.push(a); sel = anns.length - 1; showSel(); draw();
    return;
  }
  // 4) 空白 → 取消选中
  sel = -1; selBar.classList.add('hidden'); draw();
});
cv.addEventListener('pointermove', e => {
  if (!drag || !img) return;
  const rect = cv.getBoundingClientRect();
  const p = toImg(e.clientX - rect.left, e.clientY - rect.top);
  const a = anns[drag.idx];
  if (drag.mode === 'move') {   // 按屏幕位移计算, 舞台尺寸变化时不跳动
    a.x = Math.max(0, Math.min(img.naturalWidth, drag.ax + (e.clientX - drag.cx) / viewScale));
    a.y = Math.max(0, Math.min(img.naturalHeight, drag.ay + (e.clientY - drag.cy) / viewScale));
  } else { // rotate: 以 tip 为轴心, 尾部角度跟随指针
    const cur = Math.atan2(p.y - a.y, p.x - a.x);
    a.ang = drag.startAng + (cur - drag.startPtr);
  }
  draw();
});
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('pointercancel', () => { drag = null; });

function showSel() {
  if (sel < 0 || !anns[sel]) { selBar.classList.add('hidden'); return; }
  const d = DEFECTS[anns[sel].def];
  selName.innerHTML = `${d.km}<span class="cn">${d.cn}</span>`;
  selBar.classList.remove('hidden');
}

/* ================= 保存导出 ================= */
$('btnSave').onclick = async () => {
  if (!img) return;
  const out = document.createElement('canvas');
  out.width = img.naturalWidth; out.height = img.naturalHeight;
  const octx = out.getContext('2d');
  octx.drawImage(img, 0, 0);
  // 原图坐标直接绘制(不导出选中态)
  const bakSel = sel; sel = -1;
  anns.forEach(a => drawAnn(octx, a, false));
  sel = bakSel;
  // 日期角标
  const W = out.width, H = out.height;
  const today = new Date();
  const ds = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  octx.font = `700 ${Math.max(22, W*0.012)}px sans-serif`;
  octx.textAlign='right'; octx.textBaseline='bottom';
  octx.lineWidth=8; octx.strokeStyle='rgba(255,255,255,.85)'; octx.strokeText(ds,W-16,H-14);
  octx.fillStyle=NAVY; octx.fillText(ds,W-16,H-14);

  const blob = await new Promise(r => out.toBlob(r, 'image/png'));
  const fname = `QC不良照片_${new Date().toISOString().slice(0,10)}_${String(new Date().getHours()).padStart(2,'0')}${String(new Date().getMinutes()).padStart(2,'0')}.png`;
  if (navigator.canShare && navigator.canShare({ files: [new File([blob], fname, {type:'image/png'})] })) {
    try { await navigator.share({ files: [new File([blob], fname, {type:'image/png'})], title: fname }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = fname; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

/* ================= PWA ================= */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
resize();
