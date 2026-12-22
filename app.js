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

const RED = '#E0101A', NAVY = '#1A2233', WHITE = '#FFFFFF', SEL_Y = '#FFD24D';
const FONT = '"PingFang SC","Noto Sans SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';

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
function deselect() { sel = -1; selBar.classList.add('hidden'); }
if (sheetHandle) sheetHandle.onclick = () => {
  const open = sheetPanel.classList.contains('collapsed');
  if (open) deselect();               // 面板打开时照片区很小, 不再叠加编辑工具栏
  setSheet(open); draw();
};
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

/* ================= 撤销 · 自动草稿 · 确认框 ================= */
let undoStack = [];          // 撤销栈 (anns 的 JSON 快照)
let savedState = null;       // 最后一次保存时的标注; null = 这张照片还没保存过
let photoId = 0, photoTime = Date.now(), loadSeq = 0;
const snap = () => JSON.stringify(anns);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;   // 本地日期

function updateUndo() { $('btnUndo').disabled = !undoStack.length; }
function remember(before) {                 // 修改后调用, before = 修改前快照
  if (before === snap()) return;
  undoStack.push(before);
  if (undoStack.length > 50) undoStack.shift();
  updateUndo(); saveDraft();
}
function edit(change) { const before = snap(); change(); remember(before); draw(); }
$('btnUndo').onclick = () => {
  if (!undoStack.length) return;
  anns = JSON.parse(undoStack.pop()); sel = -1; selBar.classList.add('hidden');
  updateUndo(); saveDraft(); draw();
};

/* 确认框: onOk 在点击事件里同步执行, 才能打开相机/相册 */
function ask(title, msg, okText, onOk) {
  $('dlgTitle').textContent = title; $('dlgMsg').textContent = msg; $('dlgOk').textContent = okText;
  const close = () => $('dlg').classList.add('hidden');
  $('dlgOk').onclick = () => { close(); onOk(); };
  $('dlgCancel').onclick = close;
  $('dlg').onclick = e => { if (e.target === $('dlg')) close(); };
  $('dlg').classList.remove('hidden');
}
let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
}

/* 自动草稿: 照片 + 标注存在手机里 (IndexedDB), 意外关闭后可恢复 */
const draftDB = new Promise((ok, fail) => {
  const r = indexedDB.open('qc-photo', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('draft');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => fail(r.error);
}).catch(() => null);
async function draftPut(key, value) {
  try { (await draftDB).transaction('draft', 'readwrite').objectStore('draft').put(value, key); } catch (e) {}
}
async function draftGet(key) {
  try {
    const db = await draftDB;
    return await new Promise((ok, fail) => {
      const r = db.transaction('draft').objectStore('draft').get(key);
      r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
    });
  } catch (e) { return null; }
}
function saveDraft() { if (img) draftPut('marks', { id: photoId, anns: JSON.parse(snap()), saved: savedState }); }
async function restoreDraft() {
  const [photo, marks] = await Promise.all([draftGet('photo'), draftGet('marks')]);
  if (!photo || loadSeq) return;                        // 用户已经选了新照片
  if (marks && marks.id > photo.id) return;             // 新照片没能写进草稿 → 不恢复旧照片
  const m = marks && marks.id === photo.id ? marks : { anns: [], saved: null };
  if (m.saved === JSON.stringify(m.anns)) return;       // 已保存过 → 从空白开始
  loadFile(photo.blob, { id: photo.id, time: photo.time, anns: m.anns, saved: m.saved });
  toast('បានស្ដារការងារដែលមិនទាន់រក្សាទុក');
}

/* 照片日期: EXIF 拍摄时间 → 文件时间 → 现在 */
async function photoTimeOf(f) {
  try { const t = exifTime(new DataView(await f.slice(0, 262144).arrayBuffer())); if (t) return t; } catch (e) {}
  return f.lastModified || Date.now();
}
function exifTime(v) {
  if (v.getUint16(0) !== 0xFFD8) return null;                              // 只解析 JPEG
  for (let p = 2; p + 10 < v.byteLength; p += 2 + v.getUint16(p + 2)) {
    const marker = v.getUint16(p);
    if ((marker & 0xFF00) !== 0xFF00 || marker === 0xFFDA) break;
    if (marker !== 0xFFE1 || v.getUint32(p + 4) !== 0x45786966) continue;  // "Exif"
    const t = p + 10, le = v.getUint16(t) === 0x4949;
    const u16 = o => v.getUint16(t + o, le), u32 = o => v.getUint32(t + o, le);
    const find = (ifd, tag) => {
      for (let i = 0, n = u16(ifd); i < n; i++) if (u16(ifd + 2 + i * 12) === tag) return ifd + 2 + i * 12;
      return 0;
    };
    const ifd0 = u32(4), sub = find(ifd0, 0x8769);
    const entry = (sub && find(u32(sub + 8), 0x9003)) || find(ifd0, 0x0132);   // 拍摄时间
    if (!entry) return null;
    let s = '';
    for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(t + u32(entry + 8) + i));
    const m = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);
    return m && m[1] > '1990' ? new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]).getTime() : null;
  }
  return null;
}

