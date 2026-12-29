# Infinity Music 使用与构建指南

[返回项目首页](../README.md) · [下载 Windows 版](https://github.com/outsider08717/Infinity-Music/releases/latest) · [加入 QQ 反馈群](https://qm.qq.com/q/nF1Rk7N8yW)

## 播放与资料库

- **主页和搜索**　浏览最近播放、新专辑和推荐内容。可以按歌曲、艺人、专辑或歌单搜索，也可以用专辑和歌单右上角的搜索框筛选当前列表。
- **同步歌单**　点左下角「Sign In」，选择「Sign In」，用网易云音乐 App 扫码并在手机上确认。左侧栏会显示个人歌单和「我喜欢的音乐」。红心歌曲分批加载，长列表需要一些时间。
- **置顶歌单**　在手机端网易云音乐「创建」里置顶自己的歌单。桌面端会定期刷新「置顶 / Pins」，点击箭头可以收起。按住侧栏歌单约 0.32 秒再拖动，靠近边缘可自动滚动，松手保存或按 `Esc` 取消。置顶和普通歌单分别在组内排序，顺序仅保存在本机。
- **整理歌单**　在自己的歌单里点下载按钮右边的多选图标，选择要移除的歌曲。筛选后全选只操作当前结果，之前勾选的歌曲会保留。请核对已选数量和确认框里的歌单名称。要重新选，可先退出多选再进入。
- **播放队列**　打开播放条右侧的列表图标，查看历史记录和接下来播放的歌曲。移除歌单里的歌曲不会打断当前队列。
- **音量**　把鼠标放在扬声器图标上展开滑块，滚动滚轮即可调节音量。
- **听歌统计**　在「我的听歌排行」切换每周和全部时间。打开歌曲菜单的「View Credits」查看个人累计播放次数。无法确认次数时显示「—」。
- **界面语言**　登录后点头像 → **Language** → **中文** 或 **English**。歌名和艺人名保持原样。

## 歌词与快捷键

点播放条封面打开全屏歌词。有逐字时间信息时歌词会逐字亮起，其他歌曲按行高亮。支持翻译、拖动浏览和点击跳转。点播放栏或封面旁的 **… → Font Settings / 字体设置**，可调整字号（75%–160%）和主歌词粗细（400–900）。点「还原」回到 100% 和 700。2.5.0 退出登录后保留字体及本地歌单排序。

用播放条的 **…** → **Desktop Lyrics / 桌面歌词** 打开独立的置顶窗口，拖动来调整位置，右键可调字号或切换翻译。

| 按键 | 操作 |
| --- | --- |
| `Space` | 播放或暂停 |
| `Ctrl` + `←` / `→` | 上一首或下一首 |
| `Ctrl` + `F` | 聚焦当前页面的搜索框 |
| `Shift` + 点击 | 在多选模式下，从上一首勾选的歌连续选到当前歌曲 |
| `Ctrl` + `A` | 在多选模式中全选或取消全选已加载的结果 |
| `Esc` | 退出多选、关闭歌词或队列，也可返回上一页 |

在搜索框里输入时，先按 `Esc` 移开焦点，再使用列表快捷键。

## 设置与退出

- 左下角账号 → **Settings / 设置**。可选标准、极高、无损或 Hi-Res。更改从下一首开始生效，具体音质取决于曲源与账号权限。
- 列表缓存可选关闭、1 分钟、3 分钟或 10 分钟，默认 3 分钟。清除缓存会保留登录状态。
- **开机自启** 默认关闭。打开后，当前 Windows 用户登录时启动 Infinity Music。若手动移动或重命名便携版，请在新位置重新打开开关。手动删除便携版前，建议先关闭开关。
- **软件更新** 可选自动检查、自动下载或手动检查。下载过程中可后台继续、取消或续传。未验证发布者时仅提供打开目录。手动替换前请备份原文件并确认下载来源。
- 左上角红色按钮把窗口收进系统托盘，黄色按钮最小化到任务栏。单击托盘图标或再次启动即可回到主窗口。要完全退出，请右键托盘图标 → **退出 / Quit**。

| 歌单多选 | 播放音质与列表缓存 |
| :---: | :---: |
| ![歌单多选和快捷键提示](showcase/playlist.png) | ![音质与缓存设置](showcase/settings.png) |

## 校验下载文件

2.5.0 的便携版和安装版均未签名。在[本次发布页](https://github.com/outsider08717/Infinity-Music/releases/tag/v2.5.0)下载 [SHA256SUMS.txt](https://github.com/outsider08717/Infinity-Music/releases/download/v2.5.0/SHA256SUMS.txt)，在下载目录打开 PowerShell，按下载的文件选择对应命令。

**便携版**

```powershell
Get-FileHash -LiteralPath .\Infinity-Music-2.5.0-Portable.exe -Algorithm SHA256
```

**安装版**

```powershell
Get-FileHash -LiteralPath .\Infinity-Music-2.5.0-Setup.exe -Algorithm SHA256
```

将输出的 `Hash` 与 `SHA256SUMS.txt` 中同一文件名旁的值逐位比较，英文字母大小写不影响比对。校验只能确认下载文件与发布文件一致。若数值不同或对来源有疑问，请勿运行。

## 数据与账号

不登录也可以浏览和搜索。2.5.0 直接连接网易云服务，不需要本地 HTTP 端口或单独安装 Node.js。首次升级时会把旧版登录信息迁移到 Windows 加密存储。若凭证已过期，请重新扫码。账号信息不会交给更新服务器。

系统托盘退出后再打开应用会恢复之前的队列和进度，等待你按播放。若原来仍在运行旧版，请先从托盘彻底退出。

播放记录按实际收听时间计算。登录后每轮听满 5 秒，在切歌、播完、单曲循环换轮或退出时提交。暂停、缓冲和拖动跳过的时间不计入。听歌时长和排行以网易云音乐的统计为准。

若首页或搜索长时间空白，请检查网络并稍后重试。需要帮助可在 QQ 搜索群号 `305652111`，或[提交 Issue](https://github.com/outsider08717/Infinity-Music/issues/new)。请勿公开 Cookie、登录二维码或个人凭证。

## 从源码运行

在 Windows x64 上准备 Node.js 24 和 pnpm 11.25.0。双击 `build.bat` 可安装依赖、执行测试并构建两版 EXE。也可以在依赖安装后运行 `pnpm test` 和 `pnpm dist`，构建文件保存在 `dist/`。

开发环境运行 `pnpm start`。只有打包的 Windows 程序才能设置开机自启，避免把开发用 Electron 注册到登录启动项。

### 项目结构

| 文件 | 用途 |
| --- | --- |
| [main.js](../main.js) | 主窗口、系统托盘、桌面歌词、受限 IPC 和缓存管理 |
| [preload.js](../preload.js)、[preload-desk.js](../preload-desk.js) | 主窗口和桌面歌词的预加载脚本 |
| [app/index.html](../app/index.html) | 主界面、资料库、搜索与播放 |
| [app/controls.js](../app/controls.js) | 按需加载的设置与歌单多选 |
| [desktop/netease](../desktop/netease/) | 受限网易云接口、凭证保护、请求适配 |
| [desktop/startup.cjs](../desktop/startup.cjs) | Windows 登录启动项和便携路径 |
| [desktop/updater.cjs](../desktop/updater.cjs) | 版本检查、提醒与更新调度 |
| [app/listen.cjs](../app/listen.cjs) | 听歌记录提交与回执检查 |
| [app/lyrics.js](../app/lyrics.js) | 逐字歌词、翻译定位与字体设置 |
| [app/reorder.js](../app/reorder.js) | 侧栏歌单拖动排序 |
| [app/desklyrics.html](../app/desklyrics.html) | 桌面歌词 |
| [package.json](../package.json) | 启动与打包配置 |

## 技术栈与致谢

应用基于 Electron 33 和原生 JavaScript。感谢 [NeteaseCloudMusicApi Enhanced](https://github.com/outsider08717/api-enhanced) 项目。播放动效参考 [MelismaKit](https://github.com/kmgcc/melismakit)，在 Electron 内独立实现。界面设计灵感来自 Apple Music，字体使用 Inter、HarmonyOS Sans SC 和 MiSans。

[MIT 许可证](../LICENSE) · [返回首页](../README.md)
