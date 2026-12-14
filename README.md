[English](README.md) | [简体中文](README.zh-CN.md)

<div align="center">
<img src="./public/assets/qinglan-icon.png" width="100" alt="Qinglan mountain and compass icon" />

# Qinglan — Public Edition

A local compass for studying traditional Chinese culture · Windows PC / Android · Bring your own model API

[Download](https://github.com/Alervery/qinglan/releases/latest) · [Build](#build-from-source) · [Sources and licenses](#sources-changes-and-licenses) · [Verification](docs/VERIFICATION.md)
</div>

Qinglan brings multi-ring palace charts, time/location conventions, terminology, rule comparisons, AI questions, and local notes into one interface. PC combines a React workbench with an Electron transparent overlay. Android uses the same web core, plus native orientation sensors, secure storage, and a model-request bridge.

**The public edition stores data separately. It contains no author account, model key, private book collection, birth records, locations, chats, or server configuration.** A mechanical score is a program's rule output, not a probability of success.

![PC workbench](docs/images/desktop.jpg)

<p align="center"><img src="docs/images/mobile.jpg" width="300" alt="Responsive browser preview of the mobile layout" /></p>

These browser screenshots show the public edition at desktop and phone widths. They use Beijing and a fixed example time.

## Download and first use

Choose a file from [Releases](https://github.com/Alervery/qinglan/releases/latest), and check its SHA-256 against `SHA256SUMS` on the same page.

| File | Environment | How to use |
| --- | --- | --- |
| `qinglan-v0.4.0-windows-x64.zip` | Windows 10/11 x64 | Extract the complete folder and run `青岚公开版.exe`; do not copy only the EXE |
| `qinglan-v0.4.0-android.apk` | Android 8+ with a working WebView | Install and open; no computer or author cloud is needed |
| GitHub Source code | Node.js / JDK / Android tools | Build as described below; no prebuilt macOS/Linux package is provided in this release |

PC opens a workbench and transparent chart overlay. The tray menu can restore the workbench, hide the overlay, or exit. The overlay projects the current chart only. It starts locked and click-through. After unlocking in the workbench, only its central palace handles dragging and scaling; outer rings remain click-through. The PC local service binds to `127.0.0.1:18524`, not a public cloud endpoint.

Start with **Chart setup** (`起局设置`) and check time, day-boundary conventions, and location. The public location list contains approximate demo points for Beijing, Shanghai, and Guangzhou only. The original national dataset with mixed sources is not distributed. Birth/residence fields start empty and are not required to study charts. Existing public-edition settings are not overwritten by the default template.

On mobile, the top navigation opens the compass, nine palaces, calendar, map panel and settings. The bottom bar selects a topic, expands analysis, or opens **Ask Qinglan** (`问青岚`). Orientation sensors require device support; browser previews do not verify a real device compass. Current application labels are Chinese; these translated names identify the controls.

### Open the calendar

Choose **日历** at the top of the phone screen or **日历择时** in the PC sidebar. Each date shows its Chinese lunar label or solar term. The mobile view starts on today when viewing the current month. Select a date, then choose a time window to inspect all nine palaces and the time basis. Returning to the compass preserves its scale and position.

You can browse months and time windows offline. With your own API configured, pick a topic and request a day or month analysis. Each completed day is saved as the analysis runs. Leaving the calendar stops the job and you can resume it later. Dots mark topics with recommendations. A star marks a monthly first choice. Each installation uses its own settings and results.

<p align="center"><img src="docs/images/calendar.jpg" width="300" alt="Mobile calendar showing lunar labels and solar terms" /></p>

### Configure your own AI

Open **Ask Qinglan → Question features and settings → Model settings** (`问青岚 → 问事功能与设置 → 模型设置`). Choose OpenAI, DeepSeek, or a custom service. Enter your own API URL, provider model name, protocol, and key, then save. Supported protocols include Chat Completions, Responses, and Anthropic Messages. Reasoning options depend on the actual model.

Without configuration, the public edition shows **Configuration needed** (`待配置`). **It does not connect automatically to the author's local proxy.** Windows stores keys with the current account's DPAPI. Android uses the current app's secure system storage. Provider charges and permissions belong to the user's own account.

Questions, the current chart, and selected relevant material are sent to the chosen provider only when AI is used. Decide yourself whether to fill personal fields that may be used in relevant analysis. Offline charts, demo terminology, and local notes need no model key.

## Public features and differences from the private edition

| Module | This public edition |
| --- | --- |
| Palace charts | Circular, octagonal, square, multi-ring editing, live/teaching/change demonstrations, save and export |
| Scoring references | Licensed qfdk and ocean open-source references; qfdk is the default. Specialized combined scoring driven by private material is not a public selectable system |
| Reading material | 732 entity names/fixed properties, original terminology notes, and three demo guides; no complete modern books, scans, page-by-page transcriptions, or private annotations |
| Comparisons between book authors | Not supplied; missing material neither produces fabricated quotations nor crashes the app |
| PC | Workbench, native Windows transparent overlay, central-palace drag/scale, independent local data |
| Android | Local WebView, orientation bridge, AI requests/cancellation/streaming, secure storage, notes/reminders |
| Maps | Default APK excludes Baidu/AMap SDKs. Only the project's own optional adapter source is supplied; the map entry explains the limit |
| Cloud services | Local calculation; no author server, invitation code, or private-cloud preset. The original cloud trial service is not released |

![Public demo knowledge library](docs/images/knowledge.jpg)

The private book collection has not simply been renamed for release. `knowledge/public-demo/` is the new demo source, and `npm run knowledge:build` generates public reading output. Check copyright and provenance before adding material. Retain author, version, and usage conditions. Do not upload your birth, location, or question/answer records.

Map SDK and service licenses are separate from this project's MIT license. Developers with the required rights can follow the [English map integration guide](docs/MAPS.en.md) to build their own integration. This project grants no additional service, data, or API-key rights.

## Local storage, upgrades, and removal

Windows shared data is in `%LOCALAPPDATA%/Qinglan-Public/data`. Browser/Electron UI storage is separate, and all of it is isolated from the author's private runtime edition. Android uses application ID `com.qinglan.publicapp`, an independent public release signing identity, and its own private data directory. It does not read the original private app's data.

To upgrade PC, exit through the tray, then replace the complete extracted program directory while retaining your local data. Upgrade Android in place with a future package signed by the same repository release identity. To migrate, export first and import on the target; uninstalling is not a backup. No signing private key is included in public packages.

To uninstall PC, exit and remove the extracted directory. For a full cleanup, also remove the public data and Electron storage created for `qinglan-public`. Uninstall Android through system app settings. Do not attach your exports, model settings, or logs directly to public issues.

## Build from source

Requires Node.js 22+ and npm. Dependencies are locked in `package-lock.json`.

```powershell
npm ci
npm run build
npm test
npm run dev
```

The development page uses `http://127.0.0.1:18523/`. `npm run serve` previews the production build on port 18524. PC/mobile views use `?view=desktop` and `?view=mobile`. No author-operated public service runs at these addresses.

For Windows packaging, run `npm run desktop:package`; output is in `release/`. Electron is downloaded from its official source. Set `QINGLAN_ELECTRON_CACHE` to your own verified download cache if desired.

Android needs JDK 17+, Android API 35/build-tools 35.0.0, and Gradle 8.9. Set your own `JAVA_HOME` and `ANDROID_HOME`. Build the web assets first, then run:

```powershell
gradle -p android --no-daemon :app:assembleRelease :app:testReleaseUnitTest
```

Output: `android/app/build/outputs/apk/release/app-release-unsigned.apk`. This is unsigned: use your private keystore and Android's official `apksigner` before installation. Keep private keys outside the repository. Do not commit `local.properties`, personal Gradle settings, or accounts. The default build contains no map SDK and needs no map key.

## Common issues and actual limits

- AI needs configuration: enter your own service URL, model, and key. Selecting provider-default reasoning does not guarantee support for a particular level.
- The library contains demos only: this is the public distribution scope, not a sync failure. Private complete books are not supplied.
- Maps are unavailable: prebuilt APKs deliberately exclude third-party map SDKs. Read the English map guide; the source license does not grant map-service rights.
- PC reports a busy port: check whether another public-edition instance owns 18524. Exit duplicate instances rather than stopping other applications' services.
- Device-specific performance, background/lock-screen notifications, direction accuracy, and real AI/map network flows are outside this release's full testing scope. Simulation and browser checks are not presented as real-device acceptance tests.

## Sources, changes, and licenses

Alervery developed Qinglan with AI assistance. Inherited/reference libraries and original features are distinguished below:

| Source | Fixed baseline and license | Inherited work and project changes |
| --- | --- | --- |
| [qfdk/qimen](https://github.com/qfdk/qimen) | `1d0d1c5b39755e67525a11e68bab9b73baae1937`, MIT | Retained scoring/constants reference, adapted to the shared charts/UI; original scoring is not claimed as new work |
| [oceanjustinlin/qimen](https://github.com/oceanjustinlin/qimen) | `366899f7f27d5d2ef697aa4c8fb25abf28a138c9`, MIT | Separate scoring/rule reference, ES module and chart adaptation |
| [atopx/qimen](https://github.com/atopx/qimen) | `8eb06d007d4a5fcc5352d9054f81469e5f023f45`, MIT | Pattern-condition comparisons and original adapters; program references are not described as consensus across all traditions |
| lunar-javascript, React, Vite, Electron, Lucide | Respective licenses in THIRD_PARTY.md | Calendar calculation, rendering, build tools, desktop runtime, icons |

Major additions are the editable multi-ring canvas, shared PC/mobile learning interface, native orientation/secure-storage bridges, AI material organization, local notes, and Windows overlay with central-palace interactions. The public edition also adds data isolation, rewritten demo material, account-free defaults, source attribution, and distributable builds. Entry points include `src/main.tsx`, `src/PalaceCanvas.tsx`, `desktop/main.cjs`, and `android/app/src/main/java/`.

Original project source uses [MIT](LICENSE). Upstream copyright and license texts remain in `licenses/`. No extra rights to third-party SDKs, modern books, map data, or commercial services are granted. See [THIRD_PARTY](THIRD_PARTY.md), [CHANGELOG](CHANGELOG.md), and the [release verification record](docs/VERIFICATION.md).