/* ================= 图片载入 ================= */
async function loadFile(f, restore) {
  if (!f || !f.type.startsWith('image/')) return;
  const seq = ++loadSeq;
  const time = restore ? restore.time : await photoTimeOf(f);
  const url = URL.createObjectURL(f);
  const im = new Image();
  im.onload = () => {
    URL.revokeObjectURL(url);
    if (seq !== loadSeq) return;
    img = im; photoTime = time; photoId = restore ? restore.id : Date.now();
    anns = restore ? restore.anns : []; savedState = restore ? restore.saved : null;
    undoStack = []; updateUndo(); sel = -1; armed = -1; view.scale = null;
    btns.forEach(b => b.classList.remove('armed'));
    placeHint.classList.add('hidden'); selBar.classList.add('hidden');
    emptyHint.classList.add('hidden');
    $('btnSave').disabled = false;
    updateArmedLabel();
    if (defectSearch) { defectSearch.value = ''; applyFilter(); }
    setSheet(!restore);   // បើកបញ្ជីកំហុសភ្លាមៗសម្រាប់រូបថ្មី; ពេលស្ដារការងារ បង្ហាញរូបវិញ
    if (!restore) { draftPut('photo', { id: photoId, blob: f, time }); saveDraft(); }
    resize(); draw();
  };
  im.onerror = () => { URL.revokeObjectURL(url); toast('មិនអាចបើករូបនេះបានទេ'); };
  im.src = url;
}
/* 换照片前, 如有未保存的标注先确认 */
function pickPhoto(input) {
  if (anns.length && savedState !== snap())
    ask('មានសញ្ញាមិនទាន់រក្សាទុក', `រូបថ្មីនឹងជំនួសរូបនេះ ហើយសញ្ញា ${anns.length} នឹងបាត់។`, 'បន្ត', () => input.click());
  else input.click();
}
$('btnPhoto').onclick = () => pickPhoto(fileInput);           // 后置相机优先
$('btnGallery').onclick = () => pickPhoto(fileAny);           // 从相册选图
const _bpe = $('btnPhotoEmpty'), _bge = $('btnGalleryEmpty');   // ប៊ូតុងធំក្នុង empty state
if (_bpe) _bpe.onclick = () => pickPhoto(fileInput);
if (_bge) _bge.onclick = () => pickPhoto(fileAny);
fileInput.onchange = e => { loadFile(e.target.files[0]); e.target.value=''; };
fileAny.onchange = e => { loadFile(e.target.files[0]); e.target.value=''; };

