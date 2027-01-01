<div align="center">
  <img src="app/icon.png" width="72" height="72" alt="">
  <h1>Infinity Music</h1>
  <p><strong>Apple Music 风格的网易云音乐客户端</strong> · 非官方</p>
  <p>
    <a href="https://github.com/outsider08717/Infinity-Music/releases/download/v2.5.2/Infinity-Music-2.5.2-Portable.exe"><img src="docs/showcase/portable.svg" alt="下载便携版，免安装" width="136"></a>
    &nbsp;
    <a href="https://github.com/outsider08717/Infinity-Music/releases/download/v2.5.2/Infinity-Music-2.5.2-Setup.exe"><img src="docs/showcase/setup.svg" alt="下载安装版，可创建快捷方式" width="136"></a>
  </p>
  <p>Windows 10/11 x64 · <a href="https://github.com/outsider08717/Infinity-Music/releases/tag/v2.5.2">2.5.2 更新</a> · <a href="https://qm.qq.com/q/nF1Rk7N8yW">QQ 反馈群</a></p>
  <p>喜欢 Infinity Music？点右上角的 <strong>☆ Star</strong> 支持项目。</p>
</div>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/showcase/glamour.png">
  <img src="docs/showcase/tour.gif" width="100%" alt="10 秒界面演示，从《Glamour》到登录后的首页、封面取色、歌单多选和《Charm》专辑页">
</picture>

## 下载与登录

