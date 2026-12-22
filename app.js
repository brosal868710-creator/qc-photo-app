/* QC 不良照片标注 PWA — ថតរូប → ជ្រើសកំហុស → ចុចដាក់ព្រួញ+អក្សរចិន → រក្សាទុក
   រចនាសញ្ញា: ប្រអប់ព្រួញក្រហម (block arrow) + អក្សរចិនពណ៌ស + ស្លាកអក្សរខ្មែរតូចក្បែរព្រួញ */
'use strict';

/* ================= 数据: 3 个组的不良 (ខ្មែរ = ជម្រើស UI, 中文 = លើរូប) ================= */
const GROUPS = {
  weld:   { km: 'ផ្សា',        cn: '焊接组' },
  primer: { km: 'បាញ់ទ្រនាប់',   cn: '底漆组' },
  paint:  { km: 'បាញ់ថ្នាំ',      cn: '喷漆组' },
};
// 草稿按下标记录缺陷: 已有条目不要插入、删除或换顺序;
// 新增缺陷请在最后另写一行 addDefects('组', [['中文', 'ខ្មែរ']]);
const DEFECTS = [];
const addDefects = (g, list) => list.forEach(([cn, km]) => DEFECTS.push({ g, cn, km }));
addDefects('weld', [
  ['开裂', 'ផ្សាប្រេះសាច់បំពង់'],
  ['焊破', 'ផ្សាធ្លុះសាច់បំពង់'],
  ['漏焊', 'ភ្លេចថ្នេរផ្សា'],
  ['针眼', 'ភ្នែកម្ជុល'],
  ['凹陷', 'ស្នាមផត'],
  ['管料搭接偏心', 'មុខតំណរផ្សាខុសគ្នា'],
  ['鱼眼/熔坑', 'ភ្នែកត្រី'],
  ['电击伤', 'ផ្សាឆេះម៉ាស់'],
  ['焊道偏心', 'ផ្សាខុសវៀច'],
  ['起止点不良', 'ចំណុចផ្តើមបញ្ចប់ខុស'],
  ['宽窄不一', 'ទំហំថ្នេរផ្សាខុសគ្នា'],
  ['鱼鳞片间隙', 'គម្លាតស្រកាត្រី'],
  ['鱼鳞片宽度', 'ទំហំស្រកាត្រី'],
  ['堆焊', 'ប៉ោងខ្ពស់ពេក'],
  ['咬边', 'ផ្សាស៊ីសាច់បំពង់'],
  ['焊道重叠', 'ស្រកាត្រីផ្សាពីរដង'],
  ['填充不足', 'ផ្សាអត់ដល់គ្នា'],
  ['碰刮伤', 'ស្នាមដាច់សាច់បំពង់'],
  ['焊渣', 'ផ្សាបែកទឹកអន្សា'],
]);
addDefects('primer', [
  ['针眼', 'ភ្នែកម្ជុល'],
  ['凹陷', 'ផត'],
  ['碰刮伤', 'ស្នាមដាច់សាច់បំពង់'],
  ['磨痕印', 'ស្នាមខាត់'],
  ['凸起过高', 'ប៉ោងខ្ពស់ពេក'],
  ['漏装防漆螺丝', 'ភ្លេចដាក់ខ្ចៅការពារ'],
  ['开裂', 'ផ្សាប្រេះសាច់បំពង់'],
  ['焊破', 'ផ្សាធ្លុះសាច់បំពង់'],
  ['漏焊', 'ភ្លេចថ្នេរផ្សា'],
  ['鱼眼/熔坑', 'ភ្នែកត្រី'],
  ['电击伤', 'ផ្សាឆេះម៉ាស់'],
  ['焊道错位', 'ផ្សាខុសកន្លែង'],
  ['起止点不良', 'ចំណុចផ្តើមនិងបញ្ចប់មិនល្អ'],
  ['宽窄不一', 'ទំហំថ្នេរផ្សាខុសគ្នា'],
  ['鱼鳞片间隙', 'គម្លាតស្រកាត្រី'],
  ['咬边', 'ផ្សាស៊ីសាច់បំពង់'],
  ['焊道重叠', 'ថ្នេរផ្សាត្រួតលើគ្នា'],
  ['焊渣', 'ផ្សាបែកទឹកអន្សា'],
  ['硼砂残留', 'សំណល់ទឹកអន្សា'],
  ['铜焊虚焊、缺铜、溢铜', 'ផ្សាស្ពាន់ផ្សាដែក/ទឹកអន្សាស្ពាន់ខ្វះ /ហៀរ'],
  ['皮膜不可有水锈', 'ការជម្រះមិនអាចមានកំណទឹកអាស៊ីត'],
  ['漏倒角', 'ភ្លេចឃ្វាលមាត់កាត់'],
  ['管料弯曲变形', 'ចំណុចកោងបំពង់ទីបវៀច'],
  ['泥板取付歪斜', 'ខ្ចៅកាត់តាប៊ូវៀច'],
]);
addDefects('paint', [
  ['标纸对齐度', 'កម្រិតស៊ីមេទ្រីគ្នា'],
  ['渗色/锯齿状', 'ស្ថានភាពធ្មេញរណា'],
  ['起泡', 'ហើបចូលខ្យល់'],
  ['鱼眼', 'ភ្នែកត្រី'],
  ['碰刮伤', 'ស្នាមដាច់សាច់បំពង់'],
  ['标纸不良', 'តែមមិនល្អ'],
  ['凹陷', 'ផត'],
  ['修补痕', 'ស្នាមកែរ'],
  ['杂质', 'ជាប់កំទេចគ្រាប់ខ្សាច់'],
  ['脏污', 'ប្រលាក់'],
  ['标纸位置不对', 'ទីតាំងតែមមិនត្រឹមត្រូវ'],
  ['标纸不对称', 'តែមមិនត្រូវស៊ីគ្នា'],
  ['标纸缺失', 'តែមដាច់រលាត់'],
  ['雾面', 'ផ្ទៃព្រាល/លាយពណ៌'],
  ['橘皮', 'ជ្រួញ'],
  ['针孔', 'រន្ធស្រមោច'],
  ['消光不良', 'ទឹកស្រអាប់មិនល្អ'],
  ['防漆不良', 'ការពារទឹកថ្នាំមិនល្អ'],
  ['流垂', 'ហូរជ្រាប'],
  ['漏喷金油', 'ភ្លេចបាញ់ទឹករលោង'],
  ['色差', 'ខុសពណ៌'],
  ['喷涂不良', 'បាញ់ថ្នាំមិនបានល្អ'],
  ['波浪型贴标', 'តែមបិទរលក'],
  ['微划伤', 'ស្នាមកូត'],
  ['残留物', 'សំណល់'],
]);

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

