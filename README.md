<div align="center">
  <img src="app/icon.png" width="72" height="72" alt="">
  <h1>Infinity Music</h1>
  <p><strong>Apple Music 风格的网易云音乐客户端</strong> · 非官方</p>
  <p>
    <a href="https://github.com/outsider08717/Infinity-Music/releases/download/v2.4.56/Infinity-Music-2.4.56-Portable.exe"><img src="docs/showcase/portable.svg" alt="下载便携版，免安装" width="136"></a>
    &nbsp;
    <a href="https://github.com/outsider08717/Infinity-Music/releases/download/v2.4.56/Infinity-Music-2.4.56-Setup.exe"><img src="docs/showcase/setup.svg" alt="下载安装版，可创建快捷方式" width="136"></a>
  </p>
  <p>Windows 10/11 x64 · <a href="https://github.com/outsider08717/Infinity-Music/releases/tag/v2.4.56">2.4.56 更新</a> · <a href="https://qm.qq.com/q/nF1Rk7N8yW">QQ 反馈群</a></p>
  <p>喜欢 Infinity Music？点右上角的 <strong>☆ Star</strong> 支持项目。</p>
</div>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/showcase/glamour.png">
  <img src="docs/showcase/tour.gif" width="100%" alt="10 秒界面演示，从《Glamour》到登录后的首页、封面取色、歌单多选和《Charm》专辑页">
</picture>

## 下载与登录

1. **下载一个版本。** 第一次用，推荐 [便携版 Portable.exe](https://github.com/outsider08717/Infinity-Music/releases/download/v2.4.56/Infinity-Music-2.4.56-Portable.exe)，双击就能打开。想选安装目录、创建桌面快捷方式，选 [安装版 Setup.exe](https://github.com/outsider08717/Infinity-Music/releases/download/v2.4.56/Infinity-Music-2.4.56-Setup.exe)。
2. **扫码登录。** 打开客户端，点左下角 **Sign In**，在菜单里再选 **Sign In**，用网易云音乐 App 扫码并确认。登录后就能看到自己的歌单、红心和听歌排行。
3. **切换中文。** 点左下角头像 → **Language** → **中文**。

也可以在 [Releases → 最新版](https://github.com/outsider08717/Infinity-Music/releases/latest) 的 **Assets** 中找文件名以 `Portable.exe` 或 `Setup.exe` 结尾的文件。升级前先完全退出旧版。如果仍在后台运行，右键系统托盘里的 Infinity Music 图标，选「退出」。

> 登录可选。你可以先搜索歌曲、浏览专辑和试听。登录状态和设置保存在本机。同步账号数据时，客户端会向[第三方 API 服务](docs/guide.md#数据与账号)发送必要的登录凭证。

## 2.4.56 有什么新变化

- **关掉窗口，继续听歌。** 点左上角红色按钮收进系统托盘，单击托盘图标恢复窗口。黄色按钮仍然最小化到任务栏。
- **在侧栏找到手机上置顶的歌单。** 展开「置顶 / Pins」，按网易云音乐「创建」里的顺序打开常听的歌单。
- **一次整理多首歌。** 打开自己的歌单，点下载按钮右侧的多选图标。按住 `Shift` 连选，或先搜索再全选结果。确认后才会移除，当前队列保持不变。
- **自己选音质和缓存时间。** 在左下角「设置」里切换标准、极高、无损或 Hi-Res，下一首生效。实际音质取决于曲源和账号权限。
- **长歌单按需显示。** 只绘制屏幕附近的歌曲，已加载的歌曲仍能搜索和全选。启动时也减少了重复刷新。

从普通歌单移除歌曲只会修改该歌单。从「我喜欢的音乐」移除则会同步取消网易云红心。

## 界面预览

| 登录后的首页 | 随封面变色的专辑页 | 全屏歌词 |
| :---: | :---: | :---: |
| [![首页推荐、最近播放和置顶歌单](docs/showcase/home.png)](docs/showcase/home.png) | [![Clairo《Charm》专辑详情](docs/showcase/charm.png)](docs/showcase/charm.png) | [![播放器封面与逐行高亮歌词](docs/showcase/lyrics.png)](docs/showcase/lyrics.png) |

在「电台」听每日推荐，点播放条封面看逐行歌词，点任意一句跳到对应位置。想边工作边听歌，在播放条的 **…** 菜单打开「桌面歌词」。

[查看多选快捷键](docs/showcase/playlist.png) · [查看音质与缓存设置](docs/showcase/settings.png) · [使用指南与源码构建](docs/guide.md)

## 常见问题

**Windows 提示无法验证发布者，怎么办？**

本版两个程序均未签名。请先暂停运行，确认下载来自本仓库的 [Releases](https://github.com/outsider08717/Infinity-Music/releases/latest)，再按[校验步骤](docs/guide.md#校验下载文件)核对 SHA-256。校验值不一致时请勿运行，无需关闭系统防护。

**为什么第一次打开首页或搜索要等一会儿？**

第三方服务闲置后可能休眠。客户端启动时会提前请求一次，稍等片刻再打开页面即可重试。如果持续空白，请检查网络并反馈出现问题的页面。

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
