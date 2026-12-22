# QC 不良照片标注 PWA

手机端离线拍照标注工具：拍照 → 选择缺陷类型（ខ្មែរ + 中文）→ 点击照片放置
「红色箭头（内写中文缺陷名）+ 旁边的小号高棉文标签」→ 保存 JPG。

## 使用方法（极简 3 步）

1. **📷 ថតរូប / 🖼️ រើសរូប** — 点红色按钮拍照，或点旁边的按钮从相册选图
2. **ជ្រើសប្រភេទកំហុស** — 先点自己的组（ផ្សា 焊接组 / បាញ់ទ្រនាប់ 底漆组 / បាញ់ថ្នាំ 喷漆组，手机会记住），
   再点缺陷按钮（红色高亮 = 已武装），
   然后**点照片上的问题位置**即可放置标注；可连续放多个
3. **💾 រក្សាទុក** — 点一次即下载高清 JPG 到手机（安卓在相册的 Download 相簿）并弹出成功提示；iPhone 需在分享菜单里选“存储图像”。日期角标和文件名用拍照日期

## 标注操作

| 操作 | 效果 |
|---|---|
| 点缺陷按钮 | 武装该缺陷，再点照片放置 |
| 再点同一按钮 / ✔️ រួចរាល់ | 取消武装，进入编辑模式 |
| 点已有标注 | 选中（黄色描边） |
| 拖动箭头或高棉文标签 | 整体移动（箭头尖端指向缺陷点；标签自动放在箭杆旁） |
| 拖动黄色圆点 | 以缺陷点为轴心旋转箭头方向 |
| 🗑️ លុប | 删除选中标注 |
| ↩️ ត្រឡប់ | 撤销上一步 |
| 🗑️ លុបទាំងអស់ | 删除全部标注（需确认） |
| 双指张合 | 放大照片（最多 8 倍）瞄准针眼等小缺陷；放大后拖动空白处平移，点 ⤢ រូបពេញ 看整张 |

未保存的照片和标注会自动存为草稿，意外关闭后重新打开即可恢复。

## 部署（GitHub + Netlify）

```bash
cd "photo app"
git init
git add .
git commit -m "QC photo annotation PWA"
git branch -M main
git remote add origin https://github.com/<你的账号>/qc-photo-app.git
git push -u origin main
```

然后到 <https://app.netlify.com> → **Add new site → Import an existing project** →
选 GitHub 仓库 → Build command 留空、Publish directory 填 `.` → Deploy。

得到 `https://xxx.netlify.app` 链接后：

- **手机安装**：用浏览器打开链接 → 菜单 → 「添加到主屏幕 / 安装应用」
- **离线**：首次打开后 Service Worker 会缓存全部资源，之后**无网络也能用**

## 本地预览

```bash
cd "photo app"
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

（直接双击 index.html 也能用，但 Service Worker/相机需要 http 环境）

## 文件说明

- `index.html` / `styles.css` / `app.js` — 应用本体
- `manifest.webmanifest` + `sw.js` + `icons/` — PWA 离线安装
- 缺陷列表在 `app.js` 顶部（ខ្មែរ 显示名 + 中文图上文字），分 3 组。新增缺陷请在最后另写一行 `addDefects(...)`；不要插入或重排已有条目（草稿按序号记录缺陷）