/* ===== Bottom sheet: ប៊ូតុងក្រុម + ស្វែងរកកំហុស + ចំនួនសញ្ញា ===== */
const sheetPanel = $('defectPanel'), sheetHandle = $('sheetHandle'), markerCountEl = $('markerCount');
const defectSearch = $('defectSearch'), noDefectEl = $('noDefect');
let group = 'weld';                       // 当前组; 记在手机里, 下次打开还是自己的组
try { const g = localStorage.getItem('qc-group'); if (g in GROUPS) group = g; } catch (e) {}

const tabs = Object.entries(GROUPS).map(([id, g]) => {
  const b = document.createElement('button');
  b.className = 'group-tab'; b.dataset.group = id;
  b.innerHTML = `<span class="km">${g.km}</span><span class="cn">${g.cn}<i class="chev">⌃</i></span>`;
  b.onclick = () => pickGroup(id);
  $('groupTabs').appendChild(b);
  return b;
});
function setSheet(open) {
  sheetPanel.classList.toggle('collapsed', !open);
  sheetHandle.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function openSheet() { deselect(); setSheet(true); draw(); }   // 面板打开时照片区很小, 不再叠加编辑工具栏
function applyFilter() {
  const q = defectSearch.value.trim().toLowerCase();
  let visible = 0;
  btns.forEach((b, i) => {
    const show = DEFECTS[i].g === group && (!q || b.dataset.search.includes(q));
    b.style.display = show ? '' : 'none'; if (show) visible++;
  });
  noDefectEl.classList.toggle('hidden', visible > 0);
}
function showGroup() {
  tabs.forEach(t => { const on = t.dataset.group === group; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); });
  sheetPanel.dataset.group = group;       // 缺陷按钮用本组颜色
  applyFilter();
}
function pickGroup(id) {
  if (id === group && !sheetPanel.classList.contains('collapsed')) { setSheet(false); draw(); return; }   // 再点一次收起
  if (id !== group) {
    group = id;
    try { localStorage.setItem('qc-group', id); } catch (e) {}
    if (armed >= 0 && DEFECTS[armed].g !== id) disarm();       // 换组后不会误放别组的缺陷
    defectSearch.value = ''; showGroup(); grid.scrollTop = 0;
  }
  openSheet();
}
function disarm() { armed = -1; btns.forEach(b => b.classList.remove('armed')); placeHint.classList.add('hidden'); }
function deselect() { sel = -1; selBar.classList.add('hidden'); }
sheetHandle.onclick = () => {
  if (sheetPanel.classList.contains('collapsed')) openSheet(); else { setSheet(false); draw(); }
};
defectSearch.addEventListener('input', applyFilter);
showGroup();