$('btnClear').onclick = () => {
  if (!anns.length) return;
  ask('លុបសញ្ញាទាំងអស់?', `សញ្ញាទាំង ${anns.length} នឹងត្រូវលុប។ បើច្រឡំ ចុច «ត្រឡប់» ដើម្បីយកមកវិញ។`, 'លុបទាំងអស់',
    () => edit(() => { anns = []; sel = -1; selBar.classList.add('hidden'); }));
};
$('btnDel').onclick = () => { if (sel >= 0) edit(() => { anns.splice(sel, 1); sel = -1; selBar.classList.add('hidden'); }); };
function zoomSel(f) {
  if (sel < 0 || !anns[sel]) return;
  edit(() => { const a = anns[sel]; a.s = Math.max(0.5, Math.min(2.5, (a.s || 1) * f)); });
}
$('btnZoomIn').onclick = () => zoomSel(1.18);
$('btnZoomOut').onclick = () => zoomSel(1 / 1.18);
$('btnRot').onclick = () => {   // 每按一次顺时针转 45°
  if (sel < 0 || !anns[sel]) return;
  edit(() => { anns[sel].ang += Math.PI / 4; });
};
$('btnDone').onclick = () => { deselect(); armed = -1; btns.forEach(b=>b.classList.remove('armed')); placeHint.classList.add('hidden'); updateArmedLabel(); setSheet(true); draw(); };

/* ================= 视图变换 (双指缩放 · 平移) ================= */
// view.scale = null → 整张照片适应舞台; 否则为放大后的缩放值 (屏幕px / 图片px)
// view.cx, cy = 舞台中心对应的图片坐标 → 舞台尺寸变化时画面不跳
const view = { scale: null, cx: 0, cy: 0 };
const MAX_ZOOM = 8;                                  // 相对"整张"的最大倍数
const fitScale = r => Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
function resize() {
  const r = stage.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr);
  cv.height = Math.round(r.height * dpr);
  if (img) fit();
}
new ResizeObserver(() => { resize(); draw(); }).observe(stage);   // 画布跟随舞台尺寸(选中栏出现/旋转屏幕)

function fit() {
  const r = stage.getBoundingClientRect(), base = fitScale(r);
  if (view.scale && view.scale <= base * 1.02) view.scale = null;
  viewScale = view.scale || base;                    // 舞台变化时保持放大倍率不变
  // 放大时不能把照片拖出画面; 照片比舞台小的方向保持居中
  const center = (c, size, room) => {
    const half = room / 2 / viewScale;
    return !view.scale || size <= half * 2 ? size / 2 : Math.max(half, Math.min(size - half, c));
  };
  view.cx = center(view.cx, img.naturalWidth, r.width);
  view.cy = center(view.cy, img.naturalHeight, r.height);
  viewOx = r.width / 2 - view.cx * viewScale;
  viewOy = r.height / 2 - view.cy * viewScale;
}
function toImg(sx, sy) { return { x: (sx - viewOx) / viewScale, y: (sy - viewOy) / viewScale }; }
/* 缩放到 scale, 并让图片点 p 落在舞台的 q 处 */
function zoomTo(scale, p, q) {
  const r = stage.getBoundingClientRect(), base = fitScale(r);
  view.scale = Math.max(base, Math.min(base * MAX_ZOOM, scale));
  view.cx = p.x - (q.x - r.width / 2) / view.scale;
  view.cy = p.y - (q.y - r.height / 2) / view.scale;
  fit(); redraw();
}
let raf = 0;                                          // 手势中每帧最多重绘一次
function redraw() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); }
$('btnFit').onclick = () => { view.scale = null; fit(); draw(); };

/* ================= 箭头几何与样式 =================
   局部坐标: 原点在箭头中心, 箭头朝上(tip 朝 -Y).  世界: (a.x, a.y)=缺陷点, ang=中心→tip 方向.
   所有尺寸由字号 fs 推导 → 字与箭头比例固定; 缺陷名越长箭杆越长, 字号不缩小.          */
