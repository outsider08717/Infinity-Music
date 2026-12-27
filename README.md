<div align="center">

# Infinity Music

**为 Windows 打造的 Apple Music 风格网易云音乐桌面客户端**

[![Electron](https://img.shields.io/badge/Electron-33-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11-0078D4?logo=windows&logoColor=white)](#下载与使用)
[![License](https://img.shields.io/badge/License-MIT-green)](https://github.com/outsider08717/Infinity-Music/blob/main/LICENSE)
[![Release](https://img.shields.io/github/v/release/outsider08717/Infinity-Music?label=Release)](https://github.com/outsider08717/Infinity-Music/releases)

一款复刻 macOS Apple Music 视觉与交互的桌面音乐客户端。界面干净、动效顺滑，支持网易云音乐账号，
不登录也可以浏览、搜索和播放大部分内容。

</div>

![首页](https://github.com/outsider08717/Infinity-Music/blob/main/docs/screenshots/home.png)

## [2.4.55 更新说明](https://github.com/outsider08717/Infinity-Music/releases/tag/v2.4.55)

- **单曲播放次数**　View Credits 优先查询当前账号的单曲累计次数。歌曲未上榜时也能查询，无法确认时显示「—」。
- **听歌记录同步**　改为按实际播放进度计时，修复听到一半就上报整首时长的问题。提交时检查回执，断线后自动重试。

## 界面预览

| 专辑页（封面主色主题） | 全屏歌词 |
| --- | --- |
| ![专辑页](https://github.com/outsider08717/Infinity-Music/blob/main/docs/screenshots/album.png) | ![歌词页](https://github.com/outsider08717/Infinity-Music/blob/main/docs/screenshots/lyrics.png) |

| 搜索 | 中文界面 |
| --- | --- |
| ![搜索](https://github.com/outsider08717/Infinity-Music/blob/main/docs/screenshots/search.png) | ![中文界面](https://github.com/outsider08717/Infinity-Music/blob/main/docs/screenshots/home-zh.png) |

---

## 功能特性

### 外观与交互

- **Apple Music 风格**：左侧边栏、顶部工具栏、悬浮液态玻璃播放条、无边框窗口，
  左上角红 / 黄 / 绿圆点（关闭 / 最小化 / 最大化）。默认 1080×734，可自由缩放（最小 900×600）。
- **字体**：英文使用 SF Pro / Inter，中文使用 HarmonyOS Sans SC + MiSans，Windows 上也有苹果质感。
- **动态主题**：专辑页 / 歌单页自动提取封面主色作为页面背景，切换页面时背景与文字颜色平滑过渡。
- **顺滑动效**：页面淡入淡出、封面展开、卡片悬停、横向卡片带惯性的自由拖动滚动。
- **排版细节**：长专辑名、简介自动换行不重叠；宽度自适应；`E` 脏标为统一的 Apple 风格灰色圆角标。

### 浏览与发现

- **首页**：为你推荐、新发行、最近播放、来自你的资料库、按心情发现。
- **搜索**：综合 / 艺人 / 专辑 / 歌曲 / 歌单，输入防抖 300ms；接口偶发失败会自动重试与回退。
  搜索结果页与专辑页顶部都有搜索框，可即时过滤当前列表。
- **新发现、电台、官方排行榜**（飙升榜 / 新歌榜 / 原创榜 / 热歌榜 / 古典榜 / 电音榜）。
- **艺人页、专辑页、歌单页、最近添加、所有歌单**。
- **悬停预取**：鼠标悬停或按下卡片时提前请求页面数据并预热封面主色，点进去几乎瞬间呈现。

### 个人资料库

- **我喜欢的音乐（Favorite Songs）**：完整加载全部红心歌曲（不限于 800 首，超出部分后台分页补齐），
  页面内搜索框可直接过滤。
- **我的听歌排行（My Listening Chart）**：侧边栏独立入口；显示每首歌的真实播放次数；
  支持「每周 / 全部时间」切换；封面与页面背景自动取该榜单第 1 名歌曲的专辑。
- **登录**：左下角头像 → 使用网易云音乐 App 扫码。登录状态保存在本机。
- 支持收藏 / 取消收藏、添加到歌单、下一首播放、分享、查看歌曲信息（Credits，含播放次数）。打开时按歌曲 ID 查询当前账号的累计播放次数，缺失时查全部时间听歌排行。两处都没有可靠数据时显示「—」。

### 播放器

- 播放 / 暂停、上一首 / 下一首、随机、循环、进度条拖动、时间显示。
- **音量**：鼠标移到音量按钮上自动弹出滑块，滚轮在按钮或滑块上可直接调节音量（每格 5%）。
- **播放队列**：History + Playing Next，支持点击切歌、清空历史。
- **音频频谱**：播放条上的 5 段频谱随音乐律动，暂停后自动停止动画。
- 播放器封面悬停展开，点击进入全屏歌词页。
- **播放记录同步**：登录后，每轮实际收听满 5 秒，在播完、切歌、单曲循环换轮或退出时上报实际收听秒数。暂停、缓冲和拖动跳过的部分不计时。听歌排行与累计时长以网易云的统计为准。

### 歌词

- **全屏歌词页**：逐行高亮 + 景深模糊、平滑滚动、中英翻译、点击任意一行跳转、
  可拖动歌词浏览，松手后 2.6 秒自动回到当前句。
- **桌面歌词**：独立置顶透明窗口，可拖动；右键可选字号（小 / 中 / 大）、显示翻译、关闭；
  左键单击展开控制面板。
- 歌词页的收藏星标带弹跳动效（与 Apple Music 一致的回弹手感）。

### 多语言

- **English / 中文**：左下角头像 → **Language** → English / 中文。
  即时切换，无需刷新，选择会被记住。
- 仅翻译界面文案，不翻译歌名、艺人、专辑名、简介、歌词等用户内容。

### 性能

- 限制渲染进程数、关闭备用渲染进程、限制 V8 堆内存。
- 图片预解码、接口缓存（180s）与请求去重、悬停 / 可见区域自动预取。
- 启动即预热网易云接口并定时保活，减少第三方 API 冷启动等待。
- 频谱等动画在空闲时自动停止。

---

## 下载与使用

### 1. 下载

前往 [Releases](https://github.com/outsider08717/Infinity-Music/releases/latest) 下载最新版本（当前 2.4.55）。

| 文件 | 说明 |
| --- | --- |
| **Infinity-Music-2.4.55-Portable.exe** | 免安装便携版，双击运行 |
| **Infinity-Music-2.4.55-Setup.exe** | 安装版，可选安装目录，自动创建桌面 / 开始菜单快捷方式 |

> 运行要求：Windows 10 / 11 x64，需要联网。
> 升级前请先完全退出旧版。新版沿用原有登录状态和设置。

### 2. 登录（可选）

点击左下角头像，使用网易云音乐 App 扫码登录。

- 不登录也可以浏览首页、搜索、查看专辑 / 艺人 / 榜单并播放大部分歌曲。
- 登录后可使用「我喜欢的音乐」「我的听歌排行」、个人歌单以及收藏 / 添加歌单等功能。

### 3. 切换界面语言

左下角头像 → **Language** → `English` / `中文`。

### 4. 桌面歌词

播放歌曲后，在播放条右侧菜单（或歌曲右键菜单）中开启 **Desktop Lyrics**。
桌面歌词窗口可拖动；右键可调字号、开关翻译、关闭窗口。

### 5. 音量

把鼠标放在播放条右侧的音量图标上，滑块会自动弹出；
在音量图标或滑块上滚动鼠标滚轮即可调节音量，点击按钮保持打开。

### 快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Space` | 播放 / 暂停 |
| `Ctrl` + `←` / `→` | 上一首 / 下一首 |
| `Ctrl` + `F` | 聚焦搜索框 |
| `Esc` | 关闭歌词页 / 队列 / 返回上一页 |

---

## 从源码运行

需要 Node.js 20 或更高版本（推荐 LTS）。

```bash
git clone https://github.com/outsider08717/Infinity-Music.git
cd Infinity-Music
npm install
npm start
```

> 仓库里的 `.npmrc` 已配置 npmmirror 镜像与 Electron 镜像，国内网络更友好。
> 如需官方源，删除 `.npmrc` 即可。

### 打包

```bash
npm run dist
```

也可以直接双击 `build.bat`。构建产物在 `dist/` 目录：

- `Infinity-Music-<version>-Setup.exe`
- `Infinity-Music-<version>-Portable.exe`

### 云端构建

仓库自带 GitHub Actions 工作流：进入 **Actions → build-windows → Run workflow**，
完成后在该次运行的 Artifacts 中下载 `Infinity-Music-Windows`。
推送 `v*` 标签也会自动触发构建。

---

## 项目结构

```
.
├─ main.js                  Electron 主进程（窗口、桌面歌词、API 预热与保活）
├─ preload.js               主窗口预加载脚本
├─ preload-desk.js          桌面歌词窗口预加载脚本
├─ app/
│  ├─ index.html            单文件应用（界面 + 逻辑，内嵌 CSS/JS）
│  ├─ listen.cjs            听歌记录提交与回执检查
│  ├─ desklyrics.html       桌面歌词页面
│  ├─ icon.ico / icon.png   应用图标
│  └─ fonts/                中文字体（HarmonyOS Sans SC / MiSans）
├─ build/                   打包用图标
├─ docs/screenshots/        README 截图
├─ .github/workflows/       Windows 构建工作流
├─ build.bat                本地一键打包脚本
└─ package.json
```

## 技术栈

- **Electron 33** + 原生 JavaScript 单文件 SPA（无框架、无打包步骤，改完即生效）
- 音乐数据来自网易云音乐 API（[NeteaseCloudMusicApi Enhanced](https://github.com/outsider08717/api-enhanced)
  的第三方部署地址 `https://neteaseapienhanced.onrender.com`）
- 登录状态与设置保存在本机。使用登录功能时，应用会将必要的登录凭证发送给上述 API 服务，以便查询和同步账号数据。

## 常见问题

**打开后首页空着、搜索没结果？**
免费 API 实例无请求一段时间会休眠，应用启动时会自动预热；如果仍慢，等几秒重新进入页面即可。

**想换一个 API 地址？**
修改 `main.js` 中的 `API_HOST` 以及 `app/index.html` 中出现的 `neteaseapienhanced.onrender.com`。

**为什么安装包约 90 MB？**
Electron 运行时加上两套中文字体（完整字库）体积本身就比较大，换来的是离线可用与原生桌面体验。

**对内存 / 老电脑友好吗？**
已限制渲染进程数与 V8 堆、图片按需加载、缓存自动清理；空闲时页面动画会停止。

---

## 声明

本项目为非官方、非商业的个人开源项目，与网易云音乐、Apple Inc. 均无任何关联。
所有音乐、封面、歌词等内容的版权归其权利人所有，仅供学习与个人使用，请遵守相关服务条款。

## 致谢

- [NeteaseCloudMusicApi Enhanced](https://github.com/outsider08717/api-enhanced) —— 网易云音乐 API
- HarmonyOS Sans SC（华为）、MiSans（小米）—— 中文界面字体
- Inter（Rasmus Andersson）—— 拉丁字母字体
- Apple Music —— 界面设计灵感

## License

[MIT](https://github.com/outsider08717/Infinity-Music/blob/main/LICENSE)