function arm(i) {
  armed = (armed === i) ? -1 : i;   // 再点一次取消
  sel = -1;
  btns.forEach((b, j) => b.classList.toggle('armed', j === armed));
  selBar.classList.add('hidden');
  if (armed >= 0 && img) {
    placeHint.textContent = `ចុចលើរូបដើម្បីដាក់៖ ${DEFECTS[armed].km} · ${DEFECTS[armed].cn}`;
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
    undoStack = []; updateUndo(); deselect(); disarm(); view.scale = null;
    emptyHint.classList.add('hidden');
    $('btnSave').disabled = false;
    defectSearch.value = ''; applyFilter();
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
$('btnDone').onclick = () => { disarm(); openSheet(); };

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
// 很长的缺陷名 (超过 8 字) 在第一个顿号处分两行, 否则箭头会伸出照片
function labelLines(cn) {
  const i = cn.indexOf('、');
  return [...cn].length > 8 && i > 0 ? [cn.slice(0, i), cn.slice(i + 1)] : [cn];
}
function dims(a) {
  const fs = Math.min(img.naturalWidth, img.naturalHeight) * 0.052 * (a.s || 1);
  const cn = DEFECTS[a.def].cn;
  // 接近竖直(±25°) → 逐字竖排; 其他角度 → 整行沿箭杆排
  const upright = Math.abs(Math.cos(a.ang)) < 0.42;
  measureCtx.font = `700 ${fs}px ${FONT}`;
  const lines = labelLines(cn), chars = Math.max(...lines.map(l => [...l].length));
  const textLen = upright ? chars * fs * 1.08 : Math.max(...lines.map(l => measureCtx.measureText(l).width));
  const W = fs * (lines.length > 1 ? 2.9 : 1.7);    // 箭杆宽
  const HW = W + fs * 1.45;                         // 箭头宽
  const HL = fs * 1.55;                             // 箭头长
  const SL = Math.max(fs * 3, textLen + fs * 0.8);  // 箭杆长
  const TIP = fs * 0.4;                             // 箭尖与缺陷点的小空隙 (不盖住针眼)
  const KEEP = fs * 0.9;                            // 缺陷点周围尽量不被遮挡
  return { fs, lines, chars, upright, W, HW, HL, SL, AL: HL + SL, TIP, KEEP };
}
/* 局部(箭头朝上,中心原点) → 世界 */
function toWorld(c, lx, ly) {
  const ca = Math.cos(c.rotA), sa = Math.sin(c.rotA);
  return { x: c.x + lx * ca - ly * sa, y: c.y + lx * sa + ly * ca };
}
function centerCtx(a) {
  const { AL, TIP } = dims(a);
  const d = TIP + AL / 2;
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
  drawMarks(ctx, anns, sel);
  if (!drag && !pinch && !(pan && pan.moved)) placeSelBar();   // 手势进行中工具栏不跳动
  // "整张照片"按钮: 放大时显示, 不被下方工具栏挡住
  const fitBtn = $('btnFit');
  fitBtn.classList.toggle('hidden', !view.scale);
  fitBtn.style.bottom = !selBar.classList.contains('hidden') && !selBar.classList.contains('top') ? selBar.offsetHeight + 20 + 'px' : '';
}

/* 阴影以画布像素为单位 → 乘当前缩放, 使屏幕预览与保存的图片一致.
   手势进行中屏幕上不画阴影 (放大时阴影很耗性能, 会卡顿) */
function addShadow(c, fs) {
  if (c === ctx && (pinch || (drag && drag.moved) || (pan && pan.moved))) return;
  const t = c.getTransform(), k = Math.hypot(t.a, t.b);
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = fs * 0.3 * k; c.shadowOffsetY = fs * 0.1 * k;
}
/* 先画全部箭头, 再画高棉文标签, 最后画旋转手柄 (屏幕和保存的图片用同一套) */
function drawMarks(c, list, iSel) {
  list.forEach((a, i) => drawAnn(c, a, i === iSel));
  captions(list).forEach((r, i) => drawCaption(c, r, i === iSel));
  if (list[iSel]) drawHandle(c, list[iSel]);
}

function drawAnn(c, a, isSel) {
  const { fs, lines, chars, upright, HL, SL, AL } = dims(a);
  const cc = centerCtx(a);
  const edge = isSel ? SEL_Y : WHITE;

  // —— 箭头: 圆角 + 白边 + 阴影 ——
  c.save();
  c.translate(cc.x, cc.y); c.rotate(cc.rotA);
  roundPath(c, arrowPoly(a), [.12, .08, .12, .45, .45, .12, .08].map(r => r * fs));
  c.lineJoin = 'round';
  c.strokeStyle = edge; c.lineWidth = fs * (isSel ? 0.42 : 0.28);
  c.save(); addShadow(c, fs); c.stroke(); c.restore();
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
    lines.forEach((line, k) => {
      const side = ((lines.length - 1) / 2 - k) * fs * 1.2;       // 两列时第一列在右
      [...line].forEach((ch, i) => {
        const d = (i - (chars - 1) / 2) * fs * 1.08, comma = ch === '、';   // 竖排顿号靠右上
        c.fillText(ch, mid.x + ux * d + uy * side + (comma ? fs * 0.5 : 0),
                       mid.y + uy * d - ux * side - (comma ? fs * 0.45 : 0));
      });
    });
  } else {
    c.translate(mid.x, mid.y);
    c.rotate(Math.cos(a.ang) < 0 ? a.ang + Math.PI : a.ang);
    lines.forEach((line, k) => c.fillText(line, 0, (k - (lines.length - 1) / 2) * fs * 1.2));
  }
  c.restore();
}

/* ================= 高棉文小标签: 紧贴箭杆, 让高棉工人一看就懂 ================= */
const KM_FONT = '"Noto Sans Khmer","Khmer OS","Khmer Sangam MN",sans-serif';
const kmCache = new Map();
/* 高棉文词与词之间没有空格 → 用 Intl.Segmenter 按词换行. 结果按字号 100 计算, 用时按比例缩放 */
function kmText(text, MAX) {                          // MAX = 每行最宽 (字号 100 下的像素)
  const key = MAX + text;
  if (kmCache.has(key)) return kmCache.get(key);
  measureCtx.font = `700 100px ${KM_FONT}`;
  const width = t => measureCtx.measureText(t.trim()).width;
  const words = typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter('km', { granularity: 'word' }).segment(text)].map(x => x.segment) : [text];
  const wrap = max => words.reduce((out, w) => {
    const last = out[out.length - 1];
    if (w !== '/' && last.trim() && width(last + w) > max) out.push(w); else out[out.length - 1] = last + w;
    return out;
  }, ['']).map(t => t.trim()).filter(Boolean);
  const total = width(text), n = Math.ceil(total / MAX);
  let lines = wrap(Math.min(MAX, total / n + 120));                    // 尽量让各行长短接近
  if (lines.length > n) lines = wrap(MAX);
  const result = { lines, w: Math.max(...lines.map(width)) };
  kmCache.set(key, result);
  return result;
}
/* 给每个标注定标签位置: 紧贴箭杆 (右/下优先, 可沿箭杆滑动) → 箭尾 → 实在没地方才放到缺陷点另一边.
   不出照片, 尽量不盖住任何箭头、缺陷点、日期和前面的标签. 返回图片坐标的矩形 */