1. **下载一个版本。** 第一次用，推荐 [便携版 Portable.exe](https://github.com/outsider08717/Infinity-Music/releases/download/v2.5.2/Infinity-Music-2.5.2-Portable.exe)，双击就能打开。想选安装目录、创建桌面快捷方式，选 [安装版 Setup.exe](https://github.com/outsider08717/Infinity-Music/releases/download/v2.5.2/Infinity-Music-2.5.2-Setup.exe)。
2. **扫码登录。** 打开客户端，点左下角 **Sign In**，在菜单里再选 **Sign In**。首次使用时可点「继续扫码登录」，用网易云音乐 App 扫码并确认。登录后就能看到自己的歌单、红心和听歌排行。
3. **切换中文。** 点左下角头像 → **Language** → **中文**。

也可以在 [Releases → 最新版](https://github.com/outsider08717/Infinity-Music/releases/latest) 的 **Assets** 中找文件名以 `Portable.exe` 或 `Setup.exe` 结尾的文件。升级前先完全退出旧版。如果仍在后台运行，右键系统托盘里的 Infinity Music 图标，选「退出」。

> 登录可选。你可以先搜索歌曲、浏览专辑和试听。客户端由本机直接连接网易云，登录凭证由 Windows 加密保存。[数据与账号](docs/guide.md#数据与账号)

## 2.5.2 · 在桌面歌词上切歌

点歌词展开播放控制，点空白处收起。主窗口收进托盘后，也可以在桌面直接暂停、播放或切到上一首、下一首。

[![桌面歌词与播放控制](docs/2.5.2/desktop.png)](docs/2.5.2.md)

- **连续播放**会提前准备下一首，在音频处理线程上衔接两首歌，减少自然切歌时的等待。
- **收藏的红心歌单**会显示「昵称喜欢的音乐」和首曲的专辑封面。
- **QQ 反馈群**可从登录后的提示或设置里打开。点击群号即可复制，也可以选择登录时不再提醒。
- 首次登录时可跳过 Star 邀请。设置底部新增「赞赏作者」。

[查看 2.5.2 图文说明和音频测试结果](docs/2.5.2.md)

## 2.5.1 · 全屏播放与音频输出

点播放条上的封面，再按 **F11**。左侧是封面和播放控制，右侧是歌词或待播队列。切歌时，背景色随新封面过渡。

[![全屏播放器，封面和双语歌词](docs/2.5.1/player.png)](docs/2.5.1.md)

- **点歌手名**，可以查看专辑、进入艺人页。合作歌曲会列出可跳转的每位艺人。
- **点封面旁的「…」**，在悬浮菜单里收藏、加入歌单、设为下一首或调整歌词字体。
- **点全屏右上角的音频输出图标**，可以单独为 Infinity Music 选择耳机或扬声器。拖动已选设备的音量条即可调节音量。
- **随机播放修复**，手动点歌后继续随机。关闭随机时，当前歌曲保持不变，后面按原列表顺序播放。

[查看图文说明](docs/2.5.1.md) · [操作与快捷键](docs/guide.md) · [更新日志](CHANGELOG.md)

## 2.5.0 有什么新变化

- 账号菜单 → **设置 → 开机自启**，选择登录 Windows 时是否打开当前程序。新安装默认关闭。
- **设置 → 软件更新**，选择自动检查、自动下载或手动检查。未配置发布签名时，下载校验后需手动安装。
- 网易云请求从本机直接发送，首次启动无需配置服务器。退出后重新打开，队列停在上次的位置。
- 按实际播放时间记录收听，暂停、缓冲和拖动跳过的部分不计时。
- [设置预览](docs/verification/settings-zh-light.png) · [软件更新预览](docs/verification/updates-zh-light.png) · [更新日志](CHANGELOG.md)

## 2.4.57 有什么新变化

- **歌词跟着歌声逐字亮起。** 有逐字时间信息的歌曲会按演唱进度扫亮，长音持续推进，唱完一句时不再突然整行加粗。只有逐行时间信息的歌曲仍按行高亮。
- **边听边调歌词。** 点播放栏或封面旁的 **… → 字体设置**，在封面上调整字号和粗细，右侧歌词实时预览。点「还原」即可恢复 2.4.56 的默认排版。
- **切换翻译时保留阅读位置。** 修复了开关译文时当前行跳动、韩文混排字形异常和拆分音节扫亮不连贯的问题。
- **长按拖动歌单。** 按住侧栏歌单，等它浮起后上下拖动，松手保存，按 `Esc` 取消。置顶和普通歌单分组排序，只保存在本机，不改变网易云端的顺序。
- **播放操作更直观。** 播放、暂停、切歌和按钮按压加入回弹过渡。再点一次 **…** 就能收起菜单，电台页标题也增加了「每日推荐」提示。

## 界面预览

| 登录后的首页 | 随封面变色的专辑页 | 全屏歌词 |
| :---: | :---: | :---: |
| [![首页推荐、最近播放和置顶歌单](docs/showcase/home.png)](docs/showcase/home.png) | [![Clairo《Charm》专辑详情](docs/showcase/charm.png)](docs/showcase/charm.png) | [![播放器封面与逐行高亮歌词](docs/showcase/lyrics.png)](docs/showcase/lyrics.png) |

在「电台」听每日推荐，点播放条封面看逐字或逐行歌词，点任意一句跳到对应位置。想边工作边听歌，在播放条的 **…** 菜单打开「桌面歌词」。

[查看多选快捷键](docs/showcase/playlist.png) · [查看音质与缓存设置](docs/showcase/settings.png) · [使用指南与源码构建](docs/guide.md)

## 常见问题

**Windows 提示无法验证发布者，怎么办？**

2.5.2 的安装版和便携版均无 Windows 代码签名。请先暂停运行，确认下载来自本仓库的 [Releases](https://github.com/outsider08717/Infinity-Music/releases/latest)，再按[校验步骤](docs/guide.md#校验下载文件)核对 SHA-256。校验值不一致时请勿运行，无需关闭系统防护。

**为什么第一次打开首页或搜索要等一会儿？**

2.4.57 需要等待远端服务唤醒。从 2.5.0 起，客户端直接连接网易云，仍需网络和可用的服务端接口。如果持续空白，请检查网络并反馈出现问题的页面。

**有 iOS 版吗？**

目前只发布 Windows 10 / 11 x64 版，没有 iOS 安装包。

## 反馈与交流

<p align="center">
  <strong><a href="https://qm.qq.com/q/nF1Rk7N8yW">加入 Infinity Music QQ 反馈群 ↗</a></strong>　·　群号 <code>305652111</code>
</p>
<p align="center">用手机 QQ 扫码，或在「找群」里搜索群号。</p>
<p align="center"><a href="docs/showcase/qq-group.jpg"><img src="docs/showcase/qq-group.jpg" width="218" alt="Infinity Music QQ 反馈群二维码，群号 305652111"></a></p>

想提新功能或报告问题，欢迎在群里交流，也可以[提交 GitHub Issue](https://github.com/outsider08717/Infinity-Music/issues/new)。请附上 Windows 版本、客户端版本和复现步骤。截图前请遮住账号、登录二维码和其他个人信息。

喜欢这个项目，欢迎登录 GitHub，回到[页面顶部](https://github.com/outsider08717/Infinity-Music#start-of-content)点亮 **☆ Star**。以后就能在你的 Stars 列表里找到它。

---

本项目仅供学习交流，与 Apple、网易及网易云音乐无关联。音乐、封面和歌词归各自权利人所有。

[MIT 许可证](LICENSE) · [技术说明与致谢](docs/guide.md#技术栈与致谢)