const measureCtx = document.createElement('canvas').getContext('2d');
function dims(a) {
  const fs = Math.min(img.naturalWidth, img.naturalHeight) * 0.052 * (a.s || 1);
  const cn = DEFECTS[a.def].cn;
  // 接近竖直(±25°) → 逐字竖排; 其他角度 → 整行沿箭杆排
  const upright = Math.abs(Math.cos(a.ang)) < 0.42;
  measureCtx.font = `700 ${fs}px ${FONT}`;
  const textLen = upright ? [...cn].length * fs * 1.08 : measureCtx.measureText(cn).width;
  const W = fs * 1.7;                               // 箭杆宽
  const HW = fs * 3.15;                             // 箭头宽
  const HL = fs * 1.55;                             // 箭头长
  const SL = Math.max(fs * 3, textLen + fs * 0.8);  // 箭杆长
  const RC = fs * 1.15;                             // 缺陷红圈半径
  return { fs, cn, upright, W, HW, HL, SL, AL: HL + SL, RC };
}
/* 局部(箭头朝上,中心原点) → 世界 */
function toWorld(c, lx, ly) {
  const ca = Math.cos(c.rotA), sa = Math.sin(c.rotA);
  return { x: c.x + lx * ca - ly * sa, y: c.y + lx * sa + ly * ca };
}
function centerCtx(a) {
  const { AL, RC, fs } = dims(a);
  const d = RC + fs * 0.35 + AL / 2;                // tip 停在红圈外, 不盖住缺陷
  return { x: a.x - Math.cos(a.ang) * d, y: a.y - Math.sin(a.ang) * d, rotA: a.ang + Math.PI / 2 };
}
function arrowPoly(a) {
  const { W, HW, HL, AL } = dims(a);
  const top = -AL / 2, neck = top + HL, end = AL / 2;
  return [[0, top], [-HW / 2, neck], [-W / 2, neck], [-W / 2, end], [W / 2, end], [W / 2, neck], [HW / 2, neck]];
}
/* 圆角多边形 */
function roundPath(c, pts, radii) {
  const n = pts.length;
  c.beginPath();
  c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  pts.forEach((p, i) => { const q = pts[(i + 1) % n]; c.arcTo(p[0], p[1], q[0], q[1], radii[i]); });
  c.closePath();
}
/* 放置方向: 默认箭身在缺陷下方; 会超出图片时依次试 上方 / 右侧 / 左侧, 角落处用斜向 */
function autoAngle(def, x, y) {
  let best = -Math.PI / 2, bestOut = Infinity;
  const P = Math.PI;
  for (const ang of [-P / 2, P / 2, P, 0, -3 * P / 4, -P / 4, 3 * P / 4, P / 4]) {
    const a = { def, x, y, ang, s: 1 };
    const c = centerCtx(a), pad = dims(a).fs * 0.2;
    const out = Math.max(...arrowPoly(a).map(([lx, ly]) => {
      const p = toWorld(c, lx, ly);
      return Math.max(pad - p.x, pad - p.y, p.x + pad - img.naturalWidth, p.y + pad - img.naturalHeight);
    }));
    if (out <= 0) return ang;
    if (out < bestOut) { bestOut = out; best = ang; }
  }
  return best;
}

/* ================= 绘制 ================= */
function draw() {
  const r = stage.getBoundingClientRect();
  $('btnClear').disabled = !anns.length;
  if (img && markerCountEl) { markerCountEl.textContent = anns.length + ' សញ្ញា'; markerCountEl.classList.add('count'); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, r.width, r.height);
  if (!img) return;
  ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, dpr * viewOx, dpr * viewOy);
  ctx.drawImage(img, 0, 0);
  // 日期角标(与报告一致)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ds = ymd(new Date(photoTime));
  ctx.font = `700 ${Math.max(13, r.width*0.022)}px sans-serif`;
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.strokeText(ds, r.width-10, r.height-8);
  ctx.fillStyle = NAVY; ctx.fillText(ds, r.width-10, r.height-8);
  ctx.textAlign = 'left';
  // 标注
  ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, dpr * viewOx, dpr * viewOy);
  anns.forEach((a, i) => drawAnn(ctx, a, i === sel));
  if (!drag && !pinch && !(pan && pan.moved)) placeSelBar();   // 手势进行中工具栏不跳动
  // "整张照片"按钮: 放大时显示, 不被下方工具栏挡住
  const fitBtn = $('btnFit');
  fitBtn.classList.toggle('hidden', !view.scale);
  fitBtn.style.bottom = !selBar.classList.contains('hidden') && !selBar.classList.contains('top') ? selBar.offsetHeight + 20 + 'px' : '';
}