function captions(list) {
  if (!list.length) return [];
  const IW = img.naturalWidth, IH = img.naturalHeight;
  const arrows = list.map(a => { const c = centerCtx(a); return arrowPoly(a).map(([x, y]) => toWorld(c, x, y)); });
  const points = list.map(a => ({ x: a.x, y: a.y, r: dims(a).KEEP }));
  const dateF = Math.max(22, IW * 0.012);
  const rects = [{ x0: IW - 24 - dateF * 6, y0: IH - 22 - dateF, x1: IW, y1: IH }];      // 右下角日期
  const inPoly = (x, y, p) => p.reduce((odd, u, i) => {
    const v = p[(i + 1) % p.length];
    return (u.y > y) !== (v.y > y) && x < u.x + (v.x - u.x) * (y - u.y) / (v.y - u.y) ? !odd : odd;
  }, false);
  const covered = (x0, y0, w, h) => {
    let bad = 0;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) {
      const x = x0 + w * i / 8, y = y0 + h * j / 4;
      if (arrows.some(p => inPoly(x, y, p))) bad++;
      if (points.some(p => Math.hypot(x - p.x, y - p.y) < p.r)) bad += 3;
      if (rects.some(r => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1)) bad += 2;
    }
    return bad;
  };
  return list.map(a => {
    const { fs, W, HL, AL, TIP } = dims(a), c = centerCtx(a);
    const f = fs * 0.62, lh = f * 1.6, padX = f * 0.45, padY = f * 0.1, m = fs * 0.1;
    const tx = Math.cos(a.ang), ty = Math.sin(a.ang);                  // 中心 → 箭尖
    let nx = -ty, ny = tx; if (nx + ny < -1e-6) { nx = -nx; ny = -ny; }  // 箭杆的垂直方向: 优先右/下
    const at = (t, n) => [c.x + tx * t + nx * n, c.y + ty * t + ny * n];
    let best = null;
    for (const max of [1000, 500]) {            // 先用正常宽度; 挤不下再换成窄的多行
      const { lines, w: textW } = kmText(DEFECTS[a.def].km, max);
      const w = textW * f / 100 + padX * 2, h = lines.length * lh + padY * 2;
      const along = (Math.abs(tx) * w + Math.abs(ty) * h) / 2, across = (Math.abs(nx) * w + Math.abs(ny) * h) / 2;
      const neck = -AL / 2 + HL + along, off = W / 2 + fs * 0.25 + across;
      const slots = [Math.max(HL / 2, neck), AL / 2 - along, neck];     // 沿箭杆: 中间 → 靠尾 → 靠箭头
      const spots = slots.flatMap(d => [at(-d, off), at(-d, -off)]);
      spots.push(at(-(AL / 2 + fs * 0.25 + along), 0), at(AL / 2 + TIP + fs + along, 0));
      for (const [k, [px, py]] of spots.entries()) {
        const x0 = Math.max(m, Math.min(IW - w - m, px - w / 2)), y0 = Math.max(m, Math.min(IH - h - m, py - h / 2));
        const bad = covered(x0, y0, w, h) + (k === spots.length - 1 ? 10 : 0);   // 离箭头远的位置尽量不用
        if (!best || bad < best.bad) best = { x0, y0, x1: x0 + w, y1: y0 + h, lines, f, lh, padY, bad };
        if (!bad) break;
      }
      if (!best.bad) break;
    }
    rects.push(best);
    return best;
  });
}
function drawCaption(c, r, isSel) {
  c.save();
  roundPath(c, [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]], Array(4).fill(r.f * 0.35));
  c.save(); addShadow(c, r.f / 0.62); c.fillStyle = WHITE; c.fill(); c.restore();
  c.strokeStyle = isSel ? SEL_Y : RED; c.lineWidth = r.f * (isSel ? 0.22 : 0.13); c.stroke();
  c.font = `700 ${r.f}px ${KM_FONT}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = NAVY;
  r.lines.forEach((line, i) => c.fillText(line, (r.x0 + r.x1) / 2, r.y0 + r.padY + i * r.lh + r.f * 1.08));
  c.restore();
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
  const { HW, AL, fs } = dims(a);
  const tol = 22 / viewScale, edge = fs * 0.25;     // 触摸容差 = 屏幕 22px; edge = 箭头白边
  if (Math.hypot(p.x - a.x, p.y - a.y) < Math.max(fs * 0.6, tol)) return true;
  const lp = toLocal(a, p);
  return Math.abs(lp.x) <= Math.max(HW / 2 + edge, tol) && Math.abs(lp.y) <= AL / 2 + Math.max(tol / 2, edge);
}
/* 点中了哪个标注: 标签画在最上层 → 先查标签, 再查箭头; -1 = 空白处 */
function hitIndex(p) {
  const t = 6 / viewScale, caps = captions(anns);
  for (let i = anns.length - 1; i >= 0; i--) {
    const r = caps[i]; if (p.x > r.x0 - t && p.x < r.x1 + t && p.y > r.y0 - t && p.y < r.y1 + t) return i;
  }
  for (let i = anns.length - 1; i >= 0; i--) if (hitAnn(anns[i], p)) return i;
  return -1;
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
  const i = hitIndex(p);
  if (i >= 0) {
    sel = i;
    if (sheetPanel.classList.contains('collapsed')) showSel(); else selBar.classList.add('hidden');
    drag = { ...start, mode: 'move', idx: i, cx: e.clientX, cy: e.clientY, ax: anns[i].x, ay: anns[i].y };
    draw(); return;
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
    const a = anns[sel], c = centerCtx(a), { KEEP } = dims(a), h = handleOf(a), cap = captions(anns)[sel];
    const bar = selBar.offsetHeight + 14, H = stage.clientHeight;
    const onScreen = y => Math.max(0, Math.min(H, viewOy + y * viewScale));   // 放大后只算看得见的部分
    const ys = arrowPoly(a).map(([x, y]) => toWorld(c, x, y).y)
      .concat(a.y - KEEP, a.y + KEEP, cap.y0, cap.y1, h.y - h.r, h.y + h.r).map(onScreen);
    const y0 = Math.min(...ys), y1 = Math.max(...ys), r0 = onScreen(a.y - KEEP), r1 = onScreen(a.y + KEEP);
    const overlap = (u, v, from, to) => Math.max(0, Math.min(v, to) - Math.max(u, from));
    const hidden = (from, to) => overlap(y0, y1, from, to) + 3 * overlap(r0, r1, from, to);   // 缺陷点优先露出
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
    drawMarks(octx, anns, -1);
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
