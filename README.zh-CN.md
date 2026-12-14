[English](README.md) | [简体中文](README.zh-CN.md)

<div align="center">
<img src="./public/assets/qinglan-icon.png" width="100" alt="青岚山岚罗盘图标" />

# 青岚 · 公开版

本地传统文化学习罗盘 · Windows PC / Android · 自备模型 API

[下载](https://github.com/Alervery/qinglan/releases/latest) · [构建](#从源码构建) · [来源与许可](#来源改动与许可) · [验证](docs/VERIFICATION.md)
</div>

青岚把多圈宫盘、时间与地点口径、名词阅读、规则对照、AI 问答和本地笔记放在一个界面。PC 是 React 工作台与 Electron 透明悬浮盘；Android 使用同一份网页核心，加上原生方向传感器、系统安全存储和模型请求桥。

**公开版独立保存资料，不携带作者账号、模型 Key、私人书库、出生记录、地点、聊天或服务器配置。** 机械分数是程序规则输出，不是成功概率。

![PC 工作台](docs/images/desktop.jpg)

<p align="center"><img src="docs/images/mobile.jpg" width="300" alt="手机布局的浏览器响应式预览" /></p>

图为公开版在浏览器中的实际界面。手机图为窄屏预览。示例使用北京和固定的演示时间。

## 下载和第一次使用

在 [Releases](https://github.com/Alervery/qinglan/releases/latest) 选择对应文件，用同页 `SHA256SUMS` 核对 SHA-256。

| 文件 | 运行环境 | 使用方式 |
| --- | --- | --- |
| `qinglan-v0.4.0-windows-x64.zip` | Windows 10/11 x64 | 完整解压后运行「青岚公开版.exe」；不要只取出 EXE |
| `qinglan-v0.4.0-android.apk` | Android 8+，需可用 WebView | 安装后直接打开，不需要电脑或作者云在线 |
| GitHub Source code | Node.js / JDK / Android 工具链 | 按下文自行构建；macOS/Linux 没有本次预编译安装包 |

PC 启动后打开工作台和透明悬浮盘。托盘可找回工作台、隐藏或退出悬浮盘。悬浮盘只投影当前盘面，默认锁定并穿透鼠标；在工作台解锁后，仅中宫用于拖动与缩放，外圈继续穿透。PC 本地服务绑定 `127.0.0.1:18524`，不是公开云端。

第一次先看「起局设置」，核对时间、换日口径和地点。公开版的地点列表只含北京、上海、广州的近似演示点，未发行原混合来源的全国数据。出生/居住资料默认留空，不需要填写也能学习排盘。已有公开版设置不会被默认模板覆盖。

手机顶部可进入罗盘、九宫、日历、地图和设置。底栏可选事项、展开分析或打开「问青岚」。方向传感器只在设备支持时可用，浏览器预览不能代表真机罗盘表现。

### 在手机和电脑上使用日历

在手机顶部点「日历」，在电脑左侧点「日历择时」。月历显示公历、农历和节气。手机打开当月时先选中今天。点日期查看当天全部时段，再点一个时段看九宫和换日依据。返回罗盘后继续使用原来的大小和位置。

查看时段和切换月份不需要模型。使用自己的模型配置后，可以选择一个事项，主动点「AI分析本日」或「AI分析本月」。整月分析按日保存进度，离开会停止，回来可以继续。圆点代表对应事项有推荐，星号代表月首选。公开版的结果来自本机选择的设置和用户自己的分析记录。

<p align="center"><img src="docs/images/calendar.jpg" width="300" alt="手机日历择时，显示日期、农历和节气" /></p>

### 配置自己的 AI

进入「问青岚 → 问事功能与设置 → 模型设置」，选择 OpenAI、DeepSeek 或自定义服务，填写自己的 API 地址、服务商提供的模型名、接口和 Key，再保存。支持的接口包括 Chat Completions、Responses 与 Anthropic Messages；思考选项随实际模型能力变化。

公开版未配置时显示「待配置」，**不会自动连接作者的本机代理**。Windows 使用当前账户的 DPAPI 保存 Key；Android 使用当前 App 的系统安全存储。服务商费用与权限由使用者自己的账号承担。

只有使用 AI 时才把问题、当前盘面和选定的相关资料发给所选服务商；个人资料若被相关分析使用，也需自己决定是否填写。离线排盘、词典演示和本地笔记不需要大模型 Key。

## 公开功能与私人版差异

| 模块 | 本公开版 |
| --- | --- |
| 宫盘 | 圆形、八边形、方盘、多圈编辑、实时/教学/变化演示、保存与导出 |
| 评分参考 | qfdk 与 ocean 两套获许可的开源参考；默认 qfdk。私人资料驱动的专项综合不作为公开可选体系 |
| 阅读资料 | 732 个实体名称/固定属性、自写名词说明与 3 篇演示指南；没有完整现代书籍、扫描页、逐页转录或私人校注 |
| 书籍作者对照 | 未随公开版提供；缺少资料时不制造原文，也不会因此崩溃 |
| PC | 工作台、Windows 原生透明悬浮盘、中宫拖动/缩放、独立本地数据 |
| Android | 本地 WebView、方向桥、AI 请求/取消/流式内容、安全存储与记事提醒 |
| 地图 | 默认 APK 不捆绑百度/高德 SDK；只提供项目自己的可选对接源码。进入地图会说明此限制 |
| 云服务 | 本版本机计算，没有作者服务器、邀请码或私人云预设；未发布原云端试用服务 |

![公开演示资料库](docs/images/knowledge.jpg)

这不是把私人书库简单改名公开。`knowledge/public-demo/` 是新的演示资料来源，`npm run knowledge:build` 生成公开阅读产物。需要扩充资料时，请先确认版权和来源，保留作者、版本及适用条件；不要上传自己的出生、地点和问答记录。

地图 SDK 和地图服务的许可不属于本项目 MIT 许可。已有授权的开发者可按 [地图集成说明](docs/MAPS.md) 自行构建；项目不转授商业服务、数据或 Key 权利。

## 本地存储、升级与卸载

Windows 的共享资料在 `%LOCALAPPDATA%/Qinglan-Public/data`，浏览器/Electron 另有各自本地界面存储；与作者私人运行版分开。Android 应用 ID 为 `com.qinglan.publicapp`，使用独立公开发行签名，资料在本 App 私有区，不读取原私有应用的数据。

升级 PC 时先从托盘退出，再替换完整解压目录；保留自己的本地数据。Android 使用本仓库同一签名的后续版本覆盖安装。需要迁移时，先自行导出，再在目标端导入；不要以卸载替代备份。公开包不含作者的签名私钥。

卸载 PC：退出程序后删除解压目录；如需彻底清理，再自行删除公开版数据与 Electron 为 `qinglan-public` 创建的本地存储。Android 在系统应用设置中卸载即可。用户自己的导出、模型设置与日志不要直接作为公开 issue 附件。

## 从源码构建

需要 Node.js 22+ 与 npm。依赖锁定在 `package-lock.json`。

```powershell
npm ci
npm run build
npm test
npm run dev
```

开发页面为 `http://127.0.0.1:18523/`；`npm run serve` 在 18524 预览生产构建。PC/手机视图分别是 `?view=desktop`、`?view=mobile`。本项目没有在该地址运行作者的公共服务。

Windows 打包：`npm run desktop:package`，输出到 `release/`，Electron 从官方来源获取；可用 `QINGLAN_ELECTRON_CACHE` 指定自己已校验的下载缓存。

Android 需要 JDK 17+、Android API 35/build-tools 35.0.0、Gradle 8.9。设置自己的 `JAVA_HOME` 与 `ANDROID_HOME`，先完成网页构建，再执行：

```powershell
gradle -p android --no-daemon :app:assembleRelease :app:testReleaseUnitTest
```

输出 `android/app/build/outputs/apk/release/app-release-unsigned.apk`。这是未签名文件；用自己的私有 keystore 和 Android 官方 `apksigner` 签名后才能安装。私钥留在仓库外，不要提交 `local.properties`、Gradle 私人配置或账号。默认构建没有地图 SDK，也不需要地图 Key。

## 常见问题与实际限制

- AI 显示待配置：先填写自己的服务地址、模型和 Key；选择服务默认思考不代表服务商一定支持某个档位。
- 资料库只有演示：这是公开发行范围，不是同步失败；本仓库不提供私人完整书籍。
- 地图不可用：预编译 APK 有意排除第三方地图 SDK，先看 MAPS.md，不能把本项目源码许可当作地图服务许可。
- PC 提示端口占用：确认 18524 是否被另一份公开版占用；退出重复实例，不要停止其他应用的服务。
- 不同机型流畅度、后台/锁屏通知、方向精度和真实 AI/地图网络链路不在本次新发行完整实测范围。没有用模拟或浏览器测试冒充真机通过。

## 来源、改动与许可

青岚由 Alervery 在 AI 辅助下开发，继承/参考的库与自有功能分开说明：

| 来源 | 固定基线与许可 | 继承与本项目改动 |
| --- | --- | --- |
| [qfdk/qimen](https://github.com/qfdk/qimen) | `1d0d1c5b39755e67525a11e68bab9b73baae1937`，MIT | 保留评分/常量参考，适配共用盘面与界面；未声称原评分从零原创 |
| [oceanjustinlin/qimen](https://github.com/oceanjustinlin/qimen) | `366899f7f27d5d2ef697aa4c8fb25abf28a138c9`，MIT | 独立评分与规则参考、ES module 与盘面适配 |
| [atopx/qimen](https://github.com/atopx/qimen) | `8eb06d007d4a5fcc5352d9054f81469e5f023f45`，MIT | 判式条件对照与自写适配，不把程序参考称为全流派共识 |
| lunar-javascript、React、Vite、Electron、Lucide | 各自许可见 THIRD_PARTY.md | 历法计算、渲染、构建、桌面运行与图标基础 |

本项目主要新增多圈可编辑画布、PC/手机共用学习界面、原生方向与安全存储桥、独立 AI 资料组织、本地笔记，以及 Windows 悬浮投影与中宫交互。公开版另外完成数据隔离、演示资料重建、无账号默认、来源整理和可分发构建。代码入口见 `src/main.tsx`、`src/PalaceCanvas.tsx`、`desktop/main.cjs`、`android/app/src/main/java/`。

项目自有源码采用 [MIT](LICENSE)。上游版权与许可原文保留在 `licenses/`；不为第三方 SDK、现代图书、地图数据或商业服务授予额外许可。详见 [THIRD_PARTY](THIRD_PARTY.md)、[CHANGELOG](CHANGELOG.md) 与[发行验证](docs/VERIFICATION.md)。