function drawAnn(c, a, isSel) {
  const { fs, cn, upright, HL, SL, AL, RC } = dims(a);
  const cc = centerCtx(a);
  const edge = isSel ? SEL_Y : WHITE;
  // 阴影以画布像素为单位 → 乘当前缩放, 使屏幕预览与保存的图片一致
  const t = c.getTransform(), k = Math.hypot(t.a, t.b);
  // 手势进行中屏幕上不画阴影 (放大时阴影很耗性能, 会卡顿)
  const moving = c === ctx && (pinch || (drag && drag.moved) || (pan && pan.moved));
  const shadow = () => { if (moving) return; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = fs * 0.3 * k; c.shadowOffsetY = fs * 0.1 * k; };

  // —— 缺陷红圈 (中心不打点, 避免盖住针眼等小缺陷) ——
  c.save(); shadow();
  c.strokeStyle = edge; c.lineWidth = fs * 0.38;
  c.beginPath(); c.arc(a.x, a.y, RC, 0, Math.PI * 2); c.stroke();
  c.restore();
  c.strokeStyle = RED; c.lineWidth = fs * 0.18;
  c.beginPath(); c.arc(a.x, a.y, RC, 0, Math.PI * 2); c.stroke();

  // —— 箭头: 圆角 + 白边 + 阴影 ——
  c.save();
  c.translate(cc.x, cc.y); c.rotate(cc.rotA);
  roundPath(c, arrowPoly(a), [.12, .08, .12, .45, .45, .12, .08].map(r => r * fs));
  c.lineJoin = 'round';
  c.strokeStyle = edge; c.lineWidth = fs * (isSel ? 0.42 : 0.28);
  c.save(); shadow(); c.stroke(); c.restore();
  c.fillStyle = RED; c.fill();
  c.restore();

  // —— 白色中文: 永远从上到下 / 从左到右, 不会倒置 ——
  const mid = toWorld(cc, 0, -AL / 2 + HL + SL / 2 - fs * 0.1);
  c.save();
  c.font = `700 ${fs}px ${FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = WHITE;
  if (upright) {
    const flip = Math.sin(a.ang) < 0 ? -1 : 1;      // (ux,uy) 始终指向屏幕下方
    const ux = Math.cos(a.ang) * flip, uy = Math.sin(a.ang) * flip;
    const chars = [...cn];
    chars.forEach((ch, i) => {
      const d = (i - (chars.length - 1) / 2) * fs * 1.08;
      c.fillText(ch, mid.x + ux * d, mid.y + uy * d);
    });
  } else {
    c.translate(mid.x, mid.y);
    c.rotate(Math.cos(a.ang) < 0 ? a.ang + Math.PI : a.ang);
    c.fillText(cn, 0, 0);
  }
  c.restore();

  if (isSel) drawHandle(c, a);
}

/* —— 选中: 尾部旋转手柄 (屏幕上至少约 13px 半径) —— */
function handleOf(a) {
  const { AL, fs } = dims(a);
  const r = Math.min(Math.max(fs * 0.55, 13 / viewScale), 18 / viewScale);   // 屏幕上 13–18px
  return { ...toWorld(centerCtx(a), 0, AL / 2 + fs * 0.3 + r), r };
}
function drawHandle(c, a) {
  const { x, y, r } = handleOf(a);
  c.fillStyle = SEL_Y; c.strokeStyle = NAVY; c.lineWidth = r * 0.12;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.stroke();
  const h = r * 0.5, e = Math.PI * 1.15;
  c.lineWidth = r * 0.17; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, h, -0.6, e); c.stroke();
  const ex = x + h * Math.cos(e), ey = y + h * Math.sin(e);
  c.beginPath();
  c.moveTo(ex, ey); c.lineTo(ex + h * .55 * Math.cos(e - .5), ey + h * .55 * Math.sin(e - .5));
  c.moveTo(ex, ey); c.lineTo(ex + h * .55 * Math.cos(e + .5), ey + h * .55 * Math.sin(e + .5));
  c.stroke();
}

/* ================= 命中测试 ================= */
function toLocal(a, p) {
  const cc = centerCtx(a);
  const dx = p.x - cc.x, dy = p.y - cc.y;
  const ca = Math.cos(-cc.rotA), sa = Math.sin(-cc.rotA);
  return { x: dx * ca - dy * sa, y: dx * sa + dy * ca };
}
function hitAnn(a, p) {
  const { HW, AL, RC, fs } = dims(a);
  const tol = 22 / viewScale, edge = fs * 0.25;     // 触摸容差 = 屏幕 22px; edge = 箭头白边
  if (Math.hypot(p.x - a.x, p.y - a.y) < Math.max(RC * 1.3, tol)) return true;
  const lp = toLocal(a, p);
  return Math.abs(lp.x) <= Math.max(HW / 2 + edge, tol) && Math.abs(lp.y) <= AL / 2 + Math.max(tol / 2, edge);
}
function hitHandle(a, p) {
  const h = handleOf(a);
  return Math.hypot(p.x - h.x, p.y - h.y) < Math.max(h.r * 1.4, 22 / viewScale);
}

/* ================= 触摸交互 =================
   单指: 拖动标注 / 旋转手柄 / 空白处点按(放置·取消选中) / 放大后空白处拖动 = 平移
   双指: 缩放 + 平移.   放置在抬手时才发生, 所以缩放时不会误放标注.          */
let drag = null;     // {mode:'move'|'rotate', id, idx, before, prevSel, t, moved, cx,cy, ax,ay, startAng, startPtr}
let pan = null;      // 空白处单指 {id, x, y, cx, cy, moved}; moved=false 抬手即为点按
let pinch = null;    // {d, scale, p}   p = 两指中点下的图片坐标
const fingers = new Map();   // pointerId → 舞台坐标

const stagePt = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function twoFingers() {
  const [a, b] = [...fingers.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}
function startPinch() {
  if (!sheetPanel.classList.contains('collapsed')) { setSheet(false); resize(); }   // 收起面板, 照片区更大
  const { d, m } = twoFingers();
  pan = null; pinch = { d, scale: viewScale, p: toImg(m.x, m.y) };
  draw();
}
/* 第二根手指紧接着落下 = 要缩放: 撤回第一根手指刚做的选中/移动 */
function abortDrag() {
  if (!drag) return;
  anns = JSON.parse(drag.before); sel = drag.prevSel; drag = null;
  showSel(); draw();
}

cv.addEventListener('pointerdown', e => {
  if (!img) return;
  if (e.isPrimary) { endDrag(); fingers.clear(); pan = pinch = null; }   // 新的一次触摸
  const q = stagePt(e), p = toImg(q.x, q.y);
  fingers.set(e.pointerId, q);
  cv.setPointerCapture(e.pointerId);
  if (fingers.size > 1) {
    // 已经在拖动箭头时多出来的触摸(手掌/握持)忽略; 刚按下就来第二指 = 缩放
    if (drag && drag.moved && e.timeStamp - drag.t > 350) { fingers.delete(e.pointerId); return; }
    if (fingers.size === 2) { abortDrag(); startPinch(); }
    return;
  }
  const start = { id: e.pointerId, before: snap(), prevSel: sel, t: e.timeStamp };
  // 1) 旋转手柄
  if (sel >= 0 && anns[sel] && hitHandle(anns[sel], p)) {
    const a = anns[sel];
    // 以 tip(缺陷点)为轴心旋转: 尾部相对 tip 的角度 = ang + PI
    drag = { ...start, mode: 'rotate', idx: sel,
             startAng: a.ang, startPtr: Math.atan2(p.y - a.y, p.x - a.x) };
    return;
  }
  // 2) 命中已有标注 → 拖动
  for (let i = anns.length - 1; i >= 0; i--) {
    if (hitAnn(anns[i], p)) {
      sel = i;
      if (sheetPanel.classList.contains('collapsed')) showSel(); else selBar.classList.add('hidden');
      drag = { ...start, mode: 'move', idx: i, cx: e.clientX, cy: e.clientY, ax: anns[i].x, ay: anns[i].y };
      draw(); return;
    }
  }
  // 3) 空白处: 抬手时才决定是点按还是平移
  pan = { id: e.pointerId, x: q.x, y: q.y, cx: view.cx, cy: view.cy, moved: false };
});
/* 空白处点按: 已武装缺陷 → 放置新标注(tip=缺陷点); 否则取消选中 */
function tapAt(x, y) {
  if (armed < 0) { deselect(); draw(); return; }
  const p = toImg(x, y), w = img.naturalWidth, h = img.naturalHeight;
  const px = Math.max(0, Math.min(w, p.x)), py = Math.max(0, Math.min(h, p.y));
  const ang = autoAngle(armed, px, py);   // 保证整个箭头在图片内
  const before = snap();
  anns.push({ def: armed, x: px, y: py, ang, s: 1 }); sel = anns.length - 1;
  setSheet(false); remember(before); showSel(); draw();
}
cv.addEventListener('pointermove', e => {
  if (!img || !fingers.has(e.pointerId)) return;
  const q = stagePt(e);
  fingers.set(e.pointerId, q);
  if (pinch) {
    if (fingers.size < 2) return;
    const { d, m } = twoFingers();
    zoomTo(pinch.scale * d / pinch.d, pinch.p, m);
    return;
  }
  if (pan && pan.id === e.pointerId) {
    const dx = q.x - pan.x, dy = q.y - pan.y;
    if (!pan.moved && Math.hypot(dx, dy) < 12) return;
    pan.moved = true;
    if (view.scale) { view.cx = pan.cx - dx / viewScale; view.cy = pan.cy - dy / viewScale; fit(); redraw(); }
    return;
  }
  if (!drag || drag.id !== e.pointerId) return;
  const p = toImg(q.x, q.y);
  const a = anns[drag.idx];
  if (drag.mode === 'move') {   // 按屏幕位移计算, 舞台尺寸变化时不跳动
    const dx = e.clientX - drag.cx, dy = e.clientY - drag.cy;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;   // 轻点时的手指抖动不算移动
    drag.moved = true;
    a.x = Math.max(0, Math.min(img.naturalWidth, drag.ax + dx / viewScale));
    a.y = Math.max(0, Math.min(img.naturalHeight, drag.ay + dy / viewScale));
  } else { // rotate: 以 tip 为轴心, 尾部角度跟随指针
    drag.moved = true;
    const cur = Math.atan2(p.y - a.y, p.x - a.x);
    a.ang = drag.startAng + (cur - drag.startPtr);
  }
  redraw();
});
function endDrag() {
  if (!drag) return;
  const { before, moved } = drag; drag = null;
  remember(before);
  if (!sheetPanel.classList.contains('collapsed')) {   // 缺陷面板开着
    if (moved) deselect();                  // 拖动: 版面保持原样, 照片不跳
    else { setSheet(false); showSel(); }    // 点按: 收起面板进入编辑
  }
  draw();
}
function lift(e) {
  if (!fingers.delete(e.pointerId)) return;
  if (pinch) {
    if (fingers.size >= 2) { startPinch(); return; }
    pinch = null;
    const [rest] = fingers;          // 剩下的一指只能平移, 不会放置标注
    if (rest) pan = { id: rest[0], x: rest[1].x, y: rest[1].y, cx: view.cx, cy: view.cy, moved: true };
    else pan = null;
    draw(); return;
  }
  if (pan && pan.id === e.pointerId) {
    const { x, y, moved } = pan; pan = null;
    if (!moved && e.type === 'pointerup') tapAt(x, y); else draw();
    return;
  }
  if (drag && drag.id === e.pointerId) endDrag();
}
cv.addEventListener('pointerup', lift);
cv.addEventListener('pointercancel', lift);
stage.addEventListener('contextmenu', e => e.preventDefault());   // 长按瞄准时不弹菜单

function showSel() {
  if (sel < 0 || !anns[sel]) { selBar.classList.add('hidden'); return; }
  const d = DEFECTS[anns[sel].def];
  selName.innerHTML = `${d.km}<span class="cn">${d.cn}</span>`;
  selBar.classList.remove('hidden');
  placeSelBar();
}
/* 工具栏默认在下方; 会挡住选中的箭头(含旋转手柄)时移到上方 */
function placeSelBar() {
  let top = false;
  if (sel >= 0 && anns[sel] && !selBar.classList.contains('hidden')) {
    const a = anns[sel], c = centerCtx(a), { RC } = dims(a), h = handleOf(a);
    const bar = selBar.offsetHeight + 14, H = stage.clientHeight;
    const onScreen = y => Math.max(0, Math.min(H, viewOy + y * viewScale));   // 放大后只算看得见的部分
    const ys = arrowPoly(a).map(([x, y]) => toWorld(c, x, y).y)
      .concat(a.y - RC, a.y + RC, h.y - h.r, h.y + h.r).map(onScreen);
    const y0 = Math.min(...ys), y1 = Math.max(...ys), r0 = onScreen(a.y - RC), r1 = onScreen(a.y + RC);
    const overlap = (u, v, from, to) => Math.max(0, Math.min(v, to) - Math.max(u, from));
    const hidden = (from, to) => overlap(y0, y1, from, to) + 3 * overlap(r0, r1, from, to);   // 缺陷红圈优先露出
    top = hidden(H - bar, H) > hidden(0, bar);
  }
  selBar.classList.toggle('top', top);
  placeHint.style.visibility = top ? 'hidden' : '';
}

/* ================= 保存导出 (JPG) ================= */
// 安卓/电脑: 点一次直接下载到手机 (相册的 Download 相簿), 然后弹出成功提示.
// iPhone/iPad: 网页不能直接写入相册, 只能经系统分享菜单里的"存储图像".
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function freeName(base) {      // 同名文件会让手机问"是否再次下载" → 重名时加 _2, _3
  let used = [];
  try { used = JSON.parse(localStorage.getItem('qc-names')) || []; } catch (e) {}
  let name = base + '.jpg';
  for (let n = 2; used.includes(name); n++) name = `${base}_${n}.jpg`;
  try { localStorage.setItem('qc-names', JSON.stringify([...used, name].slice(-300))); } catch (e) {}
  return name;
}
let popTimer;
function showSaved(title, sub) {
  const p = $('savedPop');
  $('savedTitle').textContent = title; $('savedSub').textContent = sub;
  p.classList.add('hidden'); void p.offsetWidth; p.classList.remove('hidden');   // 连续保存时重新弹出
  clearTimeout(popTimer); popTimer = setTimeout(() => p.classList.add('hidden'), 2000);
}

let saving = false, justSaved = '';
$('btnSave').onclick = async () => {
  const pid = photoId, state = snap();
  if (!img || saving || justSaved === pid + state) return;     // 连点两下只下载一次
  saving = true; $('btnSave').disabled = true;
  try {
    const out = document.createElement('canvas');
    out.width = img.naturalWidth; out.height = img.naturalHeight;
    const octx = out.getContext('2d');
    octx.fillStyle = '#fff'; octx.fillRect(0, 0, out.width, out.height);   // JPG 没有透明色
    octx.drawImage(img, 0, 0);
    // 原图坐标直接绘制(不导出选中态)
    anns.forEach(a => drawAnn(octx, a, false));
    // 日期角标 = 照片日期
    const W = out.width, H = out.height, d = new Date(photoTime), ds = ymd(d);
    octx.font = `700 ${Math.max(22, W*0.012)}px sans-serif`;
    octx.textAlign='right'; octx.textBaseline='bottom';
    octx.lineWidth=8; octx.strokeStyle='rgba(255,255,255,.85)'; octx.strokeText(ds,W-16,H-14);
    octx.fillStyle=NAVY; octx.fillText(ds,W-16,H-14);

    const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', 0.9));
    if (!blob) throw new Error('toBlob');
    const base = `QC不良照片_${ds}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const done = (title, sub) => {
      justSaved = pid + state; setTimeout(() => { justSaved = ''; }, 1500);
      showSaved(title, sub);
      if (pid === photoId) { savedState = state; saveDraft(); }
    };
    if (isIOS) {
      const file = new File([blob], base + '.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); done('ជោគជ័យ', ''); return; }
        catch (e) { if (e.name === 'AbortError') return; }
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = freeName(base); a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    done('ទាញយកបានជោគជ័យ', isIOS ? 'រកមើលក្នុង Files → Downloads' : 'រកមើលក្នុង Gallery → Download');
  } catch (e) {
    toast('❌ រក្សាទុកមិនបាន សូមសាកម្ដងទៀត');
  } finally {
    saving = false; $('btnSave').disabled = !img;
  }
};

/* ================= PWA ================= */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
resize();
restoreDraft();
